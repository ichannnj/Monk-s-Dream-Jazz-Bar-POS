-- Allow deleting menu items (products) even when referenced by historical order_items
-- or order_item_variant_selections, preserving snapshot columns on order history.

DO $$
DECLARE
  v_constraint_name TEXT;
BEGIN
  -- 1. order_items.product_id -> ON DELETE SET NULL
  SELECT tc.constraint_name
  INTO v_constraint_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name
   AND tc.table_schema = ccu.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
    AND tc.table_name = 'order_items'
    AND kcu.column_name = 'product_id'
    AND ccu.table_name = 'products'
  LIMIT 1;

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.order_items DROP CONSTRAINT %I', v_constraint_name);
  END IF;

  ALTER TABLE public.order_items
    ALTER COLUMN product_id DROP NOT NULL;

  ALTER TABLE public.order_items
    ADD CONSTRAINT order_items_product_id_fkey
    FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;

  -- 2. order_item_variant_selections.product_id -> ON DELETE SET NULL
  SELECT tc.constraint_name
  INTO v_constraint_name
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  JOIN information_schema.constraint_column_usage ccu
    ON tc.constraint_name = ccu.constraint_name
   AND tc.table_schema = ccu.table_schema
  WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_schema = 'public'
    AND tc.table_name = 'order_item_variant_selections'
    AND kcu.column_name = 'product_id'
    AND ccu.table_name = 'products'
  LIMIT 1;

  IF v_constraint_name IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.order_item_variant_selections DROP CONSTRAINT %I', v_constraint_name);
  END IF;

  ALTER TABLE public.order_item_variant_selections
    ALTER COLUMN product_id DROP NOT NULL;

  ALTER TABLE public.order_item_variant_selections
    ADD CONSTRAINT order_item_variant_selections_product_id_fkey
    FOREIGN KEY (product_id) REFERENCES public.products(id) ON DELETE SET NULL;
END $$;
