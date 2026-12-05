-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Re-enable all products
-- Migration: 20261206000003_reenable_all_products.sql
-- ==============================================================================
-- Restores is_available = true for all products that were temporarily disabled.

UPDATE public.products
SET is_available = true,
    updated_at = now()
WHERE is_available = false;
