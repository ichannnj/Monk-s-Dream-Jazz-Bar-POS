-- ==============================================================================
-- Monk's Dream Jazz Bar POS — BIR RMO No. 24-2023 Slice 3:
-- Accumulated Grand Total on X/Z-Readings, Unified TILL-1 Z-Reading,
-- BIR Sales Book RPC, & BIR Accreditation Profile Update RPC
-- Migration: 20261129000003_bir_readings_grand_total_and_profile_rpc.sql
-- ==============================================================================

-- 1. Update get_current_x_reading with Grand Total, Reset Counter, Adjustments, & Pre-Settlement Voids
CREATE OR REPLACE FUNCTION public.get_current_x_reading(
  p_drawer TEXT DEFAULT 'consolidated',
  p_scope TEXT DEFAULT 'day'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_bir public.bir_compliance_settings%ROWTYPE;
  v_counters public.bir_terminal_counters%ROWTYPE;
  v_opened_at TIMESTAMPTZ;
  v_last_z_time TIMESTAMPTZ;
  v_last_y_time TIMESTAMPTZ;
  v_reading_cutoff TIMESTAMPTZ;
  v_is_strict_after BOOLEAN := false;
  v_business_day_start TIMESTAMPTZ;
  v_gross_sales NUMERIC(10, 2) := 0.00;
  v_discounts NUMERIC(10, 2) := 0.00;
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
  v_void_refund_total NUMERIC(10, 2) := 0.00;
  v_void_refund_count INT := 0;
  v_manual_atp_deduction NUMERIC(10, 2) := 0.00;
  v_comp_total NUMERIC(10, 2) := 0.00;
  v_comp_count INT := 0;
  v_pre_void_count INT := 0;
  v_pre_void_total NUMERIC(10, 2) := 0.00;
  v_old_gt NUMERIC(14, 2) := 0.00;
  v_new_gt NUMERIC(14, 2) := 0.00;
  v_bir_mode BOOLEAN := false;
BEGIN
  SELECT * INTO v_bir
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  v_bir_mode := COALESCE(v_bir.bir_accreditation_mode, false);

  SELECT * INTO v_counters
  FROM public.bir_terminal_counters
  WHERE terminal_id = COALESCE(v_bir.terminal_id, 'TILL-1');

  v_old_gt := COALESCE(v_counters.accumulated_grand_total, 0.00);

  v_business_day_start := date_trunc('day', (now() AT TIME ZONE 'Asia/Manila') - interval '6 hours') + interval '6 hours';
  v_business_day_start := v_business_day_start AT TIME ZONE 'Asia/Manila';

  SELECT MAX(closed_at) INTO v_last_z_time
  FROM public.pos_z_readings
  WHERE (p_drawer = 'consolidated' OR drawer_target = p_drawer);

  IF p_scope = 'shift' THEN
    SELECT MAX(closed_at) INTO v_last_y_time
    FROM public.pos_y_readings
    WHERE (p_drawer = 'consolidated' OR drawer_target = p_drawer);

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
    COALESCE(SUM(amount - service_charge), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'CASH' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'CARD' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method = 'DIGITAL_WALLET' THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN payment_method IN ('GRAB_PAY_IN_APP', 'FOODPANDA_IN_APP') THEN amount ELSE 0 END), 0.00),
    COALESCE(SUM(service_charge), 0.00),
    COALESCE(SUM(vatable_sales), 0.00),
    COALESCE(SUM(vat_amount), 0.00),
    COALESCE(SUM(vat_exempt_sales), 0.00),
    COUNT(DISTINCT COALESCE(tab_id::text, id::text)) FILTER (WHERE COALESCE(document_type, 'RECEIPT') <> 'COMP'),
    (ARRAY_AGG(id ORDER BY created_at ASC, id ASC) FILTER (WHERE COALESCE(document_type, 'RECEIPT') <> 'COMP'))[1],
    (ARRAY_AGG(id ORDER BY created_at DESC, id DESC) FILTER (WHERE COALESCE(document_type, 'RECEIPT') <> 'COMP'))[1],
    (ARRAY_AGG(receipt_number ORDER BY created_at ASC, id ASC) FILTER (WHERE COALESCE(document_type, 'RECEIPT') <> 'COMP'))[1],
    (ARRAY_AGG(receipt_number ORDER BY created_at DESC, id DESC) FILTER (WHERE COALESCE(document_type, 'RECEIPT') <> 'COMP'))[1],
    COALESCE(SUM(CASE WHEN operating_mode = 'EVENT' THEN (amount - service_charge) ELSE 0 END), 0.00),
    COALESCE(SUM(CASE WHEN operating_mode != 'EVENT' OR operating_mode IS NULL THEN (amount - service_charge) ELSE 0 END), 0.00),
    COUNT(DISTINCT COALESCE(tab_id::text, id::text)) FILTER (WHERE operating_mode = 'EVENT'),
    COUNT(DISTINCT COALESCE(tab_id::text, id::text)) FILTER (WHERE operating_mode != 'EVENT' OR operating_mode IS NULL),
    COALESCE(SUM(discount_amount) FILTER (WHERE document_type = 'COMP'), 0.00),
    COUNT(*) FILTER (WHERE document_type = 'COMP')
  INTO
    v_gross_sales,
    v_discounts,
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
    v_cafe_tx_count,
    v_comp_total,
    v_comp_count
  FROM public.payments
  WHERE (CASE WHEN v_is_strict_after THEN created_at > v_opened_at ELSE created_at >= v_opened_at END)
    AND (p_drawer = 'consolidated' OR drawer_target = p_drawer)
    AND (NOT v_bir_mode OR is_bir_official = true);

  -- Post-settlement voids / refunds / manual ATP deductions in window
  SELECT
    COALESCE(SUM(amount) FILTER (WHERE adjustment_type IN ('VOID', 'REFUND')), 0.00),
    COUNT(*) FILTER (WHERE adjustment_type IN ('VOID', 'REFUND')),
    COALESCE(SUM(amount) FILTER (WHERE adjustment_type = 'MANUAL_ATP_REPLACEMENT'), 0.00)
  INTO
    v_void_refund_total,
    v_void_refund_count,
    v_manual_atp_deduction
  FROM public.invoice_adjustments
  WHERE (CASE WHEN v_is_strict_after THEN created_at > v_opened_at ELSE created_at >= v_opened_at END)
    AND (NOT v_bir_mode OR is_bir_official = true);

  -- Informational pre-settlement cancelled items in window
  SELECT
    COUNT(*),
    COALESCE(SUM(unit_price * quantity), 0.00)
  INTO
    v_pre_void_count,
    v_pre_void_total
  FROM public.order_items
  WHERE status = 'CANCELLED'
    AND (CASE WHEN v_is_strict_after THEN updated_at > v_opened_at ELSE updated_at >= v_opened_at END);

  v_net_sales := GREATEST(0, v_net_sales - v_void_refund_total);
  v_new_gt := v_old_gt + v_net_sales;
  v_total_tender := v_tender_cash + v_tender_card + v_tender_digital + v_tender_delivery;

  IF v_first_pid IS NOT NULL AND v_first_rno IS NULL THEN
    v_first_rno := 'MD-' || to_char(v_opened_at AT TIME ZONE 'Asia/Manila', 'YYYYMMDD') || '-' || upper(substring(v_first_pid::text from 1 for 4));
  END IF;
  IF v_last_pid IS NOT NULL AND v_last_rno IS NULL THEN
    v_last_rno := 'MD-' || to_char(now() AT TIME ZONE 'Asia/Manila', 'YYYYMMDD') || '-' || upper(substring(v_last_pid::text from 1 for 4));
  END IF;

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
    'terminal_id', COALESCE(v_bir.terminal_id, 'TILL-1'),
    'bir_accreditation_mode', v_bir_mode,
    'reset_counter', COALESCE(v_counters.reset_counter, 0),
    'old_grand_total', v_old_gt,
    'new_grand_total', v_new_gt,
    'opened_at', v_opened_at,
    'generated_at', now(),
    'gross_sales', v_gross_sales,
    'discounts', v_discounts,
    'discount_total', v_discounts,
    'void_refund_total', v_void_refund_total,
    'void_refund_count', v_void_refund_count,
    'manual_atp_deduction', v_manual_atp_deduction,
    'comp_total', v_comp_total,
    'comp_count', v_comp_count,
    'pre_settlement_void_count', v_pre_void_count,
    'pre_settlement_void_total', v_pre_void_total,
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
    'event_tx_count', v_event_tx_count
  );
END;
$$;

-- 2. Update close_shift_and_generate_z_reading to advance Accumulated Grand Total & log E-Journal
CREATE OR REPLACE FUNCTION public.close_shift_and_generate_z_reading(
  p_drawer TEXT DEFAULT 'consolidated',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_performed_by UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_bir public.bir_compliance_settings%ROWTYPE;
  v_effective_drawer TEXT := COALESCE(p_drawer, 'consolidated');
  v_x_data JSONB;
  v_user_name TEXT := 'Admin';
  v_variance NUMERIC(10, 2);
  v_expected_cash NUMERIC(10, 2);
  v_z_record RECORD;
  v_opened_at TIMESTAMPTZ;
  v_old_gt NUMERIC(14, 2) := 0.00;
  v_new_gt NUMERIC(14, 2) := 0.00;
  v_reset_counter INT := 0;
  v_terminal_id TEXT := 'TILL-1';
  v_bir_mode BOOLEAN := false;
  v_net_sales NUMERIC(10, 2) := 0.00;
  v_ej_text TEXT;
BEGIN
  SELECT * INTO v_bir
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  v_bir_mode := COALESCE(v_bir.bir_accreditation_mode, false);
  v_terminal_id := COALESCE(v_bir.terminal_id, 'TILL-1');
  IF v_bir_mode THEN
    -- Unified fiscal Z-reading per MIN (TILL-1)
    v_effective_drawer := 'consolidated';
  END IF;

  -- Row-lock terminal counters before computing Grand Total delta
  INSERT INTO public.bir_terminal_counters (terminal_id)
  VALUES (v_terminal_id)
  ON CONFLICT (terminal_id) DO NOTHING;

  SELECT accumulated_grand_total, reset_counter
  INTO v_old_gt, v_reset_counter
  FROM public.bir_terminal_counters
  WHERE terminal_id = v_terminal_id
  FOR UPDATE;

  v_x_data := public.get_current_x_reading(v_effective_drawer, 'day');
  v_expected_cash := (v_x_data->>'expected_cash')::NUMERIC;
  v_variance := p_counted_cash - v_expected_cash;
  v_opened_at := (v_x_data->>'opened_at')::TIMESTAMPTZ;
  v_net_sales := COALESCE((v_x_data->>'net_sales')::NUMERIC, 0.00);
  v_new_gt := v_old_gt + v_net_sales;

  IF p_performed_by IS NOT NULL THEN
    SELECT COALESCE(display_name, username, role::text)
    INTO v_user_name
    FROM public.users
    WHERE id = p_performed_by;
  END IF;

  INSERT INTO public.pos_z_readings (
    drawer_target, terminal_id, is_bir_official, reset_counter,
    old_grand_total, new_grand_total,
    void_refund_total, void_refund_count, comp_total, comp_count,
    manual_atp_deduction, pre_settlement_void_count, pre_settlement_void_total,
    opened_at, closed_at, performed_by, performed_by_name,
    gross_sales, net_sales, cafe_net_sales, event_net_sales, cafe_tx_count, event_tx_count,
    discount_total, vatable_sales, vat_amount, vat_exempt_sales, service_charge,
    tender_cash, tender_card, tender_digital, tender_delivery, total_tender,
    opening_float, cash_in, cash_out, safe_drops, expected_cash, counted_cash, variance,
    transaction_count, first_payment_id, last_payment_id, first_receipt_no, last_receipt_no,
    notes, metadata
  ) VALUES (
    v_effective_drawer, v_terminal_id, v_bir_mode, v_reset_counter,
    v_old_gt, v_new_gt,
    COALESCE((v_x_data->>'void_refund_total')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'void_refund_count')::INT, 0),
    COALESCE((v_x_data->>'comp_total')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'comp_count')::INT, 0),
    COALESCE((v_x_data->>'manual_atp_deduction')::NUMERIC, 0.00),
    COALESCE((v_x_data->>'pre_settlement_void_count')::INT, 0),
    COALESCE((v_x_data->>'pre_settlement_void_total')::NUMERIC, 0.00),
    v_opened_at, now(), p_performed_by, v_user_name,
    COALESCE((v_x_data->>'gross_sales')::NUMERIC, 0.00),
    v_net_sales,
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
    v_expected_cash, p_counted_cash, v_variance,
    COALESCE((v_x_data->>'transaction_count')::INT, 0),
    (v_x_data->>'first_payment_id')::UUID,
    (v_x_data->>'last_payment_id')::UUID,
    v_x_data->>'first_receipt_no',
    v_x_data->>'last_receipt_no',
    p_notes, v_x_data
  )
  RETURNING * INTO v_z_record;

  UPDATE public.bir_terminal_counters
  SET accumulated_grand_total = v_new_gt,
      accumulated_gross_sales = accumulated_gross_sales + v_z_record.gross_sales,
      accumulated_discounts = accumulated_discounts + v_z_record.discount_total,
      accumulated_voids_refunds = accumulated_voids_refunds + v_z_record.void_refund_total,
      accumulated_vatable_sales = accumulated_vatable_sales + v_z_record.vatable_sales,
      accumulated_vat_amount = accumulated_vat_amount + v_z_record.vat_amount,
      accumulated_vat_exempt_sales = accumulated_vat_exempt_sales + v_z_record.vat_exempt_sales,
      accumulated_service_charge = accumulated_service_charge + v_z_record.service_charge,
      last_z_number = v_z_record.z_number,
      updated_at = now()
  WHERE terminal_id = v_terminal_id;

  IF v_variance <> 0 THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type, amount, reason, performed_by_id, drawer_target
    ) VALUES (
      'DROP', v_variance,
      format('Z-Close #%s Cash Variance (%s)', v_z_record.z_number, CASE WHEN v_variance > 0 THEN 'Surplus' ELSE 'Shortage' END),
      p_performed_by, v_effective_drawer
    );
  END IF;

  v_ej_text := format(
    'Z-READING #%s | TERMINAL: %s | RESET: %s | OLD GT: %s | NEW GT: %s | GROSS: %s | VOIDS: %s | DISC: %s | NET: %s | VAT: %s | SEAL: %s',
    v_z_record.z_number, v_terminal_id, lpad(v_reset_counter::text, 2, '0'),
    to_char(v_old_gt, 'FM999999999990.00'), to_char(v_new_gt, 'FM999999999990.00'),
    to_char(v_z_record.gross_sales, 'FM999999990.00'),
    to_char(v_z_record.void_refund_total, 'FM999999990.00'),
    to_char(v_z_record.discount_total, 'FM999999990.00'),
    to_char(v_z_record.net_sales, 'FM999999990.00'),
    to_char(v_z_record.vat_amount, 'FM999999990.00'),
    COALESCE(v_z_record.validation_seal, '')
  );

  PERFORM public.append_e_journal_entry(
    'Z_READING',
    'Z-' || lpad(v_z_record.z_number::text, 6, '0'),
    v_ej_text,
    to_jsonb(v_z_record),
    v_z_record.net_sales,
    NULL, NULL, v_z_record.id,
    p_performed_by, v_user_name, v_terminal_id, 0
  );

  PERFORM public.log_pos_activity(
    'READING',
    'Z_READING_CLOSED',
    p_performed_by,
    v_user_name,
    'admin',
    v_terminal_id,
    'pos_z_reading',
    v_z_record.id::text,
    'Z-' || lpad(v_z_record.z_number::text, 6, '0'),
    jsonb_build_object('old_grand_total', v_old_gt),
    jsonb_build_object('new_grand_total', v_new_gt, 'net_sales', v_z_record.net_sales),
    '{}'::jsonb
  );

  INSERT INTO public.print_jobs (
    job_type, receipt_data, status
  ) VALUES (
    'Z_READING',
    to_jsonb(v_z_record) || jsonb_build_object('birProfile', to_jsonb(v_bir)),
    'PENDING'
  );

  RETURN to_jsonb(v_z_record);
END;
$$;

-- 3. Update BIR Accreditation Profile RPC (locks counters once BIR mode activates)
CREATE OR REPLACE FUNCTION public.update_bir_compliance_settings(
  p_patch JSONB,
  p_staff_id UUID DEFAULT NULL,
  p_staff_name TEXT DEFAULT 'Admin'
)
RETURNS public.bir_compliance_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_before public.bir_compliance_settings%ROWTYPE;
  v_after public.bir_compliance_settings%ROWTYPE;
  v_new_mode BOOLEAN;
BEGIN
  SELECT * INTO v_before
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid
  FOR UPDATE;

  v_new_mode := COALESCE((p_patch->>'bir_accreditation_mode')::boolean, v_before.bir_accreditation_mode);

  UPDATE public.bir_compliance_settings
  SET
    bir_accreditation_mode = v_new_mode,
    bir_activated_at = CASE WHEN v_new_mode AND v_before.bir_activated_at IS NULL THEN now() ELSE v_before.bir_activated_at END,
    bir_counter_locked = CASE WHEN v_new_mode THEN true ELSE v_before.bir_counter_locked END,
    tax_regime = COALESCE(NULLIF(p_patch->>'tax_regime', ''), tax_regime),
    principal_doc_type = COALESCE(NULLIF(p_patch->>'principal_doc_type', ''), principal_doc_type),
    service_charge_vat_inclusive = COALESCE((p_patch->>'service_charge_vat_inclusive')::boolean, service_charge_vat_inclusive),
    registered_name = COALESCE(NULLIF(p_patch->>'registered_name', ''), registered_name),
    business_style = COALESCE(NULLIF(p_patch->>'business_style', ''), business_style),
    business_address = COALESCE(NULLIF(p_patch->>'business_address', ''), business_address),
    tin = COALESCE(NULLIF(p_patch->>'tin', ''), tin),
    branch_code = COALESCE(NULLIF(p_patch->>'branch_code', ''), branch_code),
    min_number = COALESCE(NULLIF(p_patch->>'min_number', ''), min_number),
    machine_serial_no = COALESCE(NULLIF(p_patch->>'machine_serial_no', ''), machine_serial_no),
    hdd_serial_no = COALESCE(NULLIF(p_patch->>'hdd_serial_no', ''), hdd_serial_no),
    software_license_no = COALESCE(NULLIF(p_patch->>'software_license_no', ''), software_license_no),
    supplier_name = COALESCE(NULLIF(p_patch->>'supplier_name', ''), supplier_name),
    supplier_address = COALESCE(NULLIF(p_patch->>'supplier_address', ''), supplier_address),
    supplier_tin = COALESCE(NULLIF(p_patch->>'supplier_tin', ''), supplier_tin),
    supplier_branch_code = COALESCE(NULLIF(p_patch->>'supplier_branch_code', ''), supplier_branch_code),
    accreditation_no = COALESCE(NULLIF(p_patch->>'accreditation_no', ''), accreditation_no),
    accreditation_date_issued = COALESCE(NULLIF(p_patch->>'accreditation_date_issued', '')::date, accreditation_date_issued),
    accreditation_valid_until = COALESCE(NULLIF(p_patch->>'accreditation_valid_until', '')::date, accreditation_valid_until),
    ptu_no = COALESCE(NULLIF(p_patch->>'ptu_no', ''), ptu_no),
    ptu_date_issued = COALESCE(NULLIF(p_patch->>'ptu_date_issued', '')::date, ptu_date_issued),
    retention_years = COALESCE((p_patch->>'retention_years')::int, retention_years),
    eis_endpoint_url = CASE WHEN p_patch ? 'eis_endpoint_url' THEN NULLIF(p_patch->>'eis_endpoint_url', '') ELSE eis_endpoint_url END,
    eis_api_key = CASE WHEN p_patch ? 'eis_api_key' THEN NULLIF(p_patch->>'eis_api_key', '') ELSE eis_api_key END,
    eis_auto_push = COALESCE((p_patch->>'eis_auto_push')::boolean, eis_auto_push),
    eis_demo_mode = COALESCE((p_patch->>'eis_demo_mode')::boolean, eis_demo_mode),
    updated_at = now()
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid
  RETURNING * INTO v_after;

  PERFORM public.log_pos_activity(
    'SETTINGS',
    'BIR_COMPLIANCE_SETTINGS_UPDATED',
    p_staff_id,
    COALESCE(p_staff_name, 'Admin'),
    'admin',
    COALESCE(v_after.terminal_id, 'TILL-1'),
    'bir_compliance_settings',
    v_after.id::text,
    NULL,
    to_jsonb(v_before) - 'eis_api_key',
    to_jsonb(v_after) - 'eis_api_key',
    '{}'::jsonb
  );

  RETURN v_after;
END;
$$;
