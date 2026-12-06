-- Add Coke Zero and Sprite Zero modifiers to "Canned Soda - Zero (Coke, Sprite)"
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
