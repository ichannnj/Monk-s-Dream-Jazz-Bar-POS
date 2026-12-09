-- ============================================================================
-- Migration: 20261209000007_readings_override_token_and_open_tabs_guard.sql
-- Purpose:
--   1. Allow Floor/Bar operational staff to execute Y-Reading and Z-Reading
--      when presenting a valid single-use Override Approval Token
--      (p_override_token), while Admins execute directly.
--   2. Enforce OPEN Customer Tabs hard-block on Z-Reading server-side.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.close_shift_and_generate_y_reading(
  p_drawer TEXT DEFAULT 'main',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_outgoing_staff_id UUID DEFAULT NULL,
  p_incoming_staff_name TEXT DEFAULT 'Incoming Staff',
  p_notes TEXT DEFAULT NULL,
  p_enqueue_thermal BOOLEAN DEFAULT true,
  p_override_token TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
BEGIN
  IF p_override_token IS NOT NULL AND length(trim(p_override_token)) > 0 THEN
    PERFORM security.consume_override_approval_token(p_override_token, 'y_reading');
  ELSE
    PERFORM security.assert_pos_admin();
  END IF;

  RETURN security.close_shift_and_generate_y_reading(
    p_drawer, p_counted_cash, p_outgoing_staff_id, p_incoming_staff_name, p_notes, p_enqueue_thermal
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.close_shift_and_generate_z_reading(
  p_drawer TEXT DEFAULT 'main',
  p_counted_cash NUMERIC DEFAULT 0.00,
  p_performed_by UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_enqueue_thermal BOOLEAN DEFAULT true,
  p_override_token TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, pg_temp
AS $$
DECLARE
  v_open_tab_count INTEGER := 0;
BEGIN
  IF p_override_token IS NOT NULL AND length(trim(p_override_token)) > 0 THEN
    PERFORM security.consume_override_approval_token(p_override_token, 'z_reading');
  ELSE
    PERFORM security.assert_pos_admin();
  END IF;

  SELECT COUNT(*) INTO v_open_tab_count
  FROM public.tabs
  WHERE status = 'OPEN';

  IF v_open_tab_count > 0 THEN
    RAISE EXCEPTION 'Cannot generate Z-Reading while % OPEN customer tab(s) exist. Settle or void all open tabs first.', v_open_tab_count;
  END IF;

  RETURN security.close_shift_and_generate_z_reading(
    p_drawer, p_counted_cash, p_performed_by, p_notes, p_enqueue_thermal
  );
END;
$$;

REVOKE ALL ON FUNCTION public.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.close_shift_and_generate_y_reading(TEXT, NUMERIC, UUID, TEXT, TEXT, BOOLEAN, TEXT) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.close_shift_and_generate_z_reading(TEXT, NUMERIC, UUID, TEXT, BOOLEAN, TEXT) TO authenticated, service_role;
