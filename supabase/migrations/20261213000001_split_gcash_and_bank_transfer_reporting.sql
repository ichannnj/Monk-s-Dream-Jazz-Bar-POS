-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Separate GCash & Bank Transfer (QR) Reporting
-- Migration: 20261213000001_split_gcash_and_bank_transfer_reporting.sql
--
-- Preserves all historical `payments` rows untouched. Adds `tender_gcash`,
-- `tender_bank_transfer`, and `tender_digital_other` to `get_financial_summary`
-- and `get_current_x_reading` (and automatically into Y/Z reading metadata).
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.classify_digital_channel(p_channel TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  v_raw TEXT := lower(btrim(COALESCE(p_channel, '')));
BEGIN
  IF v_raw = '' THEN
    RETURN 'other';
  END IF;

  IF v_raw LIKE '%/%' AND v_raw LIKE '%gcash%' THEN
    RETURN 'other';
  END IF;

  IF v_raw LIKE '%gcash%' AND v_raw NOT LIKE '%bank%' AND v_raw NOT LIKE '%maya%' THEN
    RETURN 'gcash';
  END IF;

  IF v_raw LIKE '%bank%'
     OR v_raw LIKE '%transfer%'
     OR v_raw LIKE '%qrph%'
     OR v_raw LIKE '%bpi%'
     OR v_raw LIKE '%bdo%'
     OR v_raw LIKE '%unionbank%'
     OR v_raw LIKE '%instapay%'
     OR v_raw LIKE '%pesonet%'
     OR v_raw LIKE '%metrobank%'
     OR v_raw LIKE '%rcbc%'
     OR v_raw LIKE '%landbank%'
     OR v_raw LIKE '%chinabank%'
     OR v_raw LIKE '%pnb%'
     OR v_raw LIKE '%security bank%' THEN
    RETURN 'bank_transfer';
  END IF;

  RETURN 'other';
END;
$$;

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
  v_ledger JSONB;
  v_result JSONB;
BEGIN
  v_ledger := public.get_door_charge_ledger(p_start, p_end, v_station, v_mode);

  WITH filtered_base AS (
    SELECT
      p.id,
      p.tab_id,
      p.group_tab_ids,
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
      p.payment_channel,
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
  matched_tabs AS (
    SELECT DISTINCT tab_id
    FROM filtered_base
    WHERE tab_id IS NOT NULL
  ),
  tab_itemized_corkage AS (
    SELECT
      o.tab_id,
      COALESCE(SUM(oi.unit_price * oi.quantity), 0.00) AS itemized_corkage
    FROM public.orders o
    JOIN matched_tabs mt ON mt.tab_id = o.tab_id
    JOIN public.order_items oi ON oi.order_id = o.id
    JOIN public.products prod ON prod.id = oi.product_id
    WHERE oi.status != 'CANCELLED'
      AND (
        prod.id = 'c0000001-0000-0000-0000-000000000001'::uuid
        OR (COALESCE(prod.is_open_price, false) = true AND prod.name ILIKE '%corkage%')
      )
    GROUP BY o.tab_id
  ),
  tab_door_charge AS (
    SELECT
      o.tab_id,
      COALESCE(SUM(oi.quantity), 0)::INT AS dc_tickets,
      COALESCE(SUM(oi.unit_price * oi.quantity), 0.00)::NUMERIC(10, 2) AS dc_gross,
      COALESCE(SUM(s.artist_share), 0.00)::NUMERIC(10, 2) AS dc_band_share,
      COALESCE(SUM(s.venue_share), 0.00)::NUMERIC(10, 2) AS dc_venue_share
    FROM public.orders o
    JOIN matched_tabs mt ON mt.tab_id = o.tab_id
    JOIN public.tabs t ON t.id = o.tab_id
    JOIN public.order_items oi ON oi.order_id = o.id
    JOIN public.products prod ON prod.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = prod.category_id
    LEFT JOIN public.venue_events ve ON ve.id = COALESCE(
      oi.event_id,
      (
        SELECT ve2.id
        FROM public.venue_events ve2
        WHERE ve2.status <> 'cancelled'
          AND ve2.event_date = ((t.created_at AT TIME ZONE 'Asia/Manila') - interval '6 hours')::DATE
        ORDER BY ve2.has_door_charge DESC, ve2.start_time ASC
        LIMIT 1
      )
    )
    CROSS JOIN LATERAL public.resolve_door_charge_split(
      (oi.unit_price * oi.quantity), oi.quantity, ve.split_type, ve.artist_split_value
    ) s
    WHERE oi.status != 'CANCELLED'
      AND o.status != 'CANCELLED'
      AND (c.slug = 'door_charge' OR prod.id = 'd1000001-0000-0000-0000-000000000001'::UUID)
    GROUP BY o.tab_id
  ),
  tender_agg AS (
    SELECT
      COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN amount ELSE 0 END), 0.00) AS tender_cash,
      COALESCE(SUM(CASE WHEN payment_method = 'CARD' THEN amount ELSE 0 END), 0.00) AS tender_card,
      COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' THEN amount ELSE 0 END), 0.00) AS tender_digital,
      COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' AND public.classify_digital_channel(payment_channel) = 'gcash' THEN amount ELSE 0 END), 0.00) AS tender_gcash,
      COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' AND public.classify_digital_channel(payment_channel) = 'bank_transfer' THEN amount ELSE 0 END), 0.00) AS tender_bank_transfer,
      COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' AND public.classify_digital_channel(payment_channel) = 'other' THEN amount ELSE 0 END), 0.00) AS tender_digital_other,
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
      fb.receipt_group_key,
      SUM(fb.amount) AS amount,
      SUM(fb.discount_amount) AS discount_amount,
      COALESCE(MAX(NULLIF(fb.discount_type, '')), '') AS discount_type,
      SUM(fb.service_charge) AS service_charge,
      SUM(fb.corkage_amount) AS legacy_corkage_amount,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(tic.itemized_corkage), 0.00)
      END AS itemized_corkage_amount,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0
        ELSE COALESCE(MAX(tdc.dc_tickets), 0)
      END AS dc_tickets,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(tdc.dc_gross), 0.00)
      END AS dc_gross,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(tdc.dc_band_share), 0.00)
      END AS dc_band_share,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(tdc.dc_venue_share), 0.00)
      END AS dc_venue_share,
      SUM(fb.tip_amount) AS tip_amount,
      (SUM(fb.amount) - SUM(fb.service_charge)) AS net_amount,
      GREATEST(
        0.00,
        (SUM(fb.amount) - SUM(fb.service_charge))
        - SUM(fb.corkage_amount)
        - (CASE WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00 ELSE COALESCE(MAX(tdc.dc_gross), 0.00) END)
      ) AS fnb_and_item_corkage_net,
      SUM(fb.stored_vatable_sales) AS stored_vatable_sales,
      SUM(fb.stored_vat_amount) AS stored_vat_amount,
      SUM(fb.stored_vat_exempt_sales) AS stored_vat_exempt_sales,
      BOOL_AND(fb.payment_method = 'COMP') AS is_comp,
      MAX(fb.computed_operating_mode) AS computed_operating_mode
    FROM filtered_base fb
    LEFT JOIN tab_itemized_corkage tic ON tic.tab_id = fb.tab_id
    LEFT JOIN tab_door_charge tdc ON tdc.tab_id = fb.tab_id
    GROUP BY fb.receipt_group_key
  ),
  computed AS (
    SELECT
      rg.*,
      GREATEST(0.00, rg.net_amount - rg.dc_gross) AS fnb_gross_net_amount,
      (rg.legacy_corkage_amount + rg.itemized_corkage_amount) AS total_corkage_amount,
      (rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0) AS has_stored_bir,
      CASE
        WHEN rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0
          THEN GREATEST(0.00, rg.stored_vat_exempt_sales - rg.dc_gross)
        WHEN rg.is_comp OR rg.fnb_and_item_corkage_net <= 0
          THEN 0.00
        WHEN rg.discount_type IN ('SENIOR_CITIZEN', 'PWD') AND rg.discount_amount > 0
          THEN LEAST(rg.fnb_and_item_corkage_net, ROUND(rg.discount_amount * 2.5, 2))
        ELSE 0.00
      END AS row_vat_exempt,
      CASE
        WHEN rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0
          THEN rg.stored_vatable_sales
        WHEN rg.is_comp OR rg.fnb_and_item_corkage_net <= 0
          THEN 0.00
        WHEN rg.discount_type IN ('SENIOR_CITIZEN', 'PWD') AND rg.discount_amount > 0
          THEN ROUND(GREATEST(0.00, rg.fnb_and_item_corkage_net - LEAST(rg.fnb_and_item_corkage_net, ROUND(rg.discount_amount * 2.5, 2))) / 1.12, 2)
        ELSE ROUND(rg.fnb_and_item_corkage_net / 1.12, 2)
      END AS row_vatable
    FROM receipt_groups rg
  ),
  with_vat AS (
    SELECT
      c.*,
      CASE
        WHEN c.has_stored_bir THEN c.stored_vat_amount
        WHEN c.is_comp OR c.fnb_and_item_corkage_net <= 0 THEN 0.00
        ELSE GREATEST(0.00, (c.fnb_and_item_corkage_net - c.row_vat_exempt) - c.row_vatable)
      END AS row_vat_amount,
      CASE
        WHEN c.has_stored_bir AND c.stored_vat_exempt_sales < c.dc_gross
          THEN GREATEST(0.00, (c.row_vatable + c.row_vat_exempt) - (c.dc_gross - c.stored_vat_exempt_sales))
        ELSE (c.row_vatable + c.row_vat_exempt)
      END AS row_net_ex_vat
    FROM computed c
  ),
  receipt_agg AS (
    SELECT
      COALESCE(SUM(fnb_gross_net_amount + discount_amount), 0.00) AS gross_sales,
      COALESCE(SUM(discount_amount), 0.00) AS discount_total,
      COALESCE(SUM(CASE WHEN discount_type IN ('SENIOR_CITIZEN', 'PWD') THEN discount_amount ELSE 0 END), 0.00) AS discount_senior_pwd,
      COALESCE(SUM(CASE WHEN discount_type IN ('CUSTOM', 'PROMO') THEN discount_amount ELSE 0 END), 0.00) AS discount_promo_custom,
      COALESCE(SUM(CASE WHEN discount_type = 'COMP' OR is_comp THEN discount_amount ELSE 0 END), 0.00) AS discount_comp,
      COALESCE(SUM(CASE WHEN discount_type NOT IN ('SENIOR_CITIZEN', 'PWD', 'CUSTOM', 'PROMO', 'COMP') AND NOT is_comp THEN discount_amount ELSE 0 END), 0.00) AS discount_other,
      COALESCE(SUM(fnb_gross_net_amount), 0.00) AS net_sales,
      COALESCE(SUM(GREATEST(0.00, fnb_gross_net_amount - total_corkage_amount)), 0.00) AS fnb_net_sales,
      COALESCE(SUM(total_corkage_amount), 0.00) AS corkage_total,
      COALESCE(SUM(legacy_corkage_amount), 0.00) AS legacy_corkage_total,
      COALESCE(SUM(itemized_corkage_amount), 0.00) AS itemized_corkage_total,
      COALESCE(SUM(tip_amount), 0.00) AS tip_total,
      COALESCE(SUM(stored_vatable_sales), 0.00) AS vatable_sales,
      COALESCE(SUM(stored_vat_amount), 0.00) AS vat_amount,
      COALESCE(SUM(stored_vat_exempt_sales), 0.00) AS vat_exempt_sales,
      COALESCE(SUM(row_vatable), 0.00) AS estimated_vatable_sales,
      COALESCE(SUM(row_vat_amount), 0.00) AS estimated_vat_amount,
      COALESCE(SUM(row_vat_exempt), 0.00) AS estimated_vat_exempt_sales,
      COALESCE(SUM(row_net_ex_vat), 0.00) AS net_sales_ex_vat,
      COALESCE(BOOL_OR(NOT has_stored_bir AND NOT is_comp AND fnb_and_item_corkage_net > 0), true) AS is_vat_estimated,
      COALESCE(SUM(service_charge), 0.00) AS service_charge,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN 0 ELSE service_charge END), 0.00) AS cafe_service_charge,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN service_charge ELSE 0 END), 0.00) AS event_service_charge,
      COUNT(*) FILTER (WHERE service_charge > 0) AS sc_applied_order_count,
      COUNT(*) FILTER (WHERE service_charge = 0 AND NOT is_comp) AS sc_waived_order_count,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN 0 ELSE fnb_gross_net_amount END), 0.00) AS cafe_net_sales,
      COALESCE(SUM(CASE WHEN computed_operating_mode = 'EVENT' THEN fnb_gross_net_amount ELSE 0 END), 0.00) AS event_net_sales,
      COALESCE(SUM(dc_gross), 0.00) AS door_charge_gross,
      COALESCE(SUM(dc_band_share), 0.00) AS door_charge_band_share,
      COALESCE(SUM(dc_venue_share), 0.00) AS door_charge_venue_share,
      COALESCE(SUM(dc_tickets), 0) AS door_charge_tickets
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
    'legacy_corkage_total', ra.legacy_corkage_total,
    'itemized_corkage_total', ra.itemized_corkage_total,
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
    'cafe_net_sales', ra.cafe_net_sales,
    'event_net_sales', ra.event_net_sales,
    'tender_cash', ta.tender_cash,
    'tender_card', ta.tender_card,
    'tender_digital', ta.tender_digital,
    'tender_gcash', ta.tender_gcash,
    'tender_bank_transfer', ta.tender_bank_transfer,
    'tender_digital_other', ta.tender_digital_other,
    'tender_delivery', ta.tender_delivery,
    'tender_comp', ta.tender_comp,
    'total_tender', ta.total_tender,
    'transaction_count', ta.transaction_count,
    'order_count', ta.order_count,
    'cafe_order_count', ta.cafe_order_count,
    'event_order_count', ta.event_order_count,
    'door_charge_gross', ra.door_charge_gross,
    'door_charge_band_share', ra.door_charge_band_share,
    'door_charge_venue_share', ra.door_charge_venue_share,
    'door_charge_tickets', ra.door_charge_tickets,
    'door_charge_band_paid', COALESCE((v_ledger->>'band_paid_amount')::NUMERIC, 0.00),
    'door_charge_band_unsettled', COALESCE((v_ledger->>'band_unsettled_amount')::NUMERIC, 0.00),
    'pending_door_charge_gross', COALESCE((v_ledger->>'pending_gross')::NUMERIC, 0.00),
    'pending_door_charge_band_share', COALESCE((v_ledger->>'pending_band_share')::NUMERIC, 0.00),
    'pending_door_charge_venue_share', COALESCE((v_ledger->>'pending_venue_share')::NUMERIC, 0.00),
    'pending_door_charge_tickets', COALESCE((v_ledger->>'pending_tickets')::INT, 0)
  )
  INTO v_result
  FROM receipt_agg ra
  CROSS JOIN tender_agg ta;

  RETURN v_result;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_current_x_reading(
  p_drawer TEXT DEFAULT 'consolidated',
  p_scope TEXT DEFAULT 'day'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_opened_at TIMESTAMPTZ;
  v_last_z_time TIMESTAMPTZ;
  v_last_y_time TIMESTAMPTZ;
  v_reading_cutoff TIMESTAMPTZ;
  v_is_strict_after BOOLEAN := false;
  v_business_day_start TIMESTAMPTZ;
  v_gross_sales NUMERIC(10, 2) := 0.00;
  v_discounts NUMERIC(10, 2) := 0.00;
  v_discount_senior_pwd NUMERIC(10, 2) := 0.00;
  v_discount_promo_custom NUMERIC(10, 2) := 0.00;
  v_discount_comp NUMERIC(10, 2) := 0.00;
  v_discount_other NUMERIC(10, 2) := 0.00;
  v_legacy_corkage NUMERIC(10, 2) := 0.00;
  v_itemized_corkage NUMERIC(10, 2) := 0.00;
  v_corkage_total NUMERIC(10, 2) := 0.00;
  v_tip_total NUMERIC(10, 2) := 0.00;
  v_net_sales NUMERIC(10, 2) := 0.00;
  v_vatable_sales NUMERIC(10, 2) := 0.00;
  v_vat_amount NUMERIC(10, 2) := 0.00;
  v_vat_exempt_sales NUMERIC(10, 2) := 0.00;
  v_service_charge NUMERIC(10, 2) := 0.00;
  v_tender_cash NUMERIC(10, 2) := 0.00;
  v_tender_card NUMERIC(10, 2) := 0.00;
  v_tender_digital NUMERIC(10, 2) := 0.00;
  v_tender_gcash NUMERIC(10, 2) := 0.00;
  v_tender_bank_transfer NUMERIC(10, 2) := 0.00;
  v_tender_digital_other NUMERIC(10, 2) := 0.00;
  v_tender_delivery NUMERIC(10, 2) := 0.00;
  v_total_tender NUMERIC(10, 2) := 0.00;
  v_tx_count INT := 0;
  v_first_pid UUID := NULL;
  v_last_pid UUID := NULL;
  v_first_rno TEXT := NULL;
  v_last_rno TEXT := NULL;
  v_main_float NUMERIC(10, 2) := 0.00;
  v_bar_float NUMERIC(10, 2) := 0.00;
  v_cons_float NUMERIC(10, 2) := 0.00;
  v_opening_float NUMERIC(10, 2) := 0.00;
  v_cash_in NUMERIC(10, 2) := 0.00;
  v_cash_out NUMERIC(10, 2) := 0.00;
  v_safe_drops NUMERIC(10, 2) := 0.00;
  v_expected_cash NUMERIC(10, 2) := 0.00;
  v_event_sales NUMERIC(10, 2) := 0.00;
  v_cafe_sales NUMERIC(10, 2) := 0.00;
  v_event_tx_count INT := 0;
  v_cafe_tx_count INT := 0;
  v_dc_gross NUMERIC(10, 2) := 0.00;
  v_dc_band_share NUMERIC(10, 2) := 0.00;
  v_dc_venue_share NUMERIC(10, 2) := 0.00;
  v_dc_tickets INT := 0;
  v_cafe_dc_gross NUMERIC(10, 2) := 0.00;
  v_event_dc_gross NUMERIC(10, 2) := 0.00;
  v_void_count INT := 0;
  v_void_amount NUMERIC(10, 2) := 0.00;
  v_department_breakdown JSONB := '[]'::jsonb;
  v_cash_movements JSONB := '[]'::jsonb;
BEGIN
  v_business_day_start := date_trunc('day', (now() AT TIME ZONE 'Asia/Manila') - interval '6 hours') + interval '6 hours';
  v_business_day_start := v_business_day_start AT TIME ZONE 'Asia/Manila';

  SELECT MAX(closed_at) INTO v_last_z_time
  FROM public.pos_z_readings
  WHERE drawer_target = p_drawer
     OR (p_drawer <> 'consolidated' AND drawer_target = 'consolidated');

  IF p_scope = 'shift' THEN
    SELECT MAX(closed_at) INTO v_last_y_time
    FROM public.pos_y_readings
    WHERE drawer_target = p_drawer
       OR (p_drawer <> 'consolidated' AND drawer_target = 'consolidated');

    v_reading_cutoff := GREATEST(
      COALESCE(v_last_z_time, '-infinity'::timestamptz),
      COALESCE(v_last_y_time, '-infinity'::timestamptz)
    );
  ELSE
    v_reading_cutoff := COALESCE(v_last_z_time, '-infinity'::timestamptz);
  END IF;

  IF v_reading_cutoff > v_business_day_start THEN
    v_opened_at := v_reading_cutoff;
    v_is_strict_after := true;
  ELSE
    v_opened_at := v_business_day_start;
    v_is_strict_after := false;
  END IF;

  SELECT
    COALESCE(SUM((amount - service_charge) + discount_amount), 0.00),
    COALESCE(SUM(discount_amount), 0.00),
    COALESCE(SUM(CASE WHEN discount_type IN ('SENIOR_CITIZEN', 'PWD') THEN discount_amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN discount_type IN ('CUSTOM', 'PROMO') THEN discount_amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN discount_type = 'COMP' OR payment_method = 'COMP' THEN discount_amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN COALESCE(discount_type, '') NOT IN ('SENIOR_CITIZEN', 'PWD', 'CUSTOM', 'PROMO', 'COMP') AND payment_method <> 'COMP' THEN discount_amount ELSE 0 END), 0.00),
    COALESCE(SUM(corkage_amount), 0.00),
    COALESCE(SUM(tip_amount), 0.00),
    COALESCE(SUM(amount - service_charge), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'CARD' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' AND public.classify_digital_channel(payment_channel) = 'gcash' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' AND public.classify_digital_channel(payment_channel) = 'bank_transfer' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' AND public.classify_digital_channel(payment_channel) = 'other' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method IN ('GRAB_PAY_IN_APP', 'FOODPANDA_IN_APP') THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(service_charge), 0.00),
    COALESCE(SUM(vatable_sales), 0.00),
    COALESCE(SUM(vat_amount), 0.00),
    COALESCE(SUM(vat_exempt_sales), 0.00),
    COUNT(DISTINCT COALESCE(tab_id::text, id::text)),
    (ARRAY_AGG(id ORDER BY created_at ASC, id ASC))[1],
    (ARRAY_AGG(id ORDER BY created_at DESC, id DESC))[1],
    (ARRAY_AGG(receipt_number ORDER BY created_at ASC, id ASC))[1],
    (ARRAY_AGG(receipt_number ORDER BY created_at DESC, id DESC))[1],
    COALESCE(SUM(CASE WHEN operating_mode = 'EVENT' THEN (amount - service_charge) ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN operating_mode != 'EVENT' OR operating_mode IS NULL THEN (amount - service_charge) ELSE 0 END), 0.00),
    COUNT(DISTINCT COALESCE(tab_id::text, id::text)) FILTER (WHERE operating_mode = 'EVENT'),
    COUNT(DISTINCT COALESCE(tab_id::text, id::text)) FILTER (WHERE operating_mode != 'EVENT' OR operating_mode IS NULL)
  INTO
    v_gross_sales,
    v_discounts,
    v_discount_senior_pwd,
    v_discount_promo_custom,
    v_discount_comp,
    v_discount_other,
    v_legacy_corkage,
    v_tip_total,
    v_net_sales,
    v_tender_cash,
    v_tender_card,
    v_tender_digital,
    v_tender_gcash,
    v_tender_bank_transfer,
    v_tender_digital_other,
    v_tender_delivery,
    v_service_charge,
    v_vatable_sales,
    v_vat_amount,
    v_vat_exempt_sales,
    v_tx_count,
    v_first_pid,
    v_last_pid,
    v_first_rno,
    v_last_rno,
    v_event_sales,
    v_cafe_sales,
    v_event_tx_count,
    v_cafe_tx_count
  FROM public.payments
  WHERE (CASE WHEN v_is_strict_after THEN created_at > v_opened_at ELSE created_at >= v_opened_at END)
    AND (p_drawer = 'consolidated' OR drawer_target = p_drawer);

  -- Compute itemized corkage on non-COMP tabs in the reading window
  WITH window_tabs AS (
    SELECT DISTINCT p.tab_id
    FROM public.payments p
    WHERE (CASE WHEN v_is_strict_after THEN p.created_at > v_opened_at ELSE p.created_at >= v_opened_at END)
      AND (p_drawer = 'consolidated' OR p.drawer_target = p_drawer)
      AND p.payment_method <> 'COMP'
      AND p.tab_id IS NOT NULL
  )
  SELECT COALESCE(SUM(oi.unit_price * oi.quantity), 0.00)
  INTO v_itemized_corkage
  FROM window_tabs wt
  JOIN public.orders o ON o.tab_id = wt.tab_id AND o.status != 'CANCELLED'
  JOIN public.order_items oi ON oi.order_id = o.id AND oi.status != 'CANCELLED'
  JOIN public.products prod ON prod.id = oi.product_id
  WHERE prod.id = 'c0000001-0000-0000-0000-000000000001'::uuid
     OR (COALESCE(prod.is_open_price, false) = true AND prod.name ILIKE '%corkage%');

  v_corkage_total := v_legacy_corkage + v_itemized_corkage;

  -- Compute Door Charge Gross / Band / Venue Split for the exact same reading window
  WITH window_tabs AS (
    SELECT DISTINCT
      p.tab_id,
      COALESCE(p.operating_mode, t.operating_mode, 'CAFE') AS op_mode
    FROM public.payments p
    LEFT JOIN public.tabs t ON t.id = p.tab_id
    WHERE (CASE WHEN v_is_strict_after THEN p.created_at > v_opened_at ELSE p.created_at >= v_opened_at END)
      AND (p_drawer = 'consolidated' OR p.drawer_target = p_drawer)
      AND p.payment_method <> 'COMP'
      AND p.tab_id IS NOT NULL
  )
  SELECT
    COALESCE(SUM(oi.quantity), 0)::INT,
    COALESCE(SUM(oi.unit_price * oi.quantity), 0.00),
    COALESCE(SUM(s.artist_share), 0.00),
    COALESCE(SUM(s.venue_share), 0.00),
    COALESCE(SUM(CASE WHEN wt.op_mode = 'EVENT' THEN (oi.unit_price * oi.quantity) ELSE 0.00 END), 0.00),
    COALESCE(SUM(CASE WHEN wt.op_mode <> 'EVENT' THEN (oi.unit_price * oi.quantity) ELSE 0.00 END), 0.00)
  INTO
    v_dc_tickets,
    v_dc_gross,
    v_dc_band_share,
    v_dc_venue_share,
    v_event_dc_gross,
    v_cafe_dc_gross
  FROM window_tabs wt
  JOIN public.tabs t ON t.id = wt.tab_id
  JOIN public.orders o ON o.tab_id = t.id AND o.status != 'CANCELLED'
  JOIN public.order_items oi ON oi.order_id = o.id AND oi.status != 'CANCELLED'
  JOIN public.products prod ON prod.id = oi.product_id
  LEFT JOIN public.categories c ON c.id = prod.category_id
  LEFT JOIN public.venue_events ve ON ve.id = COALESCE(
    oi.event_id,
    (
      SELECT ve2.id
      FROM public.venue_events ve2
      WHERE ve2.status <> 'cancelled'
        AND ve2.event_date = ((t.created_at AT TIME ZONE 'Asia/Manila') - interval '6 hours')::DATE
      ORDER BY ve2.has_door_charge DESC, ve2.start_time ASC
      LIMIT 1
    )
  )
  CROSS JOIN LATERAL public.resolve_door_charge_split(
    (oi.unit_price * oi.quantity), oi.quantity, ve.split_type, ve.artist_split_value
  ) s
  WHERE (c.slug = 'door_charge' OR prod.id = 'd1000001-0000-0000-0000-000000000001'::UUID);

  v_gross_sales := GREATEST(0.00, v_gross_sales - v_dc_gross);
  v_net_sales := GREATEST(0.00, v_net_sales - v_dc_gross);
  v_event_sales := GREATEST(0.00, v_event_sales - v_event_dc_gross);
  v_cafe_sales := GREATEST(0.00, v_cafe_sales - v_cafe_dc_gross);
  v_vat_exempt_sales := GREATEST(0.00, v_vat_exempt_sales - v_dc_gross);

  v_total_tender := v_tender_cash + v_tender_card + v_tender_digital + v_tender_delivery;

  IF v_first_pid IS NOT NULL AND v_first_rno IS NULL THEN
    v_first_rno := 'MD-' || to_char(v_opened_at AT TIME ZONE 'Asia/Manila', 'YYYYMMDD') || '-' || upper(substring(v_first_pid::text from 1 for 4));
  END IF;
  IF v_last_pid IS NOT NULL AND v_last_rno IS NULL THEN
    v_last_rno := 'MD-' || to_char(now() AT TIME ZONE 'Asia/Manila', 'YYYYMMDD') || '-' || upper(substring(v_last_pid::text from 1 for 4));
  END IF;

  -- Compute voided/cancelled order_items in the window
  SELECT
    COALESCE(COUNT(*), 0)::INT,
    COALESCE(SUM(oi.unit_price * oi.quantity), 0.00)::NUMERIC(10, 2)
  INTO v_void_count, v_void_amount
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  LEFT JOIN public.tabs t ON t.id = o.tab_id
  WHERE oi.status = 'CANCELLED'
    AND (
      CASE
        WHEN v_is_strict_after THEN COALESCE(oi.state_changed_at, oi.updated_at, oi.created_at) > v_opened_at
        ELSE COALESCE(oi.state_changed_at, oi.updated_at, oi.created_at) >= v_opened_at
      END
    )
    AND (
      p_drawer = 'consolidated'
      OR (p_drawer = 'bar' AND (t.order_channel = 'BAR_AREA' OR oi.station_target::text = 'bar'))
      OR (p_drawer = 'main' AND COALESCE(t.order_channel, 'CAFE_AREA') <> 'BAR_AREA' AND COALESCE(oi.station_target::text, '') <> 'bar')
    );

  -- Compute department (category / station) sales breakdown for settled tabs in window
  WITH window_tabs AS (
    SELECT DISTINCT p.tab_id
    FROM public.payments p
    WHERE (CASE WHEN v_is_strict_after THEN p.created_at > v_opened_at ELSE p.created_at >= v_opened_at END)
      AND (p_drawer = 'consolidated' OR p.drawer_target = p_drawer)
      AND p.payment_method <> 'COMP'
      AND p.tab_id IS NOT NULL
  ),
  dept_rows AS (
    SELECT
      COALESCE(c.name, 'Uncategorized') AS category,
      COALESCE(oi.station_target::text, 'floor') AS station,
      COALESCE(SUM(oi.quantity), 0)::INT AS item_count,
      COALESCE(SUM(oi.unit_price * oi.quantity), 0.00)::NUMERIC(10, 2) AS gross_sales
    FROM window_tabs wt
    JOIN public.orders o ON o.tab_id = wt.tab_id AND o.status != 'CANCELLED'
    JOIN public.order_items oi ON oi.order_id = o.id AND oi.status != 'CANCELLED'
    LEFT JOIN public.products prod ON prod.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = prod.category_id
    GROUP BY COALESCE(c.name, 'Uncategorized'), COALESCE(oi.station_target::text, 'floor')
    ORDER BY gross_sales DESC, category ASC
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'category', category,
        'station', station,
        'item_count', item_count,
        'gross_sales', gross_sales
      )
    ),
    '[]'::jsonb
  )
  INTO v_department_breakdown
  FROM dept_rows;

  -- Cash drawer totals + chronological cash movement log
  SELECT
    COALESCE(SUM(CASE WHEN action_type = 'FLOAT' AND COALESCE(drawer_target, 'main') = 'main' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN action_type = 'FLOAT' AND drawer_target = 'bar' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN action_type = 'FLOAT' AND drawer_target = 'consolidated' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN action_type = 'CASH_IN' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN action_type = 'CASH_OUT' THEN abs(amount) ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN action_type = 'DROP' AND COALESCE(reason, '') NOT ILIKE '%Variance%' THEN abs(amount) ELSE 0 END), 0.00)
  INTO
    v_main_float,
    v_bar_float,
    v_cons_float,
    v_cash_in,
    v_cash_out,
    v_safe_drops
  FROM public.cash_drawer_transactions
  WHERE (CASE WHEN v_is_strict_after THEN created_at > v_opened_at ELSE created_at >= v_opened_at END)
    AND (p_drawer = 'consolidated' OR drawer_target = p_drawer);

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', cdt.id,
        'action_type', cdt.action_type::text,
        'amount', cdt.amount,
        'reason', COALESCE(cdt.reason, ''),
        'drawer_target', COALESCE(cdt.drawer_target, 'main'),
        'performed_by_name', COALESCE(u.display_name, u.username, 'Staff'),
        'created_at', cdt.created_at
      )
      ORDER BY cdt.created_at ASC, cdt.id ASC
    ),
    '[]'::jsonb
  )
  INTO v_cash_movements
  FROM public.cash_drawer_transactions cdt
  LEFT JOIN public.users u ON u.id = cdt.performed_by_id
  WHERE (CASE WHEN v_is_strict_after THEN cdt.created_at > v_opened_at ELSE cdt.created_at >= v_opened_at END)
    AND (p_drawer = 'consolidated' OR cdt.drawer_target = p_drawer);

  IF p_drawer = 'bar' THEN
    v_opening_float := CASE WHEN v_bar_float > 0 THEN v_bar_float ELSE 150.00 END;
  ELSIF p_drawer = 'consolidated' THEN
    v_opening_float := v_cons_float
      + (CASE WHEN v_main_float > 0 THEN v_main_float ELSE 200.00 END)
      + (CASE WHEN v_bar_float > 0 THEN v_bar_float ELSE 150.00 END);
  ELSE
    v_opening_float := CASE WHEN v_main_float > 0 THEN v_main_float ELSE 200.00 END;
  END IF;

  v_expected_cash := v_opening_float + v_tender_cash + v_cash_in - v_cash_out - v_safe_drops;

  RETURN jsonb_build_object(
    'reading_type', 'X_READING',
    'scope', p_scope,
    'drawer_target', p_drawer,
    'opened_at', v_opened_at,
    'generated_at', now(),
    'gross_sales', v_gross_sales,
    'discounts', v_discounts,
    'discount_total', v_discounts,
    'discount_senior_pwd', v_discount_senior_pwd,
    'discount_promo_custom', v_discount_promo_custom,
    'discount_comp', v_discount_comp,
    'discount_other', v_discount_other,
    'corkage_total', v_corkage_total,
    'tip_total', v_tip_total,
    'net_sales', v_net_sales,
    'vatable_sales', v_vatable_sales,
    'vat_amount', v_vat_amount,
    'vat_exempt_sales', v_vat_exempt_sales,
    'service_charge', v_service_charge,
    'tender_cash', v_tender_cash,
    'tender_card', v_tender_card,
    'tender_digital', v_tender_digital,
    'tender_gcash', v_tender_gcash,
    'tender_bank_transfer', v_tender_bank_transfer,
    'tender_digital_other', v_tender_digital_other,
    'tender_delivery', v_tender_delivery,
    'total_tender', v_total_tender,
    'transaction_count', v_tx_count,
    'opening_float', v_opening_float,
    'cash_in', v_cash_in,
    'cash_out', v_cash_out,
    'safe_drops', v_safe_drops,
    'expected_cash', v_expected_cash,
    'first_payment_id', v_first_pid,
    'last_payment_id', v_last_pid,
    'first_receipt_no', v_first_rno,
    'last_receipt_no', v_last_rno,
    'first_receipt_number', v_first_rno,
    'last_receipt_number', v_last_rno,
    'cafe_net_sales', v_cafe_sales,
    'event_net_sales', v_event_sales,
    'cafe_sales', v_cafe_sales,
    'event_sales', v_event_sales,
    'cafe_tx_count', v_cafe_tx_count,
    'event_tx_count', v_event_tx_count,
    'door_charge_gross', v_dc_gross,
    'door_charge_band_share', v_dc_band_share,
    'door_charge_venue_share', v_dc_venue_share,
    'door_charge_tickets', v_dc_tickets,
    'void_count', v_void_count,
    'void_amount', v_void_amount,
    'department_breakdown', v_department_breakdown,
    'cash_movements', v_cash_movements
  );
END;
$$;
