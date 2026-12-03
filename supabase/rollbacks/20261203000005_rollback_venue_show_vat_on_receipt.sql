-- Rollback: 20261203000005_venue_show_vat_on_receipt.sql
ALTER TABLE public.venue_settings
  DROP COLUMN IF EXISTS show_vat_on_receipt;
