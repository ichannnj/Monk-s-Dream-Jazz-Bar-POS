-- Remove remaining duplicate "Canned Soda (Coke, Sprite)"
DELETE FROM public.products
WHERE name = 'Canned Soda (Coke, Sprite)';
