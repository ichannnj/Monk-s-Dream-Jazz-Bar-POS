-- Monk's Dream Jazz Bar POS — Receipt VAT Display Toggle
-- Migration: 20261203000005_venue_show_vat_on_receipt.sql
--
-- Adds `show_vat_on_receipt` (default false) to `venue_settings` so Admin can
-- toggle whether the 4-line (V)/(E)/(Z) VAT Breakdown and Name/Address/TIN
-- invoice fields print on customer thermal receipts while Pre-BIR.

ALTER TABLE public.venue_settings
  ADD COLUMN IF NOT EXISTS show_vat_on_receipt BOOLEAN NOT NULL DEFAULT false;
