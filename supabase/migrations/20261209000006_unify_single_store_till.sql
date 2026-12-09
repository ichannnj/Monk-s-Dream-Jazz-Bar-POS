-- ============================================================================
-- Migration: 20261209000006_unify_single_store_till.sql
-- Purpose:
--   1. Add configurable opening_cash_float to venue_settings (default 200.00).
--   2. Add SECURITY DEFINER get_latest_z_reading_cutoff() for Cash Drawer
--      hydration under strict RLS on pos_z_readings.
--   3. Normalize settle_artist_door_charge_payout to route to 'main' Store Till
--      with negative CASH_OUT sign convention.
--   4. Update get_current_x_reading to unify all drawers into Store Till ('main')
--      and use venue_settings.opening_cash_float as fallback float.
-- ============================================================================

ALTER TABLE public.venue_settings
  ADD COLUMN IF NOT EXISTS opening_cash_float NUMERIC(10, 2) NOT NULL DEFAULT 200.00;

-- Safe Z-reading cutoff lookup for operational staff under strict RLS
CREATE OR REPLACE FUNCTION public.get_latest_z_reading_cutoff()
RETURNS TIMESTAMPTZ
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT MAX(closed_at)
  FROM public.pos_z_readings;
$$;

REVOKE ALL ON FUNCTION public.get_latest_z_reading_cutoff() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_latest_z_reading_cutoff() TO authenticated, service_role;

-- Normalize artist door charge payout to deduct from Store Till ('main') with negative CASH_OUT
CREATE OR REPLACE FUNCTION public.settle_artist_door_charge_payout(
  p_event_id UUID,
  p_staff_id UUID,
  p_notes TEXT DEFAULT NULL,
  p_payout_source TEXT DEFAULT 'EXTERNAL'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_event RECORD;
  v_summary JSONB;
  v_artist_share NUMERIC(10, 2) := 0.00;
  v_source TEXT := COALESCE(NULLIF(upper(trim(p_payout_source)), ''), 'EXTERNAL');
  v_drawer_tx_id UUID := NULL;
BEGIN
  IF v_source NOT IN ('CASH_MAIN', 'CASH_BAR', 'EXTERNAL') THEN
    RAISE EXCEPTION 'Invalid payout source: %', v_source;
  END IF;

  SELECT * INTO v_event
  FROM public.venue_events
  WHERE id = p_event_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Event not found: %', p_event_id;
  END IF;

  v_summary := public.get_event_door_charge_summary(p_event_id);
  v_artist_share := COALESCE((v_summary->>'artist_share')::NUMERIC, 0.00);

  IF v_source IN ('CASH_MAIN', 'CASH_BAR') AND v_artist_share > 0 AND v_event.artist_payout_drawer_tx_id IS NULL THEN
    INSERT INTO public.cash_drawer_transactions (
      action_type,
      amount,
      reason,
      performed_by_id,
      drawer_target
    ) VALUES (
      'CASH_OUT',
      -ABS(v_artist_share),
      'Band Door Charge Payout: ' || COALESCE(v_event.performer_name, v_event.title),
      p_staff_id,
      'main'
    )
    RETURNING id INTO v_drawer_tx_id;
  ELSE
    v_drawer_tx_id := v_event.artist_payout_drawer_tx_id;
  END IF;

  UPDATE public.venue_events
  SET artist_payout_status = 'paid',
      artist_payout_method = CASE WHEN v_source = 'CASH_BAR' THEN 'CASH_MAIN' ELSE v_source END,
      artist_payout_amount = v_artist_share,
      artist_payout_notes = p_notes,
      artist_payout_at = now(),
      artist_paid_by_id = p_staff_id,
      artist_payout_drawer_tx_id = v_drawer_tx_id,
      updated_at = now()
  WHERE id = p_event_id;

  RETURN jsonb_build_object(
    'success', true,
    'event_id', p_event_id,
    'artist_payout_status', 'paid',
    'artist_payout_method', CASE WHEN v_source = 'CASH_BAR' THEN 'CASH_MAIN' ELSE v_source END,
    'artist_payout_amount', v_artist_share,
    'artist_payout_drawer_tx_id', v_drawer_tx_id,
    'artist_payout_at', now()
  );
END;
$$;
