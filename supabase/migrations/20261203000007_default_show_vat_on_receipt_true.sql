-- Migration: 20261203000006_default_show_vat_on_receipt_true.sql
-- Sets `show_vat_on_receipt` default to `true` and enables it for existing venue_settings rows
-- so thermal receipts include the 4-line VAT breakdown by default.

ALTER TABLE public.venue_settings
  ALTER COLUMN show_vat_on_receipt SET DEFAULT true;

UPDATE public.venue_settings
SET show_vat_on_receipt = true;
