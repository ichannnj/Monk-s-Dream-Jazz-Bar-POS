-- ============================================================================
-- Migration: 20261216000001_fix_admin_upsert_attendance_edited_by.sql
-- Purpose:
--   Fix column mismatch in security.admin_upsert_attendance_record where
--   `edited_by` was referenced instead of `edited_by_user_id`.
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

  -- Replace column references `edited_by` with `edited_by_user_id`
  -- without altering parameter `p_edited_by` or already-correct `edited_by_user_id`.
  v_fixed := regexp_replace(v_def, '\bedited_by\b(?!_user_id)', 'edited_by_user_id', 'g');

  IF v_fixed <> v_def THEN
    EXECUTE v_fixed;
  END IF;
END
$$;
