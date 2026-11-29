-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Inventory Departments, Dynamic Categories & Costing
-- Migration: 20261129000001_inventory_departments_categories_and_costing.sql
-- ==============================================================================

-- 1. Department Scope Enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'inventory_department') THEN
    CREATE TYPE public.inventory_department AS ENUM ('BAR', 'CAFE', 'KITCHEN', 'SHARED');
  END IF;
END $$;

-- 2. Dynamic Inventory Categories Table
CREATE TABLE IF NOT EXISTS public.inventory_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  department public.inventory_department NOT NULL DEFAULT 'SHARED',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.inventory_categories ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'inventory_categories' AND policyname = 'Allow public read on inventory_categories'
  ) THEN
    CREATE POLICY "Allow public read on inventory_categories" ON public.inventory_categories FOR SELECT USING (true);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'inventory_categories' AND policyname = 'Allow all write on inventory_categories'
  ) THEN
    CREATE POLICY "Allow all write on inventory_categories" ON public.inventory_categories FOR ALL USING (true);
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'inventory_categories'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.inventory_categories;
  END IF;
END $$;

-- Seed legacy enum categories + WIP_NOV spreadsheet categories
INSERT INTO public.inventory_categories (slug, name, department, sort_order)
VALUES
  ('COFFEE_TEA', 'Coffee & Tea', 'CAFE', 10),
  ('SPIRITS_LIQUOR', 'Spirits & Liquor', 'BAR', 20),
  ('WINE_BEER', 'Wine & Beer', 'BAR', 30),
  ('SYRUPS_MIXERS', 'Syrups & Mixers', 'BAR', 40),
  ('DAIRY_PLANT', 'Dairy & Plant Milks', 'CAFE', 50),
  ('KITCHEN_MEAT', 'Kitchen Meats', 'KITCHEN', 60),
  ('PRODUCE', 'Fresh Produce', 'SHARED', 70),
  ('DRY_GOODS', 'Dry Goods & Pastas', 'KITCHEN', 80),
  ('PACKAGING', 'Packaging & Disposables', 'SHARED', 90),
  ('ALCOHOLIC_BEVERAGES', 'Alcoholic Beverages', 'BAR', 100),
  ('NON_ALCOHOLIC_BEVERAGES', 'Non alcoholic Beverages', 'BAR', 110),
  ('MIXERS_SODAS', 'Mixers / Sodas', 'BAR', 120),
  ('BEVERAGE_SYRUPS_MIXERS', 'Beverage Syrups & Mixers', 'BAR', 130),
  ('GARNISH', 'Garnish', 'BAR', 140),
  ('COFFEE_BEANS', 'Coffee Beans', 'CAFE', 150),
  ('SPECIAL_POWDERS', 'Special Powders', 'CAFE', 160),
  ('CHEESE_DAIRY', 'Cheese & Dairy', 'SHARED', 170),
  ('FRUITS_GREENS', 'Fruits & Greens', 'SHARED', 180),
  ('BAKING_DRY_GOODS', 'Baking & Dry Goods', 'KITCHEN', 190),
  ('CANNED_PROCESSED_GOODS', 'Canned & Processed Goods', 'KITCHEN', 200),
  ('CONDIMENTS_SAUCES', 'Condiments & Sauces', 'KITCHEN', 210),
  ('COOKING_OILS', 'Cooking Oils', 'KITCHEN', 220),
  ('MEAT_COLD_CUTS', 'Meat & Cold Cuts', 'KITCHEN', 230),
  ('PIZZA_INGREDIENTS_TOPPINGS', 'Pizza Ingredients & Toppings', 'KITCHEN', 240)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    department = EXCLUDED.department,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();

-- 3. Extend inventory_items with Structured Costing, Pack Size, Yield & Department
ALTER TABLE public.inventory_items
  ADD COLUMN IF NOT EXISTS item_name TEXT,
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS brand TEXT,
  ADD COLUMN IF NOT EXISTS department public.inventory_department NOT NULL DEFAULT 'SHARED',
  ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES public.inventory_categories(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS purchase_unit TEXT NOT NULL DEFAULT 'unit',
  ADD COLUMN IF NOT EXISTS pack_size NUMERIC(12, 4) NOT NULL DEFAULT 1.0000,
  ADD COLUMN IF NOT EXISTS yield_percent NUMERIC(6, 4) NOT NULL DEFAULT 1.0000,
  ADD COLUMN IF NOT EXISTS is_vat_exempt BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS purchase_price_gross NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS purchase_price_net_vat NUMERIC(12, 4) NOT NULL DEFAULT 0.0000,
  ADD COLUMN IF NOT EXISTS last_purchase_cost NUMERIC(12, 4) NOT NULL DEFAULT 0.0000;

-- Widen unit_cost to 4 decimal places for sub-peso per-ml/g costing precision
ALTER TABLE public.inventory_items
  ALTER COLUMN unit_cost TYPE NUMERIC(12, 4);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_inventory_items_pack_size_pos' AND conrelid = 'public.inventory_items'::regclass
  ) THEN
    ALTER TABLE public.inventory_items
    ADD CONSTRAINT chk_inventory_items_pack_size_pos CHECK (pack_size > 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_inventory_items_yield_range' AND conrelid = 'public.inventory_items'::regclass
  ) THEN
    ALTER TABLE public.inventory_items
    ADD CONSTRAINT chk_inventory_items_yield_range CHECK (yield_percent > 0 AND yield_percent <= 1);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'chk_inventory_items_gross_price_non_neg' AND conrelid = 'public.inventory_items'::regclass
  ) THEN
    ALTER TABLE public.inventory_items
    ADD CONSTRAINT chk_inventory_items_gross_price_non_neg CHECK (purchase_price_gross >= 0);
  END IF;
END $$;

-- Backfill existing inventory_items cleanly
UPDATE public.inventory_items ii
SET item_name = COALESCE(ii.item_name, ii.name),
    category_id = COALESCE(ii.category_id, ic.id),
    department = COALESCE(ic.department, 'SHARED'::public.inventory_department),
    purchase_price_gross = CASE
      WHEN ii.purchase_price_gross = 0 AND ii.unit_cost > 0 THEN round((ii.unit_cost * ii.pack_size)::numeric, 2)
      ELSE ii.purchase_price_gross
    END,
    purchase_price_net_vat = CASE
      WHEN ii.purchase_price_net_vat = 0 AND ii.unit_cost > 0 THEN round(((ii.unit_cost * ii.pack_size) / 1.12)::numeric, 4)
      ELSE ii.purchase_price_net_vat
    END,
    last_purchase_cost = CASE
      WHEN ii.last_purchase_cost = 0 AND ii.unit_cost > 0 THEN ii.unit_cost
      ELSE ii.last_purchase_cost
    END
FROM public.inventory_categories ic
WHERE ic.slug = ii.category::text;

CREATE INDEX IF NOT EXISTS idx_inventory_items_department ON public.inventory_items(department);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category_id ON public.inventory_items(category_id);

-- 4. Venue Settings: Optional Non-VAT Costing Toggle
ALTER TABLE public.venue_settings
  ADD COLUMN IF NOT EXISTS non_vat_costing_enabled BOOLEAN NOT NULL DEFAULT false;
