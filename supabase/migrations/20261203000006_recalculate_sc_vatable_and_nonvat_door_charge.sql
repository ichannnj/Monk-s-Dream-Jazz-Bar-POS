-- Monk's Dream Jazz Bar POS — Recalculate Service Charge (10% VATable F&B + 10% Non-VAT Door Charge)
-- Migration: 20261203000006_recalculate_sc_vatable_and_nonvat_door_charge.sql
--
-- Scope:
-- - Touches ONLY settled receipt groups in public.payments where SUM(service_charge) > 0.
-- - Leaves all zero-service-charge checks (service_charge = 0) completely untouched.
-- - Recomputes:
--     * F&B Service Charge = 10% of pre-discount Net-of-VAT F&B (fnb_gross / 1.12)
--     * Door Charge Service Charge = 10% of Non-VAT Door Charge gross (e.g. 500 -> 50)
--     * VATable Sales, 12% VAT Amount, and VAT-Exempt / Non-VAT Sales (Senior/PWD + Door Charge)
-- - Updates payments.amount so (Items - Discount + Corkage + Service Charge = Total Paid) reconciles.
-- - Propagates updates to linked cash_drawer_transactions (SALE), print_jobs (RECEIPT / CUSTOMER_RECEIPT),
--   and any closed pos_y_readings / pos_z_readings containing tampered checks.

DO $$
DECLARE
  v_sc_rate NUMERIC(10, 4) := 10.00;
  v_group RECORD;
  v_primary RECORD;
  v_all_tab_ids UUID[];
  v_fnb_gross NUMERIC(12, 2);
  v_door_gross NUMERIC(12, 2);
  v_items_subtotal NUMERIC(12, 2);
  v_old_total NUMERIC(12, 2);
  v_old_sc NUMERIC(12, 2);
  v_corkage NUMERIC(12, 2);
  v_discount_amt NUMERIC(12, 2);
  v_discount_type TEXT;
  v_full_discount NUMERIC(12, 2);
  v_senior_gross NUMERIC(12, 2);
  v_senior_payable NUMERIC(12, 2);
  v_regular_fnb_gross NUMERIC(12, 2);
  v_net_regular_fnb NUMERIC(12, 2);
  v_vatable_sales NUMERIC(12, 2);
  v_vat_amount NUMERIC(12, 2);
  v_vat_exempt_sales NUMERIC(12, 2);
  v_fnb_sc_base NUMERIC(12, 2);
  v_sc_base NUMERIC(12, 2);
  v_new_sc NUMERIC(12, 2);
  v_delta_sc NUMERIC(12, 2);
  v_new_primary_amount NUMERIC(12, 2);
  v_new_group_total NUMERIC(12, 2);
  v_cash_sum NUMERIC(12, 2);
  v_tampered_ids UUID[] := ARRAY[]::UUID[];
  v_reading RECORD;
  v_r_gross NUMERIC(12, 2);
  v_r_disc NUMERIC(12, 2);
  v_r_net NUMERIC(12, 2);
  v_r_vatable NUMERIC(12, 2);
  v_r_vat NUMERIC(12, 2);
  v_r_vat_exempt NUMERIC(12, 2);
  v_r_sc NUMERIC(12, 2);
  v_r_cash NUMERIC(12, 2);
  v_r_card NUMERIC(12, 2);
  v_r_digital NUMERIC(12, 2);
  v_r_delivery NUMERIC(12, 2);
  v_r_total_tender NUMERIC(12, 2);
  v_r_cafe_net NUMERIC(12, 2);
  v_r_event_net NUMERIC(12, 2);
  v_r_expected_cash NUMERIC(12, 2);
BEGIN
  SELECT COALESCE(service_charge_rate, 10.00)
  INTO v_sc_rate
  FROM public.venue_settings
  LIMIT 1;

  IF v_sc_rate IS NULL OR v_sc_rate <= 0 THEN
    v_sc_rate := 10.00;
  END IF;

  FOR v_group IN
    SELECT
      COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text) AS receipt_group_key,
      SUM(COALESCE(p.service_charge, 0.00)) AS group_sc,
      SUM(COALESCE(p.amount, 0.00)) AS group_total
    FROM public.payments p
    GROUP BY COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text)
    HAVING SUM(COALESCE(p.service_charge, 0.00)) > 0
  LOOP
    SELECT p.*
    INTO v_primary
    FROM public.payments p
    WHERE COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text) = v_group.receipt_group_key
      AND COALESCE(p.service_charge, 0.00) > 0
    ORDER BY p.created_at ASC, p.id ASC
    LIMIT 1;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    v_old_total := COALESCE(v_group.group_total, 0.00);
    v_old_sc := COALESCE(v_primary.service_charge, 0.00);
    v_corkage := COALESCE(v_primary.corkage_amount, 0.00);
    v_discount_amt := COALESCE(v_primary.discount_amount, 0.00);
    v_discount_type := upper(COALESCE(v_primary.discount_type, 'NONE'));

    v_all_tab_ids := ARRAY[]::UUID[];
    IF v_primary.tab_id IS NOT NULL THEN
      v_all_tab_ids := ARRAY[v_primary.tab_id];
    END IF;
    IF v_primary.group_tab_ids IS NOT NULL AND array_length(v_primary.group_tab_ids, 1) > 0 THEN
      v_all_tab_ids := v_all_tab_ids || v_primary.group_tab_ids;
    END IF;

    v_fnb_gross := 0.00;
    v_door_gross := 0.00;

    IF array_length(v_all_tab_ids, 1) > 0 THEN
      SELECT
        COALESCE(SUM(
          CASE
            WHEN lower(COALESCE(c.slug, '')) = 'door_charge'
              OR lower(COALESCE(pr.name, '')) LIKE '%door charge%'
            THEN 0.00
            ELSE (oi.unit_price * oi.quantity)
          END
        ), 0.00),
        COALESCE(SUM(
          CASE
            WHEN lower(COALESCE(c.slug, '')) = 'door_charge'
              OR lower(COALESCE(pr.name, '')) LIKE '%door charge%'
            THEN (oi.unit_price * oi.quantity)
            ELSE 0.00
          END
        ), 0.00)
      INTO v_fnb_gross, v_door_gross
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      LEFT JOIN public.products pr ON pr.id = oi.product_id
      LEFT JOIN public.categories c ON c.id = pr.category_id
      WHERE o.tab_id = ANY(v_all_tab_ids)
        AND oi.status <> 'CANCELLED';
    END IF;

    v_items_subtotal := v_fnb_gross + v_door_gross;

    -- Fallback for legacy payments without linked order_items
    IF v_items_subtotal <= 0 THEN
      v_fnb_gross := GREATEST(0.00, v_old_total - v_old_sc - v_corkage + v_discount_amt);
      v_door_gross := 0.00;
      v_items_subtotal := v_fnb_gross;
    END IF;

    IF v_discount_type IN ('SENIOR_CITIZEN', 'PWD') AND v_discount_amt > 0 THEN
      IF COALESCE(v_primary.vat_exempt_sales, 0.00) > 0
         AND (v_items_subtotal - v_discount_amt + v_corkage + v_old_sc) > (v_old_total + 0.05) THEN
        v_full_discount := LEAST(
          v_fnb_gross,
          GREATEST(v_discount_amt, v_items_subtotal + v_corkage + v_old_sc - v_old_total)
        );
      ELSE
        v_full_discount := LEAST(v_fnb_gross, v_discount_amt);
      END IF;

      v_senior_gross := LEAST(v_fnb_gross, ROUND(v_full_discount * 3.5, 2));
      v_senior_payable := GREATEST(0.00, v_senior_gross - v_full_discount);
      v_regular_fnb_gross := GREATEST(0.00, v_fnb_gross - v_senior_gross);
      v_vatable_sales := CASE
        WHEN v_regular_fnb_gross > 0 THEN ROUND(v_regular_fnb_gross / 1.12, 2)
        ELSE 0.00
      END;
      v_vat_amount := CASE
        WHEN v_regular_fnb_gross > 0 THEN v_regular_fnb_gross - v_vatable_sales
        ELSE 0.00
      END;
      v_vat_exempt_sales := v_senior_payable + v_door_gross;
    ELSE
      v_net_regular_fnb := GREATEST(0.00, v_fnb_gross - v_discount_amt);
      v_vatable_sales := CASE
        WHEN v_net_regular_fnb > 0 THEN ROUND(v_net_regular_fnb / 1.12, 2)
        ELSE 0.00
      END;
      v_vat_amount := CASE
        WHEN v_net_regular_fnb > 0 THEN v_net_regular_fnb - v_vatable_sales
        ELSE 0.00
      END;
      v_vat_exempt_sales := v_door_gross;
    END IF;

    -- Service Charge: 10% of pre-discount Net-of-VAT F&B + 10% of Non-VAT Door Charge
    v_fnb_sc_base := CASE WHEN v_fnb_gross > 0 THEN ROUND(v_fnb_gross / 1.12, 2) ELSE 0.00 END;
    v_sc_base := ROUND(v_fnb_sc_base + v_door_gross, 2);
    v_new_sc := ROUND(v_sc_base * (v_sc_rate / 100.0), 2);
    v_delta_sc := v_new_sc - v_old_sc;
    v_new_primary_amount := GREATEST(0.00, COALESCE(v_primary.amount, 0.00) + v_delta_sc);
    v_new_group_total := GREATEST(0.00, v_old_total + v_delta_sc);

    UPDATE public.payments
    SET service_charge = v_new_sc,
        amount = v_new_primary_amount,
        vatable_sales = v_vatable_sales,
        vat_amount = v_vat_amount,
        vat_exempt_sales = v_vat_exempt_sales
    WHERE id = v_primary.id;

    v_tampered_ids := array_append(v_tampered_ids, v_primary.id);

    -- Sync linked cash_drawer_transactions SALE row from updated CASH tenders in this group
    SELECT COALESCE(SUM(p.amount) FILTER (WHERE p.payment_method = 'CASH'), 0.00)
    INTO v_cash_sum
    FROM public.payments p
    WHERE COALESCE(p.tab_id::text, NULLIF(p.receipt_number, ''), p.id::text) = v_group.receipt_group_key;

    UPDATE public.cash_drawer_transactions
    SET amount = v_cash_sum
    WHERE payment_id = v_primary.id
      AND action_type = 'SALE'
      AND v_cash_sum > 0;

    -- Sync print_jobs receipt_data (original RECEIPT + any CUSTOMER_RECEIPT reprints)
    UPDATE public.print_jobs pj
    SET receipt_data = (
      pj.receipt_data || jsonb_build_object(
        'serviceCharge', v_new_sc,
        'service_charge', v_new_sc,
        'serviceChargeRate', v_sc_rate,
        'amount', v_new_group_total,
        'total', v_new_group_total,
        'vatableSales', v_vatable_sales,
        'vatable_sales', v_vatable_sales,
        'vatAmount', v_vat_amount,
        'vat_amount', v_vat_amount,
        'vatExemptSales', v_vat_exempt_sales,
        'vat_exempt_sales', v_vat_exempt_sales,
        'tendered', CASE
          WHEN upper(COALESCE(pj.receipt_data->>'paymentMethod', pj.receipt_data->>'payment_method', '')) = 'CASH'
               AND COALESCE((pj.receipt_data->>'tendered')::numeric, 0.00) > v_new_group_total
            THEN (pj.receipt_data->>'tendered')::numeric
          ELSE v_new_group_total
        END,
        'change', CASE
          WHEN upper(COALESCE(pj.receipt_data->>'paymentMethod', pj.receipt_data->>'payment_method', '')) = 'CASH'
               AND COALESCE((pj.receipt_data->>'tendered')::numeric, 0.00) > v_new_group_total
            THEN ROUND((pj.receipt_data->>'tendered')::numeric - v_new_group_total, 2)
          ELSE 0.00
        END
      )
    )
    WHERE pj.job_type IN ('RECEIPT', 'CUSTOMER_RECEIPT')
      AND (
        pj.receipt_data->>'payment_id' = v_primary.id::text
        OR pj.receipt_data->>'paymentId' = v_primary.id::text
        OR (
          v_primary.receipt_number IS NOT NULL
          AND (
            pj.receipt_data->>'receiptNumber' = v_primary.receipt_number
            OR pj.receipt_data->>'receipt_number' = v_primary.receipt_number
            OR pj.receipt_data->>'checkNumber' = v_primary.receipt_number
          )
        )
        OR (
          v_primary.tab_id IS NOT NULL
          AND (
            pj.receipt_data->>'tab_id' = v_primary.tab_id::text
            OR pj.receipt_data->>'tabId' = v_primary.tab_id::text
          )
        )
      );
  END LOOP;

  -- Reconcile any closed Y-readings that contain tampered payments
  IF array_length(v_tampered_ids, 1) > 0 THEN
    FOR v_reading IN
      SELECT r.*
      FROM public.pos_y_readings r
      WHERE EXISTS (
        SELECT 1
        FROM public.payments tp
        WHERE tp.id = ANY(v_tampered_ids)
          AND tp.created_at >= r.opened_at
          AND tp.created_at <= r.closed_at
          AND (r.drawer_target = 'consolidated' OR tp.drawer_target = r.drawer_target)
      )
    LOOP
      SELECT
        COALESCE(SUM((p.amount - p.service_charge) + p.discount_amount), 0.00),
        COALESCE(SUM(p.discount_amount), 0.00),
        COALESCE(SUM(p.amount - p.service_charge), 0.00),
        COALESCE(SUM(p.vatable_sales), 0.00),
        COALESCE(SUM(p.vat_amount), 0.00),
        COALESCE(SUM(p.vat_exempt_sales), 0.00),
        COALESCE(SUM(p.service_charge), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method = 'CASH' THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method = 'CARD' THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method = 'DIGITAL_WALLET' THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method IN ('GRAB_PAY_IN_APP', 'FOODPANDA_IN_APP') THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.operating_mode <> 'EVENT' OR p.operating_mode IS NULL THEN (p.amount - p.service_charge) ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.operating_mode = 'EVENT' THEN (p.amount - p.service_charge) ELSE 0 END), 0.00)
      INTO
        v_r_gross,
        v_r_disc,
        v_r_net,
        v_r_vatable,
        v_r_vat,
        v_r_vat_exempt,
        v_r_sc,
        v_r_cash,
        v_r_card,
        v_r_digital,
        v_r_delivery,
        v_r_cafe_net,
        v_r_event_net
      FROM public.payments p
      WHERE p.created_at >= v_reading.opened_at
        AND p.created_at <= v_reading.closed_at
        AND (v_reading.drawer_target = 'consolidated' OR p.drawer_target = v_reading.drawer_target);

      v_r_total_tender := v_r_cash + v_r_card + v_r_digital + v_r_delivery;
      v_r_expected_cash := COALESCE(v_reading.opening_float, 0.00)
        + v_r_cash
        + COALESCE(v_reading.cash_in, 0.00)
        - COALESCE(v_reading.cash_out, 0.00)
        - COALESCE(v_reading.safe_drops, 0.00);

      UPDATE public.pos_y_readings
      SET gross_sales = v_r_gross,
          discount_total = v_r_disc,
          net_sales = v_r_net,
          vatable_sales = v_r_vatable,
          vat_amount = v_r_vat,
          vat_exempt_sales = v_r_vat_exempt,
          service_charge = v_r_sc,
          tender_cash = v_r_cash,
          tender_card = v_r_card,
          tender_digital = v_r_digital,
          tender_delivery = v_r_delivery,
          total_tender = v_r_total_tender,
          cafe_net_sales = v_r_cafe_net,
          event_net_sales = v_r_event_net,
          expected_cash = v_r_expected_cash,
          variance = COALESCE(counted_cash, 0.00) - v_r_expected_cash
      WHERE id = v_reading.id;
    END LOOP;

    -- Reconcile any closed Z-readings that contain tampered payments
    FOR v_reading IN
      SELECT r.*
      FROM public.pos_z_readings r
      WHERE EXISTS (
        SELECT 1
        FROM public.payments tp
        WHERE tp.id = ANY(v_tampered_ids)
          AND tp.created_at >= r.opened_at
          AND tp.created_at <= r.closed_at
          AND (r.drawer_target = 'consolidated' OR tp.drawer_target = r.drawer_target)
      )
    LOOP
      SELECT
        COALESCE(SUM((p.amount - p.service_charge) + p.discount_amount), 0.00),
        COALESCE(SUM(p.discount_amount), 0.00),
        COALESCE(SUM(p.amount - p.service_charge), 0.00),
        COALESCE(SUM(p.vatable_sales), 0.00),
        COALESCE(SUM(p.vat_amount), 0.00),
        COALESCE(SUM(p.vat_exempt_sales), 0.00),
        COALESCE(SUM(p.service_charge), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method = 'CASH' THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method = 'CARD' THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method = 'DIGITAL_WALLET' THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.payment_method IN ('GRAB_PAY_IN_APP', 'FOODPANDA_IN_APP') THEN p.amount ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.operating_mode <> 'EVENT' OR p.operating_mode IS NULL THEN (p.amount - p.service_charge) ELSE 0 END), 0.00),
        COALESCE(SUM(CASE WHEN p.operating_mode = 'EVENT' THEN (p.amount - p.service_charge) ELSE 0 END), 0.00)
      INTO
        v_r_gross,
        v_r_disc,
        v_r_net,
        v_r_vatable,
        v_r_vat,
        v_r_vat_exempt,
        v_r_sc,
        v_r_cash,
        v_r_card,
        v_r_digital,
        v_r_delivery,
        v_r_cafe_net,
        v_r_event_net
      FROM public.payments p
      WHERE p.created_at >= v_reading.opened_at
        AND p.created_at <= v_reading.closed_at
        AND (v_reading.drawer_target = 'consolidated' OR p.drawer_target = v_reading.drawer_target);

      v_r_total_tender := v_r_cash + v_r_card + v_r_digital + v_r_delivery;
      v_r_expected_cash := COALESCE(v_reading.opening_float, 0.00)
        + v_r_cash
        + COALESCE(v_reading.cash_in, 0.00)
        - COALESCE(v_reading.cash_out, 0.00)
        - COALESCE(v_reading.safe_drops, 0.00);

      UPDATE public.pos_z_readings
      SET gross_sales = v_r_gross,
          discount_total = v_r_disc,
          net_sales = v_r_net,
          vatable_sales = v_r_vatable,
          vat_amount = v_r_vat,
          vat_exempt_sales = v_r_vat_exempt,
          service_charge = v_r_sc,
          tender_cash = v_r_cash,
          tender_card = v_r_card,
          tender_digital = v_r_digital,
          tender_delivery = v_r_delivery,
          total_tender = v_r_total_tender,
          cafe_net_sales = v_r_cafe_net,
          event_net_sales = v_r_event_net,
          expected_cash = v_r_expected_cash,
          variance = COALESCE(counted_cash, 0.00) - v_r_expected_cash
      WHERE id = v_reading.id;
    END LOOP;
  END IF;
END;
$$;
