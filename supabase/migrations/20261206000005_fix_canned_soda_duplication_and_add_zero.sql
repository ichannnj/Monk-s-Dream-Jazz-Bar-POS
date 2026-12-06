-- Fix canned soda duplication and add Canned Soda - Zero (Coke, Sprite)

-- 1. Remove the duplicate/legacy "Soda in Can (Coke, Sprite)"
DELETE FROM public.products
WHERE id = '4cbcf088-c62c-4acc-ba24-20671c9a02d5'
   OR name = 'Soda in Can (Coke, Sprite)';

-- 2. Add "Canned Soda - Zero (Coke, Sprite)" if it does not already exist
INSERT INTO public.products (
  category_id,
  name,
  base_price,
  is_available
)
SELECT
  p.category_id,
  'Canned Soda - Zero (Coke, Sprite)',
  120,
  true
FROM public.products p
WHERE p.id = 'eca18523-4a6f-4a42-b8fe-a248abd946b6'
  AND NOT EXISTS (
    SELECT 1 FROM public.products WHERE name = 'Canned Soda - Zero (Coke, Sprite)'
  );
