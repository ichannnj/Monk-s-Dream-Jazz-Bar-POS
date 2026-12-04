-- Monk's Dream Jazz Bar POS — Open-Price Corkage Menu Item & Fees & Charges Category
-- Migration: 20261205000001_open_price_corkage_item_and_fees_category.sql

-- 1. Add is_open_price flag to public.products
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS is_open_price BOOLEAN NOT NULL DEFAULT false;

-- 2. Seed 'Fees & Charges' category and 'Corkage Fee' open-price product
INSERT INTO public.categories (id, name, slug, sort_order)
VALUES ('c7777777-7777-7777-7777-777777777777', 'Fees & Charges', 'fees_charges', 99)
ON CONFLICT (id) DO UPDATE
SET name = 'Fees & Charges',
    slug = 'fees_charges',
    sort_order = 99;

-- Move canonical Event Door Charge into Fees & Charges
UPDATE public.products
SET category_id = 'c7777777-7777-7777-7777-777777777777'
WHERE id = 'd1000001-0000-0000-0000-000000000001'::uuid;

-- Seed canonical Corkage Fee product (default ₱500, open-price editable in Order Modal)
INSERT INTO public.products (
  id,
  name,
  category_id,
  base_price,
  station_target,
  is_available,
  is_open_price,
  description
)
VALUES (
  'c0000001-0000-0000-0000-000000000001'::uuid,
  'Corkage Fee',
  'c7777777-7777-7777-7777-777777777777'::uuid,
  500.00,
  'bar',
  true,
  true,
  'Outside bottle or food corkage (tap to set peso value)'
)
ON CONFLICT (id) DO UPDATE
SET name = 'Corkage Fee',
    category_id = 'c7777777-7777-7777-7777-777777777777'::uuid,
    is_available = true,
    is_open_price = true,
    description = 'Outside bottle or food corkage (tap to set peso value)';

-- 3. Update dispatch_order_with_selections to allow open-price / Corkage items and auto-mark SERVED
CREATE OR REPLACE FUNCTION public.dispatch_order_with_selections(
  p_order_id UUID,
  p_items JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_prod RECORD;
  v_var RECORD;
  v_var_temp TEXT;
  v_var_size TEXT;
  v_sel RECORD;
  v_opt RECORD;
  v_mod RECORD;
  v_mod_text TEXT;
  v_clean_mod_name TEXT;
  v_base_price NUMERIC(10,2);
  v_effective_unit_price NUMERIC(10,2);
  v_item_id UUID;
  v_status public.item_status;
  v_station_target public.station_target;
  v_inserted_items JSONB := '[]'::jsonb;
  v_assigned_groups RECORD;
  v_sel_count INT;
  v_min_req INT;
  v_max_req INT;
  v_is_door_charge BOOLEAN;
  v_is_corkage BOOLEAN;
  v_is_fee_item BOOLEAN;
  v_now TIMESTAMPTZ := now();
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.orders WHERE id = p_order_id) THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  FOR v_item IN SELECT * FROM jsonb_to_recordset(p_items) AS x(
    id UUID,
    product_id UUID,
    event_id UUID,
    variant_id UUID,
    temperature TEXT,
    size_label TEXT,
    quantity INT,
    unit_price NUMERIC,
    station_target TEXT,
    status TEXT,
    modifiers JSONB,
    notes TEXT,
    variant_selections JSONB,
    category_slug TEXT
  )
  LOOP
    v_var_temp := NULL;
    v_var_size := NULL;

    SELECT id, name, category_id, base_price, station_target, is_available, COALESCE(is_open_price, false) AS is_open_price
    INTO v_prod
    FROM public.products
    WHERE id = v_item.product_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % does not exist', v_item.product_id;
    END IF;

    v_is_door_charge := (
      v_prod.id = 'd1000001-0000-0000-0000-000000000001'::uuid
      OR v_item.category_slug = 'door_charge'
      OR v_prod.name ILIKE '%door charge%'
    );

    v_is_corkage := (
      v_prod.id = 'c0000001-0000-0000-0000-000000000001'::uuid
      OR v_item.category_slug = 'corkage'
      OR v_prod.name ILIKE '%corkage%'
    );

    v_is_fee_item := (v_is_door_charge OR v_is_corkage OR v_prod.is_open_price);

    IF v_is_fee_item AND v_item.unit_price IS NOT NULL AND v_item.unit_price >= 0 THEN
      v_base_price := v_item.unit_price;
    ELSE
      v_base_price := v_prod.base_price;
    END IF;

    IF v_item.variant_id IS NOT NULL THEN
      SELECT id, product_id, temperature, size_label, price, is_available
      INTO v_var
      FROM public.product_variants
      WHERE id = v_item.variant_id;

      IF NOT FOUND THEN
        RAISE EXCEPTION 'Variant % does not exist', v_item.variant_id;
      END IF;

      IF v_var.product_id != v_item.product_id THEN
        RAISE EXCEPTION 'Variant % belongs to product %, not %', v_item.variant_id, v_var.product_id, v_item.product_id;
      END IF;

      v_var_temp := v_var.temperature;
      v_var_size := v_var.size_label;
      v_base_price := v_var.price;
    END IF;

    v_effective_unit_price := v_base_price;

    IF NOT v_is_fee_item THEN
      FOR v_assigned_groups IN
        SELECT
          g.id AS group_id,
          g.name AS group_name,
          pga.is_required,
          pga.min_selections,
          pga.max_selections
        FROM public.product_variant_group_assignments pga
        JOIN public.product_variant_groups g ON g.id = pga.group_id
        WHERE pga.product_id = v_item.product_id
          AND g.is_active = true
      LOOP
        v_sel_count := 0;
        IF v_item.variant_selections IS NOT NULL AND jsonb_array_length(v_item.variant_selections) > 0 THEN
          SELECT COUNT(*) INTO v_sel_count
          FROM jsonb_to_recordset(v_item.variant_selections) AS s(group_id UUID, option_id UUID)
          WHERE s.group_id = v_assigned_groups.group_id;
        END IF;

        v_min_req := COALESCE(v_assigned_groups.min_selections, CASE WHEN v_assigned_groups.is_required THEN 1 ELSE 0 END);
        v_max_req := COALESCE(v_assigned_groups.max_selections, 1);

        IF v_sel_count < v_min_req THEN
          RAISE EXCEPTION 'Product "%" requires at least % selection(s) for flavor group "%" (received %)',
            v_prod.name, v_min_req, v_assigned_groups.group_name, v_sel_count;
        END IF;

        IF v_sel_count > v_max_req THEN
          RAISE EXCEPTION 'Product "%" permits at most % selection(s) for flavor group "%" (received %)',
            v_prod.name, v_max_req, v_assigned_groups.group_name, v_sel_count;
        END IF;
      END LOOP;

      IF v_item.variant_selections IS NOT NULL AND jsonb_array_length(v_item.variant_selections) > 0 THEN
        FOR v_sel IN SELECT * FROM jsonb_to_recordset(v_item.variant_selections) AS s(
          group_id UUID,
          option_id UUID
        )
        LOOP
          SELECT
            oa.price_delta,
            oa.is_available,
            o.name AS option_name
          INTO v_opt
          FROM public.product_variant_option_assignments oa
          JOIN public.product_variant_options o ON o.id = oa.option_id
          WHERE oa.product_id = v_item.product_id
            AND oa.option_id = v_sel.option_id
            AND o.group_id = v_sel.group_id
            AND o.is_active = true;

          IF NOT FOUND THEN
            RAISE EXCEPTION 'Option % is not valid or active for product % in group %', v_sel.option_id, v_item.product_id, v_sel.group_id;
          END IF;

          IF NOT v_opt.is_available THEN
            RAISE EXCEPTION 'Option % (%) is currently unavailable for %', v_opt.option_name, v_sel.option_id, v_prod.name;
          END IF;

          v_effective_unit_price := v_effective_unit_price + v_opt.price_delta;
        END LOOP;
      END IF;

      IF v_item.modifiers IS NOT NULL AND jsonb_array_length(v_item.modifiers) > 0 THEN
        FOR v_mod_text IN SELECT jsonb_array_elements_text(v_item.modifiers)
        LOOP
          v_clean_mod_name := regexp_replace(v_mod_text, '\s*\(\+[^\)]+\)\s*$', '');
          SELECT price_delta INTO v_mod
          FROM public.product_modifiers
          WHERE (product_id = v_item.product_id OR product_id IS NULL)
            AND name = v_clean_mod_name
          ORDER BY product_id NULLS LAST
          LIMIT 1;

          IF FOUND AND v_mod.price_delta IS NOT NULL THEN
            v_effective_unit_price := v_effective_unit_price + v_mod.price_delta;
          END IF;
        END LOOP;
      END IF;
    END IF;

    v_item_id := COALESCE(v_item.id, gen_random_uuid());

    IF v_is_door_charge OR v_is_corkage THEN
      v_status := 'SERVED'::public.item_status;
      v_station_target := 'bar'::public.station_target;
    ELSE
      v_status := COALESCE(NULLIF(upper(v_item.status), '')::public.item_status, 'PENDING'::public.item_status);
      v_station_target := COALESCE(NULLIF(lower(v_item.station_target), '')::public.station_target, v_prod.station_target, 'bar'::public.station_target);
    END IF;

    INSERT INTO public.order_items (
      id,
      order_id,
      product_id,
      event_id,
      variant_id,
      temperature,
      size_label,
      quantity,
      unit_price,
      station_target,
      status,
      modifiers,
      notes,
      is_depleted,
      delivered_at,
      state_changed_at
    ) VALUES (
      v_item_id,
      p_order_id,
      v_item.product_id,
      v_item.event_id,
      v_item.variant_id,
      COALESCE(v_item.temperature, v_var_temp),
      COALESCE(v_item.size_label, v_var_size),
      COALESCE(v_item.quantity, 1),
      v_effective_unit_price,
      v_station_target,
      v_status,
      COALESCE(v_item.modifiers, '[]'::jsonb),
      v_item.notes,
      false,
      CASE WHEN v_status = 'SERVED' THEN v_now ELSE NULL END,
      v_now
    )
    ON CONFLICT (id) DO NOTHING;

    IF v_item.variant_selections IS NOT NULL AND jsonb_array_length(v_item.variant_selections) > 0 THEN
      IF NOT EXISTS (SELECT 1 FROM public.order_item_variant_selections WHERE order_item_id = v_item_id) THEN
        FOR v_sel IN SELECT * FROM jsonb_to_recordset(v_item.variant_selections) AS s(
          group_id UUID,
          option_id UUID
        )
        LOOP
          SELECT
            oa.price_delta,
            g.name AS group_name,
            o.name AS option_name
          INTO v_opt
          FROM public.product_variant_option_assignments oa
          JOIN public.product_variant_options o ON o.id = oa.option_id
          JOIN public.product_variant_groups g ON g.id = o.group_id
          WHERE oa.product_id = v_item.product_id
            AND oa.option_id = v_sel.option_id
            AND o.group_id = v_sel.group_id;

          INSERT INTO public.order_item_variant_selections (
            order_item_id,
            product_id,
            group_id,
            option_id,
            group_name_snapshot,
            option_name_snapshot,
            price_delta_snapshot
          ) VALUES (
            v_item_id,
            v_item.product_id,
            v_sel.group_id,
            v_sel.option_id,
            v_opt.group_name,
            v_opt.option_name,
            v_opt.price_delta
          );
        END LOOP;
      END IF;
    END IF;

    v_inserted_items := v_inserted_items || jsonb_build_object(
      'id', v_item_id,
      'product_id', v_item.product_id,
      'unit_price', v_effective_unit_price,
      'status', v_status,
      'delivered_at', CASE WHEN v_status = 'SERVED' THEN v_now ELSE NULL END,
      'state_changed_at', v_now
    );
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'items', v_inserted_items
  );
END;
$$;

-- 4. Update get_financial_summary to include itemized Corkage alongside legacy Corkage without double-counting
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
  tab_itemized_corkage AS (
    SELECT
      o.tab_id,
      COALESCE(SUM(oi.unit_price * oi.quantity), 0.00) AS itemized_corkage
    FROM public.orders o
    JOIN public.order_items oi ON oi.order_id = o.id
    JOIN public.products prod ON prod.id = oi.product_id
    WHERE oi.status != 'CANCELLED'
      AND (
        prod.id = 'c0000001-0000-0000-0000-000000000001'::uuid
        OR (COALESCE(prod.is_open_price, false) = true AND prod.name ILIKE '%corkage%')
      )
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
      SUM(fb.tip_amount) AS tip_amount,
      (SUM(fb.amount) - SUM(fb.service_charge)) AS net_amount,
      GREATEST(0.00, (SUM(fb.amount) - SUM(fb.service_charge)) - SUM(fb.corkage_amount)) AS fnb_and_item_corkage_net,
      SUM(fb.stored_vatable_sales) AS stored_vatable_sales,
      SUM(fb.stored_vat_amount) AS stored_vat_amount,
      SUM(fb.stored_vat_exempt_sales) AS stored_vat_exempt_sales,
      BOOL_AND(fb.payment_method = 'COMP') AS is_comp,
      MAX(fb.computed_operating_mode) AS computed_operating_mode
    FROM filtered_base fb
    LEFT JOIN tab_itemized_corkage tic ON tic.tab_id = fb.tab_id
    GROUP BY fb.receipt_group_key
  ),
  computed AS (
    SELECT
      rg.*,
      (rg.legacy_corkage_amount + rg.itemized_corkage_amount) AS total_corkage_amount,
      (rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0) AS has_stored_bir,
      CASE
        WHEN rg.stored_vatable_sales > 0 OR rg.stored_vat_amount > 0 OR rg.stored_vat_exempt_sales > 0
          THEN rg.stored_vat_exempt_sales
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
      COALESCE(SUM(GREATEST(0.00, net_amount - total_corkage_amount)), 0.00) AS fnb_net_sales,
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
      COALESCE(SUM(row_vatable + row_vat_exempt), 0.00) AS net_sales_ex_vat,
      COALESCE(BOOL_OR(NOT has_stored_bir AND NOT is_comp AND fnb_and_item_corkage_net > 0), true) AS is_vat_estimated,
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
    'event_order_count', ta.event_order_count
  )
  INTO v_result
  FROM receipt_agg ra
  CROSS JOIN tender_agg ta;

  RETURN v_result;
END;
$$;
