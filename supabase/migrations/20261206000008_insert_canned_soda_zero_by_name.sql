-- Ensure "Canned Soda - Zero (Coke, Sprite)" exists in both cloud and local DBs
-- by looking up category_id by product name instead of a hardcoded local UUID.

INSERT INTO public.products (
  category_id,
  name,
  base_price,
  station_target,
  is_available
)
SELECT
  p.category_id,
  'Canned Soda - Zero (Coke, Sprite)',
  120,
  COALESCE(p.station_target, 'bar'),
  true
FROM public.products p
WHERE p.name = 'Canned Soda - Regular (Coke, Sprite)'
  AND NOT EXISTS (
    SELECT 1 FROM public.products WHERE name = 'Canned Soda - Zero (Coke, Sprite)'
  )
LIMIT 1;

INSERT INTO public.product_modifiers (product_id, name, price_delta)
SELECT p.id, m.name, 0
FROM public.products p
CROSS JOIN (VALUES ('Coke Zero'), ('Sprite Zero')) AS m(name)
WHERE p.name = 'Canned Soda - Zero (Coke, Sprite)'
  AND NOT EXISTS (
    SELECT 1
    FROM public.product_modifiers pm
    WHERE pm.product_id = p.id
      AND pm.name = m.name
  );
