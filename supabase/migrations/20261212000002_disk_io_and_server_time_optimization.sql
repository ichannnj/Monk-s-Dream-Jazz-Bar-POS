-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Disk IO, Index, and Server Time Optimization
-- Migration: 20261212000002_disk_io_and_server_time_optimization.sql
-- ==============================================================================
-- 1. public.get_server_time(): Lightweight STABLE RPC returning authoritative
--    PostgreSQL now() for smooth monotonic client clock anchoring.
-- 2. Hot-path indexes on print_jobs (partial PENDING), payments (created_at),
--    and tabs (status, order_type) to eliminate sequential scans under polling.
-- 3. Scope get_financial_summary() CTEs (tab_itemized_corkage & tab_door_charge)
--    to matched_tabs from filtered_base so date-bounded queries never scan all
--    historical orders/order_items.
-- 4. Throttle station_credentials.last_used_at writes in validate_station_credential()
--    to at most once every 5 minutes to reduce WAL churn.
-- ==============================================================================

-- 1. Authoritative Server Time RPC
CREATE OR REPLACE FUNCTION public.get_server_time()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
AS $$
  SELECT now();
$$;

GRANT EXECUTE ON FUNCTION public.get_server_time() TO anon, authenticated, service_role; -- lint-allow-anon: read-only SELECT now() clock sync

-- 2. Hot-Path Indexes
CREATE INDEX IF NOT EXISTS idx_print_jobs_pending_created
  ON public.print_jobs (created_at ASC)
  WHERE status = 'PENDING';

CREATE INDEX IF NOT EXISTS idx_payments_created_at
  ON public.payments (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_tabs_status_order_type
  ON public.tabs (status, order_type);

-- 3. Scoped get_financial_summary (preserves exact reconciliation math)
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

-- 4. Throttle station_credentials.last_used_at writes to once per 5 minutes
CREATE OR REPLACE FUNCTION public.validate_station_credential(
  p_station_id uuid,
  p_station_token text,
  p_station_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_row public.station_credentials%ROWTYPE;
BEGIN
  IF p_station_id IS NULL OR coalesce(trim(p_station_token), '') = '' THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  SELECT *
  INTO v_row
  FROM public.station_credentials
  WHERE id = p_station_id
    AND station_type = p_station_type
    AND is_active = true
    AND revoked_at IS NULL
    AND token_hash = extensions.crypt(p_station_token, token_hash)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  IF v_row.last_used_at IS NULL OR v_row.last_used_at < now() - interval '5 minutes' THEN
    UPDATE public.station_credentials
    SET last_used_at = now(),
        updated_at = now()
    WHERE id = v_row.id;
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'station_id', v_row.id,
    'auth_user_id', v_row.auth_user_id,
    'station_type', v_row.station_type,
    'station_name', v_row.device_name
  );
END;
$$;
