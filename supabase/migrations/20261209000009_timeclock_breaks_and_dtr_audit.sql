-- ============================================================================
-- Migration: 20261209000009_timeclock_breaks_and_dtr_audit.sql
-- Purpose:
--   1. Add break_minutes and break_started_at to attendance_records.
--   2. Add record_timeclock_break(p_user_id, p_pin, p_action) RPC for
--      BREAK_OUT (Start Break) and BREAK_IN (End Break) punches.
-- ============================================================================

ALTER TABLE public.attendance_records
  ADD COLUMN IF NOT EXISTS break_minutes INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS break_started_at TIMESTAMPTZ NULL;

CREATE OR REPLACE FUNCTION public.record_timeclock_break(
  p_user_id UUID,
  p_pin TEXT,
  p_action TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user RECORD;
  v_rec RECORD;
  v_action TEXT := upper(trim(COALESCE(p_action, '')));
  v_now TIMESTAMPTZ := now();
  v_added_mins INTEGER := 0;
BEGIN
  IF v_action NOT IN ('BREAK_OUT', 'BREAK_IN') THEN
    RAISE EXCEPTION 'Invalid break action: %', p_action;
  END IF;

  SELECT id, pin_hash, is_active INTO v_user
  FROM public.users
  WHERE id = p_user_id;

  IF NOT FOUND OR NOT COALESCE(v_user.is_active, false) THEN
    RAISE EXCEPTION 'Staff member not found or inactive';
  END IF;

  IF v_user.pin_hash IS NULL OR crypt(COALESCE(p_pin, ''), v_user.pin_hash) <> v_user.pin_hash THEN
    RAISE EXCEPTION 'Invalid PIN';
  END IF;

  SELECT * INTO v_rec
  FROM public.attendance_records
  WHERE user_id = p_user_id
    AND clock_out_at IS NULL
    AND clock_in_at IS NOT NULL
  ORDER BY work_date DESC, clock_in_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No active clocked-in shift found';
  END IF;

  IF v_action = 'BREAK_OUT' THEN
    IF v_rec.break_started_at IS NOT NULL THEN
      RAISE EXCEPTION 'Break already in progress';
    END IF;

    UPDATE public.attendance_records
    SET break_started_at = v_now,
        updated_at = v_now
    WHERE id = v_rec.id;

    INSERT INTO public.attendance_punches (
      attendance_id, user_id, work_date, punch_type, punched_at, source
    ) VALUES (
      v_rec.id, p_user_id, v_rec.work_date, 'BREAK_OUT', v_now, 'TIMECLOCK_KIOSK'
    );

    RETURN jsonb_build_object(
      'success', true,
      'action', 'BREAK_OUT',
      'attendance_id', v_rec.id,
      'break_started_at', v_now,
      'break_minutes', COALESCE(v_rec.break_minutes, 0)
    );
  ELSE
    IF v_rec.break_started_at IS NULL THEN
      RAISE EXCEPTION 'No active break to end';
    END IF;

    v_added_mins := GREATEST(0, ROUND(EXTRACT(EPOCH FROM (v_now - v_rec.break_started_at)) / 60.0)::INTEGER);

    UPDATE public.attendance_records
    SET break_minutes = COALESCE(break_minutes, 0) + v_added_mins,
        break_started_at = NULL,
        updated_at = v_now
    WHERE id = v_rec.id;

    INSERT INTO public.attendance_punches (
      attendance_id, user_id, work_date, punch_type, punched_at, source
    ) VALUES (
      v_rec.id, p_user_id, v_rec.work_date, 'BREAK_IN', v_now, 'TIMECLOCK_KIOSK'
    );

    RETURN jsonb_build_object(
      'success', true,
      'action', 'BREAK_IN',
      'attendance_id', v_rec.id,
      'added_break_minutes', v_added_mins,
      'break_minutes', COALESCE(v_rec.break_minutes, 0) + v_added_mins
    );
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.record_timeclock_break(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_timeclock_break(UUID, TEXT, TEXT) TO authenticated, service_role;
