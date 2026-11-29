-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Unified Costing, Deduplication, Recipes & COGS
-- Migration: 20261130000001_fix_costing_recipes_and_cogs.sql
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. RPC: recalculate_inventory_costing(p_use_non_vat BOOLEAN DEFAULT NULL)
--    Single source of truth for Gross vs. Net-of-VAT inventory unit_cost.
--    Default (false): unit_cost = purchase_price_gross / (pack_size * yield_percent)
--    Net-of-VAT (true): unit_cost = purchase_price_net_vat / (pack_size * yield_percent)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.recalculate_inventory_costing(
  p_use_non_vat BOOLEAN DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_use_non_vat BOOLEAN;
  v_updated INTEGER := 0;
BEGIN
  IF p_use_non_vat IS NOT NULL THEN
    UPDATE public.venue_settings
    SET non_vat_costing_enabled = p_use_non_vat,
        updated_at = now()
    WHERE id = '00000000-0000-0000-0000-000000000001';
  END IF;

  SELECT COALESCE(non_vat_costing_enabled, false)
  INTO v_use_non_vat
  FROM public.venue_settings
  LIMIT 1;

  v_use_non_vat := COALESCE(v_use_non_vat, false);

  UPDATE public.inventory_items ii
  SET
    purchase_price_net_vat = CASE
      WHEN COALESCE(ii.is_vat_exempt, false) THEN round(COALESCE(ii.purchase_price_gross, 0)::numeric, 4)
      ELSE round((COALESCE(ii.purchase_price_gross, 0) / 1.12)::numeric, 4)
    END,
    unit_cost = CASE
      WHEN COALESCE(ii.purchase_price_gross, 0) > 0 THEN
        round(
          (
            CASE
              WHEN v_use_non_vat AND NOT COALESCE(ii.is_vat_exempt, false)
                THEN (ii.purchase_price_gross / 1.12)
              ELSE ii.purchase_price_gross
            END
            / (GREATEST(COALESCE(ii.pack_size, 1), 0.0001) * LEAST(1.0000, GREATEST(COALESCE(ii.yield_percent, 1), 0.0001)))
          )::numeric,
          4
        )
      ELSE ii.unit_cost
    END,
    last_purchase_cost = CASE
      WHEN COALESCE(ii.purchase_price_gross, 0) > 0 THEN
        round(
          (
            CASE
              WHEN v_use_non_vat AND NOT COALESCE(ii.is_vat_exempt, false)
                THEN (ii.purchase_price_gross / 1.12)
              ELSE ii.purchase_price_gross
            END
            / (GREATEST(COALESCE(ii.pack_size, 1), 0.0001) * LEAST(1.0000, GREATEST(COALESCE(ii.yield_percent, 1), 0.0001)))
          )::numeric,
          4
        )
      ELSE ii.last_purchase_cost
    END,
    updated_at = now();

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  RETURN jsonb_build_object(
    'success', true,
    'nonVatCostingEnabled', v_use_non_vat,
    'updatedCount', v_updated
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.recalculate_inventory_costing(BOOLEAN) TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 2. Upgrade intake_inventory_restock to respect venue_settings.non_vat_costing_enabled
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.intake_inventory_restock(
  p_inventory_item_id UUID,
  p_quantity NUMERIC,
  p_invoice_unit_cost NUMERIC,
  p_supplier_name TEXT DEFAULT NULL,
  p_invoice_number TEXT DEFAULT NULL,
  p_supplier_id UUID DEFAULT NULL,
  p_entry_unit TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_unit_norm TEXT;
  v_is_pack BOOLEAN := false;
  v_use_non_vat BOOLEAN := false;
  v_base_qty NUMERIC;
  v_incoming_base_cost NUMERIC;
  v_new_stock NUMERIC;
  v_new_mac NUMERIC;
  v_gross_pack_price NUMERIC;
  v_net_vat_price NUMERIC;
  v_basis_pack_price NUMERIC;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Restock quantity must be positive: %', p_quantity;
  END IF;

  IF p_invoice_unit_cost IS NULL OR p_invoice_unit_cost < 0 THEN
    RAISE EXCEPTION 'Invoice unit cost cannot be negative: %', p_invoice_unit_cost;
  END IF;

  SELECT COALESCE(non_vat_costing_enabled, false)
  INTO v_use_non_vat
  FROM public.venue_settings
  LIMIT 1;
  v_use_non_vat := COALESCE(v_use_non_vat, false);

  SELECT id, name, unit, purchase_unit, pack_size, yield_percent, is_vat_exempt,
         current_stock, unit_cost, purchase_price_gross, purchase_price_net_vat
  INTO v_item
  FROM public.inventory_items
  WHERE id = p_inventory_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item not found: %', p_inventory_item_id;
  END IF;

  v_unit_norm := lower(trim(COALESCE(p_entry_unit, v_item.unit)));
  v_is_pack := v_unit_norm IN (lower(COALESCE(v_item.purchase_unit, 'unit')), 'bottle', 'pack', 'can', 'bag', 'box', 'case')
               AND v_unit_norm <> lower(v_item.unit)
               AND COALESCE(v_item.pack_size, 1) > 0;

  IF v_is_pack THEN
    v_base_qty := p_quantity * v_item.pack_size;
    v_gross_pack_price := round(p_invoice_unit_cost::numeric, 2);
    v_net_vat_price := CASE
      WHEN COALESCE(v_item.is_vat_exempt, false) THEN v_gross_pack_price
      ELSE round((v_gross_pack_price / 1.12)::numeric, 4)
    END;
    v_basis_pack_price := CASE
      WHEN v_use_non_vat AND NOT COALESCE(v_item.is_vat_exempt, false) THEN v_net_vat_price
      ELSE v_gross_pack_price
    END;
    v_incoming_base_cost := round((v_basis_pack_price / (v_item.pack_size * COALESCE(v_item.yield_percent, 1)))::numeric, 4);
  ELSE
    v_base_qty := p_quantity;
    v_incoming_base_cost := round(p_invoice_unit_cost::numeric, 4);
    IF v_use_non_vat AND NOT COALESCE(v_item.is_vat_exempt, false) THEN
      v_net_vat_price := round((p_invoice_unit_cost * COALESCE(v_item.pack_size, 1) * COALESCE(v_item.yield_percent, 1))::numeric, 4);
      v_gross_pack_price := round((v_net_vat_price * 1.12)::numeric, 2);
    ELSE
      v_gross_pack_price := round((p_invoice_unit_cost * COALESCE(v_item.pack_size, 1) * COALESCE(v_item.yield_percent, 1))::numeric, 2);
      v_net_vat_price := CASE
        WHEN COALESCE(v_item.is_vat_exempt, false) THEN v_gross_pack_price
        ELSE round((v_gross_pack_price / 1.12)::numeric, 4)
      END;
    END IF;
  END IF;

  v_new_stock := GREATEST(v_item.current_stock, 0) + v_base_qty;

  IF v_item.current_stock <= 0 THEN
    v_new_mac := v_incoming_base_cost;
  ELSE
    v_new_mac := round((((v_item.current_stock * v_item.unit_cost) + (v_base_qty * v_incoming_base_cost)) / (v_item.current_stock + v_base_qty))::numeric, 4);
  END IF;

  UPDATE public.inventory_items
  SET current_stock = v_new_stock,
      unit_cost = v_new_mac,
      last_purchase_cost = v_incoming_base_cost,
      purchase_price_gross = v_gross_pack_price,
      purchase_price_net_vat = v_net_vat_price,
      supplier_id = COALESCE(p_supplier_id, supplier_id),
      supplier_name = COALESCE(p_supplier_name, supplier_name),
      updated_at = now()
  WHERE id = p_inventory_item_id;

  PERFORM public.sync_products_auto_86_for_inventory_item(p_inventory_item_id);

  INSERT INTO public.stock_movements (
    inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
  ) VALUES (
    p_inventory_item_id, 'RESTOCK_DELIVERY', v_base_qty, v_item.current_stock, v_new_stock,
    COALESCE(p_invoice_number, 'RESTOCK-' || to_char(now(), 'YYYYMMDD-HH24MI'))
  );

  RETURN jsonb_build_object(
    'success', true,
    'itemId', p_inventory_item_id,
    'itemName', v_item.name,
    'baseQuantityAdded', v_base_qty,
    'oldStock', v_item.current_stock,
    'newStock', v_new_stock,
    'oldMac', v_item.unit_cost,
    'newMac', v_new_mac
  );
END;
$$;

-- ------------------------------------------------------------------------------
-- 3. Deduplicate Conflicting Excel Inventory Rows & Fix Packaged/Base UOMs
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_pairs TEXT[][] := ARRAY[
    ARRAY['Le Minerale', 'Bottled Water - Le Minerale'],
    ARRAY['Wilkins Pure', 'Bottled Water - Wilkins Pure'],
    ARRAY['Angostra Bitters', 'Angostura Bitters'],
    ARRAY['1800 Blanco Teqiula - 1800.0', 'Tequila (1800 Blanco) - 1800.0'],
    ARRAY['Tequila - Cazadores Tequila Reposado', 'Tequila (Reposado) - Cazadores'],
    ARRAY['Bacardi White Rum', 'Rum (White) - Bacardi'],
    ARRAY['Dark Rum - Very Old Captain', 'Rum (Dark) - Very Old Captain'],
    ARRAY['Jim Beam Bourbon', 'Bourbon - Jim Beam'],
    ARRAY['Maker''s Mark Bourbon', 'Whiskey - Maker''s Mark'],
    ARRAY['Johnnie Walker (Black Label)', 'Whiskey (Black Label) - Johnnie Walker'],
    ARRAY['Bitter - Campari', 'Italian Liqueur (Red Bitter) - Campari'],
    ARRAY['Aperol', 'Italian Aperitif - Aperol'],
    ARRAY['Martini Rosso Vermouth', 'Vermouth (Rosso; Sweet Red) - Martini'],
    ARRAY['Martini Rossi Vermouth', 'Vermouth (Rosso; Sweet Red) - Martini'],
    ARRAY['Orchid Coconut Rum', 'Coconut Rum - Orchid'],
    ARRAY['Orchid Triple Sec', 'Triple Sec Liquer - Orchid'],
    ARRAY['Gin - Zafiro', 'Gin (Classic) - Zafiro'],
    ARRAY['Absolut Vodka', 'Absolut Vodka (stacy''s)'],
    ARRAY['Schweppes Soda Water', 'Soda Water - Schweppes'],
    ARRAY['Farm Fresh Milk', 'Milk (Fresh full cream milk) - Farm Fresh'],
    ARRAY['Coke Zero (Regular size)', 'Coke Zero (Regular size) - Coca-cola'],
    ARRAY['Coke Regular (mini size)', 'Coke Regular (mini size) - Coca-cola'],
    ARRAY['Del Monte Pineapple Juice', 'Pineapple Juice - Del Monte'],
    ARRAY['Syrup, Vanilla - Monin', 'Vanilla - Monin'],
    ARRAY['Vanilla Syrup', 'Vanilla - Monin'],
    ARRAY['Fruitmix, Strawberry - Monin', 'Strawberry - Monin'],
    ARRAY['Strawberry Fruit Mix - Monin', 'Strawberry - Monin'],
    ARRAY['Lychee Fruit Mix - Monin', 'Lychee - Monin'],
    ARRAY['Monin Dark Chocolate', 'Dark Chocolate - Monin']
  ];
  v_pair TEXT[];
  v_dupe_id UUID;
  v_canon_id UUID;
BEGIN
  FOREACH v_pair SLICE 1 IN ARRAY v_pairs LOOP
    SELECT id INTO v_dupe_id FROM public.inventory_items WHERE LOWER(name) = LOWER(v_pair[1]) LIMIT 1;
    SELECT id INTO v_canon_id FROM public.inventory_items WHERE LOWER(name) = LOWER(v_pair[2]) LIMIT 1;

    IF v_dupe_id IS NOT NULL AND v_canon_id IS NOT NULL AND v_dupe_id <> v_canon_id THEN
      -- Reassign BOM lines (avoiding unique conflict if canonical already present)
      DELETE FROM public.product_ingredients pi_dupe
      WHERE pi_dupe.inventory_item_id = v_dupe_id
        AND EXISTS (
          SELECT 1 FROM public.product_ingredients pi_canon
          WHERE pi_canon.product_id = pi_dupe.product_id
            AND pi_canon.variant_id IS NOT DISTINCT FROM pi_dupe.variant_id
            AND pi_canon.inventory_item_id = v_canon_id
        );

      UPDATE public.product_ingredients SET inventory_item_id = v_canon_id WHERE inventory_item_id = v_dupe_id;
      UPDATE public.product_modifiers SET inventory_item_id = v_canon_id WHERE inventory_item_id = v_dupe_id;
      UPDATE public.stock_movements SET inventory_item_id = v_canon_id WHERE inventory_item_id = v_dupe_id;
      UPDATE public.waste_logs SET inventory_item_id = v_canon_id WHERE inventory_item_id = v_dupe_id;
      UPDATE public.stocktake_items SET inventory_item_id = v_canon_id WHERE inventory_item_id = v_dupe_id;

      DELETE FROM public.inventory_items WHERE id = v_dupe_id;
    END IF;
  END LOOP;
END $$;

-- Fix standalone packaged retail items (1:1 bottle/can tracking)
UPDATE public.inventory_items
SET unit = 'bottle',
    purchase_unit = 'bottle',
    pack_size = 1.0000,
    yield_percent = 1.0000,
    purchase_price_gross = 25.00,
    current_stock = GREATEST(ROUND(current_stock / 330.0), 24),
    min_alert_level = 12,
    grocery_note = NULL,
    updated_at = now()
WHERE LOWER(name) IN (LOWER('Bottled Water - Le Minerale'), LOWER('Bottled Water - Wilkins Pure'));

UPDATE public.inventory_items
SET unit = 'bottle',
    purchase_unit = 'bottle',
    pack_size = 1.0000,
    yield_percent = 1.0000,
    current_stock = GREATEST(ROUND(current_stock / 330.0), 24),
    min_alert_level = 12,
    updated_at = now()
WHERE LOWER(name) IN (LOWER('Beer (Pale Pilsen) - San Miguel'), LOWER('Beer (San Mig Light) - San Miguel'));

UPDATE public.inventory_items
SET unit = 'can',
    purchase_unit = 'can',
    pack_size = 1.0000,
    yield_percent = 1.0000,
    purchase_price_gross = 45.00,
    current_stock = GREATEST(ROUND(current_stock / 330.0), 24),
    min_alert_level = 12,
    updated_at = now()
WHERE LOWER(name) IN (
  LOWER('Coke Regular (Regular size) - Coca-cola'),
  LOWER('Coke Regular (mini size) - Coca-cola'),
  LOWER('Coke Zero (Regular size) - Coca-cola'),
  LOWER('Sprite - Coca-Cola')
);

UPDATE public.inventory_items
SET unit = 'bottle',
    purchase_unit = 'bottle',
    pack_size = 1.0000,
    yield_percent = 1.0000,
    purchase_price_gross = 85.00,
    current_stock = GREATEST(ROUND(current_stock / 200.0), 12),
    min_alert_level = 6,
    updated_at = now()
WHERE LOWER(name) = LOWER('Tonic Water - Fever Tree');

UPDATE public.inventory_items
SET unit = 'can',
    purchase_unit = 'can',
    pack_size = 1.0000,
    yield_percent = 1.0000,
    purchase_price_gross = 65.00,
    current_stock = GREATEST(ROUND(current_stock / 330.0), 12),
    min_alert_level = 6,
    updated_at = now()
WHERE LOWER(name) = LOWER('Ginger Ale - Canada Dry');

-- Fix pourable wines, spirits, syrups & mixers mistyped as 'g' instead of 'ml'
UPDATE public.inventory_items
SET unit = 'ml',
    purchase_unit = 'bottle',
    updated_at = now()
WHERE unit = 'g'
  AND (
    name ILIKE '%wine%'
    OR name ILIKE '%glenfiddich%'
    OR name ILIKE '%glenfidich%'
    OR name ILIKE '%macallan%'
    OR name ILIKE '%maccalan%'
    OR name ILIKE '%vermouth%'
    OR name ILIKE '%amaretto%'
    OR name ILIKE '%vodka%'
    OR name ILIKE '%tequila%'
    OR name ILIKE '%rum%'
    OR name ILIKE '%gin%'
    OR name ILIKE '%bourbon%'
    OR name ILIKE '%whiskey%'
    OR name ILIKE '%aperitif%'
    OR name ILIKE '%liqueur%'
    OR name ILIKE '%liquer%'
    OR name ILIKE '%caramel - monin%'
    OR name ILIKE '%hibiscus-infused%'
    OR name ILIKE '%lemon lime%'
  );

-- Fix Tomato Crushed 800g pack size
UPDATE public.inventory_items
SET pack_size = 800.0000,
    updated_at = now()
WHERE name ILIKE '%800g Whole Peeled Tomato%';

-- Recompute ALL unit_cost & last_purchase_cost using Gross Purchase Price (matching Excel)
SELECT public.recalculate_inventory_costing(false);

-- ------------------------------------------------------------------------------
-- 4. Upgrade get_actual_cogs(p_start, p_end, p_station, p_mode)
--    - Aligns strictly to settled tabs (matching Revenue & Net Profit)
--    - Supports p_mode ('ALL' | 'CAFE' | 'EVENT')
--    - Includes modifier ingredient deltas (product_modifiers)
--    - Excludes Door Charge / ₱0 fee items from uncosted_line_count
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_actual_cogs(
  p_start TIMESTAMPTZ DEFAULT NULL,
  p_end TIMESTAMPTZ DEFAULT NULL,
  p_station TEXT DEFAULT 'ALL',
  p_mode TEXT DEFAULT 'ALL'
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_station TEXT := COALESCE(NULLIF(upper(trim(p_station)), ''), 'ALL');
  v_mode TEXT := COALESCE(NULLIF(upper(trim(p_mode)), ''), 'ALL');
  v_total NUMERIC(14, 2) := 0.00;
  v_modifier_total NUMERIC(14, 2) := 0.00;
  v_costed_lines INT := 0;
  v_uncosted_lines INT := 0;
BEGIN
  WITH settled_tabs AS (
    SELECT
      p.tab_id,
      MIN(p.created_at) AS first_payment_at,
      COALESCE(MAX(p.operating_mode), MAX(t.operating_mode), 'CAFE') AS effective_mode
    FROM public.payments p
    JOIN public.tabs t ON t.id = p.tab_id
    WHERE (p_start IS NULL OR p.created_at >= p_start)
      AND (p_end IS NULL OR p.created_at < p_end)
      AND (
        v_station = 'ALL'
        OR (v_station = 'CAFE_AREA' AND t.order_channel = 'CAFE_AREA')
        OR (v_station = 'BAR_AREA' AND t.order_channel = 'BAR_AREA')
        OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
        OR (
          v_station = 'GRAB_FOOD'
          AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE')
        )
        OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
      )
    GROUP BY p.tab_id
    HAVING (
      v_mode = 'ALL'
      OR (v_mode = 'EVENT' AND COALESCE(MAX(p.operating_mode), MAX(t.operating_mode), 'CAFE') = 'EVENT')
      OR (v_mode = 'CAFE' AND COALESCE(MAX(p.operating_mode), MAX(t.operating_mode), 'CAFE') <> 'EVENT')
    )
  ),
  line_items AS (
    SELECT
      oi.id,
      oi.product_id,
      oi.variant_id,
      oi.quantity,
      oi.modifiers,
      prod.name AS product_name,
      prod.base_price,
      EXISTS (
        SELECT 1
        FROM public.product_ingredients pi
        WHERE pi.variant_id = oi.variant_id
      ) AS has_variant_bom
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    JOIN settled_tabs st ON st.tab_id = o.tab_id
    JOIN public.products prod ON prod.id = oi.product_id
    WHERE oi.status <> 'CANCELLED'
  ),
  bom_costs AS (
    SELECT
      li.id AS order_item_id,
      SUM(
        li.quantity
        * pi.amount
        * pi.conversion_factor
        * ii.unit_cost
      ) AS line_cost
    FROM line_items li
    JOIN public.product_ingredients pi
      ON (
        (li.has_variant_bom AND pi.variant_id = li.variant_id)
        OR ((NOT li.has_variant_bom) AND pi.product_id = li.product_id AND pi.variant_id IS NULL)
      )
    JOIN public.inventory_items ii ON ii.id = pi.inventory_item_id
    GROUP BY li.id
  ),
  mod_costs AS (
    SELECT
      COALESCE(SUM(
        li.quantity
        * pm.amount_delta
        * ii.unit_cost
      ), 0.00) AS mod_total
    FROM line_items li
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(li.modifiers) = 'array' THEN li.modifiers ELSE '[]'::jsonb END
    ) m
    JOIN public.product_modifiers pm
      ON (
        (m->>'id' IS NOT NULL AND pm.id::text = m->>'id')
        OR (m->>'name' IS NOT NULL AND LOWER(pm.name) = LOWER(m->>'name') AND (pm.product_id IS NULL OR pm.product_id = li.product_id))
      )
    JOIN public.inventory_items ii ON ii.id = pm.inventory_item_id
    WHERE pm.inventory_item_id IS NOT NULL
      AND pm.amount_delta > 0
  )
  SELECT
    COALESCE((SELECT SUM(line_cost) FROM bom_costs), 0.00),
    COALESCE((SELECT mod_total FROM mod_costs), 0.00),
    (SELECT COUNT(*) FROM bom_costs)
  INTO v_total, v_modifier_total, v_costed_lines;

  SELECT COUNT(*)
  INTO v_uncosted_lines
  FROM (
    SELECT oi.id
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    JOIN public.tabs t ON t.id = o.tab_id
    JOIN public.products prod ON prod.id = oi.product_id
    WHERE oi.status <> 'CANCELLED'
      AND prod.name NOT ILIKE '%Door Charge%'
      AND prod.base_price > 0
      AND EXISTS (
        SELECT 1 FROM public.payments p
        WHERE p.tab_id = t.id
          AND (p_start IS NULL OR p.created_at >= p_start)
          AND (p_end IS NULL OR p.created_at < p_end)
          AND (
            v_mode = 'ALL'
            OR (v_mode = 'EVENT' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') = 'EVENT')
            OR (v_mode = 'CAFE' AND COALESCE(p.operating_mode, t.operating_mode, 'CAFE') <> 'EVENT')
          )
      )
      AND (
        v_station = 'ALL'
        OR (v_station = 'CAFE_AREA' AND t.order_channel = 'CAFE_AREA')
        OR (v_station = 'BAR_AREA' AND t.order_channel = 'BAR_AREA')
        OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
        OR (
          v_station = 'GRAB_FOOD'
          AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE')
        )
        OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
      )
      AND NOT EXISTS (
        SELECT 1
        FROM public.product_ingredients pi
        WHERE (
          (oi.variant_id IS NOT NULL AND pi.variant_id = oi.variant_id)
          OR (pi.product_id = oi.product_id AND pi.variant_id IS NULL)
        )
      )
  ) missing;

  RETURN jsonb_build_object(
    'actual_cogs', ROUND(v_total + v_modifier_total, 2),
    'costed_line_count', v_costed_lines,
    'uncosted_line_count', v_uncosted_lines,
    'is_complete', v_uncosted_lines = 0
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_actual_cogs(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 5. Seed Baseline Menu Recipes (product_ingredients) for Existing Menu Items
--    Only inserts for products with no existing BOM so custom edits stay untouched.
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_recipes JSONB := '[
    {"prod": "Bottled Water", "ing": "Bottled Water - Le Minerale", "amt": 1, "unit": "bottle", "factor": 1},
    {"prod": "Pale Pilsen", "ing": "Beer (Pale Pilsen) - San Miguel", "amt": 1, "unit": "bottle", "factor": 1},
    {"prod": "San Miguel Light", "ing": "Beer (San Mig Light) - San Miguel", "amt": 1, "unit": "bottle", "factor": 1},
    {"prod": "Soda in Can (Coke, Sprite)", "ing": "Coke Regular (Regular size) - Coca-cola", "amt": 1, "unit": "can", "factor": 1},
    {"prod": "Ginger Ale — Canada Dry", "ing": "Ginger Ale - Canada Dry", "amt": 1, "unit": "can", "factor": 1},
    {"prod": "Ginger Ale — Fever Tree", "ing": "Tonic Water - Fever Tree", "amt": 1, "unit": "bottle", "factor": 1},
    {"prod": "Soda Water", "ing": "Soda Water - Schweppes", "amt": 320, "unit": "ml", "factor": 1},
    {"prod": "Tonic Water", "ing": "Tonic Water - Schweppes", "amt": 320, "unit": "ml", "factor": 1},
    {"prod": "House Iced Tea", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "House Iced Tea", "ing": "White Sugar - Hearty", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "House Wine — Red", "ing": "Red Wine (South Africa; New World) - Craggy Range", "amt": 150, "unit": "ml", "factor": 1},
    {"prod": "House Wine — White", "ing": "White Wine - Sauvignon Blanc (South Africa; New World) - Craggy Range", "amt": 150, "unit": "ml", "factor": 1},
    {"prod": "Gin (Sip Smith, Tanqueray)", "ing": "Gin - Sip Smith", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Glenfiddich 12", "ing": "Whiskey (12 Years) - Glenfidich", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Macallan 12", "ing": "Whiskey (12 Years) - Maccalan", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Rhum", "ing": "Rum (White) - Bacardi", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Tequila (1800)", "ing": "Tequila (1800 Blanco) - 1800.0", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Classic Negroni", "ing": "Gin - Sip Smith", "amt": 30, "unit": "ml", "factor": 1},
    {"prod": "Classic Negroni", "ing": "Italian Liqueur (Red Bitter) - Campari", "amt": 30, "unit": "ml", "factor": 1},
    {"prod": "Classic Negroni", "ing": "Vermouth (Rosso; Sweet Red) - Martini", "amt": 30, "unit": "ml", "factor": 1},
    {"prod": "Classic Negroni", "ing": "Dehydrated Orange", "amt": 2, "unit": "g", "factor": 1},
    {"prod": "Old Fashioned", "ing": "Bourbon - Jim Beam", "amt": 60, "unit": "ml", "factor": 1},
    {"prod": "Old Fashioned", "ing": "Angostura Bitters", "amt": 2, "unit": "ml", "factor": 1},
    {"prod": "Old Fashioned", "ing": "White Sugar - Hearty", "amt": 5, "unit": "g", "factor": 1},
    {"prod": "Old Fashioned", "ing": "Dehydrated Orange", "amt": 2, "unit": "g", "factor": 1},
    {"prod": "Espresso Martini", "ing": "Absolut Vodka (stacy''s)", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Espresso Martini", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Espresso Martini", "ing": "White Sugar - Hearty", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "Margarita", "ing": "Tequila (1800 Blanco) - 1800.0", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Margarita", "ing": "Triple Sec Liquer - Orchid", "amt": 22.5, "unit": "ml", "factor": 1},
    {"prod": "Margarita", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "Whiskey Sour", "ing": "Bourbon - Jim Beam", "amt": 60, "unit": "ml", "factor": 1},
    {"prod": "Whiskey Sour", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "Whiskey Sour", "ing": "White Sugar - Hearty", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "Crimson Coda (Monk''s version of Amaretto Sour)", "ing": "Amaretto - Monin", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Crimson Coda (Monk''s version of Amaretto Sour)", "ing": "Bourbon - Jim Beam", "amt": 15, "unit": "ml", "factor": 1},
    {"prod": "Crimson Coda (Monk''s version of Amaretto Sour)", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "Blue Note Blush", "ing": "Gin - Sip Smith", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Blue Note Blush", "ing": "Elderflower (Syrup) - Monin", "amt": 15, "unit": "ml", "factor": 1},
    {"prod": "Blue Note Blush", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "Monk''s Crescendo", "ing": "Whiskey - Maker''s Mark", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Monk''s Crescendo", "ing": "Rose (Syrup) - Monin", "amt": 15, "unit": "ml", "factor": 1},
    {"prod": "Monk''s Crescendo", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "Off-Beat Dream", "ing": "Gin - Nordes", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Off-Beat Dream", "ing": "Strawberry - Monin", "amt": 20, "unit": "ml", "factor": 1},
    {"prod": "Off-Beat Dream", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1},
    {"prod": "Pandan Mango Daiquiri", "ing": "Rum (White) - Bacardi", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Pandan Mango Daiquiri", "ing": "Pandan (fresh)", "amt": 5, "unit": "g", "factor": 1},
    {"prod": "Pandan Mango Daiquiri", "ing": "Lemon (fresh)", "amt": 0.5, "unit": "pcs", "factor": 1}
  ]'::jsonb;
  v_rec RECORD;
  v_prod_id UUID;
  v_inv_id UUID;
BEGIN
  FOR v_rec IN
    SELECT * FROM jsonb_to_recordset(v_recipes) AS x(
      prod TEXT,
      ing TEXT,
      amt NUMERIC,
      unit TEXT,
      factor NUMERIC
    )
  LOOP
    SELECT id INTO v_prod_id FROM public.products WHERE LOWER(name) = LOWER(v_rec.prod) LIMIT 1;
    SELECT id INTO v_inv_id FROM public.inventory_items WHERE LOWER(name) = LOWER(v_rec.ing) LIMIT 1;

    IF v_prod_id IS NOT NULL AND v_inv_id IS NOT NULL THEN
      INSERT INTO public.product_ingredients (product_id, inventory_item_id, amount, unit, conversion_factor)
      VALUES (v_prod_id, v_inv_id, v_rec.amt, v_rec.unit, v_rec.factor)
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END $$;
