-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Accountant Reconciliation, Multi-Tab Door Charge
-- & Corkage Alignment, Single Store Till Float/Cutoff, Channel/Hourly SSOT RPC,
-- and Admin RBAC for Band Payout RPCs
-- Migration: 20261213000003_accountant_reconciliation_and_single_till.sql
-- ==============================================================================

-- 1. Upgrade public.get_door_charge_ledger (expand group_tab_ids properly)
CREATE OR REPLACE FUNCTION public.get_door_charge_ledger(
  p_start TIMESTAMPTZ DEFAULT NULL,
  p_end TIMESTAMPTZ DEFAULT NULL,
  p_station TEXT DEFAULT 'ALL',
  p_mode TEXT DEFAULT 'ALL'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
DECLARE
  v_station TEXT := COALESCE(NULLIF(upper(trim(p_station)), ''), 'ALL');
  v_mode TEXT := COALESCE(NULLIF(upper(trim(p_mode)), ''), 'ALL');
  v_result JSONB;
BEGIN
  WITH filtered_payments AS (
    SELECT
      p.id,
      p.tab_id,
      p.group_tab_ids,
      COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text) AS receipt_group_key,
      p.payment_method
    FROM public.payments p
    LEFT JOIN public.tabs t ON t.id = p.tab_id
    WHERE (p_start IS NULL OR p.created_at >= p_start)
      AND (p_end IS NULL OR p.created_at < p_end)
      AND (
        v_station = 'ALL'
        OR (v_station = 'CAFE_AREA' AND (t.order_channel = 'CAFE_AREA' OR (t.order_channel IS NULL AND p.drawer_target = 'main')))
        OR (v_station = 'BAR_AREA' AND (t.order_channel = 'BAR_AREA' OR (t.order_channel IS NULL AND p.drawer_target = 'bar')))
        OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
        OR (v_station = 'GRAB_FOOD' AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE'))
        OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
      )
      AND (
        v_mode = 'ALL'
        OR (v_mode = 'EVENT' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') = 'EVENT')
        OR (v_mode = 'CAFE' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') <> 'EVENT')
      )
  ),
  receipt_comp_flags AS (
    SELECT
      receipt_group_key,
      BOOL_AND(payment_method = 'COMP') AS is_comp
    FROM filtered_payments
    GROUP BY receipt_group_key
  ),
  paid_tab_ids AS (
    SELECT
      u.t_id AS tab_id,
      BOOL_AND(rcf.is_comp) AS is_comp
    FROM filtered_payments fp
    JOIN receipt_comp_flags rcf ON rcf.receipt_group_key = fp.receipt_group_key
    CROSS JOIN LATERAL unnest(
      ARRAY[fp.tab_id] || COALESCE(fp.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(t_id)
    WHERE u.t_id IS NOT NULL
    GROUP BY u.t_id
  ),
  paid_dc_items AS (
    SELECT
      COALESCE(
        oi.event_id,
        (
          SELECT ve.id
          FROM public.venue_events ve
          WHERE ve.status <> 'cancelled'
            AND ve.event_date = ((t.created_at AT TIME ZONE 'Asia/Manila') - interval '6 hours')::DATE
          ORDER BY ve.has_door_charge DESC, ve.start_time ASC
          LIMIT 1
        )
      ) AS resolved_event_id,
      oi.quantity,
      (oi.quantity * oi.unit_price) AS line_gross
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    JOIN public.tabs t ON t.id = o.tab_id
    JOIN paid_tab_ids pt ON pt.tab_id = t.id AND NOT pt.is_comp
    JOIN public.products prod ON prod.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = prod.category_id
    WHERE oi.status != 'CANCELLED'
      AND o.status != 'CANCELLED'
      AND (c.slug = 'door_charge' OR prod.id = 'd1000001-0000-0000-0000-000000000001'::UUID)
  ),
  pending_dc_items AS (
    SELECT
      COALESCE(
        oi.event_id,
        (
          SELECT ve.id
          FROM public.venue_events ve
          WHERE ve.status <> 'cancelled'
            AND ve.event_date = ((t.created_at AT TIME ZONE 'Asia/Manila') - interval '6 hours')::DATE
          ORDER BY ve.has_door_charge DESC, ve.start_time ASC
          LIMIT 1
        )
      ) AS resolved_event_id,
      oi.quantity,
      (oi.quantity * oi.unit_price) AS line_gross
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    JOIN public.tabs t ON t.id = o.tab_id
    JOIN public.products prod ON prod.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = prod.category_id
    WHERE oi.status != 'CANCELLED'
      AND o.status != 'CANCELLED'
      AND t.status = 'OPEN'
      AND NOT EXISTS (
        SELECT 1 FROM public.payments pay
        WHERE pay.tab_id = t.id
           OR t.id = ANY(COALESCE(pay.group_tab_ids, ARRAY[]::UUID[]))
      )
      AND (p_start IS NULL OR t.created_at >= p_start)
      AND (p_end IS NULL OR t.created_at < p_end)
      AND (
        v_station = 'ALL'
        OR (v_station = 'CAFE_AREA' AND t.order_channel = 'CAFE_AREA')
        OR (v_station = 'BAR_AREA' AND t.order_channel = 'BAR_AREA')
        OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
        OR (v_station = 'GRAB_FOOD' AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE'))
        OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
      )
      AND (
        v_mode = 'ALL'
        OR (v_mode = 'EVENT' AND COALESCE(t.operating_mode, 'CAFE') = 'EVENT')
        OR (v_mode = 'CAFE' AND COALESCE(t.operating_mode, 'CAFE') <> 'EVENT')
      )
      AND (c.slug = 'door_charge' OR prod.id = 'd1000001-0000-0000-0000-000000000001'::UUID)
  ),
  event_ids AS (
    SELECT resolved_event_id AS event_id FROM paid_dc_items
    UNION
    SELECT resolved_event_id AS event_id FROM pending_dc_items
  ),
  per_event AS (
    SELECT
      ve.id AS event_id,
      COALESCE(ve.title, 'Walk-in / Unlinked Door Charge') AS title,
      ve.performer_name,
      ve.event_date,
      ve.split_type,
      ve.artist_split_value,
      ve.venue_split_value,
      COALESCE(ve.artist_payout_status, 'unsettled') AS artist_payout_status,
      ve.artist_payout_method,
      ve.artist_payout_notes,
      ve.artist_payout_at,
      COALESCE((SELECT SUM(quantity) FROM paid_dc_items p WHERE p.resolved_event_id IS NOT DISTINCT FROM eid.event_id), 0)::INT AS paid_tickets,
      COALESCE((SELECT SUM(line_gross) FROM paid_dc_items p WHERE p.resolved_event_id IS NOT DISTINCT FROM eid.event_id), 0.00)::NUMERIC(10, 2) AS paid_gross,
      COALESCE((SELECT SUM(quantity) FROM pending_dc_items p WHERE p.resolved_event_id IS NOT DISTINCT FROM eid.event_id), 0)::INT AS pending_tickets,
      COALESCE((SELECT SUM(line_gross) FROM pending_dc_items p WHERE p.resolved_event_id IS NOT DISTINCT FROM eid.event_id), 0.00)::NUMERIC(10, 2) AS pending_gross
    FROM event_ids eid
    LEFT JOIN public.venue_events ve ON ve.id = eid.event_id
  ),
  per_event_split AS (
    SELECT
      pe.*,
      ps.artist_share AS paid_band_share,
      ps.venue_share AS paid_venue_share,
      pns.artist_share AS pending_band_share,
      pns.venue_share AS pending_venue_share
    FROM per_event pe
    CROSS JOIN LATERAL public.resolve_door_charge_split(pe.paid_gross, pe.paid_tickets, pe.split_type, pe.artist_split_value) ps
    CROSS JOIN LATERAL public.resolve_door_charge_split(pe.pending_gross, pe.pending_tickets, pe.split_type, pe.artist_split_value) pns
  )
  SELECT jsonb_build_object(
    'paid_tickets', COALESCE(SUM(paid_tickets), 0),
    'paid_gross', COALESCE(SUM(paid_gross), 0.00),
    'paid_band_share', COALESCE(SUM(paid_band_share), 0.00),
    'paid_venue_share', COALESCE(SUM(paid_venue_share), 0.00),
    'band_paid_amount', COALESCE(SUM(CASE WHEN artist_payout_status = 'paid' THEN paid_band_share ELSE 0.00 END), 0.00),
    'band_unsettled_amount', COALESCE(SUM(CASE WHEN artist_payout_status <> 'paid' THEN paid_band_share ELSE 0.00 END), 0.00),
    'pending_tickets', COALESCE(SUM(pending_tickets), 0),
    'pending_gross', COALESCE(SUM(pending_gross), 0.00),
    'pending_band_share', COALESCE(SUM(pending_band_share), 0.00),
    'pending_venue_share', COALESCE(SUM(pending_venue_share), 0.00),
    'events', COALESCE(
      jsonb_agg(
        jsonb_build_object(
          'event_id', event_id,
          'title', title,
          'performer_name', performer_name,
          'event_date', event_date,
          'split_type', split_type,
          'artist_split_value', artist_split_value,
          'venue_split_value', venue_split_value,
          'paid_tickets', paid_tickets,
          'paid_gross', paid_gross,
          'paid_band_share', paid_band_share,
          'paid_venue_share', paid_venue_share,
          'pending_tickets', pending_tickets,
          'pending_gross', pending_gross,
          'pending_band_share', pending_band_share,
          'pending_venue_share', pending_venue_share,
          'artist_payout_status', artist_payout_status,
          'artist_payout_method', artist_payout_method,
          'artist_payout_notes', artist_payout_notes,
          'artist_payout_at', artist_payout_at
        )
        ORDER BY event_date DESC NULLS LAST, paid_gross DESC
      ) FILTER (WHERE paid_gross > 0 OR pending_gross > 0),
      '[]'::jsonb
    )
  )
  INTO v_result
  FROM per_event_split;

  RETURN v_result;
END;
$$;

-- 2. Upgrade public.get_financial_summary (expand group_tab_ids for Corkage & Door Charge)
CREATE OR REPLACE FUNCTION public.get_financial_summary(
  p_start TIMESTAMPTZ DEFAULT NULL,
  p_end TIMESTAMPTZ DEFAULT NULL,
  p_station TEXT DEFAULT 'ALL',
  p_mode TEXT DEFAULT 'ALL'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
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
  receipt_group_tabs AS (
    SELECT DISTINCT
      fb.receipt_group_key,
      u.t_id AS tab_id
    FROM filtered_base fb
    CROSS JOIN LATERAL unnest(
      ARRAY[fb.tab_id] || COALESCE(fb.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(t_id)
    WHERE u.t_id IS NOT NULL
  ),
  matched_tabs AS (
    SELECT DISTINCT tab_id FROM receipt_group_tabs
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
      AND o.status != 'CANCELLED'
      AND (
        prod.id = 'c0000001-0000-0000-0000-000000000001'::uuid
        OR (COALESCE(prod.is_open_price, false) = true AND prod.name ILIKE '%corkage%')
      )
    GROUP BY o.tab_id
  ),
  group_itemized_corkage AS (
    SELECT
      rgt.receipt_group_key,
      COALESCE(SUM(tic.itemized_corkage), 0.00)::NUMERIC(10, 2) AS itemized_corkage
    FROM receipt_group_tabs rgt
    JOIN tab_itemized_corkage tic ON tic.tab_id = rgt.tab_id
    GROUP BY rgt.receipt_group_key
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
  group_door_charge AS (
    SELECT
      rgt.receipt_group_key,
      COALESCE(SUM(tdc.dc_tickets), 0)::INT AS dc_tickets,
      COALESCE(SUM(tdc.dc_gross), 0.00)::NUMERIC(10, 2) AS dc_gross,
      COALESCE(SUM(tdc.dc_band_share), 0.00)::NUMERIC(10, 2) AS dc_band_share,
      COALESCE(SUM(tdc.dc_venue_share), 0.00)::NUMERIC(10, 2) AS dc_venue_share
    FROM receipt_group_tabs rgt
    JOIN tab_door_charge tdc ON tdc.tab_id = rgt.tab_id
    GROUP BY rgt.receipt_group_key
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
        ELSE COALESCE(MAX(gic.itemized_corkage), 0.00)
      END AS itemized_corkage_amount,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0
        ELSE COALESCE(MAX(gdc.dc_tickets), 0)
      END AS dc_tickets,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(gdc.dc_gross), 0.00)
      END AS dc_gross,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(gdc.dc_band_share), 0.00)
      END AS dc_band_share,
      CASE
        WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00
        ELSE COALESCE(MAX(gdc.dc_venue_share), 0.00)
      END AS dc_venue_share,
      SUM(fb.tip_amount) AS tip_amount,
      (SUM(fb.amount) - SUM(fb.service_charge)) AS net_amount,
      GREATEST(
        0.00,
        (SUM(fb.amount) - SUM(fb.service_charge))
        - SUM(fb.corkage_amount)
        - (CASE WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00 ELSE COALESCE(MAX(gdc.dc_gross), 0.00) END)
      ) AS fnb_and_item_corkage_net,
      SUM(fb.stored_vatable_sales) AS stored_vatable_sales,
      SUM(fb.stored_vat_amount) AS stored_vat_amount,
      SUM(fb.stored_vat_exempt_sales) AS stored_vat_exempt_sales,
      BOOL_AND(fb.payment_method = 'COMP') AS is_comp,
      MAX(fb.computed_operating_mode) AS computed_operating_mode
    FROM filtered_base fb
    LEFT JOIN group_itemized_corkage gic ON gic.receipt_group_key = fb.receipt_group_key
    LEFT JOIN group_door_charge gdc ON gdc.receipt_group_key = fb.receipt_group_key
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
    'sc_waived_order_count', ra.sc_waived_order_count
  ) || jsonb_build_object(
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

-- 3. Upgrade public.get_current_x_reading
--    - Unify single Store Till opening_cash_float from venue_settings (no phantom +150 bar float)
--    - Align Z/Y reading cutoffs across 'main' and 'consolidated'
--    - Expand group_tab_ids for corkage, door charge, and department breakdown
--    - Exclude Door Charge from department_breakdown so Dept Gross aligns with F&B Gross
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
  v_default_float NUMERIC(10, 2) := 200.00;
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
  SELECT COALESCE(opening_cash_float, 200.00)
  INTO v_default_float
  FROM public.venue_settings
  LIMIT 1;
  v_default_float := COALESCE(v_default_float, 200.00);

  v_business_day_start := date_trunc('day', (now() AT TIME ZONE 'Asia/Manila') - interval '6 hours') + interval '6 hours';
  v_business_day_start := v_business_day_start AT TIME ZONE 'Asia/Manila';

  SELECT MAX(closed_at) INTO v_last_z_time
  FROM public.pos_z_readings
  WHERE drawer_target = p_drawer
     OR (p_drawer IN ('consolidated', 'main') AND drawer_target IN ('consolidated', 'main'))
     OR (p_drawer <> 'consolidated' AND drawer_target = 'consolidated');

  IF p_scope = 'shift' THEN
    SELECT MAX(closed_at) INTO v_last_y_time
    FROM public.pos_y_readings
    WHERE drawer_target = p_drawer
       OR (p_drawer IN ('consolidated', 'main') AND drawer_target IN ('consolidated', 'main'))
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
    AND (p_drawer IN ('consolidated', 'main') OR drawer_target = p_drawer);

  -- Compute itemized corkage on non-COMP tabs (including group_tab_ids) in the reading window
  WITH window_tabs AS (
    SELECT DISTINCT u.t_id AS tab_id
    FROM public.payments p
    CROSS JOIN LATERAL unnest(
      ARRAY[p.tab_id] || COALESCE(p.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(t_id)
    WHERE (CASE WHEN v_is_strict_after THEN p.created_at > v_opened_at ELSE p.created_at >= v_opened_at END)
      AND (p_drawer IN ('consolidated', 'main') OR p.drawer_target = p_drawer)
      AND p.payment_method <> 'COMP'
      AND u.t_id IS NOT NULL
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

  -- Compute Door Charge Gross / Band / Venue Split (including group_tab_ids) for the reading window
  WITH window_tabs AS (
    SELECT DISTINCT
      u.t_id AS tab_id,
      COALESCE(p.operating_mode, t_pay.operating_mode, 'CAFE') AS op_mode
    FROM public.payments p
    LEFT JOIN public.tabs t_pay ON t_pay.id = p.tab_id
    CROSS JOIN LATERAL unnest(
      ARRAY[p.tab_id] || COALESCE(p.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(t_id)
    WHERE (CASE WHEN v_is_strict_after THEN p.created_at > v_opened_at ELSE p.created_at >= v_opened_at END)
      AND (p_drawer IN ('consolidated', 'main') OR p.drawer_target = p_drawer)
      AND p.payment_method <> 'COMP'
      AND u.t_id IS NOT NULL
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
      p_drawer IN ('consolidated', 'main')
      OR (p_drawer = 'bar' AND (t.order_channel = 'BAR_AREA' OR oi.station_target::text = 'bar'))
    );

  -- Compute department (category / station) F&B sales breakdown (group_tab_ids included, Door Charge excluded)
  WITH window_tabs AS (
    SELECT DISTINCT u.t_id AS tab_id
    FROM public.payments p
    CROSS JOIN LATERAL unnest(
      ARRAY[p.tab_id] || COALESCE(p.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(t_id)
    WHERE (CASE WHEN v_is_strict_after THEN p.created_at > v_opened_at ELSE p.created_at >= v_opened_at END)
      AND (p_drawer IN ('consolidated', 'main') OR p.drawer_target = p_drawer)
      AND p.payment_method <> 'COMP'
      AND u.t_id IS NOT NULL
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
    WHERE COALESCE(c.slug, '') <> 'door_charge'
      AND oi.product_id IS DISTINCT FROM 'd1000001-0000-0000-0000-000000000001'::UUID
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

  -- Cash drawer totals + chronological cash movement log (unified Store Till for main/consolidated)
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
    AND (p_drawer IN ('consolidated', 'main') OR drawer_target = p_drawer);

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
    AND (p_drawer IN ('consolidated', 'main') OR cdt.drawer_target = p_drawer);

  IF p_drawer = 'bar' THEN
    v_opening_float := CASE WHEN v_bar_float > 0 THEN v_bar_float ELSE v_default_float END;
  ELSE
    v_opening_float := CASE
      WHEN (v_cons_float + v_main_float + v_bar_float) > 0
        THEN (v_cons_float + v_main_float + v_bar_float)
      ELSE v_default_float
    END;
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
    'tender_delivery', v_tender_delivery
  ) || jsonb_build_object(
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

-- 4. New SSOT RPC: public.get_channel_and_hourly_sales
--    Eliminates Door Charge distortion and PostgREST 1,000-row cap on channel & hourly views.
CREATE OR REPLACE FUNCTION public.get_channel_and_hourly_sales(
  p_start TIMESTAMPTZ DEFAULT NULL,
  p_end TIMESTAMPTZ DEFAULT NULL,
  p_station TEXT DEFAULT 'ALL',
  p_mode TEXT DEFAULT 'ALL'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
DECLARE
  v_station TEXT := COALESCE(NULLIF(upper(trim(p_station)), ''), 'ALL');
  v_mode TEXT := COALESCE(NULLIF(upper(trim(p_mode)), ''), 'ALL');
  v_channels JSONB := '{}'::jsonb;
  v_hourly JSONB := '[]'::jsonb;
BEGIN
  WITH filtered_base AS (
    SELECT
      p.id,
      p.tab_id,
      p.group_tab_ids,
      p.receipt_number,
      COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text) AS receipt_group_key,
      p.amount,
      COALESCE(p.service_charge, 0.00) AS service_charge,
      p.payment_method,
      p.created_at,
      COALESCE(t.order_channel::text, CASE WHEN p.drawer_target = 'bar' THEN 'BAR_AREA' ELSE 'CAFE_AREA' END) AS order_channel
    FROM public.payments p
    LEFT JOIN public.tabs t ON t.id = p.tab_id
    WHERE (p_start IS NULL OR p.created_at >= p_start)
      AND (p_end IS NULL OR p.created_at < p_end)
      AND (
        v_station = 'ALL'
        OR (v_station = 'CAFE_AREA' AND (t.order_channel = 'CAFE_AREA' OR (t.order_channel IS NULL AND p.drawer_target = 'main')))
        OR (v_station = 'BAR_AREA' AND (t.order_channel = 'BAR_AREA' OR (t.order_channel IS NULL AND p.drawer_target = 'bar')))
        OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
        OR (v_station = 'GRAB_FOOD' AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE'))
        OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
      )
      AND (
        v_mode = 'ALL'
        OR (v_mode = 'EVENT' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') = 'EVENT')
        OR (v_mode = 'CAFE' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') <> 'EVENT')
      )
  ),
  receipt_group_tabs AS (
    SELECT DISTINCT
      fb.receipt_group_key,
      u.t_id AS tab_id
    FROM filtered_base fb
    CROSS JOIN LATERAL unnest(
      ARRAY[fb.tab_id] || COALESCE(fb.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(t_id)
    WHERE u.t_id IS NOT NULL
  ),
  group_door_charge AS (
    SELECT
      rgt.receipt_group_key,
      COALESCE(SUM(oi.unit_price * oi.quantity), 0.00)::NUMERIC(10, 2) AS dc_gross
    FROM receipt_group_tabs rgt
    JOIN public.orders o ON o.tab_id = rgt.tab_id AND o.status != 'CANCELLED'
    JOIN public.order_items oi ON oi.order_id = o.id AND oi.status != 'CANCELLED'
    JOIN public.products prod ON prod.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = prod.category_id
    WHERE c.slug = 'door_charge' OR prod.id = 'd1000001-0000-0000-0000-000000000001'::UUID
    GROUP BY rgt.receipt_group_key
  ),
  receipt_groups AS (
    SELECT
      fb.receipt_group_key,
      MAX(fb.order_channel) AS order_channel,
      EXTRACT(HOUR FROM (MIN(fb.created_at) AT TIME ZONE 'Asia/Manila'))::INT AS manila_hour,
      GREATEST(
        0.00,
        (SUM(fb.amount) - SUM(fb.service_charge))
        - (CASE WHEN BOOL_AND(fb.payment_method = 'COMP') THEN 0.00 ELSE COALESCE(MAX(gdc.dc_gross), 0.00) END)
      )::NUMERIC(10, 2) AS net_fnb_sales
    FROM filtered_base fb
    LEFT JOIN group_door_charge gdc ON gdc.receipt_group_key = fb.receipt_group_key
    GROUP BY fb.receipt_group_key
  ),
  channel_agg AS (
    SELECT
      order_channel,
      COALESCE(SUM(net_fnb_sales), 0.00)::NUMERIC(10, 2) AS sales,
      COUNT(*)::INT AS count
    FROM receipt_groups
    GROUP BY order_channel
  ),
  hourly_agg AS (
    SELECT
      manila_hour AS hour,
      COALESCE(SUM(net_fnb_sales), 0.00)::NUMERIC(10, 2) AS sales,
      COUNT(*)::INT AS count
    FROM receipt_groups
    GROUP BY manila_hour
    ORDER BY manila_hour ASC
  )
  SELECT
    COALESCE((SELECT jsonb_object_agg(order_channel, jsonb_build_object('sales', sales, 'count', count)) FROM channel_agg), '{}'::jsonb),
    COALESCE((SELECT jsonb_agg(jsonb_build_object('hour', hour, 'sales', sales, 'count', count) ORDER BY hour ASC) FROM hourly_agg), '[]'::jsonb)
  INTO v_channels, v_hourly;

  RETURN jsonb_build_object(
    'channels', v_channels,
    'hourly', v_hourly
  );
END;
$$;

-- 5. Upgrade public.get_event_door_charge_summary (handle group_tab_ids for COMP/Pending parity)
CREATE OR REPLACE FUNCTION public.get_event_door_charge_summary(
  p_event_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
STABLE
AS $$
DECLARE
  v_event RECORD;
  v_paid_tickets INT := 0;
  v_paid_gross NUMERIC(10, 2) := 0.00;
  v_paid_artist NUMERIC(10, 2) := 0.00;
  v_paid_venue NUMERIC(10, 2) := 0.00;
  v_pending_tickets INT := 0;
  v_pending_gross NUMERIC(10, 2) := 0.00;
  v_pending_artist NUMERIC(10, 2) := 0.00;
  v_pending_venue NUMERIC(10, 2) := 0.00;
BEGIN
  SELECT * INTO v_event
  FROM public.venue_events
  WHERE id = p_event_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Event not found');
  END IF;

  SELECT
    COALESCE(SUM(oi.quantity), 0),
    COALESCE(SUM(oi.quantity * oi.unit_price), 0.00)
  INTO v_paid_tickets, v_paid_gross
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  JOIN public.tabs t ON t.id = o.tab_id
  JOIN public.products p ON p.id = oi.product_id
  LEFT JOIN public.categories c ON c.id = p.category_id
  WHERE oi.status != 'CANCELLED'
    AND o.status != 'CANCELLED'
    AND (
      t.status = 'BILLED'
      OR EXISTS (
        SELECT 1 FROM public.payments pay
        WHERE (pay.tab_id = t.id OR t.id = ANY(COALESCE(pay.group_tab_ids, ARRAY[]::UUID[])))
          AND pay.payment_method <> 'COMP'
      )
    )
    AND NOT (
      EXISTS (
        SELECT 1 FROM public.payments pay
        WHERE pay.tab_id = t.id OR t.id = ANY(COALESCE(pay.group_tab_ids, ARRAY[]::UUID[]))
      )
      AND NOT EXISTS (
        SELECT 1 FROM public.payments pay
        WHERE (pay.tab_id = t.id OR t.id = ANY(COALESCE(pay.group_tab_ids, ARRAY[]::UUID[])))
          AND pay.payment_method <> 'COMP'
      )
    )
    AND (
      c.slug = 'door_charge'
      OR oi.product_id = 'd1000001-0000-0000-0000-000000000001'::UUID
    )
    AND (
      oi.event_id = p_event_id
      OR (
        oi.event_id IS NULL
        AND ((t.created_at AT TIME ZONE 'Asia/Manila') - interval '6 hours')::DATE = v_event.event_date
      )
    );

  SELECT
    COALESCE(SUM(oi.quantity), 0),
    COALESCE(SUM(oi.quantity * oi.unit_price), 0.00)
  INTO v_pending_tickets, v_pending_gross
  FROM public.order_items oi
  JOIN public.orders o ON o.id = oi.order_id
  JOIN public.tabs t ON t.id = o.tab_id
  JOIN public.products p ON p.id = oi.product_id
  LEFT JOIN public.categories c ON c.id = p.category_id
  WHERE oi.status != 'CANCELLED'
    AND o.status != 'CANCELLED'
    AND t.status = 'OPEN'
    AND NOT EXISTS (
      SELECT 1 FROM public.payments pay
      WHERE pay.tab_id = t.id OR t.id = ANY(COALESCE(pay.group_tab_ids, ARRAY[]::UUID[]))
    )
    AND (
      c.slug = 'door_charge'
      OR oi.product_id = 'd1000001-0000-0000-0000-000000000001'::UUID
    )
    AND (
      oi.event_id = p_event_id
      OR (
        oi.event_id IS NULL
        AND ((t.created_at AT TIME ZONE 'Asia/Manila') - interval '6 hours')::DATE = v_event.event_date
      )
    );

  SELECT s.artist_share, s.venue_share
  INTO v_paid_artist, v_paid_venue
  FROM public.resolve_door_charge_split(
    v_paid_gross, v_paid_tickets, v_event.split_type, v_event.artist_split_value
  ) s;

  SELECT s.artist_share, s.venue_share
  INTO v_pending_artist, v_pending_venue
  FROM public.resolve_door_charge_split(
    v_pending_gross, v_pending_tickets, v_event.split_type, v_event.artist_split_value
  ) s;

  RETURN jsonb_build_object(
    'event_id', v_event.id,
    'title', v_event.title,
    'has_door_charge', v_event.has_door_charge,
    'door_charge_amount', v_event.door_charge_amount,
    'split_type', v_event.split_type,
    'artist_split_value', v_event.artist_split_value,
    'venue_split_value', v_event.venue_split_value,
    'tickets_sold', v_paid_tickets,
    'gross_sales', v_paid_gross,
    'artist_share', v_paid_artist,
    'venue_share', v_paid_venue,
    'pending_tickets', v_pending_tickets,
    'pending_gross_sales', v_pending_gross,
    'pending_artist_share', v_pending_artist,
    'pending_venue_share', v_pending_venue,
    'artist_payout_status', v_event.artist_payout_status,
    'artist_payout_method', v_event.artist_payout_method,
    'artist_payout_amount', v_event.artist_payout_amount,
    'artist_payout_notes', v_event.artist_payout_notes,
    'artist_payout_at', v_event.artist_payout_at,
    'artist_payout_drawer_tx_id', v_event.artist_payout_drawer_tx_id
  );
END;
$$;

-- 6. Harden Band Door Charge Payout RPCs with Admin-only RBAC
CREATE OR REPLACE FUNCTION public.settle_artist_door_charge_payout(
  p_event_id UUID,
  p_staff_id UUID,
  p_notes TEXT DEFAULT NULL,
  p_payout_source TEXT DEFAULT 'EXTERNAL'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
DECLARE
  v_event RECORD;
  v_summary JSONB;
  v_artist_share NUMERIC(10, 2) := 0.00;
  v_source TEXT := COALESCE(NULLIF(upper(trim(p_payout_source)), ''), 'EXTERNAL');
  v_drawer_tx_id UUID := NULL;
BEGIN
  PERFORM security.assert_pos_admin();

  IF v_source NOT IN ('CASH_MAIN', 'CASH_BAR', 'EXTERNAL') THEN
    RAISE EXCEPTION 'Invalid payout source: %', v_source;
  END IF;

  SELECT * INTO v_event
  FROM public.venue_events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found: %', p_event_id;
  END IF;

  v_summary := public.get_event_door_charge_summary(p_event_id);
  v_artist_share := COALESCE((v_summary->>'artist_share')::NUMERIC, 0.00);

  IF v_source IN ('CASH_MAIN', 'CASH_BAR') AND v_artist_share > 0 AND v_event.artist_payout_drawer_tx_id IS NULL THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type,
      amount,
      reason,
      performed_by_id,
      drawer_target
    ) VALUES (
      'CASH_OUT',
      -ABS(v_artist_share),
      'Band Door Charge Payout: ' || COALESCE(v_event.performer_name, v_event.title),
      p_staff_id,
      'main'
    )
    RETURNING id INTO v_drawer_tx_id;
  ELSE
    v_drawer_tx_id := v_event.artist_payout_drawer_tx_id;
  END IF;

  UPDATE public.venue_events
  SET artist_payout_status = 'paid',
      artist_payout_method = CASE WHEN v_source = 'CASH_BAR' THEN 'CASH_MAIN' ELSE v_source END,
      artist_payout_amount = v_artist_share,
      artist_payout_notes = p_notes,
      artist_payout_at = now(),
      artist_paid_by_id = p_staff_id,
      artist_payout_drawer_tx_id = v_drawer_tx_id,
      updated_at = now()
  WHERE id = p_event_id;

  RETURN jsonb_build_object(
    'success', true,
    'event_id', p_event_id,
    'artist_payout_status', 'paid',
    'artist_payout_method', CASE WHEN v_source = 'CASH_BAR' THEN 'CASH_MAIN' ELSE v_source END,
    'artist_payout_amount', v_artist_share,
    'artist_payout_drawer_tx_id', v_drawer_tx_id,
    'artist_payout_at', now()
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reopen_artist_door_charge_payout(
  p_event_id UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
DECLARE
  v_event RECORD;
BEGIN
  PERFORM security.assert_pos_admin();

  SELECT * INTO v_event
  FROM public.venue_events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found: %', p_event_id;
  END IF;

  IF v_event.artist_payout_drawer_tx_id IS NOT NULL THEN
    DELETE FROM public.cash_drawer_transactions
    WHERE id = v_event.artist_payout_drawer_tx_id;
  END IF;

  UPDATE public.venue_events
  SET artist_payout_status = 'unsettled',
      artist_payout_method = NULL,
      artist_payout_amount = NULL,
      artist_payout_drawer_tx_id = NULL,
      artist_payout_at = NULL,
      artist_paid_by_id = NULL,
      updated_at = now()
  WHERE id = p_event_id;

  RETURN jsonb_build_object(
    'success', true,
    'event_id', p_event_id,
    'artist_payout_status', 'unsettled'
  );
END;
$$;

-- 7. Tighten EXECUTE grants (revoke anon / PUBLIC across all updated & new RPCs)
REVOKE ALL ON FUNCTION public.get_event_door_charge_summary(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_event_door_charge_summary(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_door_charge_ledger(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_door_charge_ledger(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_financial_summary(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_financial_summary(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_current_x_reading(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_current_x_reading(TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.get_channel_and_hourly_sales(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_channel_and_hourly_sales(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.settle_artist_door_charge_payout(UUID, UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.settle_artist_door_charge_payout(UUID, UUID, TEXT, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.reopen_artist_door_charge_payout(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.reopen_artist_door_charge_payout(UUID) TO authenticated, service_role;

DO $$
BEGIN
  IF to_regprocedure('public.settle_artist_door_charge_payout(uuid, uuid, text)') IS NOT NULL THEN
    REVOKE ALL ON FUNCTION public.settle_artist_door_charge_payout(UUID, UUID, TEXT) FROM PUBLIC, anon, authenticated;
  END IF;
END $$;
