-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Enrich X/Y/Z Readings & Optional Thermal Enqueue
-- Issue #68:
--   1. Upgrade public.get_current_x_reading(p_drawer, p_scope) with itemized
--      discounts, corkage_total, tip_total, void_count/void_amount,
--      department_breakdown, and cash_movements (SET search_path = public, pg_temp).
--   2. Update security.close_shift_and_generate_y_reading &
--      security.close_shift_and_generate_z_reading (and public RBAC wrappers)
--      to accept p_enqueue_thermal BOOLEAN DEFAULT true, skipping print_jobs
--      when false and merging v_x_data into receipt_data when true.
-- ==============================================================================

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
  v_cafe_dc_band NUMERIC(10, 2) := 0.00;
  v_event_dc_band NUMERIC(10, 2) := 0.00;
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

  -- Compute Door Charge Band Share for the exact same reading window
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
    COALESCE(SUM(CASE WHEN wt.op_mode = 'EVENT' THEN s.artist_share ELSE 0.00 END), 0.00),
    COALESCE(SUM(CASE WHEN wt.op_mode <> 'EVENT' THEN s.artist_share ELSE 0.00 END), 0.00)
  INTO
    v_dc_tickets,
    v_dc_gross,
    v_dc_band_share,
    v_dc_venue_share,
    v_event_dc_band,
    v_cafe_dc_band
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

  v_gross_sales := GREATEST(0.00, v_gross_sales - v_dc_band_share);
  v_net_sales := GREATEST(0.00, v_net_sales - v_dc_band_share);
  v_event_sales := GREATEST(0.00, v_event_sales - v_event_dc_band);
  v_cafe_sales := GREATEST(0.00, v_cafe_sales - v_cafe_dc_band);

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

REVOKE ALL ON FUNCTION public.get_current_x_reading(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_current_x_reading(TEXT, TEXT) TO authenticated, service_role;

-- Drop legacy signatures before recreating with p_enqueue_thermal parameter
DROP FUNCTION IF EXISTS public.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT);
DROP FUNCTION IF EXISTS security.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT);
DROP FUNCTION IF EXISTS public.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT);
DROP FUNCTION IF EXISTS security.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT);

CREATE OR REPLACE FUNCTION security.close_shift_and_generate_y_reading(
  p_drawer TEXT DEFAULT 'main',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_outgoing_staff_id UUID DEFAULT NULL,
  p_incoming_staff_name TEXT DEFAULT 'Incoming Staff',
  p_notes TEXT DEFAULT NULL,
  p_enqueue_thermal BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
DECLARE
  v_x_data JSONB;
  v_outgoing_name TEXT := 'Staff';
  v_variance NUMERIC(10, 2);
  v_expected_cash NUMERIC(10, 2);
  v_y_record RECORD;
  v_opened_at TIMESTAMPTZ;
BEGIN
  v_x_data := public.get_current_x_reading(p_drawer, 'shift');
  v_expected_cash := (v_x_data->>'expected_cash')::NUMERIC;
  v_variance := p_counted_cash - v_expected_cash;
  v_opened_at := (v_x_data->>'opened_at')::TIMESTAMPTZ;

  IF p_outgoing_staff_id IS NOT NULL THEN
    SELECT COALESCE(display_name, username, role::text)
    INTO v_outgoing_name
    FROM public.users
    WHERE id = p_outgoing_staff_id;
  END IF;

  INSERT INTO public.pos_y_readings (
    drawer_target,
    opened_at,
    closed_at,
    outgoing_staff_id,
    outgoing_staff_name,
    incoming_staff_name,
    gross_sales,
    net_sales,
    cafe_net_sales,
    event_net_sales,
    cafe_tx_count,
    event_tx_count,
    discount_total,
    vatable_sales,
    vat_amount,
    vat_exempt_sales,
    service_charge,
    tender_cash,
    tender_card,
    tender_digital,
    tender_delivery,
    total_tender,
    opening_float,
    cash_in,
    cash_out,
    safe_drops,
    expected_cash,
    counted_cash,
    variance,
    transaction_count,
    first_payment_id,
    last_payment_id,
    first_receipt_no,
    last_receipt_no,
    notes,
    metadata
  ) VALUES (
    p_drawer,
    v_opened_at,
    now(),
    p_outgoing_staff_id,
    v_outgoing_name,
    p_incoming_staff_name,
    COALESCE((v_x_data->>'gross_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'net_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cafe_net_sales')::NUMERIC, (v_x_data->>'cafe_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'event_net_sales')::NUMERIC, (v_x_data->>'event_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cafe_tx_count')::INT, 0),
    COALESCE((v_x_data->>'event_tx_count')::INT, 0),
    COALESCE((v_x_data->>'discount_total')::NUMERIC, (v_x_data->>'discounts')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'vatable_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'vat_amount')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'vat_exempt_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'service_charge')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_cash')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_card')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_digital')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_delivery')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'total_tender')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'opening_float')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cash_in')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cash_out')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'safe_drops')::NUMERIC, 0.00),
    v_expected_cash,
    p_counted_cash,
    v_variance,
    COALESCE((v_x_data->>'transaction_count')::INT, 0),
    (v_x_data->>'first_payment_id')::UUID,
    (v_x_data->>'last_payment_id')::UUID,
    v_x_data->>'first_receipt_no',
    v_x_data->>'last_receipt_no',
    p_notes,
    v_x_data
  )
  RETURNING * INTO v_y_record;

  IF v_variance <> 0 THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type,
      amount,
      reason,
      performed_by_id,
      drawer_target
    ) VALUES (
      'DROP',
      v_variance,
      format('Y-Handover #%s Cash Variance (%s)', v_y_record.y_number, CASE WHEN v_variance > 0 THEN 'Surplus' ELSE 'Shortage' END),
      p_outgoing_staff_id,
      p_drawer
    );
  END IF;

  IF COALESCE(p_enqueue_thermal, true) THEN
    INSERT INTO public.print_jobs (
      job_type,
      receipt_data,
      status
    ) VALUES (
      'Y_READING',
      v_x_data || jsonb_build_object(
        'reading_type', 'Y_READING',
        'y_number', v_y_record.y_number,
        'drawer_target', v_y_record.drawer_target,
        'opened_at', v_y_record.opened_at,
        'closed_at', v_y_record.closed_at,
        'outgoing_staff_name', v_y_record.outgoing_staff_name,
        'incoming_staff_name', v_y_record.incoming_staff_name,
        'gross_sales', v_y_record.gross_sales,
        'net_sales', v_y_record.net_sales,
        'cafe_net_sales', v_y_record.cafe_net_sales,
        'event_net_sales', v_y_record.event_net_sales,
        'discount_total', v_y_record.discount_total,
        'vatable_sales', v_y_record.vatable_sales,
        'vat_amount', v_y_record.vat_amount,
        'vat_exempt_sales', v_y_record.vat_exempt_sales,
        'service_charge', v_y_record.service_charge,
        'tender_cash', v_y_record.tender_cash,
        'tender_card', v_y_record.tender_card,
        'tender_digital', v_y_record.tender_digital,
        'tender_delivery', v_y_record.tender_delivery,
        'total_tender', v_y_record.total_tender,
        'opening_float', v_y_record.opening_float,
        'expected_cash', v_y_record.expected_cash,
        'counted_cash', v_y_record.counted_cash,
        'variance', v_y_record.variance,
        'transaction_count', v_y_record.transaction_count,
        'first_receipt_no', v_y_record.first_receipt_no,
        'last_receipt_no', v_y_record.last_receipt_no,
        'notes', v_y_record.notes
      ),
      'PENDING'
    );
  END IF;

  RETURN to_jsonb(v_y_record);
END;
$$;

CREATE OR REPLACE FUNCTION security.close_shift_and_generate_z_reading(
  p_drawer TEXT DEFAULT 'consolidated',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_performed_by UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_enqueue_thermal BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
DECLARE
  v_x_data JSONB;
  v_user_name TEXT := 'Admin';
  v_variance NUMERIC(10, 2);
  v_expected_cash NUMERIC(10, 2);
  v_z_record RECORD;
  v_opened_at TIMESTAMPTZ;
BEGIN
  v_x_data := public.get_current_x_reading(p_drawer, 'day');
  v_expected_cash := (v_x_data->>'expected_cash')::NUMERIC;
  v_variance := p_counted_cash - v_expected_cash;
  v_opened_at := (v_x_data->>'opened_at')::TIMESTAMPTZ;

  IF p_performed_by IS NOT NULL THEN
    SELECT COALESCE(display_name, username, role::text)
    INTO v_user_name
    FROM public.users
    WHERE id = p_performed_by;
  END IF;

  INSERT INTO public.pos_z_readings (
    drawer_target,
    opened_at,
    closed_at,
    performed_by,
    performed_by_name,
    gross_sales,
    net_sales,
    cafe_net_sales,
    event_net_sales,
    cafe_tx_count,
    event_tx_count,
    discount_total,
    vatable_sales,
    vat_amount,
    vat_exempt_sales,
    service_charge,
    tender_cash,
    tender_card,
    tender_digital,
    tender_delivery,
    total_tender,
    opening_float,
    cash_in,
    cash_out,
    safe_drops,
    expected_cash,
    counted_cash,
    variance,
    transaction_count,
    first_payment_id,
    last_payment_id,
    first_receipt_no,
    last_receipt_no,
    notes,
    metadata
  ) VALUES (
    p_drawer,
    v_opened_at,
    now(),
    p_performed_by,
    v_user_name,
    COALESCE((v_x_data->>'gross_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'net_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cafe_net_sales')::NUMERIC, (v_x_data->>'cafe_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'event_net_sales')::NUMERIC, (v_x_data->>'event_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cafe_tx_count')::INT, 0),
    COALESCE((v_x_data->>'event_tx_count')::INT, 0),
    COALESCE((v_x_data->>'discount_total')::NUMERIC, (v_x_data->>'discounts')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'vatable_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'vat_amount')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'vat_exempt_sales')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'service_charge')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_cash')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_card')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_digital')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'tender_delivery')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'total_tender')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'opening_float')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cash_in')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'cash_out')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'safe_drops')::NUMERIC, 0.00),
    v_expected_cash,
    p_counted_cash,
    v_variance,
    COALESCE((v_x_data->>'transaction_count')::INT, 0),
    (v_x_data->>'first_payment_id')::UUID,
    (v_x_data->>'last_payment_id')::UUID,
    v_x_data->>'first_receipt_no',
    v_x_data->>'last_receipt_no',
    p_notes,
    v_x_data
  )
  RETURNING * INTO v_z_record;

  IF v_variance <> 0 THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type,
      amount,
      reason,
      performed_by_id,
      drawer_target
    ) VALUES (
      'DROP',
      v_variance,
      format('Z-Close #%s Cash Variance (%s)', v_z_record.z_number, CASE WHEN v_variance > 0 THEN 'Surplus' ELSE 'Shortage' END),
      p_performed_by,
      p_drawer
    );
  END IF;

  IF COALESCE(p_enqueue_thermal, true) THEN
    INSERT INTO public.print_jobs (
      job_type,
      receipt_data,
      status
    ) VALUES (
      'Z_READING',
      v_x_data || jsonb_build_object(
        'reading_type', 'Z_READING',
        'z_number', v_z_record.z_number,
        'drawer_target', v_z_record.drawer_target,
        'opened_at', v_z_record.opened_at,
        'closed_at', v_z_record.closed_at,
        'performed_by_name', v_z_record.performed_by_name,
        'gross_sales', v_z_record.gross_sales,
        'net_sales', v_z_record.net_sales,
        'cafe_net_sales', v_z_record.cafe_net_sales,
        'event_net_sales', v_z_record.event_net_sales,
        'discount_total', v_z_record.discount_total,
        'vatable_sales', v_z_record.vatable_sales,
        'vat_amount', v_z_record.vat_amount,
        'vat_exempt_sales', v_z_record.vat_exempt_sales,
        'service_charge', v_z_record.service_charge,
        'tender_cash', v_z_record.tender_cash,
        'tender_card', v_z_record.tender_card,
        'tender_digital', v_z_record.tender_digital,
        'tender_delivery', v_z_record.tender_delivery,
        'total_tender', v_z_record.total_tender,
        'opening_float', v_z_record.opening_float,
        'expected_cash', v_z_record.expected_cash,
        'counted_cash', v_z_record.counted_cash,
        'variance', v_z_record.variance,
        'transaction_count', v_z_record.transaction_count,
        'first_receipt_no', v_z_record.first_receipt_no,
        'last_receipt_no', v_z_record.last_receipt_no,
        'notes', v_z_record.notes
      ),
      'PENDING'
    );
  END IF;

  RETURN to_jsonb(v_z_record);
END;
$$;

REVOKE ALL ON FUNCTION security.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION security.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT, BOOLEAN) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.close_shift_and_generate_y_reading(
  p_drawer TEXT DEFAULT 'main',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_outgoing_staff_id UUID DEFAULT NULL,
  p_incoming_staff_name TEXT DEFAULT 'Incoming Staff',
  p_notes TEXT DEFAULT NULL,
  p_enqueue_thermal BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
BEGIN
  PERFORM security.assert_pos_admin();
  RETURN security.close_shift_and_generate_y_reading(
    p_drawer, p_counted_cash, p_outgoing_staff_id, p_incoming_staff_name, p_notes, p_enqueue_thermal
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.close_shift_and_generate_z_reading(
  p_drawer TEXT DEFAULT 'consolidated',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_performed_by UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_enqueue_thermal BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
BEGIN
  PERFORM security.assert_pos_admin();
  RETURN security.close_shift_and_generate_z_reading(
    p_drawer, p_counted_cash, p_performed_by, p_notes, p_enqueue_thermal
  );
END;
$$;

REVOKE ALL ON FUNCTION public.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT, BOOLEAN) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT, BOOLEAN) TO authenticated, service_role;
