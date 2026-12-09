-- Paired Station Credentials & Headless Surface Isolation (Issue #55)
-- 1. station_credentials table for PRINTER_STATION and TIMECLOCK_KIOSK
-- 2. Admin RPCs: create_station_pairing_code, list_station_credentials, revoke_station_credential
-- 3. Terminal RPCs: redeem_station_pairing_code, validate_station_credential
-- 4. Public Events Projection RPC: get_public_events_calendar (strips backstage logistics, artist splits, door-charge revenue)

CREATE TABLE IF NOT EXISTS public.station_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  station_type text NOT NULL CHECK (station_type IN ('PRINTER_STATION', 'TIMECLOCK_KIOSK')),
  station_name text NOT NULL DEFAULT '',
  pairing_code_hash text,
  pairing_expires_at timestamptz,
  credential_token_hash text,
  paired_at timestamptz,
  revoked_at timestamptz,
  last_seen_at timestamptz,
  created_by uuid REFERENCES public.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.station_credentials ENABLE ROW LEVEL SECURITY;

-- No direct anon/authenticated table access; all operations go through SECURITY DEFINER RPCs.
REVOKE ALL ON public.station_credentials FROM anon, authenticated;

-- Admin: Generate a 1-time 10-minute pairing code
CREATE OR REPLACE FUNCTION public.create_station_pairing_code(
  p_station_type text,
  p_station_name text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp, extensions, pg_temp
AS $$
DECLARE
  v_code text;
  v_id uuid;
  v_expires_at timestamptz;
BEGIN
  IF auth.role() <> 'authenticated' AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required to generate station pairing codes';
  END IF;

  IF p_station_type NOT IN ('PRINTER_STATION', 'TIMECLOCK_KIOSK') THEN
    RAISE EXCEPTION 'Invalid station_type: %', p_station_type;
  END IF;

  v_code := upper(substr(md5(gen_random_uuid()::text || clock_timestamp()::text), 1, 6));
  v_expires_at := now() + interval '10 minutes';

  INSERT INTO public.station_credentials (
    station_type,
    station_name,
    pairing_code_hash,
    pairing_expires_at
  )
  VALUES (
    p_station_type,
    coalesce(nullif(trim(p_station_name), ''), p_station_type),
    crypt(v_code, gen_salt('bf')),
    v_expires_at
  )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'id', v_id,
    'pairing_code', v_code,
    'station_type', p_station_type,
    'station_name', coalesce(nullif(trim(p_station_name), ''), p_station_type),
    'pairing_expires_at', v_expires_at
  );
END;
$$;

REVOKE ALL ON FUNCTION public.create_station_pairing_code(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_station_pairing_code(text, text) TO authenticated, service_role;

-- Admin: List station credentials (never exposes hashes)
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
  IF auth.role() <> 'authenticated' AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  RETURN QUERY
  SELECT
    sc.id,
    sc.station_type,
    sc.station_name,
    sc.pairing_expires_at,
    sc.paired_at,
    sc.revoked_at,
    sc.last_seen_at,
    sc.created_at,
    (sc.paired_at IS NOT NULL) AS is_paired,
    (sc.revoked_at IS NOT NULL) AS is_revoked
  FROM public.station_credentials sc
  ORDER BY sc.created_at DESC
  LIMIT 50;
END;
$$;

REVOKE ALL ON FUNCTION public.list_station_credentials() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_station_credentials() TO authenticated, service_role;

-- Admin: Revoke an active or pending station credential
CREATE OR REPLACE FUNCTION public.revoke_station_credential(p_station_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() <> 'authenticated' AND auth.role() <> 'service_role' THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  UPDATE public.station_credentials
  SET revoked_at = now(),
      pairing_code_hash = NULL
  WHERE id = p_station_id
    AND revoked_at IS NULL;

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_station_credential(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_station_credential(uuid) TO authenticated, service_role;

-- Terminal: Redeem a 1-time 10-minute pairing code for a persisted Station Credential
CREATE OR REPLACE FUNCTION public.redeem_station_pairing_code(
  p_pairing_code text,
  p_station_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp, extensions, pg_temp
AS $$
DECLARE
  v_row public.station_credentials%ROWTYPE;
  v_token text;
  v_normalized_code text;
BEGIN
  v_normalized_code := upper(trim(coalesce(p_pairing_code, '')));
  IF length(v_normalized_code) < 4 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid pairing code format.');
  END IF;

  SELECT *
  INTO v_row
  FROM public.station_credentials
  WHERE station_type = p_station_type
    AND revoked_at IS NULL
    AND paired_at IS NULL
    AND pairing_code_hash IS NOT NULL
    AND pairing_expires_at > now()
    AND pairing_code_hash = crypt(v_normalized_code, pairing_code_hash)
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid or expired pairing code.');
  END IF;

  v_token := encode(gen_random_bytes(32), 'hex');

  UPDATE public.station_credentials
  SET credential_token_hash = crypt(v_token, gen_salt('bf')),
      pairing_code_hash = NULL,
      paired_at = now(),
      last_seen_at = now()
  WHERE id = v_row.id;

  RETURN jsonb_build_object(
    'success', true,
    'station_id', v_row.id,
    'station_token', v_token,
    'station_type', v_row.station_type,
    'station_name', v_row.station_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_station_pairing_code(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_station_pairing_code(text, text) TO anon, authenticated, service_role; -- lint-allow-anon: terminal pairing code redemption

-- Terminal: Validate a persisted Station Credential (returns valid=false if revoked)
CREATE OR REPLACE FUNCTION public.validate_station_credential(
  p_station_id uuid,
  p_station_token text,
  p_station_type text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp, extensions, pg_temp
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
    AND revoked_at IS NULL
    AND paired_at IS NOT NULL
    AND credential_token_hash IS NOT NULL
    AND credential_token_hash = crypt(p_station_token, credential_token_hash)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false);
  END IF;

  UPDATE public.station_credentials
  SET last_seen_at = now()
  WHERE id = v_row.id;

  RETURN jsonb_build_object(
    'valid', true,
    'station_id', v_row.id,
    'station_type', v_row.station_type,
    'station_name', v_row.station_name
  );
END;
$$;

REVOKE ALL ON FUNCTION public.validate_station_credential(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.validate_station_credential(uuid, text, text) TO anon, authenticated, service_role; -- lint-allow-anon: terminal credential validation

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
    ve.performer,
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
