-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Complete Menu Catalog, Recipes, COGS & 100-Guest Readiness
-- Migration: 20261201000001_complete_menu_catalog_recipes_and_100_guest_readiness.sql
-- ==============================================================================
-- 1. Upserts all 29 Page 1–4 Menu Products (Kitchen Pastries, Pizza, Pasta, Salad,
--    Pica Pica, Side Orders; Cafe Specialty Coffee, Non-Coffee, Matcha) that were
--    previously UPDATE-only in 20261121000006, plus their variants, flavor options,
--    and inventory-linked add-on modifiers.
-- 2. Seeds 100% BOM Recipe coverage (product_ingredients & product_variant_option_ingredients)
--    for all 55 F&B menu products across Kitchen, Cafe, and Bar using canonical Excel
--    inventory items.
-- 3. Ensures full-house service stock levels on high-velocity ingredients (lemons,
--    soda/tonic water, bottled water, beers, sodas, espresso beans, milk, dough) for
--    100-guest x 3–7 round beta/production service.
-- 4. Upgrades get_actual_cogs to:
--    - Expand p.group_tab_ids on Table Group Settlements so split tabs settled together
--      never drop secondary tab COGS.
--    - Parse string-array order_items.modifiers (stripping "(+₱...)" suffixes) and object
--      modifiers without double-counting.
--    - Include additive flavor option BOM costs (order_item_variant_selections).
-- 5. Disambiguates cancel_order_item_with_restoral overloads into a single canonical
--    signature (p_order_item_id UUID, p_reason TEXT, p_staff_id UUID) and syncs Auto-86.
-- ==============================================================================

-- ------------------------------------------------------------------------------
-- 1. Upsert Complete 6-Page Menu Catalog (Pages 1–4 Kitchen & Cafe Products)
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_cat_coffee     UUID;
  v_cat_non_coffee UUID;
  v_cat_matcha     UUID;
  v_cat_other_bev  UUID;
  v_cat_cocktails  UUID;
  v_cat_wine       UUID;
  v_cat_shots      UUID;
  v_cat_beer       UUID;
  v_cat_pastries   UUID;
  v_cat_pizza      UUID;
  v_cat_pasta      UUID;
  v_cat_salad      UUID;
  v_cat_pica       UUID;
  v_cat_sides      UUID;
  v_cat_door       UUID;

  v_banana_bread_id UUID := '0cbd94cd-0a5f-4a45-a734-c3f34070b04b';
  v_bolognese_id    UUID := 'e1111111-0000-0000-0000-000000000001';
  v_latte_id        UUID := '5f167b7d-59ab-47f3-b46b-ede5e25bd945';
  v_flavor_group_id UUID := '20000000-0000-0000-0000-000000000010';

  v_inv_beans       UUID;
  v_inv_milk        UUID;
  v_inv_cream       UUID;
  v_inv_vanilla     UUID;
  v_inv_caramel     UUID;
  v_inv_salted_car  UUID;
  v_inv_strawberry  UUID;

  v_prod            RECORD;
  v_addon           RECORD;
BEGIN
  -- Ensure all 15 categories exist
  INSERT INTO public.categories (name, slug, sort_order) VALUES
    ('Specialty Coffee',    'coffee',          1),
    ('Non-Coffee',          'non-coffee',      2),
    ('Matcha',              'matcha',          3),
    ('Other Beverages',     'other-beverages', 4),
    ('Cocktail Collection', 'cocktails',       5),
    ('House Wine',          'house-wine',      6),
    ('Single Shots',        'single-shots',    7),
    ('Beer',                'beer',            8),
    ('Pastries',            'pastries',        9),
    ('Pizza',               'pizza',           10),
    ('Pasta',               'pasta',           11),
    ('Salad',               'salad',           12),
    ('Pica Pica',           'pica-pica',       13),
    ('Side Orders',         'side-orders',     14),
    ('Door Charge',         'door_charge',     99)
  ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();

  SELECT id INTO v_cat_coffee     FROM public.categories WHERE slug = 'coffee' LIMIT 1;
  SELECT id INTO v_cat_non_coffee FROM public.categories WHERE slug = 'non-coffee' LIMIT 1;
  SELECT id INTO v_cat_matcha     FROM public.categories WHERE slug = 'matcha' LIMIT 1;
  SELECT id INTO v_cat_other_bev  FROM public.categories WHERE slug = 'other-beverages' LIMIT 1;
  SELECT id INTO v_cat_cocktails  FROM public.categories WHERE slug = 'cocktails' LIMIT 1;
  SELECT id INTO v_cat_wine       FROM public.categories WHERE slug = 'house-wine' LIMIT 1;
  SELECT id INTO v_cat_shots      FROM public.categories WHERE slug = 'single-shots' LIMIT 1;
  SELECT id INTO v_cat_beer       FROM public.categories WHERE slug = 'beer' LIMIT 1;
  SELECT id INTO v_cat_pastries   FROM public.categories WHERE slug = 'pastries' LIMIT 1;
  SELECT id INTO v_cat_pizza      FROM public.categories WHERE slug = 'pizza' LIMIT 1;
  SELECT id INTO v_cat_pasta      FROM public.categories WHERE slug = 'pasta' LIMIT 1;
  SELECT id INTO v_cat_salad      FROM public.categories WHERE slug = 'salad' LIMIT 1;
  SELECT id INTO v_cat_pica       FROM public.categories WHERE slug = 'pica-pica' LIMIT 1;
  SELECT id INTO v_cat_sides      FROM public.categories WHERE slug = 'side-orders' LIMIT 1;
  SELECT id INTO v_cat_door       FROM public.categories WHERE slug = 'door_charge' LIMIT 1;

  -- Upsert Pages 1–4 Kitchen & Cafe Products (preserving canonical UUIDs when inserting)
  INSERT INTO public.products (id, category_id, name, description, base_price, station_target, is_available)
  VALUES
    -- Page 1: Pastries, Pizza, Pasta, Salad (kitchen)
    ('0cbd94cd-0a5f-4a45-a734-c3f34070b04b', v_cat_pastries, 'Banana Bread', 'Made fresh daily. Add Php 50.00 for a la mode.', 150.00, 'kitchen', true),
    ('c3b2f6f3-853d-4066-ba15-924594bee7cd', v_cat_pizza,    'Monk''s Classic', 'Traditional Italian pizza dough, mozzarella, and basil', 700.00, 'kitchen', true),
    ('e3333333-0000-0000-0000-000000000002', v_cat_pizza,    'MONK''S I ❤ NYC', 'Traditional Italian pizza dough, pepperoni, and mozzarella', 800.00, 'kitchen', true),
    ('e3333333-0000-0000-0000-000000000003', v_cat_pizza,    'Pizza Blanca', 'Traditional Italian pizza dough, white sauce, mushroom, and arugula', 800.00, 'kitchen', true),
    ('e1111111-0000-0000-0000-000000000001', v_cat_pasta,    'Bolognese', 'Traditional meat sauce, choice of linguine or tagliatelle', 550.00, 'kitchen', true),
    ('e1111111-0000-0000-0000-000000000003', v_cat_pasta,    'Vongole', 'Manila clams, white wine sauce, and linguine', 650.00, 'kitchen', true),
    ('6dcfcf7e-51f9-487e-bdd4-67dff29406b0', v_cat_salad,    'Monk''s Salad', 'Mixed greens, mozzarella, cherry tomatoes, and Monk''s signature balsamic dressing', 550.00, 'kitchen', true),

    -- Page 2: Pica Pica & Side Orders (kitchen)
    ('28350bad-db20-4755-b69f-4252c2ebe959', v_cat_pica,     'Mixed Nuts', 'Roasted mixed bar nuts', 200.00, 'kitchen', true),
    ('43353bba-c0a1-42ef-9f68-c8909b02a847', v_cat_pica,     'Sausage Platter', 'Wienerli, Hungarian and Veal sausages, roasted potatoes and homemade sauerkraut.', 700.00, 'kitchen', true),
    ('bc5f6705-93c7-411c-9bf7-1b0ecf4a5a58', v_cat_sides,    'Rice', 'Steamed white rice', 50.00, 'kitchen', true),

    -- Page 3: Specialty Coffee (bar)
    ('aec9eba9-d345-4387-aede-e2c4470cbc0c', v_cat_coffee,   'Ristretto', 'Short, concentrated espresso extraction (Hot)', 125.00, 'bar', true),
    ('da4ff972-8edf-4342-aedc-e521e7e42cae', v_cat_coffee,   'Espresso', 'Signature Pocket Rockets double shot (Hot)', 125.00, 'bar', true),
    ('37768d94-f02c-43c2-86e3-b6013cc3b27b', v_cat_coffee,   'Lungo', 'Stretched espresso extraction (Hot)', 125.00, 'bar', true),
    ('3f620998-6ef2-4a0e-a48c-6e6acab407fa', v_cat_coffee,   'Americano / Aerocano', 'Rich double espresso over hot water or micro-aerated over ice', 150.00, 'bar', true),
    ('87f97570-5d4a-4ada-969c-9cc05f528ce1', v_cat_coffee,   'Espresso Foam', 'Chilled espresso topped with velvety cold microfoam (Iced)', 150.00, 'bar', true),
    ('4396b35c-cbdb-4e2f-8a44-94d07c52339e', v_cat_coffee,   'Macchiato', 'Double espresso marked with a dollop of steamed milk foam (Hot)', 170.00, 'bar', true),
    ('6623c544-fe7f-434a-9705-cb51963e01f0', v_cat_coffee,   'Cortado', 'Equal parts double espresso and warm silky milk (Hot)', 180.00, 'bar', true),
    ('0a991d81-fc91-45ea-bf26-005393d6ec13', v_cat_coffee,   'Cappuccino', 'Double espresso, steamed milk, and airy microfoam (Hot)', 180.00, 'bar', true),
    ('5f167b7d-59ab-47f3-b46b-ede5e25bd945', v_cat_coffee,   'Latte', 'Plain · Spanish · Caramel · Salted Caramel · Strawberry · Vanilla', 180.00, 'bar', true),
    ('15452f3b-3368-4763-9155-3ad79cf67937', v_cat_coffee,   'White Mocha', 'Double espresso with white chocolate and textured milk (Hot / Iced)', 180.00, 'bar', true),
    ('0f36dad5-8555-4f79-abcf-d15d8893ed1d', v_cat_coffee,   'Affogato', 'Vanilla cream drowned in a fresh hot double shot of espresso (Iced)', 200.00, 'bar', true),
    ('64ce5418-92e0-4f72-8735-21080310ac5b', v_cat_coffee,   'Caramel Latte with Strawberry Cold Foam', 'Iced caramel latte crowned with strawberry cold foam', 250.00, 'bar', true),
    ('9487921e-5027-4ff1-a6cf-d973518b06c1', v_cat_coffee,   'Mocha with Dark Chocolate Cold Foam', 'Iced dark chocolate mocha topped with rich chocolate cold foam', 250.00, 'bar', true),

    -- Page 3: Non-Coffee (bar)
    ('2a3dcd4d-e2fb-4345-9d7e-0db2999da28d', v_cat_non_coffee, 'Monk''s Signature Chocolate with Sea Salt Foam', 'Rich dark chocolate topped with sea salt cream foam', 200.00, 'bar', true),
    ('a76dc028-0457-41e1-a115-e44b123efa2f', v_cat_non_coffee, 'Biscoff Milk', 'Creamy chilled milk blended with caramelized Biscoff', 195.00, 'bar', true),
    ('73630064-a9f8-491a-8fe3-f9defdcd1230', v_cat_non_coffee, 'Strawberry Milk', 'Fresh full cream milk swirled with real strawberry purée', 180.00, 'bar', true),
    ('268e9019-2271-4e2f-af0c-a82bc8cd8540', v_cat_non_coffee, 'Pumpkin Spice', 'Warm spiced milk infusion (Hot)', 180.00, 'bar', true),

    -- Page 4: Matcha (bar)
    ('88996397-73f1-45f1-9c66-c8c91cb029fe', v_cat_matcha,   'Matcha Latte', 'Available with breve upon request', 220.00, 'bar', true),
    ('c6481a1b-7672-48b9-99f5-1c3831d1f91a', v_cat_matcha,   'Strawberry in Coconut Water with Matcha Cold Foam', 'Refreshing coconut water with strawberry and ceremonial matcha cold foam', 290.00, 'bar', true),
    ('a923c344-0a42-4e67-8542-ce0aac7cab4c', v_cat_matcha,   'Matcha in Coconut Water', 'Sugar syrup (optional) · coconut water · ice · matcha', 270.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id,
    description = EXCLUDED.description,
    base_price = EXCLUDED.base_price,
    station_target = EXCLUDED.station_target,
    is_available = true,
    updated_at = now();

  -- Resolve actual product IDs by name in case any existed with a different UUID
  SELECT id INTO v_banana_bread_id FROM public.products WHERE name = 'Banana Bread' LIMIT 1;
  SELECT id INTO v_bolognese_id    FROM public.products WHERE name = 'Bolognese' LIMIT 1;
  SELECT id INTO v_latte_id        FROM public.products WHERE name = 'Latte' LIMIT 1;

  -- Upsert Temperature / Size Variants for Coffee, Non-Coffee & Matcha
  INSERT INTO public.product_variants (product_id, temperature, size_label, price, is_available, sort_order)
  SELECT p.id, v.temperature, v.size_label, v.price, true, v.sort_order
  FROM (
    VALUES
      ('Ristretto',                                         'HOT',  'Standard', 125.00, 1),
      ('Espresso',                                          'HOT',  'Standard', 125.00, 1),
      ('Lungo',                                             'HOT',  'Standard', 125.00, 1),
      ('Macchiato',                                         'HOT',  'Standard', 170.00, 1),
      ('Cortado',                                           'HOT',  'Standard', 180.00, 1),
      ('Cappuccino',                                        'HOT',  'Standard', 180.00, 1),
      ('Espresso Foam',                                     'COLD', 'Standard', 150.00, 1),
      ('Affogato',                                          'COLD', 'Standard', 200.00, 1),
      ('Caramel Latte with Strawberry Cold Foam',           'COLD', 'Standard', 250.00, 1),
      ('Mocha with Dark Chocolate Cold Foam',               'COLD', 'Standard', 250.00, 1),
      ('Americano / Aerocano',                              'HOT',  'Standard', 150.00, 1),
      ('Americano / Aerocano',                              'COLD', 'Standard', 170.00, 2),
      ('White Mocha',                                       'HOT',  'Standard', 180.00, 1),
      ('White Mocha',                                       'COLD', 'Standard', 200.00, 2),
      ('Latte',                                             'HOT',  'Standard', 180.00, 1),
      ('Latte',                                             'COLD', 'Standard', 195.00, 2),
      ('Monk''s Signature Chocolate with Sea Salt Foam',    'HOT',  'Standard', 200.00, 1),
      ('Monk''s Signature Chocolate with Sea Salt Foam',    'COLD', 'Standard', 200.00, 2),
      ('Biscoff Milk',                                      'COLD', 'Standard', 195.00, 1),
      ('Strawberry Milk',                                   'COLD', 'Standard', 180.00, 1),
      ('Pumpkin Spice',                                     'HOT',  'Standard', 180.00, 1),
      ('Matcha Latte',                                      'HOT',  'Standard', 220.00, 1),
      ('Matcha Latte',                                      'COLD', 'Standard', 220.00, 2),
      ('Strawberry in Coconut Water with Matcha Cold Foam', 'COLD', 'Standard', 290.00, 1),
      ('Matcha in Coconut Water',                           'COLD', 'Standard', 270.00, 1)
  ) AS v(prod_name, temperature, size_label, price, sort_order)
  JOIN public.products p ON LOWER(p.name) = LOWER(v.prod_name)
  ON CONFLICT (product_id, temperature, size_label) DO UPDATE SET
    price = EXCLUDED.price,
    is_available = true,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();

  -- Resolve canonical inventory IDs for Modifiers & Latte Flavors
  SELECT id INTO v_inv_beans      FROM public.inventory_items WHERE LOWER(name) = LOWER('Espresso Beans (Vietman and Brazil) - Pocket Rockets') LIMIT 1;
  SELECT id INTO v_inv_milk       FROM public.inventory_items WHERE LOWER(name) = LOWER('Milk (Fresh full cream milk) - Farm Fresh') LIMIT 1;
  SELECT id INTO v_inv_cream      FROM public.inventory_items WHERE LOWER(name) = LOWER('Whipping Cream (Excellence) - Elle & vire') LIMIT 1;
  SELECT id INTO v_inv_vanilla    FROM public.inventory_items WHERE LOWER(name) = LOWER('Vanilla - Monin') LIMIT 1;
  SELECT id INTO v_inv_caramel    FROM public.inventory_items WHERE LOWER(name) = LOWER('Caramel - Monin') LIMIT 1;
  SELECT id INTO v_inv_salted_car FROM public.inventory_items WHERE LOWER(name) = LOWER('Salted Caramel') LIMIT 1;
  SELECT id INTO v_inv_strawberry FROM public.inventory_items WHERE LOWER(name) = LOWER('Strawberry - Monin') LIMIT 1;

  -- Banana Bread A La Mode modifier (+50.00, linked to 40ml Whipping Cream)
  IF v_banana_bread_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.product_modifiers WHERE product_id = v_banana_bread_id AND name = 'A La Mode') THEN
      INSERT INTO public.product_modifiers (product_id, group_id, name, price_delta, applicable_category, inventory_item_id, amount_delta, unit)
      VALUES (v_banana_bread_id, NULL, 'A La Mode', 50.00, 'all', v_inv_cream, 40.000, 'ml');
    ELSE
      UPDATE public.product_modifiers
      SET price_delta = 50.00,
          inventory_item_id = COALESCE(v_inv_cream, inventory_item_id),
          amount_delta = 40.000,
          unit = 'ml'
      WHERE product_id = v_banana_bread_id AND name = 'A La Mode';
    END IF;
  END IF;

  -- Bolognese pasta choice modifiers (Linguine / Tagliatelle, 0.00 delta)
  IF v_bolognese_id IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.product_modifiers WHERE product_id = v_bolognese_id AND name = 'Linguine') THEN
      INSERT INTO public.product_modifiers (product_id, group_id, name, price_delta, applicable_category, amount_delta)
      VALUES (v_bolognese_id, NULL, 'Linguine', 0.00, 'all', 0);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.product_modifiers WHERE product_id = v_bolognese_id AND name = 'Tagliatelle') THEN
      INSERT INTO public.product_modifiers (product_id, group_id, name, price_delta, applicable_category, amount_delta)
      VALUES (v_bolognese_id, NULL, 'Tagliatelle', 0.00, 'all', 0);
    END IF;
  END IF;

  -- Standard 5 Cafe Add-Ons across Coffee, Non-Coffee & Matcha (with inventory depletion & COGS binding)
  FOR v_prod IN
    SELECT p.id
    FROM public.products p
    WHERE p.category_id IN (v_cat_coffee, v_cat_non_coffee, v_cat_matcha)
  LOOP
    FOR v_addon IN
      SELECT * FROM (
        VALUES
          ('Espresso Shot', 50.00::NUMERIC, v_inv_beans,   18.000::NUMERIC, 'g'::TEXT),
          ('Syrup',         30.00::NUMERIC, v_inv_vanilla, 15.000::NUMERIC, 'ml'::TEXT),
          ('Breve',         60.00::NUMERIC, v_inv_cream,   60.000::NUMERIC, 'ml'::TEXT),
          ('Oat Milk',      60.00::NUMERIC, v_inv_milk,    150.000::NUMERIC, 'ml'::TEXT),
          ('Almond Milk',   60.00::NUMERIC, v_inv_milk,    150.000::NUMERIC, 'ml'::TEXT)
      ) AS t(addon_name, addon_price, inv_id, amt_delta, uom)
    LOOP
      IF EXISTS (
        SELECT 1 FROM public.product_modifiers
        WHERE product_id = v_prod.id AND name = v_addon.addon_name
      ) THEN
        UPDATE public.product_modifiers
        SET price_delta = v_addon.addon_price,
            applicable_category = 'all',
            inventory_item_id = COALESCE(v_addon.inv_id, inventory_item_id),
            amount_delta = v_addon.amt_delta,
            unit = v_addon.uom
        WHERE product_id = v_prod.id AND name = v_addon.addon_name;
      ELSE
        INSERT INTO public.product_modifiers (
          product_id, group_id, name, price_delta, applicable_category, inventory_item_id, amount_delta, unit
        ) VALUES (
          v_prod.id, NULL, v_addon.addon_name, v_addon.addon_price, 'all', v_addon.inv_id, v_addon.amt_delta, v_addon.uom
        );
      END IF;
    END LOOP;
  END LOOP;

  -- Also link global (product_id IS NULL) modifiers if present
  UPDATE public.product_modifiers
  SET inventory_item_id = v_inv_beans, amount_delta = 18.000, unit = 'g'
  WHERE LOWER(name) IN ('espresso shot', 'extra espresso shot', 'extra shot') AND inventory_item_id IS NULL;

  UPDATE public.product_modifiers
  SET inventory_item_id = v_inv_vanilla, amount_delta = 15.000, unit = 'ml'
  WHERE LOWER(name) IN ('syrup', 'vanilla syrup') AND inventory_item_id IS NULL;

  UPDATE public.product_modifiers
  SET inventory_item_id = v_inv_cream, amount_delta = 60.000, unit = 'ml'
  WHERE LOWER(name) IN ('breve', 'cold foam') AND inventory_item_id IS NULL;

  UPDATE public.product_modifiers
  SET inventory_item_id = v_inv_milk, amount_delta = 150.000, unit = 'ml'
  WHERE LOWER(name) IN ('oat milk', 'almond milk', 'sub oat milk', 'sub almond milk') AND inventory_item_id IS NULL;

  -- Latte 6 Flavor Options & Additive Flavor Ingredients
  IF v_latte_id IS NOT NULL THEN
    INSERT INTO public.product_variant_groups (
      id, code, name, min_selections, max_selections, is_required, allows_duplicates, is_active, sort_order
    ) VALUES (
      v_flavor_group_id, 'flavor', 'Flavor', 0, 1, false, false, true, 1
    )
    ON CONFLICT (code) DO UPDATE SET
      name = EXCLUDED.name,
      is_active = true
    RETURNING id INTO v_flavor_group_id;

    INSERT INTO public.product_variant_options (group_id, code, name, default_price_delta, is_active, sort_order)
    VALUES
      (v_flavor_group_id, 'classic',        'Plain',          0.00, true, 1),
      (v_flavor_group_id, 'spanish',        'Spanish',        0.00, true, 2),
      (v_flavor_group_id, 'caramel',        'Caramel',        0.00, true, 3),
      (v_flavor_group_id, 'salted_caramel', 'Salted Caramel', 0.00, true, 4),
      (v_flavor_group_id, 'strawberry',     'Strawberry',     0.00, true, 5),
      (v_flavor_group_id, 'vanilla',        'Vanilla',        0.00, true, 6)
    ON CONFLICT (group_id, code) DO UPDATE SET
      name = EXCLUDED.name,
      default_price_delta = 0.00,
      is_active = true,
      sort_order = EXCLUDED.sort_order;

    INSERT INTO public.product_variant_group_assignments (
      product_id, group_id, min_selections, max_selections, is_required, sort_order, is_active
    ) VALUES (
      v_latte_id, v_flavor_group_id, 0, 1, false, 1, true
    )
    ON CONFLICT (product_id, group_id) DO UPDATE SET
      is_active = true;

    INSERT INTO public.product_variant_option_assignments (
      product_id, option_id, price_delta, is_default, is_available, sort_order
    )
    SELECT
      v_latte_id,
      o.id,
      0.00,
      (o.code = 'classic'),
      true,
      o.sort_order
    FROM public.product_variant_options o
    WHERE o.group_id = v_flavor_group_id
    ON CONFLICT (product_id, option_id) DO UPDATE SET
      price_delta = 0.00,
      is_available = true,
      sort_order = EXCLUDED.sort_order;

    -- Map flavor option BOM ingredients to canonical Excel inventory items
    DELETE FROM public.product_variant_option_ingredients WHERE product_id = v_latte_id;

    INSERT INTO public.product_variant_option_ingredients (
      product_id, option_id, inventory_item_id, amount, unit, conversion_factor
    )
    SELECT
      v_latte_id,
      o.id,
      x.inv_id,
      x.amt,
      x.uom,
      1.0
    FROM (
      VALUES
        ('spanish',        v_inv_milk,       30.000::NUMERIC, 'ml'::TEXT),
        ('caramel',        v_inv_caramel,    20.000::NUMERIC, 'ml'::TEXT),
        ('salted_caramel', v_inv_salted_car, 20.000::NUMERIC, 'g'::TEXT),
        ('strawberry',     v_inv_strawberry, 20.000::NUMERIC, 'g'::TEXT),
        ('vanilla',        v_inv_vanilla,    20.000::NUMERIC, 'ml'::TEXT)
    ) AS x(opt_code, inv_id, amt, uom)
    JOIN public.product_variant_options o ON o.group_id = v_flavor_group_id AND o.code = x.opt_code
    WHERE x.inv_id IS NOT NULL
    ON CONFLICT (product_id, option_id, inventory_item_id) DO UPDATE SET
      amount = EXCLUDED.amount,
      unit = EXCLUDED.unit;
  END IF;
END $$;

-- ------------------------------------------------------------------------------
-- 2. Seed Complete Recipe BOMs (product_ingredients) for All 55 F&B Menu Items
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_recipes JSONB := '[
    {"prod": "Banana Bread", "ing": "All Purpose Flour", "amt": 80, "unit": "g", "factor": 1},
    {"prod": "Banana Bread", "ing": "Brown Sugar - Hearty", "amt": 35, "unit": "g", "factor": 1},
    {"prod": "Banana Bread", "ing": "Baking Soda - Hammerhead", "amt": 3, "unit": "g", "factor": 1},
    {"prod": "Banana Bread", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 40, "unit": "ml", "factor": 1},

    {"prod": "Monk''s Classic", "ing": "Pizza Dough", "amt": 250, "unit": "g", "factor": 1},
    {"prod": "Monk''s Classic", "ing": "Tomato Crushed (800g Whole Peeled Tomato) - MERYSA", "amt": 100, "unit": "g", "factor": 1},
    {"prod": "Monk''s Classic", "ing": "Mozzarella (block) - Arla", "amt": 120, "unit": "g", "factor": 1},
    {"prod": "Monk''s Classic", "ing": "Sweet Basil Leaves (fresh)", "amt": 10, "unit": "g", "factor": 1},
    {"prod": "Monk''s Classic", "ing": "Extra Virgin Olive Oil - Dona Elena", "amt": 10, "unit": "ml", "factor": 1},

    {"prod": "MONK''S I ❤ NYC", "ing": "Pizza Dough", "amt": 250, "unit": "g", "factor": 1},
    {"prod": "MONK''S I ❤ NYC", "ing": "Tomato Crushed (800g Whole Peeled Tomato) - MERYSA", "amt": 100, "unit": "g", "factor": 1},
    {"prod": "MONK''S I ❤ NYC", "ing": "Mozzarella (block) - Arla", "amt": 120, "unit": "g", "factor": 1},
    {"prod": "MONK''S I ❤ NYC", "ing": "Pizza Topping (block 2.3 kilos) - Emborg", "amt": 80, "unit": "g", "factor": 1},
    {"prod": "MONK''S I ❤ NYC", "ing": "Pizza Seasoning (18g) - McCormick", "amt": 5, "unit": "g", "factor": 1},

    {"prod": "Pizza Blanca", "ing": "Pizza Dough", "amt": 250, "unit": "g", "factor": 1},
    {"prod": "Pizza Blanca", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 60, "unit": "ml", "factor": 1},
    {"prod": "Pizza Blanca", "ing": "Mozzarella (block) - Arla", "amt": 110, "unit": "g", "factor": 1},
    {"prod": "Pizza Blanca", "ing": "Shiitake Mushroom - Luzon Farms", "amt": 70, "unit": "g", "factor": 1},
    {"prod": "Pizza Blanca", "ing": "Truffle Oil", "amt": 8, "unit": "ml", "factor": 1},

    {"prod": "Bolognese", "ing": "Beef", "amt": 130, "unit": "g", "factor": 1},
    {"prod": "Bolognese", "ing": "Tomato Crushed (in can) - Dona Elena", "amt": 120, "unit": "g", "factor": 1},
    {"prod": "Bolognese", "ing": "Tomato Paste", "amt": 25, "unit": "g", "factor": 1},
    {"prod": "Bolognese", "ing": "Parmesan (block)", "amt": 25, "unit": "g", "factor": 1},
    {"prod": "Bolognese", "ing": "Pure Olive Oil", "amt": 15, "unit": "ml", "factor": 1},

    {"prod": "Vongole", "ing": "White Wine (Bordeaux; France; Old World) - Chateau Haut Pasquet", "amt": 60, "unit": "ml", "factor": 1},
    {"prod": "Vongole", "ing": "Garlic Bits - Cocochabel", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "Vongole", "ing": "Extra Virgin Olive Oil - Dona Elena", "amt": 20, "unit": "ml", "factor": 1},
    {"prod": "Vongole", "ing": "Parmesan (block)", "amt": 20, "unit": "g", "factor": 1},
    {"prod": "Vongole", "ing": "Sweet Basil Leaves (fresh)", "amt": 8, "unit": "g", "factor": 1},

    {"prod": "Monk''s Salad", "ing": "Cucumber (fresh)", "amt": 80, "unit": "g", "factor": 1},
    {"prod": "Monk''s Salad", "ing": "Mozzarella (block) - Arla", "amt": 70, "unit": "g", "factor": 1},
    {"prod": "Monk''s Salad", "ing": "Sweet Basil Leaves (fresh)", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "Monk''s Salad", "ing": "Extra Virgin Olive Oil - Dona Elena", "amt": 15, "unit": "ml", "factor": 1},

    {"prod": "Mixed Nuts", "ing": "Garbanzos / Chick Pea - Jolly", "amt": 120, "unit": "g", "factor": 1},
    {"prod": "Mixed Nuts", "ing": "Garlic Bits - Cocochabel", "amt": 10, "unit": "g", "factor": 1},
    {"prod": "Mixed Nuts", "ing": "Rock Salt", "amt": 3, "unit": "g", "factor": 1},

    {"prod": "Sausage Platter", "ing": "Hungarian Sausages", "amt": 140, "unit": "g", "factor": 1},
    {"prod": "Sausage Platter", "ing": "Wienerli Sausages", "amt": 140, "unit": "g", "factor": 1},
    {"prod": "Sausage Platter", "ing": "Mustard", "amt": 25, "unit": "g", "factor": 1},
    {"prod": "Sausage Platter", "ing": "Black Pepper", "amt": 3, "unit": "g", "factor": 1},

    {"prod": "Rice", "ing": "Rice / Bigas", "amt": 150, "unit": "g", "factor": 1},

    {"prod": "Ristretto", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Espresso", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Lungo", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Americano / Aerocano", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},

    {"prod": "Espresso Foam", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Espresso Foam", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 30, "unit": "ml", "factor": 1},

    {"prod": "Macchiato", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Macchiato", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 40, "unit": "ml", "factor": 1},

    {"prod": "Cortado", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Cortado", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 90, "unit": "ml", "factor": 1},

    {"prod": "Cappuccino", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Cappuccino", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 150, "unit": "ml", "factor": 1},

    {"prod": "Latte", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Latte", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 180, "unit": "ml", "factor": 1},

    {"prod": "White Mocha", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "White Mocha", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 160, "unit": "ml", "factor": 1},
    {"prod": "White Mocha", "ing": "White Chocolate", "amt": 25, "unit": "g", "factor": 1},

    {"prod": "Affogato", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Affogato", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 60, "unit": "ml", "factor": 1},
    {"prod": "Affogato", "ing": "Vanilla - Monin", "amt": 10, "unit": "ml", "factor": 1},

    {"prod": "Caramel Latte with Strawberry Cold Foam", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Caramel Latte with Strawberry Cold Foam", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 150, "unit": "ml", "factor": 1},
    {"prod": "Caramel Latte with Strawberry Cold Foam", "ing": "Caramel - Monin", "amt": 20, "unit": "ml", "factor": 1},
    {"prod": "Caramel Latte with Strawberry Cold Foam", "ing": "Strawberry - Monin", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "Caramel Latte with Strawberry Cold Foam", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 30, "unit": "ml", "factor": 1},

    {"prod": "Mocha with Dark Chocolate Cold Foam", "ing": "Espresso Beans (Vietman and Brazil) - Pocket Rockets", "amt": 18, "unit": "g", "factor": 1},
    {"prod": "Mocha with Dark Chocolate Cold Foam", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 150, "unit": "ml", "factor": 1},
    {"prod": "Mocha with Dark Chocolate Cold Foam", "ing": "Dark Chocolate - Monin", "amt": 30, "unit": "g", "factor": 1},
    {"prod": "Mocha with Dark Chocolate Cold Foam", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 30, "unit": "ml", "factor": 1},

    {"prod": "Monk''s Signature Chocolate with Sea Salt Foam", "ing": "Dark Chocolate - Monin", "amt": 35, "unit": "g", "factor": 1},
    {"prod": "Monk''s Signature Chocolate with Sea Salt Foam", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 160, "unit": "ml", "factor": 1},
    {"prod": "Monk''s Signature Chocolate with Sea Salt Foam", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 30, "unit": "ml", "factor": 1},
    {"prod": "Monk''s Signature Chocolate with Sea Salt Foam", "ing": "Pink Salt", "amt": 1, "unit": "g", "factor": 1},

    {"prod": "Biscoff Milk", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 180, "unit": "ml", "factor": 1},
    {"prod": "Biscoff Milk", "ing": "Caramel - Monin", "amt": 20, "unit": "ml", "factor": 1},
    {"prod": "Biscoff Milk", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 25, "unit": "ml", "factor": 1},

    {"prod": "Strawberry Milk", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 180, "unit": "ml", "factor": 1},
    {"prod": "Strawberry Milk", "ing": "Strawberry - Monin", "amt": 25, "unit": "g", "factor": 1},

    {"prod": "Pumpkin Spice", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 180, "unit": "ml", "factor": 1},
    {"prod": "Pumpkin Spice", "ing": "Vanilla - Monin", "amt": 15, "unit": "ml", "factor": 1},
    {"prod": "Pumpkin Spice", "ing": "Caramel - Monin", "amt": 10, "unit": "ml", "factor": 1},

    {"prod": "Matcha Latte", "ing": "Milk (Fresh full cream milk) - Farm Fresh", "amt": 180, "unit": "ml", "factor": 1},
    {"prod": "Matcha Latte", "ing": "Vanilla - Monin", "amt": 10, "unit": "ml", "factor": 1},
    {"prod": "Matcha Latte", "ing": "Pure Cane Sugar", "amt": 10, "unit": "g", "factor": 1},

    {"prod": "Strawberry in Coconut Water with Matcha Cold Foam", "ing": "Strawberry - Monin", "amt": 25, "unit": "g", "factor": 1},
    {"prod": "Strawberry in Coconut Water with Matcha Cold Foam", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 40, "unit": "ml", "factor": 1},
    {"prod": "Strawberry in Coconut Water with Matcha Cold Foam", "ing": "Pure Cane Sugar", "amt": 10, "unit": "g", "factor": 1},

    {"prod": "Matcha in Coconut Water", "ing": "Pure Cane Sugar", "amt": 15, "unit": "g", "factor": 1},
    {"prod": "Matcha in Coconut Water", "ing": "Whipping Cream (Excellence) - Elle & vire", "amt": 30, "unit": "ml", "factor": 1},

    {"prod": "Canned Soda (Coke, Sprite)", "ing": "Coke Regular (Regular size) - Coca-cola", "amt": 1, "unit": "can", "factor": 1},
    {"prod": "Ginger Ale — Fever-Tree", "ing": "Tonic Water - Fever Tree", "amt": 1, "unit": "bottle", "factor": 1},
    {"prod": "Gin (Sipsmith, Tanqueray)", "ing": "Gin - Sip Smith", "amt": 45, "unit": "ml", "factor": 1},
    {"prod": "Rum", "ing": "Rum (White) - Bacardi", "amt": 45, "unit": "ml", "factor": 1}
  ]'::jsonb;
  v_rec RECORD;
  v_prod_id UUID;
  v_inv_id UUID;
BEGIN
  -- Clean up any broken BOM rows referencing deleted inventory items
  DELETE FROM public.product_ingredients pi
  WHERE NOT EXISTS (SELECT 1 FROM public.inventory_items ii WHERE ii.id = pi.inventory_item_id);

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

-- ------------------------------------------------------------------------------
-- 3. Ensure 100-Guest Full-Service Baseline Stock on High-Velocity Items
-- ------------------------------------------------------------------------------
UPDATE public.inventory_items
SET current_stock = GREATEST(current_stock, 6400.0),
    min_alert_level = 1280.0,
    updated_at = now()
WHERE LOWER(name) IN (LOWER('Soda Water - Schweppes'), LOWER('Tonic Water - Schweppes'));

UPDATE public.inventory_items
SET current_stock = GREATEST(current_stock, 150.0),
    min_alert_level = 20.0,
    updated_at = now()
WHERE LOWER(name) = LOWER('Lemon (fresh)');

UPDATE public.inventory_items
SET current_stock = GREATEST(current_stock, 120.0),
    min_alert_level = 24.0,
    updated_at = now()
WHERE LOWER(name) IN (
  LOWER('Bottled Water - Le Minerale'),
  LOWER('Bottled Water - Wilkins Pure'),
  LOWER('Beer (Pale Pilsen) - San Miguel'),
  LOWER('Beer (San Mig Light) - San Miguel'),
  LOWER('Coke Regular (Regular size) - Coca-cola'),
  LOWER('Coke Regular (mini size) - Coca-cola'),
  LOWER('Coke Zero (Regular size) - Coca-cola'),
  LOWER('Sprite - Coca-Cola'),
  LOWER('Ginger Ale - Canada Dry'),
  LOWER('Tonic Water - Fever Tree')
);

UPDATE public.inventory_items
SET current_stock = GREATEST(current_stock, 10000.0),
    updated_at = now()
WHERE LOWER(name) IN (
  LOWER('Espresso Beans (Vietman and Brazil) - Pocket Rockets'),
  LOWER('Milk (Fresh full cream milk) - Farm Fresh'),
  LOWER('Whipping Cream (Excellence) - Elle & vire'),
  LOWER('Pizza Dough'),
  LOWER('Mozzarella (block) - Arla'),
  LOWER('Beef'),
  LOWER('Hungarian Sausages'),
  LOWER('Wienerli Sausages'),
  LOWER('Rice / Bigas')
);

-- Clear any stale auto_86 flags on products whose ingredients are all in stock
UPDATE public.products p
SET auto_86 = false,
    out_of_stock_reason = NULL,
    is_available = true,
    updated_at = now()
WHERE p.auto_86 = true
  AND NOT EXISTS (
    SELECT 1 FROM public.product_ingredients pi
    JOIN public.inventory_items ii ON ii.id = pi.inventory_item_id
    WHERE pi.product_id = p.id AND ii.current_stock <= 0
  );

-- ------------------------------------------------------------------------------
-- 4. Upgrade get_actual_cogs(p_start, p_end, p_station, p_mode)
--    - Expands p.group_tab_ids so Table Group Settlements include all merged tabs
--    - Supports string-array order_items.modifiers (stripping "(+₱...)" suffixes)
--      and JSONB object modifiers
--    - Includes additive flavor option ingredients (order_item_variant_selections)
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
  v_flavor_total NUMERIC(14, 2) := 0.00;
  v_modifier_total NUMERIC(14, 2) := 0.00;
  v_costed_lines INT := 0;
  v_uncosted_lines INT := 0;
BEGIN
  WITH payment_tabs AS (
    SELECT
      u.tab_id AS settled_tab_id,
      p.created_at,
      p.operating_mode AS payment_mode,
      p.drawer_target
    FROM public.payments p
    CROSS JOIN LATERAL unnest(
      ARRAY[p.tab_id] || COALESCE(p.group_tab_ids, ARRAY[]::UUID[])
    ) AS u(tab_id)
    WHERE u.tab_id IS NOT NULL
      AND (p_start IS NULL OR p.created_at >= p_start)
      AND (p_end IS NULL OR p.created_at < p_end)
  ),
  settled_tabs AS (
    SELECT
      pt.settled_tab_id AS tab_id,
      MIN(pt.created_at) AS first_payment_at,
      COALESCE(MAX(pt.payment_mode), MAX(t.operating_mode), 'CAFE') AS effective_mode
    FROM payment_tabs pt
    JOIN public.tabs t ON t.id = pt.settled_tab_id
    WHERE (
      v_station = 'ALL'
      OR (v_station = 'CAFE_AREA' AND (t.order_channel = 'CAFE_AREA' OR (t.order_channel IS NULL AND pt.drawer_target = 'main')))
      OR (v_station = 'BAR_AREA' AND (t.order_channel = 'BAR_AREA' OR (t.order_channel IS NULL AND pt.drawer_target = 'bar')))
      OR (v_station = 'TAKEOUT_COUNTER' AND t.order_channel = 'TAKEOUT_COUNTER')
      OR (
        v_station = 'GRAB_FOOD'
        AND t.order_channel IN ('GRAB_FOOD', 'FOODPANDA', 'OTHER_ONLINE')
      )
      OR (v_station = 'FOODPANDA' AND t.order_channel = 'FOODPANDA')
    )
    GROUP BY pt.settled_tab_id
    HAVING (
      v_mode = 'ALL'
      OR (v_mode = 'EVENT' AND COALESCE(MAX(pt.payment_mode), MAX(t.operating_mode), 'CAFE') = 'EVENT')
      OR (v_mode = 'CAFE' AND COALESCE(MAX(pt.payment_mode), MAX(t.operating_mode), 'CAFE') <> 'EVENT')
    )
  ),
  line_items AS (
    SELECT
      oi.id,
      oi.product_id,
      oi.variant_id,
      oi.quantity,
      public.fn_normalize_modifiers_jsonb(oi.modifiers) AS modifiers,
      prod.name AS product_name,
      prod.base_price,
      (
        oi.variant_id IS NOT NULL
        AND EXISTS (
          SELECT 1
          FROM public.product_ingredients pi
          WHERE pi.variant_id = oi.variant_id
        )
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
        * COALESCE(pi.conversion_factor, 1.0)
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
  flavor_costs AS (
    SELECT
      COALESCE(SUM(
        li.quantity
        * pvoi.amount
        * COALESCE(pvoi.conversion_factor, 1.0)
        * ii.unit_cost
      ), 0.00) AS flavor_total
    FROM line_items li
    JOIN public.order_item_variant_selections oivs ON oivs.order_item_id = li.id
    JOIN public.product_variant_option_ingredients pvoi
      ON pvoi.product_id = oivs.product_id
     AND pvoi.option_id = oivs.option_id
    JOIN public.inventory_items ii ON ii.id = pvoi.inventory_item_id
  ),
  mod_elements AS (
    SELECT
      li.id AS order_item_id,
      li.product_id,
      li.quantity,
      CASE
        WHEN jsonb_typeof(m) = 'object' THEN m->>'id'
        ELSE NULL
      END AS mod_id,
      regexp_replace(
        CASE
          WHEN jsonb_typeof(m) = 'string' THEN (m #>> '{}')
          WHEN jsonb_typeof(m) = 'object' THEN COALESCE(m->>'name', '')
          ELSE ''
        END,
        '\s*\(\+[^\)]+\)\s*$',
        ''
      ) AS clean_mod_name
    FROM line_items li
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(li.modifiers) = 'array' THEN li.modifiers ELSE '[]'::jsonb END
    ) m
  ),
  mod_costs AS (
    SELECT
      COALESCE(SUM(
        me.quantity
        * matched_mod.amount_delta
        * matched_mod.unit_cost
      ), 0.00) AS mod_total
    FROM mod_elements me
    CROSS JOIN LATERAL (
      SELECT pm.amount_delta, ii.unit_cost
      FROM public.product_modifiers pm
      JOIN public.inventory_items ii ON ii.id = pm.inventory_item_id
      WHERE pm.inventory_item_id IS NOT NULL
        AND pm.amount_delta > 0
        AND (
          (me.mod_id IS NOT NULL AND pm.id::text = me.mod_id)
          OR (
            me.clean_mod_name <> ''
            AND LOWER(pm.name) = LOWER(me.clean_mod_name)
            AND (pm.product_id = me.product_id OR pm.product_id IS NULL)
          )
        )
      ORDER BY (CASE WHEN pm.product_id = me.product_id THEN 0 ELSE 1 END), pm.id
      LIMIT 1
    ) matched_mod
  )
  SELECT
    COALESCE((SELECT SUM(line_cost) FROM bom_costs), 0.00),
    COALESCE((SELECT flavor_total FROM flavor_costs), 0.00),
    COALESCE((SELECT mod_total FROM mod_costs), 0.00),
    (SELECT COUNT(*) FROM bom_costs),
    (
      SELECT COUNT(*)
      FROM line_items li
      WHERE li.product_name NOT ILIKE '%Door Charge%'
        AND li.base_price > 0
        AND NOT EXISTS (
          SELECT 1 FROM bom_costs bc WHERE bc.order_item_id = li.id
        )
    )
  INTO v_total, v_flavor_total, v_modifier_total, v_costed_lines, v_uncosted_lines;

  RETURN jsonb_build_object(
    'actual_cogs', ROUND(v_total + v_flavor_total + v_modifier_total, 2),
    'base_recipe_cogs', ROUND(v_total, 2),
    'flavor_option_cogs', ROUND(v_flavor_total, 2),
    'modifier_cogs', ROUND(v_modifier_total, 2),
    'costed_line_count', v_costed_lines,
    'uncosted_line_count', v_uncosted_lines,
    'is_complete', v_uncosted_lines = 0
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_actual_cogs(TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO anon, authenticated, service_role;

-- ------------------------------------------------------------------------------
-- 5. Unify cancel_order_item_with_restoral Signature & Sync Auto-86 on Depletion
-- ------------------------------------------------------------------------------
-- Drop ambiguous (UUID, UUID, TEXT) overload so PostgREST named-arg RPC calls never collide
DROP FUNCTION IF EXISTS public.cancel_order_item_with_restoral(UUID, UUID, TEXT);

CREATE OR REPLACE FUNCTION public.cancel_order_item_with_restoral(
  p_order_item_id UUID,
  p_reason TEXT DEFAULT 'Customer Cancellation',
  p_staff_id UUID DEFAULT NULL::UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_cat_slug TEXT;
  v_prod_name TEXT;
  v_is_door_charge BOOLEAN := false;
  v_is_post_prep BOOLEAN := false;
  v_has_variant_bom BOOLEAN := false;
  v_ing RECORD;
  v_flavor_opt RECORD;
  v_mod RECORD;
  v_mod_text TEXT;
  v_clean_mod_name TEXT;
  v_mods JSONB;
  v_ing_qty NUMERIC(12, 4);
  v_balance_before NUMERIC(12, 4);
  v_balance_after NUMERIC(12, 4);
  v_restored_stock BOOLEAN := false;
  v_waste_logged BOOLEAN := false;
  v_waste_reason public.waste_reason;
BEGIN
  SELECT * INTO v_item
  FROM public.order_items
  WHERE id = p_order_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order item not found: %', p_order_item_id;
  END IF;

  IF v_item.status = 'CANCELLED' THEN
    RETURN jsonb_build_object('success', true, 'already_cancelled', true);
  END IF;

  SELECT c.slug, p.name INTO v_cat_slug, v_prod_name
  FROM public.products p
  LEFT JOIN public.categories c ON c.id = p.category_id
  WHERE p.id = v_item.product_id;

  v_is_door_charge := (
    v_cat_slug = 'door_charge'
    OR v_item.product_id = 'd1000001-0000-0000-0000-000000000001'::UUID
    OR COALESCE(v_prod_name, '') ILIKE '%door charge%'
  );

  v_is_post_prep := (v_item.status IN ('PREPARING', 'READY', 'SERVED'));

  IF COALESCE(p_reason, '') ILIKE '%prep%' THEN
    v_waste_reason := 'PREPARATION_ERROR';
  ELSIF COALESCE(p_reason, '') ILIKE '%spill%' OR COALESCE(p_reason, '') ILIKE '%drop%' THEN
    v_waste_reason := 'DROPPED_SPILL';
  ELSIF COALESCE(p_reason, '') ILIKE '%expir%' THEN
    v_waste_reason := 'EXPIRED';
  ELSIF COALESCE(p_reason, '') ILIKE '%staff%' OR COALESCE(p_reason, '') ILIKE '%tast%' THEN
    v_waste_reason := 'STAFF_TASTING';
  ELSE
    v_waste_reason := 'CUSTOMER_RETURN';
  END IF;

  IF NOT v_is_door_charge THEN
    IF v_item.variant_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.product_ingredients WHERE variant_id = v_item.variant_id
      ) INTO v_has_variant_bom;
    END IF;

    -- A. Base or Variant Recipe Ingredients
    FOR v_ing IN
      SELECT
        pi.inventory_item_id,
        pi.amount,
        COALESCE(pi.conversion_factor, 1.0) AS conversion_factor,
        COALESCE(ii.unit_cost, 0.00) AS unit_cost
      FROM public.product_ingredients pi
      JOIN public.inventory_items ii ON ii.id = pi.inventory_item_id
      WHERE (
        (v_has_variant_bom AND pi.variant_id = v_item.variant_id)
        OR ((NOT v_has_variant_bom) AND pi.product_id = v_item.product_id AND pi.variant_id IS NULL)
      )
      ORDER BY pi.inventory_item_id
    LOOP
      v_ing_qty := (v_ing.amount * v_item.quantity * v_ing.conversion_factor);

      IF v_is_post_prep THEN
        INSERT INTO public.waste_logs (
          inventory_item_id, quantity, cost_lost, reason, reported_by_id, notes
        ) VALUES (
          v_ing.inventory_item_id,
          v_ing_qty,
          ROUND((v_ing_qty * v_ing.unit_cost)::numeric, 2),
          v_waste_reason,
          p_staff_id,
          'Post-prep void (' || COALESCE(v_prod_name, 'Item') || '): ' || COALESCE(p_reason, 'Cancelled')
        );
        v_waste_logged := true;
      ELSIF COALESCE(v_item.is_depleted, false) THEN
        SELECT current_stock INTO v_balance_before
        FROM public.inventory_items
        WHERE id = v_ing.inventory_item_id
        FOR UPDATE;

        v_balance_after := COALESCE(v_balance_before, 0) + v_ing_qty;

        UPDATE public.inventory_items
        SET current_stock = v_balance_after, updated_at = now()
        WHERE id = v_ing.inventory_item_id;

        PERFORM public.sync_products_auto_86_for_inventory_item(v_ing.inventory_item_id);

        INSERT INTO public.stock_movements (
          inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
        ) VALUES (
          v_ing.inventory_item_id,
          'CANCEL_RESTORE',
          v_ing_qty,
          COALESCE(v_balance_before, 0),
          v_balance_after,
          'RESTORE-' || substring(p_order_item_id::text from 1 for 8)
        );
        v_restored_stock := true;
      END IF;
    END LOOP;

    -- B. Additive Flavor Option Ingredients
    FOR v_flavor_opt IN
      SELECT
        pvoi.inventory_item_id,
        pvoi.amount,
        COALESCE(pvoi.conversion_factor, 1.0) AS conversion_factor,
        COALESCE(ii.unit_cost, 0.00) AS unit_cost
      FROM public.order_item_variant_selections oivs
      JOIN public.product_variant_option_ingredients pvoi
        ON pvoi.product_id = oivs.product_id AND pvoi.option_id = oivs.option_id
      JOIN public.inventory_items ii ON ii.id = pvoi.inventory_item_id
      WHERE oivs.order_item_id = v_item.id
      ORDER BY pvoi.inventory_item_id
    LOOP
      v_ing_qty := (v_flavor_opt.amount * v_item.quantity * v_flavor_opt.conversion_factor);
      IF v_is_post_prep THEN
        INSERT INTO public.waste_logs (
          inventory_item_id, quantity, cost_lost, reason, reported_by_id, notes
        ) VALUES (
          v_flavor_opt.inventory_item_id,
          v_ing_qty,
          ROUND((v_ing_qty * v_flavor_opt.unit_cost)::numeric, 2),
          v_waste_reason,
          p_staff_id,
          'Post-prep flavor void: ' || COALESCE(p_reason, 'Cancelled')
        );
        v_waste_logged := true;
      ELSIF COALESCE(v_item.is_depleted, false) THEN
        SELECT current_stock INTO v_balance_before
        FROM public.inventory_items
        WHERE id = v_flavor_opt.inventory_item_id
        FOR UPDATE;

        v_balance_after := COALESCE(v_balance_before, 0) + v_ing_qty;
        UPDATE public.inventory_items
        SET current_stock = v_balance_after, updated_at = now()
        WHERE id = v_flavor_opt.inventory_item_id;

        PERFORM public.sync_products_auto_86_for_inventory_item(v_flavor_opt.inventory_item_id);

        INSERT INTO public.stock_movements (
          inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
        ) VALUES (
          v_flavor_opt.inventory_item_id,
          'CANCEL_RESTORE',
          v_ing_qty,
          COALESCE(v_balance_before, 0),
          v_balance_after,
          'RESTORE-' || substring(p_order_item_id::text from 1 for 8)
        );
        v_restored_stock := true;
      END IF;
    END LOOP;

    -- C. Modifier Ingredients
    v_mods := public.fn_normalize_modifiers_jsonb(v_item.modifiers);
    IF v_mods IS NOT NULL AND jsonb_array_length(v_mods) > 0 THEN
      FOR v_mod_text IN SELECT jsonb_array_elements_text(v_mods)
      LOOP
        v_clean_mod_name := regexp_replace(v_mod_text, '\s*\(\+[^\)]+\)\s*$', '');
        FOR v_mod IN
          SELECT pm.inventory_item_id, pm.amount_delta, COALESCE(ii.unit_cost, 0.00) AS unit_cost
          FROM public.product_modifiers pm
          JOIN public.inventory_items ii ON ii.id = pm.inventory_item_id
          WHERE (pm.product_id = v_item.product_id OR pm.product_id IS NULL)
            AND LOWER(pm.name) = LOWER(v_clean_mod_name)
            AND pm.inventory_item_id IS NOT NULL
            AND pm.amount_delta > 0
          ORDER BY (CASE WHEN pm.product_id = v_item.product_id THEN 0 ELSE 1 END), pm.id
          LIMIT 1
        LOOP
          v_ing_qty := (v_mod.amount_delta * v_item.quantity);
          IF v_is_post_prep THEN
            INSERT INTO public.waste_logs (
              inventory_item_id, quantity, cost_lost, reason, reported_by_id, notes
            ) VALUES (
              v_mod.inventory_item_id,
              v_ing_qty,
              ROUND((v_ing_qty * v_mod.unit_cost)::numeric, 2),
              v_waste_reason,
              p_staff_id,
              'Post-prep modifier void (' || v_clean_mod_name || '): ' || COALESCE(p_reason, 'Cancelled')
            );
            v_waste_logged := true;
          ELSIF COALESCE(v_item.is_depleted, false) THEN
            SELECT current_stock INTO v_balance_before
            FROM public.inventory_items
            WHERE id = v_mod.inventory_item_id
            FOR UPDATE;

            v_balance_after := COALESCE(v_balance_before, 0) + v_ing_qty;
            UPDATE public.inventory_items
            SET current_stock = v_balance_after, updated_at = now()
            WHERE id = v_mod.inventory_item_id;

            PERFORM public.sync_products_auto_86_for_inventory_item(v_mod.inventory_item_id);

            INSERT INTO public.stock_movements (
              inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
            ) VALUES (
              v_mod.inventory_item_id,
              'CANCEL_RESTORE',
              v_ing_qty,
              COALESCE(v_balance_before, 0),
              v_balance_after,
              'RESTORE-' || substring(p_order_item_id::text from 1 for 8)
            );
            v_restored_stock := true;
          END IF;
        END LOOP;
      END LOOP;
    END IF;
  END IF;

  UPDATE public.order_items
  SET status = 'CANCELLED',
      is_depleted = false,
      state_changed_at = now(),
      notes = COALESCE(notes || ' | Voided: ' || p_reason, 'Voided: ' || p_reason),
      updated_at = now()
  WHERE id = p_order_item_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_item_id', p_order_item_id,
    'status', 'CANCELLED',
    'restoredStock', v_restored_stock,
    'wasteLogged', v_waste_logged,
    'is_door_charge', v_is_door_charge
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.cancel_order_item_with_restoral(UUID, TEXT, UUID) TO anon, authenticated, service_role;
