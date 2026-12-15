-- ============================================================================
-- Monk's Dream Jazz Bar POS — Add 'owner' Read-Only Back-Office Role & RBAC
-- Migration: 20261216000003_add_owner_role_and_rbac.sql
-- ============================================================================

-- 1. Extend public.role enum with 'owner'
ALTER TYPE public.role ADD VALUE IF NOT EXISTS 'owner';

-- 2. Enforce support-personnel non-privileged constraint for 'owner' as well
UPDATE public.users
SET role = 'waiter',
    updated_at = now()
WHERE is_workflow_staff = false
  AND role::text IN ('admin', 'accountant', 'owner');

ALTER TABLE public.users
  DROP CONSTRAINT IF EXISTS chk_users_support_personnel_non_privileged;

ALTER TABLE public.users
  ADD CONSTRAINT chk_users_support_personnel_non_privileged
  CHECK (is_workflow_staff = true OR role::text NOT IN ('admin', 'accountant', 'owner'));

-- 3. Role & Audit Helper Functions (STABLE, reading JWT app_metadata)
CREATE OR REPLACE FUNCTION public.is_pos_owner()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() = 'owner';
$$;

CREATE OR REPLACE FUNCTION public.is_pos_read_only_audit()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() IN ('accountant', 'owner');
$$;

CREATE OR REPLACE FUNCTION public.is_pos_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() IN (
    'admin', 'accountant', 'owner', 'cashier', 'waiter', 'foh_runner',
    'station_bar', 'station_cafe', 'station_food'
  );
$$;

-- 4. Update Strict RBAC Policies for Read-Only Audit Roles (Accountant & Owner)

-- 4a. Cash Drawer (owner & accountant read-only)
DROP POLICY IF EXISTS "rbac_cash_drawer_select" ON public.cash_drawer_transactions;
CREATE POLICY "rbac_cash_drawer_select" ON public.cash_drawer_transactions
  FOR SELECT TO authenticated
  USING (
    public.is_pos_admin()
    OR public.is_pos_read_only_audit()
    OR public.is_pos_floor()
    OR public.is_pos_bar()
    OR public.is_printer_station()
  );

-- 4b. Attendance, Payroll & Readings (owner & accountant read-only)
DO $$
DECLARE
  tbl text;
  hr_tables text[] := ARRAY[
    'attendance_records', 'attendance_punches', 'payroll_runs',
    'payroll_run_items', 'payroll_audit_logs', 'pos_z_readings', 'pos_y_readings'
  ];
BEGIN
  FOREACH tbl IN ARRAY hr_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'rbac_' || tbl || '_select', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_pos_admin() OR public.is_pos_read_only_audit())',
      'rbac_' || tbl || '_select', tbl
    );
  END LOOP;
END $$;

-- 4c. Chat (staff read; operational staff write, accountant & owner read-only)
DO $$
DECLARE
  tbl text;
  chat_tables text[] := ARRAY['chat_conversations', 'chat_participants', 'chat_messages'];
BEGIN
  FOREACH tbl IN ARRAY chat_tables LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'rbac_' || tbl || '_write', tbl);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_pos_staff() AND NOT public.is_pos_read_only_audit()) WITH CHECK (public.is_pos_staff() AND NOT public.is_pos_read_only_audit())',
      'rbac_' || tbl || '_write', tbl
    );
  END LOOP;
END $$;

-- 5. Update authenticate_admin_credentials to allow 'admin', 'accountant', and 'owner'
CREATE OR REPLACE FUNCTION public.authenticate_admin_credentials(
  p_identifier TEXT,
  p_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_user RECORD;
  v_clean_ident TEXT;
  v_clean_pass TEXT;
  v_valid_pass BOOLEAN := false;
BEGIN
  v_clean_ident := lower(trim(COALESCE(p_identifier, '')));
  v_clean_pass := COALESCE(p_password, '');

  IF v_clean_ident = '' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Username or Email is required.'
    );
  END IF;

  IF v_clean_pass = '' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Password is required.'
    );
  END IF;

  SELECT id, username, display_name, role, job_title, is_active, is_workflow_staff,
         email, phone, avatar_url, base_daily_rate, password_hash, password_updated_at,
         pin_updated_at, last_login_at, must_rotate_credentials
  INTO v_user
  FROM public.users
  WHERE (lower(username) = v_clean_ident OR lower(COALESCE(email, '')) = v_clean_ident)
    AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid Back-Office credentials. Access denied.'
    );
  END IF;

  IF v_user.role::text NOT IN ('admin', 'accountant', 'owner') THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Access denied. Account is not assigned to an Administrator, Accountant, or Owner role.'
    );
  END IF;

  IF v_user.password_hash IS NULL OR v_user.password_hash = '' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'No password configured for this account. Please contact System Support.'
    );
  END IF;

  v_valid_pass := (v_user.password_hash = extensions.crypt(v_clean_pass, v_user.password_hash));

  IF NOT v_valid_pass THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid Back-Office credentials. Access denied.'
    );
  END IF;

  UPDATE public.users SET last_login_at = now() WHERE id = v_user.id;

  RETURN jsonb_build_object(
    'success', true,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'displayName', v_user.display_name,
      'role', v_user.role,
      'jobTitle', v_user.job_title,
      'isWorkflowStaff', v_user.is_workflow_staff,
      'email', v_user.email,
      'phone', v_user.phone,
      'avatarUrl', v_user.avatar_url,
      'baseDailyRate', v_user.base_daily_rate,
      'lastLoginAt', now(),
      'passwordUpdatedAt', v_user.password_updated_at,
      'pinUpdatedAt', v_user.pin_updated_at,
      'mustRotateCredentials', COALESCE(v_user.must_rotate_credentials, false)
    )
  );
END;
$$;

-- 6. Update authenticate_staff_credentials to block 'admin', 'accountant', and 'owner' from Floor POS PIN login
CREATE OR REPLACE FUNCTION public.authenticate_staff_credentials(
  p_username TEXT,
  p_pin TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_user RECORD;
  v_clean_username TEXT;
  v_clean_pin TEXT;
  v_valid_pin BOOLEAN := false;
  v_now TIMESTAMPTZ := now();
BEGIN
  v_clean_username := lower(trim(COALESCE(p_username, '')));
  v_clean_pin := trim(COALESCE(p_pin, ''));

  IF v_clean_username = '' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Staff ID / Username is required. Access denied.'
    );
  END IF;

  IF v_clean_pin = '' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'PIN is required. Access denied.'
    );
  END IF;

  SELECT id, username, display_name, role, job_title, is_active, is_workflow_staff,
         email, phone, avatar_url, base_daily_rate, pin_hash, last_login_at
  INTO v_user
  FROM public.users
  WHERE lower(username) = v_clean_username
    AND is_active = true
    AND is_workflow_staff = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid Staff ID or PIN. Access denied.'
    );
  END IF;

  IF v_user.role::text IN ('admin', 'accountant', 'owner') THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Back-Office accounts must sign in with their password via the Back-Office tab.',
      'isAdmin', (v_user.role::text = 'admin')
    );
  END IF;

  IF v_user.pin_hash IS NOT NULL AND v_user.pin_hash <> '' THEN
    v_valid_pin := (v_user.pin_hash = extensions.crypt(v_clean_pin, v_user.pin_hash));
  END IF;

  IF NOT v_valid_pin THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Invalid Staff ID or PIN. Access denied.'
    );
  END IF;

  UPDATE public.users SET last_login_at = v_now WHERE id = v_user.id;

  RETURN jsonb_build_object(
    'success', true,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'displayName', v_user.display_name,
      'role', v_user.role,
      'jobTitle', v_user.job_title,
      'isWorkflowStaff', v_user.is_workflow_staff,
      'email', v_user.email,
      'phone', v_user.phone,
      'avatarUrl', v_user.avatar_url,
      'baseDailyRate', v_user.base_daily_rate,
      'lastLoginAt', v_now
    )
  );
END;
$$;

-- 7. Update security.create_staff_account_with_secrets to support 'owner' (password-based, 0.00 rate, no PIN)
CREATE OR REPLACE FUNCTION security.create_staff_account_with_secrets(
  p_display_name TEXT,
  p_username TEXT,
  p_pin TEXT,
  p_role TEXT,
  p_job_title TEXT DEFAULT NULL,
  p_base_daily_rate NUMERIC DEFAULT 645.00,
  p_phone TEXT DEFAULT NULL,
  p_email TEXT DEFAULT NULL,
  p_password TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_clean_name TEXT;
  v_clean_user TEXT;
  v_clean_pin TEXT;
  v_clean_role TEXT;
  v_base_rate NUMERIC;
  v_new_id UUID;
  v_pin_hash TEXT := NULL;
  v_pass_hash TEXT := NULL;
BEGIN
  v_clean_name := trim(COALESCE(p_display_name, ''));
  v_clean_user := lower(trim(regexp_replace(COALESCE(p_username, ''), '^@+', '')));
  v_clean_user := regexp_replace(v_clean_user, '\s+', '_', 'g');
  v_clean_pin := trim(COALESCE(p_pin, ''));
  v_clean_role := lower(trim(COALESCE(p_role, 'waiter')));

  IF v_clean_name = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Display name is required.');
  END IF;
  IF v_clean_user = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Username is required.');
  END IF;

  IF EXISTS (SELECT 1 FROM public.users WHERE lower(username) = v_clean_user) THEN
    RETURN jsonb_build_object('success', false, 'error', 'Username @' || v_clean_user || ' is already taken.');
  END IF;

  IF v_clean_pin <> '' THEN
    IF v_clean_pin !~ '^[0-9]{4}$' THEN
      RETURN jsonb_build_object('success', false, 'error', 'PIN must be exactly 4 numeric digits.');
    END IF;
    v_pin_hash := extensions.crypt(v_clean_pin, extensions.gen_salt('bf', 10));
  END IF;

  IF v_clean_role IN ('admin', 'accountant', 'owner') THEN
    IF p_password IS NULL OR length(p_password) < 8 THEN
      RETURN jsonb_build_object('success', false, 'error', 'Back-Office accounts require a password of at least 8 characters.');
    END IF;
    v_pass_hash := extensions.crypt(p_password, extensions.gen_salt('bf', 10));
    v_base_rate := 0.00;
  ELSE
    v_base_rate := COALESCE(p_base_daily_rate, 645.00);
  END IF;

  INSERT INTO public.users (
    display_name,
    username,
    pin,
    pin_hash,
    password_hash,
    password_updated_at,
    pin_updated_at,
    role,
    job_title,
    base_daily_rate,
    phone,
    email,
    is_active,
    is_workflow_staff
  ) VALUES (
    v_clean_name,
    v_clean_user,
    '****',
    v_pin_hash,
    v_pass_hash,
    CASE WHEN v_pass_hash IS NOT NULL THEN now() ELSE NULL END,
    CASE WHEN v_pin_hash IS NOT NULL THEN now() ELSE NULL END,
    v_clean_role::public.role,
    NULLIF(trim(COALESCE(p_job_title, '')), ''),
    v_base_rate,
    NULLIF(trim(COALESCE(p_phone, '')), ''),
    NULLIF(trim(COALESCE(p_email, '')), ''),
    true,
    true
  ) RETURNING id INTO v_new_id;

  RETURN jsonb_build_object(
    'success', true,
    'userId', v_new_id,
    'username', v_clean_user
  );
END;
$$;

REVOKE ALL ON FUNCTION security.create_staff_account_with_secrets(TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

-- 8. Update security.admin_reset_user_password to allow resetting passwords for 'admin', 'accountant', and 'owner'
CREATE OR REPLACE FUNCTION security.admin_reset_user_password(
  p_target_user_id UUID,
  p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_target_role public.role;
BEGIN
  IF p_new_password IS NULL OR length(p_new_password) < 8 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Password must be at least 8 characters long.');
  END IF;

  SELECT role INTO v_target_role
  FROM public.users
  WHERE id = p_target_user_id AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Target user account not found or inactive.');
  END IF;

  IF v_target_role::text NOT IN ('admin', 'accountant', 'owner') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Target user is not an Administrator, Accountant, or Owner.');
  END IF;

  UPDATE public.users
  SET password_hash = extensions.crypt(p_new_password, extensions.gen_salt('bf', 10)),
      password_updated_at = now(),
      updated_at = now()
  WHERE id = p_target_user_id;

  RETURN jsonb_build_object(
    'success', true,
    'passwordUpdatedAt', now()
  );
END;
$$;

REVOKE ALL ON FUNCTION security.admin_reset_user_password(UUID, TEXT) FROM PUBLIC, anon, authenticated;
