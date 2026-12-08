-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Security Schema, Rate-Limit Ledger & Audit Log
-- Migration: 20261209000001_security_schema_rate_limits_audit.sql
-- Issue: #49
-- ==============================================================================

-- 1. Shadow Auth Identity Mapping, Default Credential Rotation Flag & Support Role Guardrail
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS must_rotate_credentials BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_users_auth_user_id
  ON public.users (auth_user_id)
  WHERE auth_user_id IS NOT NULL;

-- Normalize any Support Personnel (is_workflow_staff = false) previously assigned Back-Office roles
UPDATE public.users
SET role = 'waiter',
    updated_at = now()
WHERE is_workflow_staff = false
  AND role::text IN ('admin', 'accountant');

ALTER TABLE public.users
  DROP CONSTRAINT IF EXISTS chk_users_support_personnel_non_privileged;

ALTER TABLE public.users
  ADD CONSTRAINT chk_users_support_personnel_non_privileged
  CHECK (is_workflow_staff = true OR role::text NOT IN ('admin', 'accountant'));

-- Flag active accounts whose existing hashes still match known seeded defaults (without mutating live hashes)
UPDATE public.users
SET must_rotate_credentials = true
WHERE is_active = true
  AND (
    (
      password_hash IS NOT NULL
      AND password_hash <> ''
      AND (
        password_hash = extensions.crypt('MonksDream9999!', password_hash)
        OR password_hash = extensions.crypt('@MonksDream8', password_hash)
        OR password_hash = extensions.crypt('@Nette08', password_hash)
      )
    )
    OR (
      role = 'admin'
      AND pin_hash IS NOT NULL
      AND pin_hash <> ''
      AND (
        pin_hash = extensions.crypt('9999', pin_hash)
        OR pin_hash = extensions.crypt('8888', pin_hash)
      )
    )
  );

-- 2. Device-Paired Station Credentials (?mode=printer, ?mode=timeclock)
CREATE TABLE IF NOT EXISTS public.station_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  station_type TEXT NOT NULL CHECK (station_type IN ('PRINTER_STATION', 'TIMECLOCK_KIOSK')),
  device_name TEXT NOT NULL,
  token_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  paired_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  paired_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_used_at TIMESTAMPTZ,
  revoked_at TIMESTAMPTZ,
  revoked_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_station_credentials_active_type
  ON public.station_credentials (station_type, is_active);

ALTER TABLE public.station_credentials ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.station_credentials FROM PUBLIC, anon;

CREATE POLICY "Admin read station_credentials"
  ON public.station_credentials
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'pos_role') = 'admin');

-- 3. One-Time Station Pairing Codes (10-minute TTL)
CREATE TABLE IF NOT EXISTS public.station_pairing_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash TEXT NOT NULL,
  station_type TEXT NOT NULL CHECK (station_type IN ('PRINTER_STATION', 'TIMECLOCK_KIOSK')),
  device_name TEXT NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  consumed_by_station_id UUID REFERENCES public.station_credentials(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_station_pairing_codes_expires
  ON public.station_pairing_codes (expires_at)
  WHERE consumed_at IS NULL;

ALTER TABLE public.station_pairing_codes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.station_pairing_codes FROM PUBLIC, anon;

CREATE POLICY "Admin read station_pairing_codes"
  ON public.station_pairing_codes
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'pos_role') = 'admin');

-- 4. Dual-Keyed Sliding-Window Auth Rate-Limit Ledger
CREATE TABLE IF NOT EXISTS public.auth_rate_limits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  scope_key TEXT NOT NULL,
  action TEXT NOT NULL,
  window_started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  locked_until TIMESTAMPTZ,
  last_attempt_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (scope_key, action)
);

CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_locked_until
  ON public.auth_rate_limits (locked_until)
  WHERE locked_until IS NOT NULL;

ALTER TABLE public.auth_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.auth_rate_limits FROM PUBLIC, anon;

CREATE POLICY "Admin read auth_rate_limits"
  ON public.auth_rate_limits
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'pos_role') = 'admin');

-- 5. Immutable Security Audit Logs
CREATE TABLE IF NOT EXISTS public.security_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  actor_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  actor_username TEXT,
  target_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  station_id UUID REFERENCES public.station_credentials(id) ON DELETE SET NULL,
  ip_hash TEXT,
  user_agent TEXT,
  success BOOLEAN NOT NULL,
  reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_created_at
  ON public.security_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_security_audit_logs_event_actor
  ON public.security_audit_logs (event_type, actor_user_id, created_at DESC);

ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.security_audit_logs FROM PUBLIC, anon;

CREATE POLICY "Admin read security_audit_logs"
  ON public.security_audit_logs
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'pos_role') = 'admin');

-- 6. Single-Use Override Approval Tokens (60-second TTL)
CREATE TABLE IF NOT EXISTS public.override_approval_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash TEXT NOT NULL UNIQUE,
  manager_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  staff_user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  target_id TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_override_approval_tokens_active
  ON public.override_approval_tokens (staff_user_id, expires_at)
  WHERE consumed_at IS NULL;

ALTER TABLE public.override_approval_tokens ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.override_approval_tokens FROM PUBLIC, anon;

CREATE POLICY "Admin read override_approval_tokens"
  ON public.override_approval_tokens
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'pos_role') = 'admin');

-- 7. Harden search_path with pg_temp on existing auth/security/inactivity functions
DO $$
DECLARE
  v_sig TEXT;
  v_sigs TEXT[] := ARRAY[
    'public.trg_fn_hash_user_secrets()',
    'public.authenticate_staff_credentials(text, text)',
    'public.authenticate_admin_credentials(text, text)',
    'public.verify_manager_override_pin(text)',
    'public.update_admin_profile(uuid, text, text, text, text, text)',
    'public.change_admin_password(uuid, text, text)',
    'public.change_admin_override_pin(uuid, text, text)',
    'public.admin_reset_user_password(uuid, text)',
    'public.create_staff_account_with_secrets(text, text, text, text, text, numeric, text, text, text)',
    'public.punch_staff_timeclock(text, text, text)',
    'public.verify_timeclock_staff_status(text, text)',
    'public.touch_user_activity(uuid)',
    'public.auto_clock_out_inactive_user(uuid, timestamptz)',
    'public.reconcile_inactive_attendance_shifts()'
  ];
BEGIN
  FOREACH v_sig IN ARRAY v_sigs LOOP
    IF to_regprocedure(v_sig) IS NOT NULL THEN
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, extensions, pg_temp', v_sig);
    END IF;
  END LOOP;
END $$;
