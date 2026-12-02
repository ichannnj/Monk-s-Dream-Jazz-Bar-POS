-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Accountant Auth RPCs & Seed User (Nette)
-- Migration: 20261203000003_seed_accountant_nette_and_rpcs.sql
-- ==============================================================================

-- 1. Update authenticate_admin_credentials to allow both 'admin' and 'accountant'
CREATE OR REPLACE FUNCTION public.authenticate_admin_credentials(
  p_identifier TEXT,
  p_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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
         pin_updated_at, last_login_at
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

  IF v_user.role::text NOT IN ('admin', 'accountant') THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Access denied. Account is not assigned to an Administrator or Accountant role.'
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
      'pinUpdatedAt', v_user.pin_updated_at
    )
  );
END;
$$;

-- 2. Update authenticate_staff_credentials to block both 'admin' and 'accountant' from Floor POS PIN login
CREATE OR REPLACE FUNCTION public.authenticate_staff_credentials(
  p_username TEXT,
  p_pin TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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

  IF v_user.role::text IN ('admin', 'accountant') THEN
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

-- 3. Update create_staff_account_with_secrets to support 'accountant' (password-based, 0.00 rate, optional/no PIN)
CREATE OR REPLACE FUNCTION public.create_staff_account_with_secrets(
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
SET search_path = public, extensions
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

  IF v_clean_role IN ('admin', 'accountant') THEN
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

-- 4. Update admin_reset_user_password to allow resetting passwords for both 'admin' and 'accountant'
CREATE OR REPLACE FUNCTION public.admin_reset_user_password(
  p_target_user_id UUID,
  p_new_password TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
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

  IF v_target_role::text NOT IN ('admin', 'accountant') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Target user is not an Administrator or Accountant.');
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

GRANT EXECUTE ON FUNCTION public.authenticate_admin_credentials(TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.authenticate_staff_credentials(TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_staff_account_with_secrets(TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, TEXT, TEXT, TEXT) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_reset_user_password(UUID, TEXT) TO anon, authenticated, service_role;

-- 5. Seed Accountant User: Nette (@Nette08)
INSERT INTO public.users (
  display_name,
  username,
  pin,
  pin_hash,
  password_hash,
  password_updated_at,
  role,
  job_title,
  base_daily_rate,
  is_active,
  is_workflow_staff
) VALUES (
  'Nette',
  'nette',
  '****',
  NULL,
  extensions.crypt('@Nette08', extensions.gen_salt('bf', 10)),
  now(),
  'accountant',
  'Accountant',
  0.00,
  true,
  true
)
ON CONFLICT (username) DO UPDATE
SET display_name = EXCLUDED.display_name,
    password_hash = EXCLUDED.password_hash,
    password_updated_at = now(),
    pin = '****',
    pin_hash = NULL,
    role = 'accountant',
    job_title = 'Accountant',
    base_daily_rate = 0.00,
    is_active = true,
    is_workflow_staff = true,
    updated_at = now();
