-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Sync Dec 5 Menu (Source of Truth: MONK'S DREAM DEC 5.docx.pdf)
-- Migration: 20261206000002_sync_dec5_menu.sql
-- ==============================================================================
-- 1. Soft-disables legacy/non-Dec-5 products (preserving Fees & Charges: Corkage Fee, Event Door Charge).
-- 2. Upserts all 11 categories from the Dec 5 menu.
-- 3. Upserts all 27 menu items with exact PHP prices, descriptions, station targets, and modifiers.

DO $$
DECLARE
  v_cat_pastries    UUID;
  v_cat_pasta       UUID;
  v_cat_rice_meals  UUID;
  v_cat_pica_pica   UUID;
  v_cat_side_orders UUID;
  v_cat_coffee      UUID;
  v_cat_non_coffee  UUID;
  v_cat_other_bev   UUID;
  v_cat_house_pour  UUID;
  v_cat_on_rocks    UUID;
  v_cat_beer        UUID;
  v_prod_id         UUID;
BEGIN
  -- 1. Soft-disable all existing non-fee products so only the Dec 5 menu (+ Fees & Charges) is active
  UPDATE public.products
  SET is_available = false,
      updated_at = now()
  WHERE id NOT IN (
    'c0000001-0000-0000-0000-000000000001'::uuid, -- Corkage Fee
    'd1000001-0000-0000-0000-000000000001'::uuid  -- Event Door Charge
  );

  -- 2. Upsert Categories
  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Pastries', 'pastries', 1)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_pastries;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Pasta', 'pasta', 2)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_pasta;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Rice Meals', 'rice-meals', 3)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_rice_meals;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Pica Pica', 'pica-pica', 4)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_pica_pica;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Side Orders', 'side-orders', 5)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_side_orders;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Coffee', 'coffee', 6)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_coffee;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Non-Coffee', 'non-coffee', 7)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_non_coffee;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Other Beverages', 'other-beverages', 8)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_other_bev;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('House Pour', 'house-pour', 9)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_house_pour;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('On The Rocks', 'on-the-rocks', 10)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_on_rocks;

  INSERT INTO public.categories (name, slug, sort_order)
  VALUES ('Beer', 'beer', 11)
  ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, sort_order = EXCLUDED.sort_order, updated_at = now()
  RETURNING id INTO v_cat_beer;

  -- ============================================================================
  -- 3. Upsert Products & Modifiers
  -- ============================================================================

  -- PASTRIES
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_pastries, 'Banana Bread', 'Freshly made daily. Add a scoop of ice cream for Php 50.', 150.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Add a scoop of ice cream', 50.00);

  -- PASTA
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_pasta, 'Bolognese', 'Traditional meat sauce, choice of linguine or tagliatelle', 550.00, 'kitchen', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Linguine', 0.00), (v_prod_id, 'Tagliatelle', 0.00);

  -- RICE MEALS
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_rice_meals, 'Sausage with Rice', 'Choice of Wienerli or Hungarian sausage, served with fried rice, egg and homemade sauerkraut.', 550.00, 'kitchen', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Wienerli', 0.00), (v_prod_id, 'Hungarian', 0.00);

  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_rice_meals, 'Bangus with Rice', 'Bangus belly served with fried rice and egg.', 550.00, 'kitchen', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;

  -- PICA PICA
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES
    (v_cat_pica_pica, 'Fried Nuts', '', 80.00, 'kitchen', true),
    (v_cat_pica_pica, 'Chicharon', '', 200.00, 'kitchen', true),
    (v_cat_pica_pica, 'Sausage Platter', 'Wienerli, Hungarian and Veal sausages, roasted potatoes and homemade sauerkraut.', 700.00, 'kitchen', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now();

  -- SIDE ORDERS
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_side_orders, 'Rice', '', 50.00, 'kitchen', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now();

  -- COFFEE
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_coffee, 'Americano / Aerocano', 'Hot (Php 150.00) / Iced (Php 170.00)', 150.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Hot', 0.00), (v_prod_id, 'Iced', 20.00);

  -- NON-COFFEE
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_non_coffee, 'Monk''s Signature Chocolate with Sea Salt Foam', 'Iced only', 220.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Iced', 0.00);

  -- OTHER BEVERAGES
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES
    (v_cat_other_bev, 'Bottled Water', '', 100.00, 'bar', true),
    (v_cat_other_bev, 'Ginger Ale — Canada Dry', '', 150.00, 'bar', true),
    (v_cat_other_bev, 'Ginger Ale — Fever-Tree', '', 220.00, 'bar', true),
    (v_cat_other_bev, 'House Iced Tea', '', 150.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now();

  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_other_bev, 'Canned Soda - Mini (Coke, Sprite)', '', 80.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Coke', 0.00), (v_prod_id, 'Sprite', 0.00);

  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_other_bev, 'Canned Soda - Regular (Coke, Sprite)', '', 120.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Coke', 0.00), (v_prod_id, 'Sprite', 0.00);

  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_other_bev, 'Soda Refresher (Strawberry, Lychee or Passion Fruit)', '', 150.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Strawberry', 0.00), (v_prod_id, 'Lychee', 0.00), (v_prod_id, 'Passion Fruit', 0.00);

  -- HOUSE POUR
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_house_pour, 'White Wine (Chardonnay, Argentina)', '', 350.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now();

  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_house_pour, 'Red Wine (Sangiovese, Italy; Merlot, Napa Valley)', '', 350.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Sangiovese, Italy', 0.00), (v_prod_id, 'Merlot, Napa Valley', 0.00);

  -- ON THE ROCKS
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES (v_cat_on_rocks, 'Gin (Sipsmith, Tanqueray)', 'On the Rocks', 350.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now()
  RETURNING id INTO v_prod_id;
  DELETE FROM public.product_modifiers WHERE product_id = v_prod_id;
  INSERT INTO public.product_modifiers (product_id, name, price_delta)
  VALUES (v_prod_id, 'Sipsmith', 0.00), (v_prod_id, 'Tanqueray', 0.00);

  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES
    (v_cat_on_rocks, 'Bacardi', 'Rum — On the Rocks', 350.00, 'bar', true),
    (v_cat_on_rocks, '1800', 'Tequila — On the Rocks', 350.00, 'bar', true),
    (v_cat_on_rocks, 'Johnnie Walker', 'Scotch Whiskey — On the Rocks', 250.00, 'bar', true),
    (v_cat_on_rocks, 'Glenfiddich 12', 'Scotch Whiskey — On the Rocks', 350.00, 'bar', true),
    (v_cat_on_rocks, 'Macallan 12', 'Scotch Whiskey — On the Rocks', 600.00, 'bar', true),
    (v_cat_on_rocks, 'Maker''s Mark', 'Whiskey — On the Rocks', 300.00, 'bar', true),
    (v_cat_on_rocks, 'Jim Beam', 'Whiskey — On the Rocks', 250.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now();

  -- BEER
  INSERT INTO public.products (category_id, name, description, base_price, station_target, is_available)
  VALUES
    (v_cat_beer, 'San Miguel Light', '', 180.00, 'bar', true),
    (v_cat_beer, 'Pale Pilsen', '', 180.00, 'bar', true)
  ON CONFLICT (name) DO UPDATE SET
    category_id = EXCLUDED.category_id, description = EXCLUDED.description,
    base_price = EXCLUDED.base_price, station_target = EXCLUDED.station_target,
    is_available = true, updated_at = now();
END $$;
