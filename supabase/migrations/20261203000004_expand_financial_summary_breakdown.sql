-- Monk's Dream Jazz Bar POS — Expanded Financial Summary Breakdown
-- Migration: 20261203000004_expand_financial_summary_breakdown.sql
--
-- Expands `get_financial_summary` to return:
-- - Receipt-level split-tender grouping before computing VAT/discounts (prevents split-tender math drift)
-- - Itemized discount categories (Senior/PWD, Promo/Custom, House Comps, Other)
-- - Corkage & Tip totals separated from F&B Net Sales
-- - VAT-Inclusive vs. VAT-Exclusive Net Sales & Estimated 12% Output VAT (pre-BIR internal accounting)
-- - Service Charge split by Operating Mode (Cafe vs. Event) and SC-applied check counts

CREATE OR REPLACE FUNCTION public.get_financial_summary(
  p_start TIMESTAMPTZ DEFAULT NULL,
  p_end TIMESTAMPTZ DEFAULT NULL,
  p_station TEXT DEFAULT 'ALL',
  p_mode TEXT DEFAULT 'ALL'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
DECLARE
  v_station TEXT := COALESCE(NULLIF(upper(trim(p_station)), ''), 'ALL');
  v_mode TEXT := COALESCE(NULLIF(upper(trim(p_mode)), ''), 'ALL');
  v_result JSONB;
BEGIN
  WITH filtered_base AS (
    SELECT
      p.id,
      p.tab_id,
      p.receipt_number,
      COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text) AS receipt_group_key,
      p.amount,
      COALESCE(p.discount_amount, 0.00) AS discount_amount,
      upper(COALESCE(p.discount_type, '')) AS discount_type,
      COALESCE(p.service_charge, 0.00) AS service_charge,
      COALESCE(p.corkage_amount, 0.00) AS corkage_amount,
      COALESCE(p.tip_amount, 0.00) AS tip_amount,
      COALESCE(p.vatable_sales, 0.00) AS stored_vatable_sales,
      COALESCE(p.vat_amount, 0.00) AS stored_vat_amount,
      COALESCE(p.vat_exempt_sales, 0.00) AS stored_vat_exempt_sales,
      p.payment_method,
      COALESCE(p.operating_mode, t.operating_mode, 'CAFE') AS computed_operating_mode
    FROM public.payments p
    LEFT JOIN public.tabs t ON t.id = p.tab_id
    WHERE (p_start IS NULL OR p.created_at >= p_start)
      AND (p_end IS NULL OR p.created_at < p_end)
      AND (
        v_station = 'ALL'
        OR (v_station = 'CAFE_AREA' AND (t.order_channel = 'CAFE_AREA' OR (t.order_channel IS NULL AND p.drawer_target = 'main')))
        OR (v_station = 'BAR_AREA' AND (t.order_channel = 'BAR_AREA' OR (t.order_channel IS NULL AND p.drawer_target = 'bar')))
        OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
        OR (
          v_station = 'GRAB_FOOD'
          AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE')
        )
        OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
      )
      AND (
        v_mode = 'ALL'
        OR (v_mode = 'EVENT' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') = 'EVENT')
        OR (v_mode = 'CAFE' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') <> 'EVENT')
      )
  ),
  tender_agg AS (
    SELECT
      COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN amount ELSE 0 END), 0.00) AS tender_cash,
      COALESCE(SUM(CASE WHEN payment_method = 'CARD' THEN amount ELSE 0 END), 0.00) AS tender_card,
      COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' THEN amount ELSE 0 END), 0.00) AS tender_digital,
      COALESCE(SUM(CASE WHEN payment_method IN ('GRAB_PAY_IN_APP', 'FOODPANDA_IN_APP') THEN amount ELSE 0 END), 0.00) AS tender_delivery,
      COALESCE(SUM(CASE WHEN payment_method = 'COMP' THEN amount ELSE 0 END), 0.00) AS tender_comp,
      COALESCE(SUM(amount), 0.00) AS total_tender,
      COUNT(*) AS transaction_count,
      COUNT(DISTINCT COALESCE(tab_id::text, NULLIF(receipt_number, ''), id::text)) AS order_count,
      COUNT(DISTINCT COALESCE(tab_id::text, NULLIF(receipt_number, ''), id::text)) FILTER (WHERE computed_operating_mode <> 'EVENT') AS cafe_order_count,
      COUNT(DISTINCT COALESCE(tab_id::text, NULLIF(receipt_number, ''), id::text)) FILTER (WHERE computed_operating_mode = 'EVENT') AS event_order_count
    FROM filtered_base
  ),
  receipt_groups AS (
    SELECT
      receipt_group_key,
      SUM(amount) AS amount,
      SUM(discount_amount) AS discount_amount,
      COALESCE(MAX(NULLIF(discount_type, '')), '') AS discount_type,
      SUM(service_charge) AS service_charge,
      SUM(corkage_amount) AS corkage_amount,
      SUM(tip_amount) AS tip_amount,
      (SUM(amount) - SUM(service_charge)) AS net_amount,
      GREATEST(0.00, (SUM(amount) - SUM(service_charge)) - SUM(corkage_amount)) AS fnb_net,
      SUM(stored_vatable_sales) AS stored_vatable_sales,
      SUM(stored_vat_amount) AS stored_vat_amount,
      SUM(stored_vat_exempt_sales) AS stored_vat_exempt_sales,
      BOOL_AND(payment_method = 'COMP') AS is_comp,
      MAX(computed_operating_mode) AS computed_operating_mode
    FROM filtered_base
    GROUP BY receipt_group_key
  ),
  computed AS (
    SELECT
      rg.*,
      (rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0) AS has_stored_bir,
      CASE
        WHEN rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0
          THEN rg.stored_vat_exempt_sales
        WHEN rg.is_comp OR rg.fnb_net <= 0
          THEN 0.00
        WHEN rg.discount_type IN ('SENIOR_CITIZEN', 'PWD') AND rg.discount_amount > 0
          THEN LEAST(rg.fnb_net, ROUND(rg.discount_amount * 2.5, 2))
        ELSE 0.00
      END AS row_vat_exempt,
      CASE
        WHEN rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0
          THEN rg.stored_vatable_sales
        WHEN rg.is_comp OR rg.fnb_net <= 0
          THEN 0.00
        WHEN rg.discount_type IN ('SENIOR_CITIZEN', 'PWD') AND rg.discount_amount > 0
          THEN ROUND(GREATEST(0.00, rg.fnb_net - LEAST(rg.fnb_net, ROUND(rg.discount_amount * 2.5, 2))) / 1.12, 2)
        ELSE ROUND(rg.fnb_net / 1.12, 2)
      END AS row_vatable
    FROM receipt_groups rg
  ),
  with_vat AS (
    SELECT
      c.*,
      CASE
        WHEN c.has_stored_bir THEN c.stored_vat_amount
        WHEN c.is_comp OR c.fnb_net <= 0 THEN 0.00
        ELSE GREATEST(0.00, (c.fnb_net - c.row_vat_exempt) - c.row_vatable)
      END AS row_vat_amount
    FROM computed c
  ),
  receipt_agg AS (
    SELECT
      COALESCE(SUM(net_amount + discount_amount), 0.00) AS gross_sales,
      COALESCE(SUM(discount_amount), 0.00) AS discount_total,
      COALESCE(SUM(CASE WHEN discount_type IN ('SENIOR_CITIZEN', 'PWD') THEN discount_amount ELSE 0 END), 0.00) AS discount_senior_pwd,
      COALESCE(SUM(CASE WHEN discount_type IN ('CUSTOM', 'PROMO') THEN discount_amount ELSE 0 END), 0.00) AS discount_promo_custom,
      COALESCE(SUM(CASE WHEN discount_type = 'COMP' OR is_comp THEN discount_amount ELSE 0 END), 0.00) AS discount_comp,
      COALESCE(SUM(CASE WHEN discount_type NOT IN ('SENIOR_CITIZEN', 'PWD', 'CUSTOM', 'PROMO', 'COMP') AND NOT is_comp THEN discount_amount ELSE 0 END), 0.00) AS discount_other,
      COALESCE(SUM(net_amount), 0.00) AS net_sales,
      COALESCE(SUM(fnb_net), 0.00) AS fnb_net_sales,
      COALESCE(SUM(corkage_amount), 0.00) AS corkage_total,
      COALESCE(SUM(tip_amount), 0.00) AS tip_total,
      COALESCE(SUM(stored_vatable_sales), 0.00) AS vatable_sales,
      COALESCE(SUM(stored_vat_amount), 0.00) AS vat_amount,
      COALESCE(SUM(stored_vat_exempt_sales), 0.00) AS vat_exempt_sales,
      COALESCE(SUM(row_vatable), 0.00) AS estimated_vatable_sales,
      COALESCE(SUM(row_vat_amount), 0.00) AS estimated_vat_amount,
      COALESCE(SUM(row_vat_exempt), 0.00) AS estimated_vat_exempt_sales,
      COALESCE(SUM(row_vatable + row_vat_exempt), 0.00) AS net_sales_ex_vat,
      COALESCE(BOOL_OR(NOT has_stored_bir AND NOT is_comp AND fnb_net > 0), true) AS is_vat_estimated,
      COALESCE(SUM(service_charge), 0.00) AS service_charge,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN 0 ELSE service_charge END), 0.00) AS cafe_service_charge,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN service_charge ELSE 0 END), 0.00) AS event_service_charge,
      COUNT(*) FILTER (WHERE service_charge > 0) AS sc_applied_order_count,
      COUNT(*) FILTER (WHERE service_charge = 0 AND NOT is_comp) AS sc_waived_order_count,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN 0 ELSE net_amount END), 0.00) AS cafe_net_sales,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN net_amount ELSE 0 END), 0.00) AS event_net_sales
    FROM with_vat
  )
  SELECT jsonb_build_object(
    'gross_sales', ra.gross_sales,
    'discount_total', ra.discount_total,
    'discount_senior_pwd', ra.discount_senior_pwd,
    'discount_promo_custom', ra.discount_promo_custom,
    'discount_comp', ra.discount_comp,
    'discount_other', ra.discount_other,
    'net_sales', ra.net_sales,
    'fnb_net_sales', ra.fnb_net_sales,
    'corkage_total', ra.corkage_total,
    'tip_total', ra.tip_total,
    'vatable_sales', ra.vatable_sales,
    'vat_amount', ra.vat_amount,
    'vat_exempt_sales', ra.vat_exempt_sales,
    'estimated_vatable_sales', ra.estimated_vatable_sales,
    'estimated_vat_amount', ra.estimated_vat_amount,
    'estimated_vat_exempt_sales', ra.estimated_vat_exempt_sales,
    'net_sales_ex_vat', ra.net_sales_ex_vat,
    'is_vat_estimated', ra.is_vat_estimated,
    'service_charge', ra.service_charge,
    'cafe_service_charge', ra.cafe_service_charge,
    'event_service_charge', ra.event_service_charge,
    'sc_applied_order_count', ra.sc_applied_order_count,
    'sc_waived_order_count', ra.sc_waived_order_count,
    'tender_cash', ta.tender_cash,
    'tender_card', ta.tender_card,
    'tender_digital', ta.tender_digital,
    'tender_delivery', ta.tender_delivery,
    'tender_comp', ta.tender_comp,
    'total_tender', ta.total_tender,
    'transaction_count', ta.transaction_count,
    'order_count', ta.order_count,
    'cafe_net_sales', ra.cafe_net_sales,
    'event_net_sales', ra.event_net_sales,
    'cafe_order_count', ta.cafe_order_count,
    'event_order_count', ta.event_order_count
  )
  INTO v_result
  FROM receipt_agg ra
  CROSS JOIN tender_agg ta;

  RETURN v_result;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_financial_summary(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO authenticated, anon;
