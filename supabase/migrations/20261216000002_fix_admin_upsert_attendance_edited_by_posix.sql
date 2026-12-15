-- ============================================================================
-- Migration: 20261216000002_fix_admin_upsert_attendance_edited_by_posix.sql
-- Purpose:
--   Fix column mismatch in security.admin_upsert_attendance_record using
--   PostgreSQL POSIX word boundaries (\y) so `edited_by` -> `edited_by_user_id`.
-- ============================================================================

DO $$
DECLARE
  v_def TEXT;
  v_fixed TEXT;
BEGIN
  SELECT pg_get_functiondef(p.oid)
  INTO v_def
  FROM pg_proc p
  JOIN pg_namespace n ON n.oid = p.pronamespace
  WHERE n.nspname = 'security'
    AND p.proname = 'admin_upsert_attendance_record'
  ORDER BY p.pronargs DESC
  LIMIT 1;

  IF v_def IS NULL THEN
    RAISE EXCEPTION 'security.admin_upsert_attendance_record not found';
  END IF;

  v_fixed := regexp_replace(v_def, '\yedited_by\y(?!_user_id)', 'edited_by_user_id', 'g');

  IF v_fixed = v_def THEN
    RAISE NOTICE 'No edited_by column references found to replace.';
  ELSE
    EXECUTE v_fixed;
  END IF;
END
$$;
