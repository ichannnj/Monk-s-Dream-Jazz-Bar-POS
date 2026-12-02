-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Add 'accountant' to public.role enum
-- Migration: 20261203000002_add_accountant_role_and_seed_nette.sql
-- ==============================================================================

ALTER TYPE public.role ADD VALUE IF NOT EXISTS 'accountant';
