-- ==============================================================================
-- Monk's Dream Jazz Bar POS — BIR RMO No. 24-2023 Slice 1:
-- Fiscal Schema, Gap-Free Serials, Append-Only Immutability, SHA-256 Hash Chain,
-- E-Journal, Activity Logs, and 10-Year Retention Guard
-- Migration: 20261129000001_bir_fiscal_schema_immutability_and_logs.sql
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ------------------------------------------------------------------------------
-- 1. BIR Compliance Settings (Accreditation Profile & Runtime Toggle)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bir_compliance_settings (
  id UUID PRIMARY KEY DEFAULT '00000000-0000-0000-0000-000000000001'::uuid,
  bir_accreditation_mode BOOLEAN NOT NULL DEFAULT false,
  bir_activated_at TIMESTAMPTZ,
  bir_counter_locked BOOLEAN NOT NULL DEFAULT false,
  tax_regime TEXT NOT NULL DEFAULT 'VAT' CHECK (tax_regime IN ('VAT', 'NON_VAT')),
  principal_doc_type TEXT NOT NULL DEFAULT 'SI' CHECK (principal_doc_type IN ('SI', 'OR')),
  service_charge_vat_inclusive BOOLEAN NOT NULL DEFAULT true,

  -- Seller / Taxpayer Header (RMO 24-2023 Sec. IV.5.a)
  registered_name TEXT NOT NULL DEFAULT 'Monk''s Dream Jazz Bar & Cafe Corp.',
  business_style TEXT NOT NULL DEFAULT 'Monk''s Dream Jazz Bar',
  business_address TEXT NOT NULL DEFAULT 'Metro Manila, Philippines',
  tin TEXT NOT NULL DEFAULT '000-000-000',
  branch_code TEXT NOT NULL DEFAULT '00000',
  min_number TEXT NOT NULL DEFAULT 'MIN-PENDING',
  machine_serial_no TEXT NOT NULL DEFAULT 'SN-PENDING',
  hdd_serial_no TEXT NOT NULL DEFAULT 'HDD-PENDING',
  software_license_no TEXT NOT NULL DEFAULT 'LIC-MONKS-POS-001',
  terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  software_version TEXT NOT NULL DEFAULT '1.0.0',

  -- Accredited Supplier & PTU Footer (RMO 24-2023 Sec. IV.5.o)
  supplier_name TEXT NOT NULL DEFAULT 'Monk''s Dream POS Systems (In-House)',
  supplier_address TEXT NOT NULL DEFAULT 'Metro Manila, Philippines',
  supplier_tin TEXT NOT NULL DEFAULT '000-000-000',
  supplier_branch_code TEXT NOT NULL DEFAULT '00000',
  accreditation_no TEXT NOT NULL DEFAULT 'ACC-PENDING',
  accreditation_date_issued DATE,
  accreditation_valid_until DATE,
  ptu_no TEXT NOT NULL DEFAULT 'PTU-PENDING',
  ptu_date_issued DATE,

  -- Retention & Transmission Policy (RMO 24-2023 specs l, j, m)
  retention_years INTEGER NOT NULL DEFAULT 10 CHECK (retention_years BETWEEN 5 AND 10),
  eis_endpoint_url TEXT,
  eis_api_key TEXT,
  eis_auto_push BOOLEAN NOT NULL DEFAULT true,
  eis_demo_mode BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bir_compliance_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on bir_compliance_settings" ON public.bir_compliance_settings;
CREATE POLICY "Allow read on bir_compliance_settings"
  ON public.bir_compliance_settings
  FOR SELECT TO anon, authenticated
  USING (true);

INSERT INTO public.bir_compliance_settings (id)
VALUES ('00000000-0000-0000-0000-000000000001'::uuid)
ON CONFLICT (id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 2. Gap-Free Row-Locked Terminal Counters & Lifetime Grand Totals
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bir_terminal_counters (
  terminal_id TEXT PRIMARY KEY DEFAULT 'TILL-1',
  si_seq BIGINT NOT NULL DEFAULT 0 CHECK (si_seq >= 0),
  reset_counter INTEGER NOT NULL DEFAULT 0 CHECK (reset_counter >= 0),
  adj_seq BIGINT NOT NULL DEFAULT 0 CHECK (adj_seq >= 0),
  comp_seq BIGINT NOT NULL DEFAULT 0 CHECK (comp_seq >= 0),
  accumulated_grand_total NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_gross_sales NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_discounts NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_voids_refunds NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_vatable_sales NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_vat_amount NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_vat_exempt_sales NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  accumulated_service_charge NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  last_z_number BIGINT NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.bir_terminal_counters ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on bir_terminal_counters" ON public.bir_terminal_counters;
CREATE POLICY "Allow read on bir_terminal_counters"
  ON public.bir_terminal_counters
  FOR SELECT TO anon, authenticated
  USING (true);

INSERT INTO public.bir_terminal_counters (terminal_id)
VALUES ('TILL-1')
ON CONFLICT (terminal_id) DO NOTHING;

-- ------------------------------------------------------------------------------
-- 3. Extend payments & pos_z_readings with BIR Compliance Columns
-- ------------------------------------------------------------------------------
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS is_bir_official BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  ADD COLUMN IF NOT EXISTS document_type TEXT NOT NULL DEFAULT 'RECEIPT'
    CHECK (document_type IN ('SI', 'OR', 'COMP', 'RECEIPT')),
  ADD COLUMN IF NOT EXISTS reset_counter INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS reprint_count INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS buyer_name TEXT,
  ADD COLUMN IF NOT EXISTS buyer_address TEXT,
  ADD COLUMN IF NOT EXISTS buyer_tin TEXT,
  ADD COLUMN IF NOT EXISTS buyer_business_style TEXT,
  ADD COLUMN IF NOT EXISTS beneficiary_tin TEXT,
  ADD COLUMN IF NOT EXISTS prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS record_hash TEXT,
  ADD COLUMN IF NOT EXISTS validation_seal TEXT;

ALTER TABLE public.pos_z_readings
  ADD COLUMN IF NOT EXISTS terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  ADD COLUMN IF NOT EXISTS is_bir_official BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reset_counter INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS old_grand_total NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS new_grand_total NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS void_refund_total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS void_refund_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS comp_total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS comp_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS manual_atp_deduction NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS pre_settlement_void_count INT NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS pre_settlement_void_total NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS prev_hash TEXT,
  ADD COLUMN IF NOT EXISTS record_hash TEXT,
  ADD COLUMN IF NOT EXISTS validation_seal TEXT;

-- ------------------------------------------------------------------------------
-- 4. Immutable Post-Settlement Adjustments, E-Journal, and Activity Logs
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.invoice_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  adjustment_number TEXT NOT NULL UNIQUE,
  payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  original_receipt_number TEXT NOT NULL,
  adjustment_type TEXT NOT NULL CHECK (adjustment_type IN ('VOID', 'REFUND', 'MANUAL_ATP_REPLACEMENT')),
  amount NUMERIC(10, 2) NOT NULL CHECK (amount >= 0),
  vatable_sales NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  vat_amount NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  vat_exempt_sales NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  service_charge NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
  reason TEXT NOT NULL,
  manual_atp_invoice_no TEXT,
  approved_by UUID REFERENCES public.users(id) ON DELETE RESTRICT,
  approved_by_name TEXT NOT NULL DEFAULT 'Manager',
  terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  is_bir_official BOOLEAN NOT NULL DEFAULT false,
  prev_hash TEXT NOT NULL,
  record_hash TEXT NOT NULL,
  validation_seal TEXT NOT NULL,
  retention_until TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '10 years'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoice_adjustments_payment
  ON public.invoice_adjustments (payment_id, created_at DESC);

ALTER TABLE public.invoice_adjustments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on invoice_adjustments" ON public.invoice_adjustments;
CREATE POLICY "Allow read on invoice_adjustments"
  ON public.invoice_adjustments
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.e_journal_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seq_no BIGINT GENERATED ALWAYS AS IDENTITY,
  entry_type TEXT NOT NULL CHECK (
    entry_type IN (
      'SALES_INVOICE',
      'BILL_STATEMENT',
      'ORDER_SLIP',
      'COMP_SLIP',
      'VOID_REFUND',
      'MANUAL_ATP',
      'REPRINT',
      'X_READING',
      'Y_READING',
      'Z_READING'
    )
  ),
  document_number TEXT NOT NULL,
  terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  payment_id UUID REFERENCES public.payments(id) ON DELETE RESTRICT,
  adjustment_id UUID REFERENCES public.invoice_adjustments(id) ON DELETE RESTRICT,
  z_reading_id UUID REFERENCES public.pos_z_readings(id) ON DELETE RESTRICT,
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL DEFAULT 'System',
  reprint_number INTEGER NOT NULL DEFAULT 0,
  amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
  rendered_text TEXT NOT NULL,
  payload_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  prev_hash TEXT NOT NULL,
  record_hash TEXT NOT NULL,
  validation_seal TEXT NOT NULL,
  retention_until TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '10 years'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_e_journal_entries_created
  ON public.e_journal_entries (created_at DESC, seq_no DESC);
CREATE INDEX IF NOT EXISTS idx_e_journal_entries_doc
  ON public.e_journal_entries (document_number);

ALTER TABLE public.e_journal_entries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on e_journal_entries" ON public.e_journal_entries;
CREATE POLICY "Allow read on e_journal_entries"
  ON public.e_journal_entries
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seq_no BIGINT GENERATED ALWAYS AS IDENTITY,
  category TEXT NOT NULL CHECK (
    category IN (
      'AUTH',
      'VOID',
      'DISCOUNT',
      'MENU_PRICE',
      'SETTINGS',
      'CASH_DRAWER',
      'READING',
      'REPRINT',
      'TRANSMISSION',
      'SECURITY'
    )
  ),
  action TEXT NOT NULL,
  actor_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_name TEXT NOT NULL DEFAULT 'System',
  actor_role TEXT,
  terminal_id TEXT NOT NULL DEFAULT 'TILL-1',
  entity_type TEXT,
  entity_id TEXT,
  document_number TEXT,
  before_data JSONB,
  after_data JSONB,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  prev_hash TEXT NOT NULL,
  record_hash TEXT NOT NULL,
  retention_until TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '10 years'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_logs_created
  ON public.activity_logs (created_at DESC, seq_no DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_category
  ON public.activity_logs (category, created_at DESC);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read on activity_logs" ON public.activity_logs;
CREATE POLICY "Allow read on activity_logs"
  ON public.activity_logs
  FOR SELECT TO anon, authenticated
  USING (true);

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.e_journal_entries;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_logs;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ------------------------------------------------------------------------------
-- 5. Cryptographic SHA-256 Hash & Validation Seal Helpers
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compute_bir_sha256(p_payload TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT encode(extensions.digest(convert_to(COALESCE(p_payload, ''), 'UTF8'), 'sha256'), 'hex');
$$;

CREATE OR REPLACE FUNCTION public.compute_bir_validation_seal(p_record_hash TEXT)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT upper(
    substr(p_record_hash, 1, 4) || '-' ||
    substr(p_record_hash, 5, 4) || '-' ||
    substr(p_record_hash, 9, 4) || '-' ||
    substr(p_record_hash, 13, 4)
  );
$$;

CREATE OR REPLACE FUNCTION public.canonical_payment_hash_input(
  p_prev_hash TEXT,
  p_id UUID,
  p_receipt_number TEXT,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_created_at TIMESTAMPTZ
)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT COALESCE(p_prev_hash, 'GENESIS') || '|' ||
    p_id::text || '|' ||
    COALESCE(p_receipt_number, '') || '|' ||
    to_char(COALESCE(p_amount, 0.00), 'FM999999990.00') || '|' ||
    COALESCE(p_payment_method, '') || '|' ||
    to_char(p_created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
$$;

CREATE OR REPLACE FUNCTION public.canonical_z_reading_hash_input(
  p_prev_hash TEXT,
  p_id UUID,
  p_z_number BIGINT,
  p_gross_sales NUMERIC,
  p_net_sales NUMERIC,
  p_old_gt NUMERIC,
  p_new_gt NUMERIC,
  p_closed_at TIMESTAMPTZ
)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT COALESCE(p_prev_hash, 'GENESIS') || '|' ||
    p_id::text || '|' ||
    COALESCE(p_z_number, 0)::text || '|' ||
    to_char(COALESCE(p_gross_sales, 0.00), 'FM999999990.00') || '|' ||
    to_char(COALESCE(p_net_sales, 0.00), 'FM999999990.00') || '|' ||
    to_char(COALESCE(p_old_gt, 0.00), 'FM999999999990.00') || '|' ||
    to_char(COALESCE(p_new_gt, 0.00), 'FM999999999990.00') || '|' ||
    to_char(p_closed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
$$;

-- ------------------------------------------------------------------------------
-- 6. Backfill Existing Payments & Z-Readings Before Enabling Append-Only Locks
-- ------------------------------------------------------------------------------
DO $$
DECLARE
  v_prev TEXT := 'GENESIS';
  v_hash TEXT;
  v_rec RECORD;
BEGIN
  FOR v_rec IN
    SELECT id, receipt_number, amount, payment_method::text AS pm, created_at
    FROM public.payments
    WHERE record_hash IS NULL
    ORDER BY created_at ASC, id ASC
  LOOP
    v_hash := public.compute_bir_sha256(
      public.canonical_payment_hash_input(v_prev, v_rec.id, v_rec.receipt_number, v_rec.amount, v_rec.pm, v_rec.created_at)
    );
    UPDATE public.payments
    SET prev_hash = v_prev,
        record_hash = v_hash,
        validation_seal = public.compute_bir_validation_seal(v_hash)
    WHERE id = v_rec.id;
    v_prev := v_hash;
  END LOOP;
END $$;

DO $$
DECLARE
  v_prev TEXT := 'GENESIS';
  v_hash TEXT;
  v_rec RECORD;
BEGIN
  FOR v_rec IN
    SELECT id, z_number, gross_sales, net_sales, old_grand_total, new_grand_total, closed_at
    FROM public.pos_z_readings
    WHERE record_hash IS NULL
    ORDER BY closed_at ASC, z_number ASC, id ASC
  LOOP
    v_hash := public.compute_bir_sha256(
      public.canonical_z_reading_hash_input(
        v_prev, v_rec.id, v_rec.z_number, v_rec.gross_sales, v_rec.net_sales,
        v_rec.old_grand_total, v_rec.new_grand_total, v_rec.closed_at
      )
    );
    UPDATE public.pos_z_readings
    SET prev_hash = v_prev,
        record_hash = v_hash,
        validation_seal = public.compute_bir_validation_seal(v_hash)
    WHERE id = v_rec.id;
    v_prev := v_hash;
  END LOOP;
END $$;

-- ------------------------------------------------------------------------------
-- 7. Hash-Chain Triggers (Auto-Seal Every Insert)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_fn_chain_payment_hash()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_prev TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('bir_chain_payments'));

  IF NEW.id IS NULL THEN
    NEW.id := gen_random_uuid();
  END IF;
  IF NEW.created_at IS NULL THEN
    NEW.created_at := now();
  END IF;

  SELECT record_hash INTO v_prev
  FROM public.payments
  WHERE record_hash IS NOT NULL
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  NEW.prev_hash := COALESCE(v_prev, 'GENESIS');
  NEW.record_hash := public.compute_bir_sha256(
    public.canonical_payment_hash_input(
      NEW.prev_hash, NEW.id, NEW.receipt_number, NEW.amount, NEW.payment_method::text, NEW.created_at
    )
  );
  NEW.validation_seal := public.compute_bir_validation_seal(NEW.record_hash);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chain_payment_hash ON public.payments;
CREATE TRIGGER trg_chain_payment_hash
  BEFORE INSERT ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_chain_payment_hash();

CREATE OR REPLACE FUNCTION public.canonical_adjustment_hash_input(
  p_prev_hash TEXT,
  p_id UUID,
  p_adjustment_number TEXT,
  p_original_receipt_number TEXT,
  p_adjustment_type TEXT,
  p_amount NUMERIC,
  p_created_at TIMESTAMPTZ
)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = public, extensions
AS $$
  SELECT COALESCE(p_prev_hash, 'GENESIS') || '|' ||
    p_id::text || '|' ||
    COALESCE(p_adjustment_number, '') || '|' ||
    COALESCE(p_original_receipt_number, '') || '|' ||
    COALESCE(p_adjustment_type, '') || '|' ||
    to_char(COALESCE(p_amount, 0.00), 'FM999999990.00') || '|' ||
    to_char(p_created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"');
$$;

CREATE OR REPLACE FUNCTION public.trg_fn_chain_z_reading_hash()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_prev TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('bir_chain_pos_z_readings'));

  IF NEW.id IS NULL THEN
    NEW.id := gen_random_uuid();
  END IF;
  IF NEW.closed_at IS NULL THEN
    NEW.closed_at := now();
  END IF;

  SELECT record_hash INTO v_prev
  FROM public.pos_z_readings
  WHERE record_hash IS NOT NULL
  ORDER BY closed_at DESC, z_number DESC, id DESC
  LIMIT 1;

  NEW.prev_hash := COALESCE(v_prev, 'GENESIS');
  NEW.record_hash := public.compute_bir_sha256(
    public.canonical_z_reading_hash_input(
      NEW.prev_hash, NEW.id, NEW.z_number, NEW.gross_sales, NEW.net_sales,
      NEW.old_grand_total, NEW.new_grand_total, NEW.closed_at
    )
  );
  NEW.validation_seal := public.compute_bir_validation_seal(NEW.record_hash);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chain_z_reading_hash ON public.pos_z_readings;
CREATE TRIGGER trg_chain_z_reading_hash
  BEFORE INSERT ON public.pos_z_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_chain_z_reading_hash();

CREATE OR REPLACE FUNCTION public.trg_fn_chain_adjustment_hash()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_prev TEXT;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('bir_chain_invoice_adjustments'));

  IF NEW.id IS NULL THEN
    NEW.id := gen_random_uuid();
  END IF;
  IF NEW.created_at IS NULL THEN
    NEW.created_at := now();
  END IF;

  SELECT record_hash INTO v_prev
  FROM public.invoice_adjustments
  WHERE record_hash IS NOT NULL
  ORDER BY created_at DESC, id DESC
  LIMIT 1;

  NEW.prev_hash := COALESCE(v_prev, 'GENESIS');
  NEW.record_hash := public.compute_bir_sha256(
    public.canonical_adjustment_hash_input(
      NEW.prev_hash, NEW.id, NEW.adjustment_number, NEW.original_receipt_number,
      NEW.adjustment_type, NEW.amount, NEW.created_at
    )
  );
  NEW.validation_seal := public.compute_bir_validation_seal(NEW.record_hash);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_chain_adjustment_hash ON public.invoice_adjustments;
CREATE TRIGGER trg_chain_adjustment_hash
  BEFORE INSERT ON public.invoice_adjustments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_chain_adjustment_hash();

-- ------------------------------------------------------------------------------
-- 8. Append-Only & 10-Year Retention Immutability Triggers (RMO 24-2023 b, l)
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trg_fn_block_fiscal_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'BIR Tamper-Free Policy: DELETE is strictly prohibited on fiscal table % (10-year retention lock).', TG_TABLE_NAME;
  END IF;

  IF TG_TABLE_NAME = 'payments' AND TG_OP = 'UPDATE' THEN
    -- Allow strictly controlled reprint_count increments via record_invoice_reprint RPC
    IF current_setting('app.bir_reprint_rpc', true) = '1'
       AND NEW.id = OLD.id
       AND NEW.receipt_number IS NOT DISTINCT FROM OLD.receipt_number
       AND NEW.amount = OLD.amount
       AND NEW.payment_method = OLD.payment_method
       AND NEW.record_hash IS NOT DISTINCT FROM OLD.record_hash
       AND NEW.reprint_count = OLD.reprint_count + 1
    THEN
      RETURN NEW;
    END IF;

    -- Allow same-transaction split-tender summary attach inside settle_tab_and_record_payment
    IF OLD.created_at = transaction_timestamp()
       AND NEW.id = OLD.id
       AND NEW.receipt_number IS NOT DISTINCT FROM OLD.receipt_number
       AND NEW.amount = OLD.amount
       AND NEW.payment_method = OLD.payment_method
       AND NEW.record_hash IS NOT DISTINCT FROM OLD.record_hash
    THEN
      RETURN NEW;
    END IF;
  END IF;

  RAISE EXCEPTION 'BIR Tamper-Free Policy: UPDATE is strictly prohibited on immutable table %. Record an Invoice Adjustment instead.', TG_TABLE_NAME;
END;
$$;

DROP TRIGGER IF EXISTS trg_immutable_payments ON public.payments;
CREATE TRIGGER trg_immutable_payments
  BEFORE UPDATE OR DELETE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_block_fiscal_mutation();

DROP TRIGGER IF EXISTS trg_immutable_pos_z_readings ON public.pos_z_readings;
CREATE TRIGGER trg_immutable_pos_z_readings
  BEFORE UPDATE OR DELETE ON public.pos_z_readings
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_block_fiscal_mutation();

DROP TRIGGER IF EXISTS trg_immutable_invoice_adjustments ON public.invoice_adjustments;
CREATE TRIGGER trg_immutable_invoice_adjustments
  BEFORE UPDATE OR DELETE ON public.invoice_adjustments
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_block_fiscal_mutation();

DROP TRIGGER IF EXISTS trg_immutable_e_journal_entries ON public.e_journal_entries;
CREATE TRIGGER trg_immutable_e_journal_entries
  BEFORE UPDATE OR DELETE ON public.e_journal_entries
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_block_fiscal_mutation();

DROP TRIGGER IF EXISTS trg_immutable_activity_logs ON public.activity_logs;
CREATE TRIGGER trg_immutable_activity_logs
  BEFORE UPDATE OR DELETE ON public.activity_logs
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_block_fiscal_mutation();

CREATE OR REPLACE FUNCTION public.trg_fn_protect_terminal_counters()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_locked BOOLEAN := false;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'BIR Tamper-Free Policy: Deleting bir_terminal_counters is strictly prohibited.';
  END IF;

  SELECT bir_counter_locked INTO v_locked
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  IF COALESCE(v_locked, false) THEN
    IF NEW.accumulated_grand_total < OLD.accumulated_grand_total THEN
      RAISE EXCEPTION 'BIR Tamper-Free Policy: Accumulated Grand Total cannot decrease once BIR mode is locked.';
    END IF;
    IF NEW.reset_counter < OLD.reset_counter THEN
      RAISE EXCEPTION 'BIR Tamper-Free Policy: Reset Counter cannot decrease once BIR mode is locked.';
    END IF;
    IF NEW.reset_counter = OLD.reset_counter AND NEW.si_seq < OLD.si_seq THEN
      RAISE EXCEPTION 'BIR Tamper-Free Policy: Sales Invoice serial counter cannot be reset or decreased.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_terminal_counters ON public.bir_terminal_counters;
CREATE TRIGGER trg_protect_terminal_counters
  BEFORE UPDATE OR DELETE ON public.bir_terminal_counters
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_fn_protect_terminal_counters();

-- Harden RLS on payments & pos_z_readings: read-only for clients; RPC-only writes
DROP POLICY IF EXISTS "Allow POS operations for payments" ON public.payments;
DROP POLICY IF EXISTS "Allow read on payments" ON public.payments;
CREATE POLICY "Allow read on payments"
  ON public.payments
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Allow POS operations for pos_z_readings" ON public.pos_z_readings;
DROP POLICY IF EXISTS "Allow read on pos_z_readings" ON public.pos_z_readings;
CREATE POLICY "Allow read on pos_z_readings"
  ON public.pos_z_readings
  FOR SELECT TO anon, authenticated
  USING (true);

-- ------------------------------------------------------------------------------
-- 9. Gap-Free Sequential Serial Allocators & Core Compliance RPCs
-- ------------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.allocate_next_bir_si_serial(
  p_terminal_id TEXT DEFAULT 'TILL-1',
  p_doc_prefix TEXT DEFAULT 'SI'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.bir_terminal_counters%ROWTYPE;
  v_next_seq BIGINT;
  v_next_reset INTEGER;
  v_formatted TEXT;
BEGIN
  INSERT INTO public.bir_terminal_counters (terminal_id)
  VALUES (COALESCE(p_terminal_id, 'TILL-1'))
  ON CONFLICT (terminal_id) DO NOTHING;

  SELECT * INTO v_row
  FROM public.bir_terminal_counters
  WHERE terminal_id = COALESCE(p_terminal_id, 'TILL-1')
  FOR UPDATE;

  IF v_row.si_seq >= 999999 THEN
    v_next_seq := 1;
    v_next_reset := v_row.reset_counter + 1;
  ELSE
    v_next_seq := v_row.si_seq + 1;
    v_next_reset := v_row.reset_counter;
  END IF;

  UPDATE public.bir_terminal_counters
  SET si_seq = v_next_seq,
      reset_counter = v_next_reset,
      updated_at = now()
  WHERE terminal_id = v_row.terminal_id;

  v_formatted := UPPER(COALESCE(p_doc_prefix, 'SI')) || '-' ||
    lpad(v_next_seq::text, 6, '0') || '-' ||
    lpad(v_next_reset::text, 2, '0');

  RETURN jsonb_build_object(
    'serial_number', v_formatted,
    'si_seq', v_next_seq,
    'reset_counter', v_next_reset
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.allocate_next_adj_serial(
  p_terminal_id TEXT DEFAULT 'TILL-1'
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next BIGINT;
BEGIN
  INSERT INTO public.bir_terminal_counters (terminal_id)
  VALUES (COALESCE(p_terminal_id, 'TILL-1'))
  ON CONFLICT (terminal_id) DO NOTHING;

  UPDATE public.bir_terminal_counters
  SET adj_seq = adj_seq + 1,
      updated_at = now()
  WHERE terminal_id = COALESCE(p_terminal_id, 'TILL-1')
  RETURNING adj_seq INTO v_next;

  RETURN 'ADJ-' || lpad(v_next::text, 6, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.allocate_next_comp_serial(
  p_terminal_id TEXT DEFAULT 'TILL-1'
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_next BIGINT;
BEGIN
  INSERT INTO public.bir_terminal_counters (terminal_id)
  VALUES (COALESCE(p_terminal_id, 'TILL-1'))
  ON CONFLICT (terminal_id) DO NOTHING;

  UPDATE public.bir_terminal_counters
  SET comp_seq = comp_seq + 1,
      updated_at = now()
  WHERE terminal_id = COALESCE(p_terminal_id, 'TILL-1')
  RETURNING comp_seq INTO v_next;

  RETURN 'COMP-' || lpad(v_next::text, 6, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.log_pos_activity(
  p_category TEXT,
  p_action TEXT,
  p_actor_id UUID DEFAULT NULL,
  p_actor_name TEXT DEFAULT 'System',
  p_actor_role TEXT DEFAULT NULL,
  p_terminal_id TEXT DEFAULT 'TILL-1',
  p_entity_type TEXT DEFAULT NULL,
  p_entity_id TEXT DEFAULT NULL,
  p_document_number TEXT DEFAULT NULL,
  p_before_data JSONB DEFAULT NULL,
  p_after_data JSONB DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_id UUID := gen_random_uuid();
  v_now TIMESTAMPTZ := now();
  v_prev TEXT;
  v_hash TEXT;
  v_ret_years INT := 10;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('bir_chain_activity_logs'));

  SELECT retention_years INTO v_ret_years
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  SELECT record_hash INTO v_prev
  FROM public.activity_logs
  ORDER BY seq_no DESC
  LIMIT 1;

  v_prev := COALESCE(v_prev, 'GENESIS');
  v_hash := public.compute_bir_sha256(
    v_prev || '|' || v_id::text || '|' || p_category || '|' || p_action || '|' ||
    COALESCE(p_actor_name, 'System') || '|' || COALESCE(p_document_number, '') || '|' ||
    to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  );

  INSERT INTO public.activity_logs (
    id, category, action, actor_id, actor_name, actor_role, terminal_id,
    entity_type, entity_id, document_number, before_data, after_data, metadata,
    prev_hash, record_hash, retention_until, created_at
  ) VALUES (
    v_id, p_category, p_action, p_actor_id, COALESCE(p_actor_name, 'System'), p_actor_role,
    COALESCE(p_terminal_id, 'TILL-1'), p_entity_type, p_entity_id, p_document_number,
    p_before_data, p_after_data, COALESCE(p_metadata, '{}'::jsonb),
    v_prev, v_hash, v_now + make_interval(years => COALESCE(v_ret_years, 10)), v_now
  );

  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.append_e_journal_entry(
  p_entry_type TEXT,
  p_document_number TEXT,
  p_rendered_text TEXT,
  p_payload_json JSONB DEFAULT '{}'::jsonb,
  p_amount NUMERIC DEFAULT 0.00,
  p_payment_id UUID DEFAULT NULL,
  p_adjustment_id UUID DEFAULT NULL,
  p_z_reading_id UUID DEFAULT NULL,
  p_actor_id UUID DEFAULT NULL,
  p_actor_name TEXT DEFAULT 'System',
  p_terminal_id TEXT DEFAULT 'TILL-1',
  p_reprint_number INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_id UUID := gen_random_uuid();
  v_now TIMESTAMPTZ := now();
  v_prev TEXT;
  v_hash TEXT;
  v_seal TEXT;
  v_ret_years INT := 10;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtext('bir_chain_e_journal'));

  SELECT retention_years INTO v_ret_years
  FROM public.bir_compliance_settings
  WHERE id = '00000000-0000-0000-0000-000000000001'::uuid;

  SELECT record_hash INTO v_prev
  FROM public.e_journal_entries
  ORDER BY seq_no DESC
  LIMIT 1;

  v_prev := COALESCE(v_prev, 'GENESIS');
  v_hash := public.compute_bir_sha256(
    v_prev || '|' || v_id::text || '|' || p_entry_type || '|' || p_document_number || '|' ||
    to_char(COALESCE(p_amount, 0.00), 'FM999999990.00') || '|' ||
    COALESCE(p_reprint_number, 0)::text || '|' ||
    public.compute_bir_sha256(COALESCE(p_rendered_text, '')) || '|' ||
    to_char(v_now AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
  );
  v_seal := public.compute_bir_validation_seal(v_hash);

  INSERT INTO public.e_journal_entries (
    id, entry_type, document_number, terminal_id, payment_id, adjustment_id, z_reading_id,
    actor_id, actor_name, reprint_number, amount, rendered_text, payload_json,
    prev_hash, record_hash, validation_seal, retention_until, created_at
  ) VALUES (
    v_id, p_entry_type, p_document_number, COALESCE(p_terminal_id, 'TILL-1'),
    p_payment_id, p_adjustment_id, p_z_reading_id,
    p_actor_id, COALESCE(p_actor_name, 'System'), COALESCE(p_reprint_number, 0),
    COALESCE(p_amount, 0.00), COALESCE(p_rendered_text, ''), COALESCE(p_payload_json, '{}'::jsonb),
    v_prev, v_hash, v_seal, v_now + make_interval(years => COALESCE(v_ret_years, 10)), v_now
  );

  RETURN jsonb_build_object(
    'id', v_id,
    'record_hash', v_hash,
    'validation_seal', v_seal
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.verify_bir_hash_chain()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_rec RECORD;
  v_expected_prev TEXT;
  v_expected_hash TEXT;
  v_checked INT := 0;
  v_broken TEXT[] := ARRAY[]::TEXT[];
  v_details JSONB := '[]'::jsonb;
BEGIN
  -- 1. Verify payments chain
  v_expected_prev := 'GENESIS';
  FOR v_rec IN
    SELECT id, receipt_number, amount, payment_method::text AS pm, created_at, prev_hash, record_hash
    FROM public.payments
    ORDER BY created_at ASC, id ASC
  LOOP
    v_checked := v_checked + 1;
    v_expected_hash := public.compute_bir_sha256(
      public.canonical_payment_hash_input(v_expected_prev, v_rec.id, v_rec.receipt_number, v_rec.amount, v_rec.pm, v_rec.created_at)
    );
    IF v_rec.prev_hash IS DISTINCT FROM v_expected_prev OR v_rec.record_hash IS DISTINCT FROM v_expected_hash THEN
      IF NOT ('payments' = ANY(v_broken)) THEN
        v_broken := array_append(v_broken, 'payments');
      END IF;
      v_details := v_details || jsonb_build_object('table', 'payments', 'id', v_rec.id);
    END IF;
    v_expected_prev := COALESCE(v_rec.record_hash, v_expected_hash);
  END LOOP;

  -- 2. Verify pos_z_readings chain
  v_expected_prev := 'GENESIS';
  FOR v_rec IN
    SELECT id, z_number, gross_sales, net_sales, old_grand_total, new_grand_total, closed_at, prev_hash, record_hash
    FROM public.pos_z_readings
    ORDER BY closed_at ASC, z_number ASC, id ASC
  LOOP
    v_checked := v_checked + 1;
    v_expected_hash := public.compute_bir_sha256(
      public.canonical_z_reading_hash_input(
        v_expected_prev, v_rec.id, v_rec.z_number, v_rec.gross_sales, v_rec.net_sales,
        v_rec.old_grand_total, v_rec.new_grand_total, v_rec.closed_at
      )
    );
    IF v_rec.prev_hash IS DISTINCT FROM v_expected_prev OR v_rec.record_hash IS DISTINCT FROM v_expected_hash THEN
      IF NOT ('pos_z_readings' = ANY(v_broken)) THEN
        v_broken := array_append(v_broken, 'pos_z_readings');
      END IF;
      v_details := v_details || jsonb_build_object('table', 'pos_z_readings', 'id', v_rec.id);
    END IF;
    v_expected_prev := COALESCE(v_rec.record_hash, v_expected_hash);
  END LOOP;

  -- 3. Verify e_journal_entries chain
  v_expected_prev := 'GENESIS';
  FOR v_rec IN
    SELECT id, entry_type, document_number, amount, reprint_number, rendered_text, created_at, prev_hash, record_hash
    FROM public.e_journal_entries
    ORDER BY seq_no ASC
  LOOP
    v_checked := v_checked + 1;
    v_expected_hash := public.compute_bir_sha256(
      v_expected_prev || '|' || v_rec.id::text || '|' || v_rec.entry_type || '|' || v_rec.document_number || '|' ||
      to_char(COALESCE(v_rec.amount, 0.00), 'FM999999990.00') || '|' ||
      COALESCE(v_rec.reprint_number, 0)::text || '|' ||
      public.compute_bir_sha256(COALESCE(v_rec.rendered_text, '')) || '|' ||
      to_char(v_rec.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    );
    IF v_rec.prev_hash IS DISTINCT FROM v_expected_prev OR v_rec.record_hash IS DISTINCT FROM v_expected_hash THEN
      IF NOT ('e_journal_entries' = ANY(v_broken)) THEN
        v_broken := array_append(v_broken, 'e_journal_entries');
      END IF;
      v_details := v_details || jsonb_build_object('table', 'e_journal_entries', 'id', v_rec.id);
    END IF;
    v_expected_prev := COALESCE(v_rec.record_hash, v_expected_hash);
  END LOOP;

  -- 4. Verify activity_logs chain
  v_expected_prev := 'GENESIS';
  FOR v_rec IN
    SELECT id, category, action, actor_name, document_number, created_at, prev_hash, record_hash
    FROM public.activity_logs
    ORDER BY seq_no ASC
  LOOP
    v_checked := v_checked + 1;
    v_expected_hash := public.compute_bir_sha256(
      v_expected_prev || '|' || v_rec.id::text || '|' || v_rec.category || '|' || v_rec.action || '|' ||
      COALESCE(v_rec.actor_name, 'System') || '|' || COALESCE(v_rec.document_number, '') || '|' ||
      to_char(v_rec.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    );
    IF v_rec.prev_hash IS DISTINCT FROM v_expected_prev OR v_rec.record_hash IS DISTINCT FROM v_expected_hash THEN
      IF NOT ('activity_logs' = ANY(v_broken)) THEN
        v_broken := array_append(v_broken, 'activity_logs');
      END IF;
      v_details := v_details || jsonb_build_object('table', 'activity_logs', 'id', v_rec.id);
    END IF;
    v_expected_prev := COALESCE(v_rec.record_hash, v_expected_hash);
  END LOOP;

  -- 5. Verify invoice_adjustments chain
  v_expected_prev := 'GENESIS';
  FOR v_rec IN
    SELECT id, adjustment_number, original_receipt_number, adjustment_type, amount, created_at, prev_hash, record_hash
    FROM public.invoice_adjustments
    ORDER BY created_at ASC, id ASC
  LOOP
    v_checked := v_checked + 1;
    v_expected_hash := public.compute_bir_sha256(
      public.canonical_adjustment_hash_input(
        v_expected_prev, v_rec.id, v_rec.adjustment_number, v_rec.original_receipt_number,
        v_rec.adjustment_type, v_rec.amount, v_rec.created_at
      )
    );
    IF v_rec.prev_hash IS DISTINCT FROM v_expected_prev OR v_rec.record_hash IS DISTINCT FROM v_expected_hash THEN
      IF NOT ('invoice_adjustments' = ANY(v_broken)) THEN
        v_broken := array_append(v_broken, 'invoice_adjustments');
      END IF;
      v_details := v_details || jsonb_build_object('table', 'invoice_adjustments', 'id', v_rec.id);
    END IF;
    v_expected_prev := COALESCE(v_rec.record_hash, v_expected_hash);
  END LOOP;

  RETURN jsonb_build_object(
    'valid', (array_length(v_broken, 1) IS NULL),
    'checked_count', v_checked,
    'broken_tables', to_jsonb(v_broken),
    'details', v_details,
    'verified_at', now()
  );
END;
$$;
