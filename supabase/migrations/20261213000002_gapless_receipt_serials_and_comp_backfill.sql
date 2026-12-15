-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Gapless Transactional Receipt & Bill Serials,
-- Deletion Guardrails, and COMP Backfill for Skipped/Test Receipt Numbers
-- Migration: 20261213000002_gapless_receipt_serials_and_comp_backfill.sql
--
-- Fixes two root causes of missing MD-xxxxxx receipt numbers:
--   1. Non-transactional SEQUENCE burn: replaces nextval('receipt_serial_seq')
--      and nextval('bill_serial_seq') with a transactional row-locked counter
--      table (public.serial_counters). Rolled-back/failed checkouts no longer
--      burn serial numbers. Also assigns receipt_number inside
--      complete_off_premise_tab().
--   2. Cascading tab deletion: changes payments.tab_id FK from ON DELETE
--      CASCADE to ON DELETE RESTRICT and adds BEFORE DELETE guard triggers on
--      payments and settled tabs.
--   3. Heals existing live gaps (MD-000091, MD-000092 from Nov 28 tests;
--      MD-000137, MD-000138 from Dec 8 aborted checkout ticks) as ₱0.00 COMP
--      entries and cleans up the two orphaned Nov 28 test drawer entries.
-- ==============================================================================

-- 1. Transactional Serial Counter Table (RLS-enabled; mutated only via SECURITY DEFINER RPCs)
CREATE TABLE IF NOT EXISTS public.serial_counters (
  counter_key TEXT PRIMARY KEY,
  last_value BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.serial_counters ENABLE ROW LEVEL SECURITY;

-- 2. Heal existing live gaps (MD-000091, MD-000092, MD-000137, MD-000138) as ₱0.00 COMP
DO $$
DECLARE
  v_thelonious_id UUID := '44444444-4444-4444-4444-444444444444'::UUID;
  v_stacy_id UUID := '78aaa674-505c-4a5d-8028-1b7d7131c59c'::UUID;
  v_table_t01_id UUID := '7e2943b6-8db4-4899-a991-e94a7ad00e6f'::UUID;
  v_table_win_id UUID := '15b9afc0-9e8b-4092-a54e-d2a5eb326419'::UUID;
  v_eff_thelonious UUID;
  v_eff_stacy UUID;
  v_eff_t01 UUID;
  v_eff_win UUID;
  v_tab_91 UUID := '3724993f-b1a0-4d5c-bddd-12d133ee171c'::UUID;
  v_tab_92 UUID := '04c88b45-2bbe-49ce-8bc5-76668e552fc4'::UUID;
  v_tab_137 UUID := '00000000-0000-4000-8000-000000000137'::UUID;
  v_tab_138 UUID := '00000000-0000-4000-8000-000000000138'::UUID;
  v_pay_91 UUID := '03df9121-533c-4764-bd38-b815ba60e6e7'::UUID;
  v_pay_92 UUID := 'cd036161-43d4-4fec-a31a-b756b28284a1'::UUID;
  v_pay_137 UUID := '00000000-0000-4000-9000-000000000137'::UUID;
  v_pay_138 UUID := '00000000-0000-4000-9000-000000000138'::UUID;
BEGIN
  SELECT id INTO v_eff_thelonious FROM public.users WHERE id = v_thelonious_id;
  SELECT id INTO v_eff_stacy FROM public.users WHERE id = v_stacy_id;
  SELECT id INTO v_eff_t01 FROM public.tables WHERE id = v_table_t01_id;
  SELECT id INTO v_eff_win FROM public.tables WHERE id = v_table_win_id;

  -- Restore MD-000091 & MD-000092 (Nov 28 test settlements under Thelonious) as COMP
  IF EXISTS (SELECT 1 FROM public.payments WHERE receipt_number = 'MD-000090') THEN
    IF NOT EXISTS (SELECT 1 FROM public.payments WHERE receipt_number = 'MD-000091') THEN
      INSERT INTO public.tabs (
        id, table_id, customer_name, order_type, order_channel,
        status, operating_mode, opened_by_id, is_prepaid,
        bill_number, notes, created_at, updated_at
      ) VALUES (
        v_tab_91, v_eff_t01, 'Jd (Test)', 'DINE_IN', 'BAR_AREA',
        'BILLED', 'CAFE', v_eff_thelonious, true,
        'BILL-000177', 'Nov 28 test transaction (Thelonious) — marked as COMP',
        '2026-11-28 11:40:00+00'::timestamptz, '2026-11-28 11:43:17.636217+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;

      INSERT INTO public.payments (
        id, tab_id, staff_id, payment_method, amount,
        corkage_amount, discount_amount, tip_amount,
        service_charge, vatable_sales, vat_amount, vat_exempt_sales,
        discount_type, operating_mode, drawer_target,
        receipt_number, notes, created_at
      ) VALUES (
        v_pay_91, v_tab_91, v_eff_thelonious, 'COMP', 0.00,
        0.00, 0.00, 0.00,
        0.00, 0.00, 0.00, 0.00,
        'COMP', 'CAFE', 'bar',
        'MD-000091', 'Test transaction (Nov 28 Thelonious) — marked as COMP',
        '2026-11-28 11:43:17.636217+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;

      DELETE FROM public.cash_drawer_transactions
      WHERE id = 'ea316a36-1c2d-430d-8c3c-6dee9a4b2fa7'::UUID
        AND payment_id IS NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.payments WHERE receipt_number = 'MD-000092') THEN
      INSERT INTO public.tabs (
        id, table_id, customer_name, order_type, order_channel,
        status, operating_mode, opened_by_id, is_prepaid,
        bill_number, notes, created_at, updated_at
      ) VALUES (
        v_tab_92, v_eff_win, 'cj (Test)', 'DINE_IN', 'BAR_AREA',
        'BILLED', 'CAFE', v_eff_thelonious, true,
        'BILL-000176', 'Nov 28 test transaction (Thelonious) — marked as COMP',
        '2026-11-28 12:00:00+00'::timestamptz, '2026-11-28 12:02:36.072965+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;

      INSERT INTO public.payments (
        id, tab_id, staff_id, payment_method, amount,
        corkage_amount, discount_amount, tip_amount,
        service_charge, vatable_sales, vat_amount, vat_exempt_sales,
        discount_type, operating_mode, drawer_target,
        receipt_number, notes, created_at
      ) VALUES (
        v_pay_92, v_tab_92, v_eff_thelonious, 'COMP', 0.00,
        0.00, 0.00, 0.00,
        0.00, 0.00, 0.00, 0.00,
        'COMP', 'CAFE', 'bar',
        'MD-000092', 'Test transaction (Nov 28 Thelonious) — marked as COMP',
        '2026-11-28 12:02:36.072965+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;

      DELETE FROM public.cash_drawer_transactions
      WHERE id = '6485db52-a86b-43b7-b77f-857321379fbc'::UUID
        AND payment_id IS NULL;
    END IF;
  END IF;

  -- Mark MD-000137 & MD-000138 (Dec 8 aborted checkout sequence ticks) as ₱0.00 COMP
  IF EXISTS (SELECT 1 FROM public.payments WHERE receipt_number = 'MD-000136') THEN
    IF NOT EXISTS (SELECT 1 FROM public.payments WHERE receipt_number = 'MD-000137') THEN
      INSERT INTO public.tabs (
        id, table_id, customer_name, order_type, order_channel,
        status, operating_mode, opened_by_id, is_prepaid,
        bill_number, notes, created_at, updated_at
      ) VALUES (
        v_tab_137, NULL, 'Voided / Aborted Attempt', 'DINE_IN', 'CAFE_AREA',
        'BILLED', 'CAFE', v_eff_stacy, true,
        'COMP-000137', 'Aborted checkout attempt on Dec 8 (no sale) — marked COMP for sequence continuity',
        '2026-12-08 15:38:06+00'::timestamptz, '2026-12-08 15:38:06+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;

      INSERT INTO public.payments (
        id, tab_id, staff_id, payment_method, amount,
        corkage_amount, discount_amount, tip_amount,
        service_charge, vatable_sales, vat_amount, vat_exempt_sales,
        discount_type, operating_mode, drawer_target,
        receipt_number, notes, created_at
      ) VALUES (
        v_pay_137, v_tab_137, v_eff_stacy, 'COMP', 0.00,
        0.00, 0.00, 0.00,
        0.00, 0.00, 0.00, 0.00,
        'COMP', 'CAFE', 'main',
        'MD-000137', 'Aborted checkout attempt (Dec 8, no sale) — marked COMP for unbroken receipt sequence',
        '2026-12-08 15:38:06+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.payments WHERE receipt_number = 'MD-000138') THEN
      INSERT INTO public.tabs (
        id, table_id, customer_name, order_type, order_channel,
        status, operating_mode, opened_by_id, is_prepaid,
        bill_number, notes, created_at, updated_at
      ) VALUES (
        v_tab_138, NULL, 'Voided / Aborted Attempt', 'DINE_IN', 'CAFE_AREA',
        'BILLED', 'CAFE', v_eff_stacy, true,
        'COMP-000138', 'Aborted checkout attempt on Dec 8 (no sale) — marked COMP for sequence continuity',
        '2026-12-08 15:43:01+00'::timestamptz, '2026-12-08 15:43:01+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;

      INSERT INTO public.payments (
        id, tab_id, staff_id, payment_method, amount,
        corkage_amount, discount_amount, tip_amount,
        service_charge, vatable_sales, vat_amount, vat_exempt_sales,
        discount_type, operating_mode, drawer_target,
        receipt_number, notes, created_at
      ) VALUES (
        v_pay_138, v_tab_138, v_eff_stacy, 'COMP', 0.00,
        0.00, 0.00, 0.00,
        0.00, 0.00, 0.00, 0.00,
        'COMP', 'CAFE', 'main',
        'MD-000138', 'Aborted checkout attempt (Dec 8, no sale) — marked COMP for unbroken receipt sequence',
        '2026-12-08 15:43:01+00'::timestamptz
      )
      ON CONFLICT (id) DO NOTHING;
    END IF;
  END IF;
END;
$$;

-- 3. Seed & synchronize transactional serial counters from actual persisted data
DO $$
DECLARE
  v_max_receipt BIGINT := 0;
  v_max_bill BIGINT := 0;
BEGIN
  SELECT COALESCE(MAX(substring(receipt_number from 4)::bigint), 0)
  INTO v_max_receipt
  FROM public.payments
  WHERE receipt_number ~ '^MD-[0-9]+$';

  SELECT COALESCE(MAX(substring(bill_number from 6)::bigint), 0)
  INTO v_max_bill
  FROM public.tabs
  WHERE bill_number ~ '^BILL-[0-9]+$';

  INSERT INTO public.serial_counters (counter_key, last_value, updated_at)
  VALUES
    ('receipt', v_max_receipt, now()),
    ('bill', v_max_bill, now())
  ON CONFLICT (counter_key) DO UPDATE
  SET last_value = GREATEST(public.serial_counters.last_value, EXCLUDED.last_value),
      updated_at = now();

  IF v_max_receipt > 0 THEN
    PERFORM setval('public.receipt_serial_seq', v_max_receipt, true);
  ELSE
    PERFORM setval('public.receipt_serial_seq', 1, false);
  END IF;

  IF v_max_bill > 0 THEN
    PERFORM setval('public.bill_serial_seq', v_max_bill, true);
  ELSE
    PERFORM setval('public.bill_serial_seq', 1, false);
  END IF;
END;
$$;

-- 4. Replace next_receipt_serial() & next_bill_serial() with rollback-safe transactional counters
CREATE OR REPLACE FUNCTION public.next_receipt_serial()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_next BIGINT;
BEGIN
  INSERT INTO public.serial_counters (counter_key, last_value, updated_at)
  VALUES ('receipt', 1, now())
  ON CONFLICT (counter_key)
  DO UPDATE SET
    last_value = public.serial_counters.last_value + 1,
    updated_at = now()
  RETURNING last_value INTO v_next;

  RETURN 'MD-' || lpad(v_next::text, 6, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.next_bill_serial()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_next BIGINT;
BEGIN
  INSERT INTO public.serial_counters (counter_key, last_value, updated_at)
  VALUES ('bill', 1, now())
  ON CONFLICT (counter_key)
  DO UPDATE SET
    last_value = public.serial_counters.last_value + 1,
    updated_at = now()
  RETURNING last_value INTO v_next;

  RETURN 'BILL-' || lpad(v_next::text, 6, '0');
END;
$$;

-- 5. Ensure complete_off_premise_tab() also assigns sequential MD-xxxxxx receipt_number
CREATE OR REPLACE FUNCTION public.complete_off_premise_tab(
  p_tab_id UUID,
  p_staff_id UUID DEFAULT NULL::UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tab RECORD;
  v_payment_id UUID;
  v_receipt_number TEXT;
  v_items_subtotal NUMERIC(10, 2) := 0.00;
  v_vatable_sales NUMERIC(10, 2) := 0.00;
  v_vat_amount NUMERIC(10, 2) := 0.00;
  v_grand_total NUMERIC(10, 2) := 0.00;
  v_payment_method public.payment_method;
BEGIN
  SELECT * INTO v_tab
  FROM public.tabs
  WHERE id = p_tab_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tab not found: %', p_tab_id;
  END IF;

  SELECT id, receipt_number INTO v_payment_id, v_receipt_number
  FROM public.payments
  WHERE tab_id = p_tab_id
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_payment_id IS NULL AND v_tab.order_type = 'TAKEOUT' THEN
    RAISE EXCEPTION 'Takeout tab % must be paid at cashier before handoff completion', p_tab_id;
  END IF;

  UPDATE public.tabs
  SET status = 'BILLED',
      is_prepaid = true,
      updated_at = now()
  WHERE id = p_tab_id;

  UPDATE public.orders
  SET status = 'COMPLETED',
      updated_at = now()
  WHERE tab_id = p_tab_id AND status != 'CANCELLED';

  UPDATE public.order_items
  SET status = 'SERVED',
      delivered_at = COALESCE(delivered_at, now()),
      state_changed_at = now(),
      updated_at = now()
  WHERE order_id IN (SELECT id FROM public.orders WHERE tab_id = p_tab_id)
    AND status NOT IN ('SERVED', 'CANCELLED');

  IF v_payment_id IS NULL AND v_tab.order_type = 'ONLINE_DELIVERY' THEN
    SELECT COALESCE(SUM(oi.unit_price * oi.quantity), 0.00)
    INTO v_items_subtotal
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE o.tab_id = p_tab_id AND oi.status != 'CANCELLED';

    v_grand_total := v_items_subtotal;
    v_vatable_sales := CASE WHEN v_grand_total > 0 THEN ROUND(v_grand_total / 1.12, 2) ELSE 0.00 END;
    v_vat_amount := CASE WHEN v_grand_total > 0 THEN v_grand_total - v_vatable_sales ELSE 0.00 END;

    IF (v_tab.order_channel::text) ILIKE '%grab%' THEN
      v_payment_method := 'GRAB_PAY_IN_APP';
    ELSIF (v_tab.order_channel::text) ILIKE '%panda%' THEN
      v_payment_method := 'FOODPANDA_IN_APP';
    ELSE
      v_payment_method := 'DIGITAL_WALLET';
    END IF;

    v_receipt_number := public.next_receipt_serial();

    INSERT INTO public.payments (
      tab_id,
      staff_id,
      payment_method,
      amount,
      service_charge,
      vatable_sales,
      vat_amount,
      vat_exempt_sales,
      operating_mode,
      notes,
      drawer_target,
      receipt_number
    ) VALUES (
      p_tab_id,
      p_staff_id,
      v_payment_method,
      v_grand_total,
      0.00,
      v_vatable_sales,
      v_vat_amount,
      0.00,
      COALESCE(v_tab.operating_mode, 'CAFE'),
      'Auto-settled off-premise fulfillment',
      'main',
      v_receipt_number
    ) RETURNING id INTO v_payment_id;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'tab_id', p_tab_id,
    'payment_id', v_payment_id,
    'receipt_number', v_receipt_number,
    'status', 'BILLED'
  );
END;
$$;

-- 6. Prevent accidental deletion of settled tabs or payment rows (preserve sequential continuity)
ALTER TABLE public.payments
  DROP CONSTRAINT IF EXISTS payments_tab_id_fkey,
  ADD CONSTRAINT payments_tab_id_fkey
    FOREIGN KEY (tab_id) REFERENCES public.tabs(id) ON DELETE RESTRICT;

CREATE OR REPLACE FUNCTION public.prevent_payment_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_setting('app.allow_financial_maintenance', true) = 'true' THEN
    RETURN OLD;
  END IF;
  RAISE EXCEPTION 'Deleting payment record (%) is prohibited to preserve sequential receipt continuity (MD-xxxxxx). Mark as COMP instead.', COALESCE(OLD.receipt_number, OLD.id::text);
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_payment_delete ON public.payments;
CREATE TRIGGER trg_prevent_payment_delete
  BEFORE DELETE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_payment_delete();

CREATE OR REPLACE FUNCTION public.prevent_settled_tab_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_setting('app.allow_financial_maintenance', true) = 'true' THEN
    RETURN OLD;
  END IF;
  IF OLD.status IN ('BILLED', 'CLOSED')
     OR EXISTS (SELECT 1 FROM public.payments p WHERE p.tab_id = OLD.id) THEN
    RAISE EXCEPTION 'Deleting settled/billed tab (%) is prohibited to preserve receipt & bill serial continuity.', COALESCE(OLD.bill_number, OLD.id::text);
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_settled_tab_delete ON public.tabs;
CREATE TRIGGER trg_prevent_settled_tab_delete
  BEFORE DELETE ON public.tabs
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_settled_tab_delete();
