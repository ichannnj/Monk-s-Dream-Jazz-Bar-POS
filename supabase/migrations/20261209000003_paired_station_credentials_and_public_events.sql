-- Paired Station Credentials & Headless Surface Isolation (Issue #55)
-- Uses public.station_credentials and public.station_pairing_codes created in 20261209000001.
-- 1. Admin RPCs (is_pos_admin enforced): create_station_pairing_code, list_station_credentials, revoke_station_credential
-- 2. Gateway RPCs (service_role only): redeem_station_pairing_code, validate_station_credential
-- 3. Public Events Projection RPC: get_public_events_calendar (strips backstage logistics, artist splits, door-charge revenue)

-- Admin: Generate a 1-time 10-minute pairing code stored in public.station_pairing_codes
CREATE OR REPLACE FUNCTION public.create_station_pairing_code(
  p_station_type text,
  p_station_name text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_code text;
  v_id uuid;
  v_expires_at timestamptz;
  v_device_name text;
  v_actor_user_id uuid;
BEGIN
  IF auth.role() <> 'service_role' AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'pos_role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Admin authorization required to generate station pairing codes' USING ERRCODE = '42501';
  END IF;

  IF p_station_type NOT IN ('PRINTER_STATION', 'TIMECLOCK_KIOSK') THEN
    RAISE EXCEPTION 'Invalid station_type: %', p_station_type;
  END IF;

  v_code := upper(substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 6));
  v_expires_at := now() + interval '10 minutes';
  v_device_name := coalesce(nullif(trim(p_station_name), ''), p_station_type);

  BEGIN
    v_actor_user_id := NULLIF(auth.jwt() -> 'app_metadata' ->> 'pos_user_id', '')::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    v_actor_user_id := NULL;
  END;

  INSERT INTO public.station_pairing_codes (
    code_hash,
    station_type,
    device_name,
    created_by,
    expires_at
  )
  VALUES (
    extensions.crypt(v_code, extensions.gen_salt('bf')),
    p_station_type,
    v_device_name,
    v_actor_user_id,
    v_expires_at
  )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'id', v_id,
    'pairing_code', v_code,
    'station_type', p_station_type,
    'station_name', v_device_name,
    'pairing_expires_at', v_expires_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_station_pairing_code(text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_station_pairing_code(text, text) TO authenticated, service_role;

-- Admin: List paired station credentials (never exposes hashes)
CREATE OR REPLACE FUNCTION public.list_station_credentials()
RETURNS TABLE (
  id uuid,
  station_type text,
  station_name text,
  pairing_expires_at timestamptz,
  paired_at timestamptz,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  created_at timestamptz,
  is_paired boolean,
  is_revoked boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() <> 'service_role' AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'pos_role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Admin authorization required' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    sc.id,
    sc.station_type,
    sc.device_name AS station_name,
    NULL::timestamptz AS pairing_expires_at,
    sc.paired_at,
    sc.revoked_at,
    sc.last_used_at AS last_seen_at,
    sc.created_at,
    (sc.is_active AND sc.revoked_at IS NULL) AS is_paired,
    (NOT sc.is_active OR sc.revoked_at IS NOT NULL) AS is_revoked
  FROM public.station_credentials sc
  ORDER BY sc.created_at DESC
  LIMIT 50;
END;
$$;

REVOKE ALL ON FUNCTION public.list_station_credentials() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_station_credentials() TO authenticated, service_role;

-- Admin: Revoke an active station credential
CREATE OR REPLACE FUNCTION public.revoke_station_credential(p_station_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_actor_user_id uuid;
BEGIN
  IF auth.role() <> 'service_role' AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'pos_role', '') <> 'admin' THEN
    RAISE EXCEPTION 'Admin authorization required' USING ERRCODE = '42501';
  END IF;

  BEGIN
    v_actor_user_id := NULLIF(auth.jwt() -> 'app_metadata' ->> 'pos_user_id', '')::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    v_actor_user_id := NULL;
  END;

  UPDATE public.station_credentials
  SET is_active = false,
      revoked_at = now(),
      revoked_by = v_actor_user_id,
      updated_at = now()
  WHERE id = p_station_id
    AND revoked_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_station_credential(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_station_credential(uuid) TO authenticated, service_role;

-- Gateway (service_role): Redeem a 1-time 10-minute pairing code for a persisted Station Credential
CREATE OR REPLACE FUNCTION public.redeem_station_pairing_code(
  p_pairing_code text,
  p_station_type text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_code_row public.station_pairing_codes%ROWTYPE;
  v_station_id uuid;
  v_token text;
  v_normalized_code text;
BEGIN
  v_normalized_code := upper(trim(coalesce(p_pairing_code, '')));
  IF length(v_normalized_code) < 4 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid pairing code format.');
  END IF;

  SELECT *
  INTO v_code_row
  FROM public.station_pairing_codes
  WHERE (p_station_type IS NULL OR station_type = p_station_type)
    AND consumed_at IS NULL
    AND expires_at > now()
    AND code_hash = extensions.crypt(v_normalized_code, code_hash)
  ORDER BY created_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid or expired pairing code.');
  END IF;

  v_token := encode(extensions.gen_random_bytes(32), 'hex');

  INSERT INTO public.station_credentials (
    station_type,
    device_name,
    token_hash,
    is_active,
    paired_by,
    paired_at,
    last_used_at
  )
  VALUES (
    v_code_row.station_type,
    v_code_row.device_name,
    extensions.crypt(v_token, extensions.gen_salt('bf')),
    true,
    v_code_row.created_by,
    now(),
    now()
  )
  RETURNING id INTO v_station_id;

  UPDATE public.station_pairing_codes
  SET consumed_at = now(),
      consumed_by_station_id = v_station_id
  WHERE id = v_code_row.id;

  RETURN jsonb_build_object(
    'success', true,
    'station_id', v_station_id,
    'station_token', v_token,
    'station_type', v_code_row.station_type,
    'station_name', v_code_row.device_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_station_pairing_code(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_station_pairing_code(text, text) TO service_role;

-- Gateway (service_role): Validate a persisted Station Credential (returns valid=false if revoked)
CREATE OR REPLACE FUNCTION public.validate_station_credential(
  p_station_id uuid,
  p_station_token text,
  p_station_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_row public.station_credentials%ROWTYPE;
BEGIN
  IF p_station_id IS NULL OR coalesce(trim(p_station_token), '') = '' THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  SELECT *
  INTO v_row
  FROM public.station_credentials
  WHERE id = p_station_id
    AND station_type = p_station_type
    AND is_active = true
    AND revoked_at IS NULL
    AND token_hash = extensions.crypt(p_station_token, token_hash)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  UPDATE public.station_credentials
  SET last_used_at = now(),
      updated_at = now()
  WHERE id = v_row.id;

  RETURN jsonb_build_object(
    'valid', true,
    'station_id', v_row.id,
    'auth_user_id', v_row.auth_user_id,
    'station_type', v_row.station_type,
    'station_name', v_row.device_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.validate_station_credential(uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.validate_station_credential(uuid, text, text) TO service_role;

-- Public Events Calendar Projection RPC (?mode=events)
-- Excludes backstage logistics, artist splits, and door-charge revenue totals.
CREATE OR REPLACE FUNCTION public.get_public_events_calendar(
  p_start_date date DEFAULT NULL,
  p_end_date date DEFAULT NULL
)
RETURNS TABLE (
  id uuid,
  title text,
  event_date date,
  start_time text,
  end_time text,
  performer text,
  genre text,
  description text,
  poster_url text,
  status text
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    ve.id,
    ve.title,
    ve.event_date,
    ve.start_time::text,
    ve.end_time::text,
    ve.performer_name AS performer,
    ve.genre,
    ve.description,
    ve.poster_url,
    ve.status
  FROM public.venue_events ve
  WHERE (p_start_date IS NULL OR ve.event_date >= p_start_date)
    AND (p_end_date IS NULL OR ve.event_date <= p_end_date)
    AND coalesce(ve.status, 'SCHEDULED') <> 'CANCELLED'
  ORDER BY ve.event_date ASC, ve.start_time ASC;
$$;

REVOKE ALL ON FUNCTION public.get_public_events_calendar(date, date) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_events_calendar(date, date) TO anon, authenticated, service_role; -- lint-allow-anon: public events calendar projection
