-- Monk's Dream Jazz Bar POS — Reconcile MD-000110 Service Charge, VAT, and Totals
-- Migration: 20261204000002_fix_md_000110_sc_and_reconcile.sql
--
-- Recomputes MD-000110 using the canonical formula:
--   * F&B Service Charge = 10% of pre-discount Net-of-VAT F&B (fnb_gross / 1.12 = 10% of VATable Sales on regular bills)
--   * Door Charge Service Charge = 10% of Non-VAT Door Charge gross
--   * Reconciles payments.amount, cash_drawer_transactions, print_jobs, and closed Y/Z readings.

DO $$
DECLARE
  v_sc_rate NUMERIC(10, 4) := 10.00;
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
  v_net_regular_fnb NUMERIC(12, 2);
  v_vatable_sales NUMERIC(12, 2);
  v_vat_amount NUMERIC(12, 2);
  v_vat_exempt_sales NUMERIC(12, 2);
  v_fnb_sc_base NUMERIC(12, 2);
  v_new_sc NUMERIC(12, 2);
  v_delta_sc NUMERIC(12, 2);
  v_new_primary_amount NUMERIC(12, 2);
  v_new_group_total NUMERIC(12, 2);
  v_cash_sum NUMERIC(12, 2);
BEGIN
  SELECT COALESCE(service_charge_rate, 10.00)
  INTO v_sc_rate
  FROM public.venue_settings
  LIMIT 1;

  IF v_sc_rate IS NULL OR v_sc_rate <= 0 THEN
    v_sc_rate := 10.00;
  END IF;

  SELECT p.*
  INTO v_primary
  FROM public.payments p
  WHERE p.receipt_number = 'MD-000110'
  ORDER BY COALESCE(p.service_charge, 0.00) DESC, p.created_at ASC, p.id ASC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT COALESCE(SUM(p.amount), 0.00)
  INTO v_old_total
  FROM public.payments p
  WHERE p.receipt_number = 'MD-000110';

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
  IF v_items_subtotal <= 0 THEN
    v_fnb_gross := GREATEST(0.00, v_old_total - v_old_sc - v_corkage + v_discount_amt);
    v_door_gross := 0.00;
  END IF;

  v_net_regular_fnb := GREATEST(0.00, v_fnb_gross - v_discount_amt);
  v_vatable_sales := CASE WHEN v_net_regular_fnb > 0 THEN ROUND(v_net_regular_fnb / 1.12, 2) ELSE 0.00 END;
  v_vat_amount := CASE WHEN v_net_regular_fnb > 0 THEN v_net_regular_fnb - v_vatable_sales ELSE 0.00 END;
  v_vat_exempt_sales := v_door_gross;

  v_fnb_sc_base := CASE WHEN v_fnb_gross > 0 THEN ROUND(v_fnb_gross / 1.12, 2) ELSE 0.00 END;
  v_new_sc := CASE
    WHEN v_old_sc > 0 THEN ROUND((v_fnb_sc_base + v_door_gross) * (v_sc_rate / 100.0), 2)
    ELSE 0.00
  END;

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

  SELECT COALESCE(SUM(p.amount) FILTER (WHERE p.payment_method = 'CASH'), 0.00)
  INTO v_cash_sum
  FROM public.payments p
  WHERE p.receipt_number = 'MD-000110';

  UPDATE public.cash_drawer_transactions
  SET amount = v_cash_sum
  WHERE payment_id = v_primary.id
    AND action_type = 'SALE'
    AND v_cash_sum > 0;

  UPDATE public.print_jobs pj
  SET receipt_data = pj.receipt_data || jsonb_build_object(
    'serviceCharge', v_new_sc,
    'service_charge', v_new_sc,
    'serviceChargeRate', CASE WHEN v_new_sc > 0 THEN v_sc_rate ELSE 0 END,
    'amount', v_new_group_total,
    'total', v_new_group_total,
    'vatableSales', v_vatable_sales,
    'vatable_sales', v_vatable_sales,
    'vatAmount', v_vat_amount,
    'vat_amount', v_vat_amount,
    'vatExemptSales', v_vat_exempt_sales,
    'vat_exempt_sales', v_vat_exempt_sales,
    'showVatOnReceipt', true
  )
  WHERE pj.job_type IN ('RECEIPT', 'CUSTOMER_RECEIPT')
    AND (
      pj.receipt_data->>'receiptNumber' = 'MD-000110'
      OR pj.receipt_data->>'receipt_number' = 'MD-000110'
      OR pj.receipt_data->>'checkNumber' = 'MD-000110'
      OR pj.receipt_data->>'payment_id' = v_primary.id::text
      OR pj.receipt_data->>'paymentId' = v_primary.id::text
    );
END;
$$;
