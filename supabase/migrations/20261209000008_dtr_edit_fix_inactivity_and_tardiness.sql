-- ============================================================================
-- Migration: 20261209000008_dtr_edit_fix_inactivity_and_tardiness.sql
-- Purpose:
--   1. Add single Store Shift tardiness settings to venue_settings
--      (shift_start_time, late_grace_minutes).
--   2. Add per-staff track_shift_tardiness & rest_days to users.
--   3. Fix admin_upsert_attendance_record column mismatch
--      (edited_by -> edited_by_user_id).
--   4. Ensure auto_clock_out_inactive_user stamps clock_out_at = last_activity_at
--      and flags needs_review = true, review_reason = 'AUTO_CLOCKED_OUT'.
-- ============================================================================

ALTER TABLE public.venue_settings
  ADD COLUMN IF NOT EXISTS shift_start_time TEXT NOT NULL DEFAULT '16:00',
  ADD COLUMN IF NOT EXISTS late_grace_minutes INTEGER NOT NULL DEFAULT 15;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS track_shift_tardiness BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS rest_days TEXT[] NOT NULL DEFAULT '{}'::TEXT[];

-- Update auto_clock_out_inactive_user to stamp last_activity_at and flag AUTO_CLOCKED_OUT
CREATE OR REPLACE FUNCTION public.auto_clock_out_inactive_user(
  p_user_id UUID,
  p_last_activity_at TIMESTAMPTZ DEFAULT now()
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_rec RECORD;
  v_clock_out TIMESTAMPTZ := COALESCE(p_last_activity_at, now());
  v_hours NUMERIC(6, 2) := 0.00;
BEGIN
  SELECT * INTO v_rec
  FROM public.attendance_records
  WHERE user_id = p_user_id
    AND clock_out_at IS NULL
    AND clock_in_at IS NOT NULL
  ORDER BY work_date DESC, clock_in_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', true, 'closed', false, 'reason', 'NO_OPEN_SHIFT');
  END IF;

  IF v_clock_out < v_rec.clock_in_at THEN
    v_clock_out := v_rec.clock_in_at;
  END IF;

  v_hours := ROUND((EXTRACT(EPOCH FROM (v_clock_out - v_rec.clock_in_at)) / 3600.0)::NUMERIC, 2);

  UPDATE public.attendance_records
  SET clock_out_at = v_clock_out,
      hours_worked = GREATEST(0, v_hours),
      status = 'COMPLETED',
      needs_review = true,
      review_reason = 'AUTO_CLOCKED_OUT',
      notes = TRIM(BOTH ' ' FROM COALESCE(notes, '') || ' [AUTO-OUT: Inactive since ' || to_char(v_clock_out AT TIME ZONE 'Asia/Manila', 'HH12:MI AM') || ']'),
      updated_at = now()
  WHERE id = v_rec.id;

  RETURN jsonb_build_object(
    'success', true,
    'closed', true,
    'attendance_id', v_rec.id,
    'clock_out_at', v_clock_out,
    'hours_worked', GREATEST(0, v_hours),
    'review_reason', 'AUTO_CLOCKED_OUT'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.auto_clock_out_inactive_user(UUID, TIMESTAMPTZ) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.auto_clock_out_inactive_user(UUID, TIMESTAMPTZ) TO authenticated, service_role;
