-- ==============================================================================
-- Monk's Dream Jazz Bar POS — BIR RMO No. 24-2023 Slice 2:
-- BIR-Compliant Settlement (SI/COMP), Buyer VAT Details, Post-Settlement
-- Adjustments (ADJ), Reprint Logging (REPRINT #n), & Pre-Settlement Void Audit
-- Migration: 20261129000002_bir_settlement_adjustments_and_reprints.sql
-- ==============================================================================

-- Drop previous 23-arg signature cleanly to avoid PostgREST overload ambiguity
DROP FUNCTION IF EXISTS public.settle_tab_and_record_payment(
  UUID, UUID, public.payment_method, NUMERIC, NUMERIC, NUMERIC, NUMERIC,
  TEXT, BOOLEAN, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, NUMERIC,
  TEXT, TEXT, TEXT, NUMERIC, TEXT, BOOLEAN, JSONB, UUID[]
);

CREATE OR REPLACE FUNCTION public.settle_tab_and_record_payment(
  p_tab_id UUID,
  p_staff_id UUID,
  p_payment_method public.payment_method,
  p_amount NUMERIC,
  p_corkage_amount NUMERIC DEFAULT 0.00,
  p_discount_amount NUMERIC DEFAULT 0.00,
  p_tip_amount NUMERIC DEFAULT 0.00,
  p_notes TEXT DEFAULT NULL,
  p_keep_open_for_prep BOOLEAN DEFAULT false,
  p_payment_channel TEXT DEFAULT NULL,
  p_reference_number TEXT DEFAULT NULL,
  p_service_charge NUMERIC DEFAULT 0.00,
  p_vatable_sales NUMERIC DEFAULT NULL,
  p_vat_amount NUMERIC DEFAULT NULL,
  p_vat_exempt_sales NUMERIC DEFAULT NULL,
  p_discount_type TEXT DEFAULT NULL,
  p_senior_pwd_id TEXT DEFAULT NULL,
  p_senior_pwd_name TEXT DEFAULT NULL,
  p_tendered_amount NUMERIC DEFAULT NULL,
  p_drawer_target TEXT DEFAULT NULL,
  p_should_print_receipt BOOLEAN DEFAULT true,
  p_tenders JSONB DEFAULT NULL,
  p_group_tab_ids UUID[] DEFAULT NULL,
  p_buyer_name TEXT DEFAULT NULL,
  p_buyer_address TEXT DEFAULT NULL,
  p_buyer_tin TEXT DEFAULT NULL,
  p_buyer_business_style TEXT DEFAULT NULL,
  p_beneficiary_tin TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_tab RECORD;
  v_bir public.bir_compliance_settings%ROWTYPE;
  v_all_tab_ids UUID[];
  v_clean_group_ids UUID[];
  v_payment_id UUID;
  v_receipt_number TEXT;
  v_doc_type TEXT := 'RECEIPT';
  v_reset_counter INTEGER := 0;
  v_is_bir_official BOOLEAN := false;
  v_is_comp BOOLEAN := false;
  v_si_alloc JSONB;
  v_validation_seal TEXT;
  v_staff_name TEXT := 'Staff';
  v_staff_role TEXT := '';
  v_table_number TEXT := NULL;
  v_receipt_data JSONB;
  v_bir_profile JSONB;
  v_final_status public.tab_status;
  v_items_json JSONB := '[]'::jsonb;
  v_item RECORD;
  v_item_display_name TEXT;
  v_items_subtotal NUMERIC(10, 2) := 0.00;
  v_vatable_sales NUMERIC(10, 2) := 0.00;
  v_vat_amount NUMERIC(10, 2) := 0.00;
  v_vat_exempt_sales NUMERIC(10, 2) := 0.00;
  v_gross_sales NUMERIC(10, 2) := 0.00;
  v_service_charge NUMERIC(10, 2) := COALESCE(p_service_charge, 0.00);
  v_effective_drawer TEXT := 'main';
  v_tendered NUMERIC(10, 2) := 0.00;
  v_change NUMERIC(10, 2) := 0.00;
  v_parsed_table_num INT := NULL;
  v_open_tabs_remaining INT := 0;

  v_tender RECORD;
  v_has_split_tenders BOOLEAN := false;
  v_is_first_tender BOOLEAN := true;
  v_tender_method_text TEXT;
  v_tender_method public.payment_method;
  v_tender_amount NUMERIC(10, 2);
  v_tender_tendered NUMERIC(10, 2);
  v_tender_channel TEXT;
  v_tender_ref TEXT;
  v_tender_row_id UUID;
  v_total_cash_amount NUMERIC(10, 2) := 0.00;
  v_total_tendered_sum NUMERIC(10, 2) := 0.00;
  v_tender_breakdown JSONB := '[]'::jsonb;
  v_has_cash_tender BOOLEAN := false;
  v_ej_text TEXT;
BEGIN
  SELECT * INTO v_bir
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  SELECT ARRAY(
    SELECT DISTINCT t_id
    FROM unnest(ARRAY[p_tab_id] || COALESCE(p_group_tab_ids, ARRAY[]::UUID[])) AS u(t_id)
    WHERE t_id IS NOT NULL
    ORDER BY t_id
  ) INTO v_all_tab_ids;

  SELECT NULLIF(ARRAY(
    SELECT DISTINCT g_id
    FROM unnest(COALESCE(p_group_tab_ids, ARRAY[]::UUID[])) AS u(g_id)
    WHERE g_id IS NOT NULL AND g_id <> p_tab_id
    ORDER BY g_id
  ), ARRAY[]::UUID[]) INTO v_clean_group_ids;

  PERFORM 1 FROM public.tabs WHERE id = ANY(v_all_tab_ids) ORDER BY id FOR UPDATE;

  SELECT id, table_id, customer_name, order_type, order_channel, external_order_ref, status, operating_mode, is_prepaid, ticket_number, bill_number
  INTO v_tab
  FROM public.tabs
  WHERE id = p_tab_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tab not found: %', p_tab_id;
  END IF;

  IF (v_tab.status = 'BILLED' OR v_tab.status = 'CLOSED') AND NOT p_keep_open_for_prep THEN
    SELECT id, receipt_number, validation_seal INTO v_payment_id, v_receipt_number, v_validation_seal
    FROM public.payments
    WHERE tab_id = p_tab_id
    ORDER BY created_at DESC
    LIMIT 1;

    RETURN jsonb_build_object(
      'success', true,
      'payment_id', v_payment_id,
      'receipt_number', v_receipt_number,
      'validation_seal', v_validation_seal,
      'bill_number', v_tab.bill_number,
      'tab_id', v_tab.id,
      'operating_mode', COALESCE(v_tab.operating_mode, 'CAFE'),
      'status', v_tab.status,
      'is_prepaid', true,
      'payment_channel', p_payment_channel,
      'reference_number', p_reference_number
    );
  END IF;

  IF p_keep_open_for_prep AND COALESCE(v_tab.is_prepaid, false) THEN
    SELECT id, receipt_number, validation_seal INTO v_payment_id, v_receipt_number, v_validation_seal
    FROM public.payments
    WHERE tab_id = p_tab_id
      AND created_at > now() - interval '30 seconds'
      AND ABS(amount - p_amount) < 0.01
    ORDER BY created_at DESC
    LIMIT 1;

    IF v_payment_id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'success', true,
        'payment_id', v_payment_id,
        'receipt_number', v_receipt_number,
        'validation_seal', v_validation_seal,
        'bill_number', v_tab.bill_number,
        'tab_id', v_tab.id,
        'operating_mode', COALESCE(v_tab.operating_mode, 'CAFE'),
        'status', v_tab.status,
        'is_prepaid', true,
        'deduplicated', true
      );
    END IF;
  END IF;

  IF p_staff_id IS NOT NULL THEN
    SELECT display_name, COALESCE(role::text, '') INTO v_staff_name, v_staff_role
    FROM public.users WHERE id = p_staff_id;
  END IF;

  IF p_drawer_target IS NOT NULL AND lower(p_drawer_target) IN ('main', 'bar') THEN
    v_effective_drawer := lower(p_drawer_target);
  ELSIF (v_tab.order_channel IS NOT NULL AND (v_tab.order_channel::text) ILIKE '%bar%')
     OR v_staff_role IN ('station_bar', 'station_cafe', 'bartender', 'barista') THEN
    v_effective_drawer := 'bar';
  ELSE
    v_effective_drawer := 'main';
  END IF;

  IF v_tab.table_id IS NOT NULL THEN
    SELECT table_number INTO v_table_number FROM public.tables WHERE id = v_tab.table_id;
    IF v_table_number IS NOT NULL THEN
      v_parsed_table_num := NULLIF(regexp_replace(v_table_number, '[^0-9]', '', 'g'), '')::integer;
    END IF;
  END IF;

  FOR v_item IN
    SELECT
      oi.id AS order_item_id,
      oi.product_id,
      oi.quantity,
      oi.unit_price,
      oi.status,
      oi.station_target,
      oi.notes,
      COALESCE(oi.temperature, pv.temperature) AS temperature,
      COALESCE(oi.size_label, pv.size_label) AS size_label,
      oi.modifiers,
      oi.created_at,
      p.name AS product_name,
      (
        SELECT string_agg(oivs.option_name_snapshot, ', ' ORDER BY oivs.created_at ASC)
        FROM public.order_item_variant_selections oivs
        WHERE oivs.order_item_id = oi.id
      ) AS flavor_summary
    FROM public.orders o
    JOIN public.order_items oi ON oi.order_id = o.id
    LEFT JOIN public.products p ON p.id = oi.product_id
    LEFT JOIN public.product_variants pv ON pv.id = oi.variant_id
    WHERE o.tab_id = ANY(v_all_tab_ids)
      AND oi.status != 'CANCELLED'
    ORDER BY o.round_number ASC, oi.created_at ASC
  LOOP
    v_item_display_name := COALESCE(v_item.product_name, 'Custom Item');
    IF v_item.flavor_summary IS NOT NULL AND v_item.flavor_summary <> '' THEN
      v_item_display_name := v_item_display_name || ' (' || v_item.flavor_summary || ')';
    END IF;
    v_items_subtotal := v_items_subtotal + (v_item.unit_price * v_item.quantity);

    v_items_json := v_items_json || jsonb_build_object(
      'id', v_item.order_item_id,
      'product_id', v_item.product_id,
      'productName', v_item_display_name,
      'name', v_item_display_name,
      'quantity', v_item.quantity,
      'unit_price', v_item.unit_price,
      'unitPrice', v_item.unit_price,
      'price', v_item.unit_price,
      'totalPrice', (v_item.unit_price * v_item.quantity),
      'status', v_item.status,
      'station_target', v_item.station_target,
      'notes', v_item.notes,
      'temperature', v_item.temperature,
      'sizeLabel', v_item.size_label,
      'modifiers', COALESCE(v_item.modifiers, '[]'::jsonb)
    );
  END LOOP;

  v_gross_sales := v_items_subtotal;

  IF p_tenders IS NOT NULL AND jsonb_typeof(p_tenders) = 'array' AND jsonb_array_length(p_tenders) > 0 THEN
    v_has_split_tenders := true;
  END IF;

  v_is_comp := (p_payment_method::text = 'comp' AND COALESCE(p_amount, 0) <= 0.001);
  v_is_bir_official := COALESCE(v_bir.bir_accreditation_mode, false);

  IF v_is_bir_official AND v_bir.tax_regime = 'VAT' AND NOT v_is_comp THEN
    v_vat_exempt_sales := COALESCE(p_vat_exempt_sales, 0.00);
    IF p_vatable_sales IS NOT NULL AND p_vat_amount IS NOT NULL THEN
      v_vatable_sales := p_vatable_sales;
      v_vat_amount := p_vat_amount;
    ELSE
      DECLARE
        v_taxable_gross NUMERIC(10, 2);
      BEGIN
        v_taxable_gross := GREATEST(0, COALESCE(p_amount, 0.00) - (v_vat_exempt_sales) - CASE WHEN COALESCE(v_bir.service_charge_vat_inclusive, true) THEN 0.00 ELSE v_service_charge END);
        v_vatable_sales := ROUND(v_taxable_gross / 1.12, 2);
        v_vat_amount := ROUND(v_taxable_gross - v_vatable_sales, 2);
      END;
    END IF;
  ELSE
    v_vatable_sales := COALESCE(p_vatable_sales, 0.00);
    v_vat_amount := COALESCE(p_vat_amount, 0.00);
    v_vat_exempt_sales := COALESCE(p_vat_exempt_sales, 0.00);
  END IF;

  -- Allocate gap-free serial depending on BIR mode & 100% House Comp
  IF v_is_comp THEN
    v_receipt_number := public.allocate_next_comp_serial(COALESCE(v_bir.terminal_id, 'TILL-1'));
    v_doc_type := 'COMP';
    v_reset_counter := 0;
  ELSIF v_is_bir_official THEN
    v_si_alloc := public.allocate_next_bir_si_serial(
      COALESCE(v_bir.terminal_id, 'TILL-1'),
      COALESCE(v_bir.principal_doc_type, 'SI')
    );
    v_receipt_number := v_si_alloc->>'serial_number';
    v_reset_counter := COALESCE((v_si_alloc->>'reset_counter')::int, 0);
    v_doc_type := COALESCE(v_bir.principal_doc_type, 'SI');
  ELSE
    v_receipt_number := public.next_receipt_serial();
    v_doc_type := 'RECEIPT';
    v_reset_counter := 0;
  END IF;

  IF v_has_split_tenders THEN
    v_change := 0.00;
    v_total_tendered_sum := 0.00;

    FOR v_tender IN SELECT * FROM jsonb_to_recordset(p_tenders) AS x(
      payment_method TEXT,
      amount NUMERIC,
      tendered_amount NUMERIC,
      payment_channel TEXT,
      reference_number TEXT,
      notes TEXT
    ) LOOP
      v_tender_method_text := upper(COALESCE(v_tender.payment_method, 'CASH'));
      v_tender_method := v_tender_method_text::public.payment_method;
      v_tender_amount := COALESCE(v_tender.amount, 0.00);
      v_tender_tendered := COALESCE(v_tender.tendered_amount, v_tender_amount);
      v_tender_channel := v_tender.payment_channel;
      v_tender_ref := v_tender.reference_number;
      v_total_tendered_sum := v_total_tendered_sum + v_tender_tendered;

      IF v_tender_method = 'CASH' THEN
        v_has_cash_tender := true;
        v_total_cash_amount := v_total_cash_amount + v_tender_amount;
        IF v_tender_tendered > v_tender_amount THEN
          v_change := v_change + (v_tender_tendered - v_tender_amount);
        END IF;
      END IF;

      INSERT INTO public.payments (
        tab_id, staff_id, payment_method, amount,
        corkage_amount, discount_amount, tip_amount, notes,
        operating_mode, payment_channel, reference_number,
        service_charge, vatable_sales, vat_amount, vat_exempt_sales,
        discount_type, senior_pwd_id, senior_pwd_name,
        drawer_target, group_tab_ids, receipt_number,
        is_bir_official, terminal_id, document_type, reset_counter,
        buyer_name, buyer_address, buyer_tin, buyer_business_style, beneficiary_tin
      ) VALUES (
        p_tab_id, p_staff_id, v_tender_method, v_tender_amount,
        CASE WHEN v_is_first_tender THEN p_corkage_amount ELSE 0.00 END,
        CASE WHEN v_is_first_tender THEN p_discount_amount ELSE 0.00 END,
        CASE WHEN v_is_first_tender THEN p_tip_amount ELSE 0.00 END,
        COALESCE(v_tender.notes, p_notes, 'Split Tender'),
        COALESCE(v_tab.operating_mode, 'CAFE'), v_tender_channel, v_tender_ref,
        CASE WHEN v_is_first_tender THEN v_service_charge ELSE 0.00 END,
        CASE WHEN v_is_first_tender THEN v_vatable_sales ELSE 0.00 END,
        CASE WHEN v_is_first_tender THEN v_vat_amount ELSE 0.00 END,
        CASE WHEN v_is_first_tender THEN v_vat_exempt_sales ELSE 0.00 END,
        CASE WHEN v_is_first_tender THEN p_discount_type ELSE NULL END,
        CASE WHEN v_is_first_tender THEN p_senior_pwd_id ELSE NULL END,
        CASE WHEN v_is_first_tender THEN p_senior_pwd_name ELSE NULL END,
        v_effective_drawer, v_clean_group_ids, v_receipt_number,
        v_is_bir_official, COALESCE(v_bir.terminal_id, 'TILL-1'), v_doc_type, v_reset_counter,
        CASE WHEN v_is_first_tender THEN p_buyer_name ELSE NULL END,
        CASE WHEN v_is_first_tender THEN p_buyer_address ELSE NULL END,
        CASE WHEN v_is_first_tender THEN p_buyer_tin ELSE NULL END,
        CASE WHEN v_is_first_tender THEN p_buyer_business_style ELSE NULL END,
        CASE WHEN v_is_first_tender THEN p_beneficiary_tin ELSE NULL END
      ) RETURNING id, validation_seal INTO v_tender_row_id, v_validation_seal;

      IF v_is_first_tender THEN
        v_payment_id := v_tender_row_id;
        v_is_first_tender := false;
      END IF;

      v_tender_breakdown := v_tender_breakdown || jsonb_build_object(
        'payment_id', v_tender_row_id,
        'payment_method', v_tender_method_text,
        'paymentMethod', v_tender_method_text,
        'amount', v_tender_amount,
        'tendered', v_tender_tendered,
        'payment_channel', v_tender_channel,
        'paymentChannel', v_tender_channel,
        'reference_number', v_tender_ref,
        'referenceNumber', v_tender_ref
      );
    END LOOP;

    v_tendered := GREATEST(p_amount, v_total_tendered_sum);
  ELSE
    v_tendered := COALESCE(p_tendered_amount, p_amount);
    IF p_payment_method = 'CASH' AND v_tendered > p_amount THEN
      v_change := v_tendered - p_amount;
    END IF;

    INSERT INTO public.payments (
      tab_id, staff_id, payment_method, amount,
      corkage_amount, discount_amount, tip_amount, notes,
      operating_mode, payment_channel, reference_number,
      service_charge, vatable_sales, vat_amount, vat_exempt_sales,
      discount_type, senior_pwd_id, senior_pwd_name,
      drawer_target, group_tab_ids, receipt_number,
      is_bir_official, terminal_id, document_type, reset_counter,
      buyer_name, buyer_address, buyer_tin, buyer_business_style, beneficiary_tin
    ) VALUES (
      p_tab_id, p_staff_id, p_payment_method, p_amount,
      p_corkage_amount, p_discount_amount, p_tip_amount, p_notes,
      COALESCE(v_tab.operating_mode, 'CAFE'), p_payment_channel, p_reference_number,
      v_service_charge, v_vatable_sales, v_vat_amount, v_vat_exempt_sales,
      p_discount_type, p_senior_pwd_id, p_senior_pwd_name,
      v_effective_drawer, v_clean_group_ids, v_receipt_number,
      v_is_bir_official, COALESCE(v_bir.terminal_id, 'TILL-1'), v_doc_type, v_reset_counter,
      p_buyer_name, p_buyer_address, p_buyer_tin, p_buyer_business_style, p_beneficiary_tin
    ) RETURNING id, validation_seal INTO v_payment_id, v_validation_seal;

    IF p_payment_method = 'CASH' THEN
      v_has_cash_tender := true;
      v_total_cash_amount := p_amount;
    END IF;

    v_tender_breakdown := jsonb_build_array(
      jsonb_build_object(
        'payment_id', v_payment_id,
        'payment_method', p_payment_method::text,
        'paymentMethod', p_payment_method::text,
        'amount', p_amount,
        'tendered', v_tendered,
        'payment_channel', p_payment_channel,
        'paymentChannel', p_payment_channel,
        'reference_number', p_reference_number,
        'referenceNumber', p_reference_number
      )
    );
  END IF;

  IF v_has_cash_tender AND v_total_cash_amount > 0 THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type, amount, reason, performed_by_id, payment_id, drawer_target
    ) VALUES (
      'SALE', v_total_cash_amount,
      CASE
        WHEN v_tab.order_type = 'TAKEOUT' THEN 'Takeout Settlement (' || COALESCE(v_tab.ticket_number, 'To-Go') || ' • ' || v_tab.customer_name || ')'
        WHEN v_clean_group_ids IS NOT NULL THEN 'Table Group Settlement (' || COALESCE(v_table_number, v_tab.customer_name) || ')'
        ELSE 'Tab Settlement (' || v_tab.customer_name || ')'
      END,
      p_staff_id, v_payment_id, v_effective_drawer
    );
  END IF;

  v_bir_profile := jsonb_build_object(
    'bir_accreditation_mode', COALESCE(v_bir.bir_accreditation_mode, false),
    'tax_regime', COALESCE(v_bir.tax_regime, 'VAT'),
    'principal_doc_type', COALESCE(v_bir.principal_doc_type, 'SI'),
    'registered_name', v_bir.registered_name,
    'business_style', v_bir.business_style,
    'business_address', v_bir.business_address,
    'tin', v_bir.tin,
    'branch_code', v_bir.branch_code,
    'min_number', v_bir.min_number,
    'machine_serial_no', v_bir.machine_serial_no,
    'hdd_serial_no', v_bir.hdd_serial_no,
    'software_license_no', v_bir.software_license_no,
    'terminal_id', COALESCE(v_bir.terminal_id, 'TILL-1'),
    'supplier_name', v_bir.supplier_name,
    'supplier_address', v_bir.supplier_address,
    'supplier_tin', v_bir.supplier_tin,
    'supplier_branch_code', v_bir.supplier_branch_code,
    'accreditation_no', v_bir.accreditation_no,
    'accreditation_date_issued', v_bir.accreditation_date_issued,
    'accreditation_valid_until', v_bir.accreditation_valid_until,
    'ptu_no', v_bir.ptu_no,
    'ptu_date_issued', v_bir.ptu_date_issued
  );

  v_receipt_data := jsonb_build_object(
    'receiptNumber', v_receipt_number,
    'receipt_number', v_receipt_number,
    'documentType', v_doc_type,
    'document_type', v_doc_type,
    'isBirOfficial', v_is_bir_official,
    'resetCounter', v_reset_counter,
    'validationSeal', v_validation_seal,
    'birProfile', v_bir_profile,
    'billNumber', v_tab.bill_number,
    'bill_number', v_tab.bill_number,
    'payment_id', v_payment_id,
    'paymentId', v_payment_id,
    'tab_id', v_tab.id,
    'tabId', v_tab.id,
    'table_id', v_tab.table_id,
    'tableId', v_tab.table_id,
    'tableNumber', v_parsed_table_num,
    'tableLabel', v_table_number,
    'ticket_number', v_tab.ticket_number,
    'ticketNumber', v_tab.ticket_number,
    'customer_name', CASE WHEN v_clean_group_ids IS NOT NULL THEN COALESCE(v_table_number, v_tab.customer_name) || ' (All Tabs)' ELSE v_tab.customer_name END,
    'customerName', CASE WHEN v_clean_group_ids IS NOT NULL THEN COALESCE(v_table_number, v_tab.customer_name) || ' (All Tabs)' ELSE v_tab.customer_name END,
    'tabName', CASE WHEN v_clean_group_ids IS NOT NULL THEN 'All Tabs (' || (array_length(v_all_tab_ids, 1))::text || ')' ELSE v_tab.customer_name END,
    'order_type', v_tab.order_type,
    'orderType', v_tab.order_type,
    'operating_mode', COALESCE(v_tab.operating_mode, 'CAFE'),
    'operatingMode', COALESCE(v_tab.operating_mode, 'CAFE'),
    'payment_method', CASE WHEN v_has_split_tenders THEN 'SPLIT' ELSE p_payment_method::text END,
    'paymentMethod', CASE WHEN v_has_split_tenders THEN 'SPLIT' ELSE p_payment_method::text END
  ) || jsonb_build_object(
    'payment_channel', p_payment_channel,
    'paymentChannel', p_payment_channel,
    'reference_number', p_reference_number,
    'referenceNumber', p_reference_number,
    'items', v_items_json,
    'subtotal', v_items_subtotal,
    'grossSales', v_gross_sales,
    'corkage_amount', p_corkage_amount,
    'corkageAmount', p_corkage_amount,
    'corkageFee', p_corkage_amount,
    'discount_amount', p_discount_amount,
    'discountAmount', p_discount_amount,
    'discount', p_discount_amount,
    'discountType', p_discount_type,
    'netAfterDiscount', GREATEST(0, v_items_subtotal - p_discount_amount),
    'service_charge', v_service_charge,
    'serviceCharge', v_service_charge,
    'tip_amount', p_tip_amount,
    'tipAmount', p_tip_amount,
    'amount', p_amount,
    'total', p_amount
  ) || jsonb_build_object(
    'tendered', v_tendered,
    'change', v_change,
    'vatableSales', v_vatable_sales,
    'vatAmount', v_vat_amount,
    'vatExemptSales', v_vat_exempt_sales,
    'senior_pwd_id', p_senior_pwd_id,
    'seniorPwdId', p_senior_pwd_id,
    'senior_pwd_name', p_senior_pwd_name,
    'seniorPwdName', p_senior_pwd_name,
    'beneficiaryTin', p_beneficiary_tin,
    'buyerName', p_buyer_name,
    'buyerAddress', p_buyer_address,
    'buyerTin', p_buyer_tin,
    'buyerBusinessStyle', p_buyer_business_style,
    'staff_name', v_staff_name,
    'staffName', v_staff_name,
    'waiterName', v_staff_name,
    'cashierName', v_staff_name,
    'settled_at', now(),
    'settledAt', now(),
    'timestamp', to_char(now() AT TIME ZONE 'Asia/Manila', 'YYYY-MM-DD HH24:MI'),
    'drawer_target', v_effective_drawer,
    'tender_breakdown', v_tender_breakdown,
    'tenderBreakdown', v_tender_breakdown,
    'isSplitPayment', v_has_split_tenders
  );

  -- Always record immutable E-Journal entry regardless of paper print preference
  v_ej_text := format(
    '%s #%s | SEAL: %s | DATE: %s | GUEST: %s | GROSS: %s | DISC: %s | SC: %s | VATABLE: %s | VAT: %s | EXEMPT: %s | TOTAL: %s | STAFF: %s',
    v_doc_type, v_receipt_number, COALESCE(v_validation_seal, ''),
    to_char(now() AT TIME ZONE 'Asia/Manila', 'YYYY-MM-DD HH24:MI:SS'),
    COALESCE(p_buyer_name, v_tab.customer_name, 'CASH CUSTOMER'),
    to_char(v_gross_sales, 'FM999999990.00'),
    to_char(p_discount_amount, 'FM999999990.00'),
    to_char(v_service_charge, 'FM999999990.00'),
    to_char(v_vatable_sales, 'FM999999990.00'),
    to_char(v_vat_amount, 'FM999999990.00'),
    to_char(v_vat_exempt_sales, 'FM999999990.00'),
    to_char(p_amount, 'FM999999990.00'),
    v_staff_name
  );

  PERFORM public.append_e_journal_entry(
    CASE WHEN v_is_comp THEN 'COMP_SLIP' ELSE 'SALES_INVOICE' END,
    v_receipt_number,
    v_ej_text,
    v_receipt_data,
    p_amount,
    v_payment_id,
    NULL,
    NULL,
    p_staff_id,
    v_staff_name,
    COALESCE(v_bir.terminal_id, 'TILL-1'),
    0
  );

  IF COALESCE(p_discount_amount, 0) > 0 THEN
    PERFORM public.log_pos_activity(
      'DISCOUNT',
      'SETTLEMENT_DISCOUNT_APPLIED',
      p_staff_id,
      v_staff_name,
      v_staff_role,
      COALESCE(v_bir.terminal_id, 'TILL-1'),
      'payment',
      v_payment_id::text,
      v_receipt_number,
      NULL,
      jsonb_build_object('discount_type', p_discount_type, 'discount_amount', p_discount_amount, 'senior_pwd_id', p_senior_pwd_id),
      '{}'::jsonb
    );
  END IF;

  IF p_should_print_receipt THEN
    INSERT INTO public.print_jobs (job_type, receipt_data, status)
    VALUES ('RECEIPT', v_receipt_data, 'PENDING');
  ELSIF v_has_cash_tender THEN
    INSERT INTO public.print_jobs (job_type, receipt_data, status)
    VALUES ('DRAWER_KICK', jsonb_build_object('isDiagnosticKick', true, 'drawer_target', v_effective_drawer), 'PENDING');
  END IF;

  IF p_keep_open_for_prep THEN
    v_final_status := 'OPEN';
    UPDATE public.tabs
    SET is_prepaid = true,
        corkage_amount = p_corkage_amount,
        has_corkage_fee = (p_corkage_amount > 0),
        updated_at = now()
    WHERE id = p_tab_id;
  ELSE
    v_final_status := 'BILLED';
    UPDATE public.tabs
    SET status = 'BILLED',
        is_prepaid = true,
        corkage_amount = CASE WHEN id = p_tab_id THEN p_corkage_amount ELSE corkage_amount END,
        has_corkage_fee = CASE WHEN id = p_tab_id THEN (p_corkage_amount > 0) ELSE has_corkage_fee END,
        updated_at = now()
    WHERE id = ANY(v_all_tab_ids);

    UPDATE public.orders
    SET status = 'COMPLETED',
        updated_at = now()
    WHERE tab_id = ANY(v_all_tab_ids) AND status IN ('OPEN', 'IN_PREPARATION', 'READY_TO_SERVE');

    UPDATE public.order_items
    SET status = 'SERVED',
        delivered_at = COALESCE(delivered_at, now()),
        state_changed_at = now(),
        updated_at = now()
    WHERE order_id IN (SELECT id FROM public.orders WHERE tab_id = ANY(v_all_tab_ids))
      AND status NOT IN ('SERVED', 'CANCELLED');

    IF v_tab.table_id IS NOT NULL THEN
      SELECT COUNT(*) INTO v_open_tabs_remaining
      FROM public.tabs
      WHERE table_id = v_tab.table_id AND status = 'OPEN';

      IF v_open_tabs_remaining = 0 THEN
        UPDATE public.tables
        SET is_occupied = false,
            updated_at = now()
        WHERE id = v_tab.table_id;
      END IF;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'payment_id', v_payment_id,
    'receipt_number', v_receipt_number,
    'document_type', v_doc_type,
    'is_bir_official', v_is_bir_official,
    'reset_counter', v_reset_counter,
    'validation_seal', v_validation_seal,
    'bill_number', v_tab.bill_number,
    'tab_id', v_tab.id,
    'group_tab_ids', v_clean_group_ids,
    'operating_mode', COALESCE(v_tab.operating_mode, 'CAFE'),
    'status', v_final_status,
    'amount', p_amount,
    'service_charge', v_service_charge,
    'vatable_sales', v_vatable_sales,
    'vat_amount', v_vat_amount,
    'vat_exempt_sales', v_vat_exempt_sales,
    'drawer_target', v_effective_drawer,
    'is_split', v_has_split_tenders,
    'receipt_data', v_receipt_data
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 2. Atomic Reprint RPC (Logs to E-Journal + Activity Log, No Drawer Kick)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_invoice_reprint(
  p_payment_id UUID,
  p_staff_id UUID DEFAULT NULL,
  p_staff_name TEXT DEFAULT 'Staff',
  p_channel TEXT DEFAULT 'THERMAL',
  p_receipt_payload JSONB DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_pay public.payments%ROWTYPE;
  v_bir public.bir_compliance_settings%ROWTYPE;
  v_new_reprint_count INTEGER;
  v_actor_name TEXT := COALESCE(NULLIF(trim(p_staff_name), ''), 'Staff');
  v_payload JSONB;
BEGIN
  SELECT * INTO v_pay
  FROM public.payments
  WHERE id = p_payment_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Payment not found: %', p_payment_id;
  END IF;

  SELECT * INTO v_bir
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  IF p_staff_id IS NOT NULL THEN
    SELECT display_name INTO v_actor_name FROM public.users WHERE id = p_staff_id;
    v_actor_name := COALESCE(v_actor_name, p_staff_name, 'Staff');
  END IF;

  PERFORM set_config('app.bir_reprint_rpc', '1', true);

  UPDATE public.payments
  SET reprint_count = reprint_count + 1
  WHERE id = p_payment_id
  RETURNING reprint_count INTO v_new_reprint_count;

  v_payload := COALESCE(p_receipt_payload, '{}'::jsonb) || jsonb_build_object(
    'receiptNumber', v_pay.receipt_number,
    'documentType', v_pay.document_type,
    'isBirOfficial', v_pay.is_bir_official,
    'validationSeal', v_pay.validation_seal,
    'isReprint', true,
    'reprintNumber', v_new_reprint_count,
    'reprintChannel', COALESCE(p_channel, 'THERMAL')
  );

  PERFORM public.append_e_journal_entry(
    'REPRINT',
    v_pay.receipt_number,
    format('REPRINT #%s (%s) | DOC: %s | SEAL: %s | AMOUNT: %s | BY: %s',
      v_new_reprint_count, COALESCE(p_channel, 'THERMAL'), v_pay.receipt_number,
      COALESCE(v_pay.validation_seal, ''), to_char(v_pay.amount, 'FM999999990.00'), v_actor_name),
    v_payload,
    v_pay.amount,
    v_pay.id,
    NULL,
    NULL,
    p_staff_id,
    v_actor_name,
    COALESCE(v_pay.terminal_id, 'TILL-1'),
    v_new_reprint_count
  );

  PERFORM public.log_pos_activity(
    'REPRINT',
    'INVOICE_REPRINTED',
    p_staff_id,
    v_actor_name,
    NULL,
    COALESCE(v_pay.terminal_id, 'TILL-1'),
    'payment',
    v_pay.id::text,
    v_pay.receipt_number,
    NULL,
    jsonb_build_object('reprint_number', v_new_reprint_count, 'channel', COALESCE(p_channel, 'THERMAL')),
    '{}'::jsonb
  );

  IF UPPER(COALESCE(p_channel, 'THERMAL')) = 'THERMAL' THEN
    INSERT INTO public.print_jobs (job_type, receipt_data, status)
    VALUES ('CUSTOMER_RECEIPT', v_payload, 'PENDING');
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'reprint_number', v_new_reprint_count,
    'receipt_number', v_pay.receipt_number,
    'validation_seal', v_pay.validation_seal
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. Post-Settlement Void / Refund / Manual ATP Adjustment RPC
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.record_invoice_adjustment(
  p_payment_id UUID,
  p_adjustment_type TEXT,
  p_amount NUMERIC,
  p_reason TEXT,
  p_manager_pin TEXT,
  p_manual_atp_invoice_no TEXT DEFAULT NULL,
  p_cash_refund_drawer TEXT DEFAULT NULL,
  p_staff_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_pay public.payments%ROWTYPE;
  v_bir public.bir_compliance_settings%ROWTYPE;
  v_pin_res JSONB;
  v_approver_id UUID;
  v_approver_name TEXT := 'Manager';
  v_adj_number TEXT;
  v_adj_id UUID;
  v_adj_seal TEXT;
  v_vatable NUMERIC(10, 2) := 0.00;
  v_vat NUMERIC(10, 2) := 0.00;
  v_exempt NUMERIC(10, 2) := 0.00;
  v_sc NUMERIC(10, 2) := 0.00;
  v_ratio NUMERIC := 1;
  v_slip_payload JSONB;
BEGIN
  IF p_adjustment_type NOT IN ('VOID', 'REFUND', 'MANUAL_ATP_REPLACEMENT') THEN
    RAISE EXCEPTION 'Invalid adjustment type: %', p_adjustment_type;
  END IF;

  IF NULLIF(trim(COALESCE(p_reason, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Adjustment reason is required for BIR compliance.';
  END IF;

  v_pin_res := public.verify_manager_override_pin(p_manager_pin);
  IF NOT COALESCE((v_pin_res->>'valid')::boolean, false) THEN
    PERFORM public.log_pos_activity(
      'SECURITY', 'FAILED_MANAGER_OVERRIDE_ADJUSTMENT', p_staff_id, 'Staff', NULL,
      'TILL-1', 'payment', p_payment_id::text, NULL, NULL, NULL,
      jsonb_build_object('adjustment_type', p_adjustment_type)
    );
    RAISE EXCEPTION 'Invalid Manager Override PIN.';
  END IF;

  v_approver_id := NULLIF(v_pin_res->>'user_id', '')::uuid;
  v_approver_name := COALESCE(NULLIF(v_pin_res->>'display_name', ''), 'Manager');

  SELECT * INTO v_pay FROM public.payments WHERE id = p_payment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Original payment not found: %', p_payment_id;
  END IF;

  SELECT * INTO v_bir
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  IF p_amount <= 0 OR p_amount > v_pay.amount THEN
    RAISE EXCEPTION 'Adjustment amount (₱%) must be between ₱0.01 and original payment (₱%).', p_amount, v_pay.amount;
  END IF;

  IF v_pay.amount > 0 THEN
    v_ratio := p_amount / v_pay.amount;
    v_vatable := ROUND(v_pay.vatable_sales * v_ratio, 2);
    v_vat := ROUND(v_pay.vat_amount * v_ratio, 2);
    v_exempt := ROUND(v_pay.vat_exempt_sales * v_ratio, 2);
    v_sc := ROUND(v_pay.service_charge * v_ratio, 2);
  END IF;

  v_adj_number := public.allocate_next_adj_serial(COALESCE(v_pay.terminal_id, 'TILL-1'));

  INSERT INTO public.invoice_adjustments (
    adjustment_number, payment_id, original_receipt_number, adjustment_type,
    amount, vatable_sales, vat_amount, vat_exempt_sales, service_charge,
    reason, manual_atp_invoice_no, approved_by, approved_by_name,
    terminal_id, is_bir_official, prev_hash, record_hash, validation_seal
  ) VALUES (
    v_adj_number, v_pay.id, COALESCE(v_pay.receipt_number, v_pay.id::text), p_adjustment_type,
    p_amount, v_vatable, v_vat, v_exempt, v_sc,
    trim(p_reason), NULLIF(trim(COALESCE(p_manual_atp_invoice_no, '')), ''), v_approver_id, v_approver_name,
    COALESCE(v_pay.terminal_id, 'TILL-1'), v_pay.is_bir_official, '', '', ''
  ) RETURNING id, validation_seal INTO v_adj_id, v_adj_seal;

  IF p_cash_refund_drawer IN ('main', 'bar') AND p_adjustment_type IN ('VOID', 'REFUND') THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type, amount, reason, performed_by_id, payment_id, drawer_target
    ) VALUES (
      'CASH_OUT', p_amount,
      format('%s %s for %s: %s', p_adjustment_type, v_adj_number, COALESCE(v_pay.receipt_number, ''), trim(p_reason)),
      COALESCE(v_approver_id, p_staff_id), v_pay.id, p_cash_refund_drawer
    );
  END IF;

  v_slip_payload := jsonb_build_object(
    'adjustmentId', v_adj_id,
    'adjustmentNumber', v_adj_number,
    'adjustmentType', p_adjustment_type,
    'originalReceiptNumber', v_pay.receipt_number,
    'amount', p_amount,
    'vatableSales', v_vatable,
    'vatAmount', v_vat,
    'vatExemptSales', v_exempt,
    'serviceCharge', v_sc,
    'reason', trim(p_reason),
    'manualAtpInvoiceNo', NULLIF(trim(COALESCE(p_manual_atp_invoice_no, '')), ''),
    'approvedByName', v_approver_name,
    'validationSeal', v_adj_seal,
    'timestamp', to_char(now() AT TIME ZONE 'Asia/Manila', 'YYYY-MM-DD HH24:MI'),
    'birProfile', jsonb_build_object(
      'bir_accreditation_mode', COALESCE(v_bir.bir_accreditation_mode, false),
      'registered_name', v_bir.registered_name,
      'business_style', v_bir.business_style,
      'business_address', v_bir.business_address,
      'tin', v_bir.tin,
      'branch_code', v_bir.branch_code,
      'min_number', v_bir.min_number
    )
  );

  PERFORM public.append_e_journal_entry(
    CASE WHEN p_adjustment_type = 'MANUAL_ATP_REPLACEMENT' THEN 'MANUAL_ATP' ELSE 'VOID_REFUND' END,
    v_adj_number,
    format('%s %s | ORIG: %s | AMT: %s | REASON: %s | APPROVER: %s | SEAL: %s',
      p_adjustment_type, v_adj_number, COALESCE(v_pay.receipt_number, ''),
      to_char(p_amount, 'FM999999990.00'), trim(p_reason), v_approver_name, v_adj_seal),
    v_slip_payload,
    p_amount,
    v_pay.id,
    v_adj_id,
    NULL,
    COALESCE(v_approver_id, p_staff_id),
    v_approver_name,
    COALESCE(v_pay.terminal_id, 'TILL-1'),
    0
  );

  PERFORM public.log_pos_activity(
    'VOID',
    'POST_SETTLEMENT_' || p_adjustment_type,
    COALESCE(v_approver_id, p_staff_id),
    v_approver_name,
    'admin',
    COALESCE(v_pay.terminal_id, 'TILL-1'),
    'invoice_adjustment',
    v_adj_id::text,
    v_adj_number,
    jsonb_build_object('original_receipt', v_pay.receipt_number, 'original_amount', v_pay.amount),
    jsonb_build_object('adjustment_type', p_adjustment_type, 'amount', p_amount, 'reason', trim(p_reason)),
    '{}'::jsonb
  );

  INSERT INTO public.print_jobs (job_type, receipt_data, status)
  VALUES ('VOID_ADJUSTMENT_SLIP', v_slip_payload, 'PENDING');

  RETURN jsonb_build_object(
    'success', true,
    'adjustment_id', v_adj_id,
    'adjustment_number', v_adj_number,
    'validation_seal', v_adj_seal
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 4. Automatic Pre-Settlement Item Cancellation Activity Logger
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_fn_log_pre_settlement_item_void()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  IF NEW.status = 'CANCELLED' AND OLD.status IS DISTINCT FROM 'CANCELLED' THEN
    PERFORM public.log_pos_activity(
      'VOID',
      'PRE_SETTLEMENT_ITEM_VOID',
      NULL,
      'POS Terminal',
      NULL,
      'TILL-1',
      'order_item',
      NEW.id::text,
      NULL,
      jsonb_build_object('status', OLD.status, 'quantity', OLD.quantity, 'unit_price', OLD.unit_price),
      jsonb_build_object('status', NEW.status, 'notes', NEW.notes),
      jsonb_build_object('order_id', NEW.order_id, 'product_id', NEW.product_id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_log_pre_settlement_item_void ON public.order_items;
CREATE TRIGGER trg_log_pre_settlement_item_void
  AFTER UPDATE OF status ON public.order_items
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_log_pre_settlement_item_void();
