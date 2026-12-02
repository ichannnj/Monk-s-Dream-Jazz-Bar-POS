-- Monk's Dream Jazz Bar POS — Pure Time-Only Attendance (No Staff Pay / Payroll)
-- Migration: 20261203000001_time_only_attendance.sql
--
-- Non-destructive migration:
-- 1. Updates compute_shift_overtime to track regular & overtime hours uniformly for all staff (including admins) with 0.00 pay.
-- 2. Updates punch_staff_timeclock to record pure time punches with 0.00 pay.
-- 3. Updates admin_upsert_attendance_record to record pure time adjustments with 0.00 pay.
-- 4. Updates check_date_payroll_lock to always return unlocked.

-- 1. Deterministic Time-Only Overtime Calculator Helper
CREATE OR REPLACE FUNCTION public.compute_shift_overtime(
  p_hours_worked NUMERIC,
  p_base_daily_pay NUMERIC DEFAULT 0.00,
  p_is_admin BOOLEAN DEFAULT false,
  p_user_ot_override NUMERIC DEFAULT NULL
)
RETURNS TABLE (
  regular_hours NUMERIC(6, 2),
  overtime_hours NUMERIC(6, 2),
  overtime_rate_applied NUMERIC(10, 2),
  overtime_pay NUMERIC(10, 2)
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_std_hours NUMERIC(4, 2) := 9.00;
  v_grace_mins INT := 15;
  v_total_hrs NUMERIC(6, 2);
  v_excess_mins NUMERIC;
  v_ot_hrs NUMERIC(6, 2) := 0.00;
  v_reg_hrs NUMERIC(6, 2) := 0.00;
BEGIN
  v_total_hrs := GREATEST(0.00, ROUND(COALESCE(p_hours_worked, 0.00)::NUMERIC, 2));

  SELECT
    COALESCE(standard_shift_hours, 9.00),
    COALESCE(overtime_grace_minutes, 15)
  INTO v_std_hours, v_grace_mins
  FROM public.venue_settings
  LIMIT 1;

  v_excess_mins := (v_total_hrs - v_std_hours) * 60.0;
  IF v_excess_mins > v_grace_mins THEN
    v_ot_hrs := ROUND((v_total_hrs - v_std_hours)::NUMERIC, 2);
    v_reg_hrs := v_std_hours;
  ELSE
    v_ot_hrs := 0.00;
    v_reg_hrs := v_total_hrs;
  END IF;

  RETURN QUERY SELECT v_reg_hrs, v_ot_hrs, 0.00::NUMERIC(10, 2), 0.00::NUMERIC(10, 2);
END;
$$;

-- 2. Time-Only Universal Timeclock Punch RPC
CREATE OR REPLACE FUNCTION public.punch_staff_timeclock(
  p_username TEXT,
  p_pin TEXT,
  p_action TEXT DEFAULT 'AUTO'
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
  v_business_date DATE;
  v_existing_rec RECORD;
  v_rec_id UUID;
  v_now TIMESTAMPTZ := now();
  v_action_taken TEXT;
  v_first_clock_in TIMESTAMPTZ;
  v_clock_in TIMESTAMPTZ;
  v_clock_out TIMESTAMPTZ;
  v_session_hours NUMERIC(6, 2) := 0.00;
  v_total_hours NUMERIC(6, 2) := 0.00;
  v_reg_hours NUMERIC(6, 2) := 0.00;
  v_ot_hours NUMERIC(6, 2) := 0.00;
  v_is_admin BOOLEAN := false;
BEGIN
  v_clean_username := lower(trim(COALESCE(p_username, '')));
  v_clean_pin := trim(COALESCE(p_pin, ''));

  IF v_clean_username = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'Staff ID / Username is required.');
  END IF;
  IF v_clean_pin = '' THEN
    RETURN jsonb_build_object('success', false, 'error', '4-digit PIN is required.');
  END IF;

  SELECT id, username, display_name, role, job_title, is_active, is_workflow_staff, pin_hash
  INTO v_user
  FROM public.users
  WHERE lower(username) = v_clean_username
    AND is_active = true;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid Staff ID or inactive account.');
  END IF;

  IF v_user.pin_hash IS NOT NULL AND v_user.pin_hash <> '' THEN
    v_valid_pin := (v_user.pin_hash = extensions.crypt(v_clean_pin, v_user.pin_hash));
  END IF;

  IF NOT v_valid_pin THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid 4-digit PIN.');
  END IF;

  v_is_admin := (v_user.role = 'admin');
  v_business_date := (v_now AT TIME ZONE 'Asia/Manila' - INTERVAL '6 hours')::DATE;

  SELECT * INTO v_existing_rec
  FROM public.attendance_records
  WHERE user_id = v_user.id AND date = v_business_date;

  IF NOT FOUND THEN
    IF p_action = 'CLOCK_OUT' THEN
      RETURN jsonb_build_object('success', false, 'error', 'You are not clocked in yet for today.');
    END IF;

    v_action_taken := 'CLOCKED_IN';
    v_first_clock_in := v_now;
    v_clock_in := v_now;
    v_clock_out := NULL;
    v_total_hours := 0.00;

    INSERT INTO public.attendance_records (
      user_id, date, is_present, first_clock_in_at, clock_in_at, clock_out_at,
      hours_worked, regular_hours, overtime_hours, overtime_rate_applied, overtime_pay,
      shift_status, base_daily_pay, addon_pay, total_day_pay, created_at, updated_at
    ) VALUES (
      v_user.id, v_business_date, true, v_first_clock_in, v_clock_in, v_clock_out,
      0.00, 0.00, 0.00, 0.00, 0.00,
      'CLOCKED_IN', 0.00, 0.00, 0.00, v_now, v_now
    ) RETURNING id INTO v_rec_id;

    INSERT INTO public.attendance_punches (
      attendance_record_id, user_id, business_date, punch_type, punched_at, source, actor_user_id
    ) VALUES (
      v_rec_id, v_user.id, v_business_date, 'CLOCK_IN', v_now, 'TIMECLOCK_KIOSK', v_user.id
    );
  ELSE
    v_rec_id := v_existing_rec.id;

    IF p_action = 'CLOCK_IN' AND v_existing_rec.shift_status = 'CLOCKED_IN' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Already clocked in for this shift.');
    END IF;

    IF p_action = 'CLOCK_OUT' AND v_existing_rec.shift_status <> 'CLOCKED_IN' THEN
      RETURN jsonb_build_object('success', false, 'error', 'No active clocked-in session to clock out.');
    END IF;

    IF p_action = 'CLOCK_IN'
       OR (p_action = 'AUTO' AND v_existing_rec.shift_status IN ('ABSENT', 'COMPLETED', 'PAUSED')) THEN
      v_action_taken := 'CLOCKED_IN';
      v_first_clock_in := COALESCE(v_existing_rec.first_clock_in_at, v_existing_rec.clock_in_at, v_now);
      v_clock_in := v_now;
      v_clock_out := NULL;
      v_total_hours := COALESCE(v_existing_rec.hours_worked, 0.00);
      v_reg_hours := COALESCE(v_existing_rec.regular_hours, 0.00);
      v_ot_hours := COALESCE(v_existing_rec.overtime_hours, 0.00);

      UPDATE public.attendance_records
      SET is_present = true,
          shift_status = 'CLOCKED_IN',
          first_clock_in_at = v_first_clock_in,
          clock_in_at = v_clock_in,
          clock_out_at = NULL,
          needs_review = false,
          review_reason = NULL,
          base_daily_pay = 0.00,
          overtime_rate_applied = 0.00,
          overtime_pay = 0.00,
          addon_pay = 0.00,
          total_day_pay = 0.00,
          updated_at = v_now
      WHERE id = v_rec_id;

      INSERT INTO public.attendance_punches (
        attendance_record_id, user_id, business_date, punch_type, punched_at, source, actor_user_id
      ) VALUES (
        v_rec_id, v_user.id, v_business_date, 'CLOCK_IN', v_now, 'TIMECLOCK_KIOSK', v_user.id
      );
    ELSE
      v_action_taken := 'CLOCKED_OUT';
      v_first_clock_in := COALESCE(v_existing_rec.first_clock_in_at, v_existing_rec.clock_in_at, v_now);
      v_clock_in := COALESCE(v_existing_rec.clock_in_at, v_now);
      v_clock_out := v_now;
      v_session_hours := ROUND(GREATEST(0.00, (EXTRACT(EPOCH FROM (v_clock_out - v_clock_in)) / 3600.0))::NUMERIC, 2);
      v_total_hours := ROUND((COALESCE(v_existing_rec.hours_worked, 0.00) + v_session_hours)::NUMERIC, 2);

      SELECT ot.regular_hours, ot.overtime_hours
      INTO v_reg_hours, v_ot_hours
      FROM public.compute_shift_overtime(v_total_hours, 0.00, false, NULL) ot;

      UPDATE public.attendance_records
      SET is_present = true,
          shift_status = 'COMPLETED',
          first_clock_in_at = v_first_clock_in,
          clock_in_at = v_clock_in,
          clock_out_at = v_clock_out,
          hours_worked = v_total_hours,
          regular_hours = v_reg_hours,
          overtime_hours = v_ot_hours,
          overtime_rate_applied = 0.00,
          overtime_pay = 0.00,
          needs_review = false,
          review_reason = NULL,
          base_daily_pay = 0.00,
          addon_pay = 0.00,
          total_day_pay = 0.00,
          updated_at = v_now
      WHERE id = v_rec_id;

      INSERT INTO public.attendance_punches (
        attendance_record_id, user_id, business_date, punch_type, punched_at, source, actor_user_id
      ) VALUES (
        v_rec_id, v_user.id, v_business_date, 'CLOCK_OUT', v_now, 'TIMECLOCK_KIOSK', v_user.id
      );
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'actionTaken', v_action_taken,
    'user', jsonb_build_object(
      'id', v_user.id,
      'username', v_user.username,
      'displayName', v_user.display_name,
      'role', v_user.role,
      'jobTitle', v_user.job_title,
      'isWorkflowStaff', v_user.is_workflow_staff
    ),
    'date', v_business_date::TEXT,
    'firstClockInAt', v_first_clock_in,
    'clockInAt', v_clock_in,
    'clockOutAt', v_clock_out,
    'hoursWorked', v_total_hours,
    'regularHours', v_reg_hours,
    'overtimeHours', v_ot_hours,
    'overtimeRateApplied', 0.00,
    'overtimePay', 0.00,
    'baseDailyPay', 0.00,
    'addonPay', 0.00,
    'totalDayPay', 0.00,
    'isAdmin', v_is_admin
  );
END;
$$;

-- 3. Time-Only Admin Upsert Attendance Record RPC
CREATE OR REPLACE FUNCTION public.admin_upsert_attendance_record(
  p_user_id UUID,
  p_date DATE,
  p_is_present BOOLEAN,
  p_shift_status TEXT,
  p_base_daily_pay NUMERIC(10, 2) DEFAULT 0.00,
  p_addon_pay NUMERIC(10, 2) DEFAULT 0.00,
  p_notes TEXT DEFAULT NULL,
  p_clock_in_at TIMESTAMPTZ DEFAULT NULL,
  p_clock_out_at TIMESTAMPTZ DEFAULT NULL,
  p_hours_worked NUMERIC(6, 2) DEFAULT NULL,
  p_overtime_pay NUMERIC(10, 2) DEFAULT NULL,
  p_overtime_override BOOLEAN DEFAULT false,
  p_clear_review BOOLEAN DEFAULT true,
  p_edited_by UUID DEFAULT NULL,
  p_edit_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_now TIMESTAMPTZ := now();
  v_existing RECORD;
  v_rec RECORD;
  v_eff_clock_in TIMESTAMPTZ;
  v_eff_clock_out TIMESTAMPTZ;
  v_eff_hours NUMERIC(6, 2) := 0.00;
  v_reg_hours NUMERIC(6, 2) := 0.00;
  v_ot_hours NUMERIC(6, 2) := 0.00;
BEGIN
  IF p_clock_in_at IS NOT NULL AND p_clock_out_at IS NOT NULL AND p_clock_out_at < p_clock_in_at THEN
    RETURN jsonb_build_object('success', false, 'error', 'Clock-out time cannot be earlier than clock-in time.');
  END IF;

  SELECT * INTO v_existing
  FROM public.attendance_records
  WHERE user_id = p_user_id AND date = p_date;

  IF NOT p_is_present THEN
    v_eff_clock_in := NULL;
    v_eff_clock_out := NULL;
    v_eff_hours := 0.00;
    v_reg_hours := 0.00;
    v_ot_hours := 0.00;
  ELSE
    v_eff_clock_in := COALESCE(p_clock_in_at, v_existing.clock_in_at, v_now);
    IF p_shift_status = 'COMPLETED' THEN
      v_eff_clock_out := COALESCE(p_clock_out_at, v_existing.clock_out_at, v_now);
      IF v_eff_clock_out < v_eff_clock_in THEN
        v_eff_clock_out := v_eff_clock_in;
      END IF;
    ELSE
      v_eff_clock_out := NULL;
    END IF;

    IF p_hours_worked IS NOT NULL THEN
      v_eff_hours := GREATEST(0.00, ROUND(p_hours_worked::NUMERIC, 2));
    ELSIF p_shift_status = 'COMPLETED' AND v_eff_clock_in IS NOT NULL AND v_eff_clock_out IS NOT NULL THEN
      v_eff_hours := ROUND(GREATEST(0.00, EXTRACT(EPOCH FROM (v_eff_clock_out - v_eff_clock_in)) / 3600.0)::NUMERIC, 2);
    ELSE
      v_eff_hours := COALESCE(v_existing.hours_worked, 0.00);
    END IF;

    IF p_shift_status = 'COMPLETED' THEN
      SELECT ot.regular_hours, ot.overtime_hours
      INTO v_reg_hours, v_ot_hours
      FROM public.compute_shift_overtime(v_eff_hours, 0.00, false, NULL) ot;
    ELSE
      v_reg_hours := v_eff_hours;
      v_ot_hours := 0.00;
    END IF;
  END IF;

  IF NOT FOUND THEN
    INSERT INTO public.attendance_records (
      user_id, date, is_present, shift_status,
      first_clock_in_at, clock_in_at, clock_out_at,
      hours_worked, regular_hours, overtime_hours, overtime_rate_applied, overtime_pay, overtime_override,
      base_daily_pay, addon_pay, total_day_pay,
      notes, needs_review, review_reason, edited_by, edited_at, edit_reason,
      created_at, updated_at
    ) VALUES (
      p_user_id, p_date, p_is_present, p_shift_status,
      v_eff_clock_in, v_eff_clock_in, v_eff_clock_out,
      v_eff_hours, v_reg_hours, v_ot_hours, 0.00, 0.00, false,
      0.00, 0.00, 0.00,
      p_notes, false, NULL, p_edited_by, CASE WHEN p_edited_by IS NOT NULL THEN v_now ELSE NULL END, p_edit_reason,
      v_now, v_now
    ) RETURNING * INTO v_rec;
  ELSE
    UPDATE public.attendance_records
    SET
      is_present = p_is_present,
      shift_status = p_shift_status,
      first_clock_in_at = CASE WHEN p_is_present THEN COALESCE(v_existing.first_clock_in_at, v_eff_clock_in) ELSE NULL END,
      clock_in_at = v_eff_clock_in,
      clock_out_at = v_eff_clock_out,
      hours_worked = v_eff_hours,
      regular_hours = v_reg_hours,
      overtime_hours = v_ot_hours,
      overtime_rate_applied = 0.00,
      overtime_pay = 0.00,
      overtime_override = false,
      base_daily_pay = 0.00,
      addon_pay = 0.00,
      total_day_pay = 0.00,
      notes = COALESCE(p_notes, attendance_records.notes),
      needs_review = CASE WHEN p_clear_review THEN false ELSE attendance_records.needs_review END,
      review_reason = CASE WHEN p_clear_review THEN NULL ELSE attendance_records.review_reason END,
      edited_by = COALESCE(p_edited_by, attendance_records.edited_by),
      edited_at = CASE WHEN p_edited_by IS NOT NULL THEN v_now ELSE attendance_records.edited_at END,
      edit_reason = COALESCE(p_edit_reason, attendance_records.edit_reason),
      updated_at = v_now
    WHERE id = v_existing.id
    RETURNING * INTO v_rec;
  END IF;

  INSERT INTO public.attendance_punches (
    attendance_record_id, user_id, business_date, punch_type, punched_at, source, actor_user_id, notes
  ) VALUES (
    v_rec.id, p_user_id, p_date, 'ADMIN_EDIT', v_now, 'ADMIN_OVERRIDE', p_edited_by,
    COALESCE(p_edit_reason, 'Admin attendance time edit')
  );

  RETURN jsonb_build_object(
    'success', true,
    'record', jsonb_build_object(
      'id', v_rec.id,
      'userId', v_rec.user_id,
      'date', v_rec.date,
      'isPresent', v_rec.is_present,
      'shiftStatus', v_rec.shift_status,
      'clockInAt', v_rec.clock_in_at,
      'clockOutAt', v_rec.clock_out_at,
      'hoursWorked', v_rec.hours_worked,
      'regularHours', v_rec.regular_hours,
      'overtimeHours', v_rec.overtime_hours,
      'baseDailyPay', 0.00,
      'addonPay', 0.00,
      'totalDayPay', 0.00
    )
  );
END;
$$;

-- 4. Remove Payroll Lock Enforcement on Attendance Edits
CREATE OR REPLACE FUNCTION public.check_date_payroll_lock(p_date DATE)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  RETURN jsonb_build_object('locked', false);
END;
$$;

-- 5. Update default standard shift hours to 9.00 hrs
UPDATE public.venue_settings
SET standard_shift_hours = 9.00
WHERE standard_shift_hours IS NULL OR standard_shift_hours = 8.00;
