CREATE SCHEMA IF NOT EXISTS security;

-- ============================================================================
-- Migration: 20261209000002_override_approval_tokens_and_restricted_rpcs.sql
-- Purpose:
--   1. Create public.override_approval_tokens for short-lived (60s), single-use
--      Manager Override Approval Tokens bound to approving Admin, staff session,
--      and target action ('post_prep_void' | 'operating_mode_switch').
--   2. Update public.verify_manager_override_pin(p_pin, p_manager_id) to support
--      explicit Admin selection alongside PIN verification.
--   3. Create security.consume_override_approval_token() for atomic validation
--      and single-use consumption.
--   4. Create public.set_operating_mode() RPC requiring Admin role or valid
--      Override Approval Token.
--   5. Update public.cancel_order_item_with_restoral() to require a valid
--      Override Approval Token for post-prep voids.
-- ============================================================================

-- 1. Override Approval Tokens table (created in 20261209000001_security_schema_rate_limits_audit.sql)

-- 2. Update verify_manager_override_pin to accept optional p_manager_id
DROP FUNCTION IF EXISTS public.verify_manager_override_pin(TEXT);

CREATE OR REPLACE FUNCTION public.verify_manager_override_pin(
  p_pin TEXT,
  p_manager_id UUID DEFAULT NULL::UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_user RECORD;
  v_clean_pin TEXT;
BEGIN
  v_clean_pin := trim(COALESCE(p_pin, ''));

  IF v_clean_pin = '' OR length(v_clean_pin) <> 4 THEN
    RETURN jsonb_build_object('success', false, 'error', '4-digit Manager PIN is required.');
  END IF;

  FOR v_user IN
    SELECT id, display_name, username, pin_hash
    FROM public.users
    WHERE role = 'admin'
      AND is_active = true
      AND pin_hash IS NOT NULL
      AND (p_manager_id IS NULL OR id = p_manager_id)
  LOOP
    IF v_user.pin_hash = extensions.crypt(v_clean_pin, v_user.pin_hash) THEN
      RETURN jsonb_build_object(
        'success', true,
        'managerId', v_user.id,
        'managerName', v_user.display_name,
        'managerUsername', v_user.username
      );
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'success', false,
    'error', 'Invalid Manager Override PIN. Authorization denied.'
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.verify_manager_override_pin(TEXT, UUID) TO service_role;

-- 3. Atomic single-use token consumer
CREATE OR REPLACE FUNCTION security.consume_override_approval_token(
  p_token TEXT,
  p_expected_action TEXT,
  p_staff_user_id UUID DEFAULT NULL::UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, extensions, pg_temp
AS $$
DECLARE
  v_clean_token TEXT;
  v_token_hash TEXT;
  v_row RECORD;
BEGIN
  v_clean_token := trim(COALESCE(p_token, ''));
  IF v_clean_token = '' THEN
    RAISE EXCEPTION 'Manager Override Approval Token is required.' USING ERRCODE = '42501';
  END IF;

  v_token_hash := encode(extensions.digest(v_clean_token, 'sha256'), 'hex');

  UPDATE public.override_approval_tokens
  SET consumed_at = now()
  WHERE token_hash = v_token_hash
    AND action = p_expected_action
    AND consumed_at IS NULL
    AND expires_at > now()
  RETURNING manager_id, staff_user_id INTO v_row;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invalid, expired, or already-used Manager Override Approval Token.' USING ERRCODE = '42501';
  END IF;

  IF auth.role() <> 'service_role' AND v_row.staff_user_id IS DISTINCT FROM p_staff_user_id THEN
    RAISE EXCEPTION 'Override Approval Token does not match requesting staff session.' USING ERRCODE = '42501';
  END IF;

  RETURN v_row.manager_id;
END;
$$;

-- 4. Restricted set_operating_mode RPC
CREATE OR REPLACE FUNCTION public.set_operating_mode(
  p_mode public.operating_mode,
  p_staff_id UUID DEFAULT NULL::UUID,
  p_override_token TEXT DEFAULT NULL::TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, extensions, pg_temp
AS $$
DECLARE
  v_jwt_role TEXT;
  v_caller_user_id UUID;
  v_effective_staff_id UUID;
  v_is_admin BOOLEAN := false;
  v_approving_manager_id UUID;
  v_target_id UUID := '00000000-0000-0000-0000-000000000001';
BEGIN
  v_jwt_role := COALESCE(auth.jwt() -> 'app_metadata' ->> 'pos_role', '');
  BEGIN
    v_caller_user_id := NULLIF(auth.jwt() -> 'app_metadata' ->> 'pos_user_id', '')::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    v_caller_user_id := NULL;
  END;

  IF auth.role() = 'service_role' THEN
    v_is_admin := true;
    v_effective_staff_id := p_staff_id;
  ELSIF v_jwt_role = 'admin' THEN
    v_is_admin := true;
    v_effective_staff_id := COALESCE(v_caller_user_id, p_staff_id);
  ELSE
    v_effective_staff_id := v_caller_user_id;
  END IF;

  IF NOT v_is_admin THEN
    v_approving_manager_id := security.consume_override_approval_token(
      p_override_token,
      'operating_mode_switch',
      v_effective_staff_id
    );
  END IF;

  UPDATE public.venue_settings
  SET operating_mode = p_mode,
      updated_at = now()
  WHERE id = v_target_id;

  INSERT INTO public.security_audit_logs (
    event_type,
    actor_user_id,
    success,
    metadata
  ) VALUES (
    'operating_mode:switched',
    COALESCE(v_approving_manager_id, v_effective_staff_id),
    true,
    jsonb_build_object(
      'mode', p_mode,
      'requested_by', v_effective_staff_id,
      'approved_by', v_approving_manager_id
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'operating_mode', p_mode,
    'approved_by', v_approving_manager_id
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.set_operating_mode(public.operating_mode, UUID, TEXT) TO authenticated, service_role;

-- 5. Internal order-item void helper + restricted public void RPCs
CREATE OR REPLACE FUNCTION security.void_order_item_core(
  p_order_item_id UUID,
  p_reason TEXT DEFAULT 'Customer Cancellation',
  p_staff_id UUID DEFAULT NULL::UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, extensions, pg_temp
AS $$
DECLARE
  v_item RECORD;
  v_cat_slug TEXT;
  v_prod_name TEXT;
  v_is_door_charge BOOLEAN := false;
  v_is_post_prep BOOLEAN := false;
  v_has_variant_bom BOOLEAN := false;
  v_ing RECORD;
  v_flavor_opt RECORD;
  v_mod RECORD;
  v_mod_text TEXT;
  v_clean_mod_name TEXT;
  v_mods JSONB;
  v_ing_qty NUMERIC(12, 4);
  v_balance_before NUMERIC(12, 4);
  v_balance_after NUMERIC(12, 4);
  v_restored_stock BOOLEAN := false;
  v_waste_logged BOOLEAN := false;
  v_waste_reason public.waste_reason;
BEGIN
  SELECT * INTO v_item
  FROM public.order_items
  WHERE id = p_order_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order item not found: %', p_order_item_id;
  END IF;

  IF v_item.status = 'CANCELLED' THEN
    RETURN jsonb_build_object('success', true, 'already_cancelled', true);
  END IF;

  SELECT c.slug, p.name INTO v_cat_slug, v_prod_name
  FROM public.products p
  LEFT JOIN public.categories c ON c.id = p.category_id
  WHERE p.id = v_item.product_id;

  v_is_door_charge := (
    v_cat_slug = 'door_charge'
    OR v_item.product_id = 'd1000001-0000-0000-0000-000000000001'::UUID
    OR COALESCE(v_prod_name, '') ILIKE '%door charge%'
  );

  v_is_post_prep := (NOT v_is_door_charge) AND (v_item.status IN ('PREPARING', 'READY', 'SERVED'));

  IF COALESCE(p_reason, '') ILIKE '%prep%' THEN
    v_waste_reason := 'PREPARATION_ERROR';
  ELSIF COALESCE(p_reason, '') ILIKE '%spill%' OR COALESCE(p_reason, '') ILIKE '%drop%' THEN
    v_waste_reason := 'DROPPED_SPILL';
  ELSIF COALESCE(p_reason, '') ILIKE '%expir%' THEN
    v_waste_reason := 'EXPIRED';
  ELSIF COALESCE(p_reason, '') ILIKE '%staff%' OR COALESCE(p_reason, '') ILIKE '%tast%' THEN
    v_waste_reason := 'STAFF_TASTING';
  ELSE
    v_waste_reason := 'CUSTOMER_RETURN';
  END IF;

  IF NOT v_is_door_charge THEN
    IF v_item.variant_id IS NOT NULL THEN
      SELECT EXISTS (
        SELECT 1 FROM public.product_ingredients WHERE variant_id = v_item.variant_id
      ) INTO v_has_variant_bom;
    END IF;

    -- A. Base or Variant Recipe Ingredients
    FOR v_ing IN
      SELECT
        pi.inventory_item_id,
        pi.amount,
        COALESCE(pi.conversion_factor, 1.0) AS conversion_factor,
        COALESCE(ii.unit_cost, 0.00) AS unit_cost
      FROM public.product_ingredients pi
      JOIN public.inventory_items ii ON ii.id = pi.inventory_item_id
      WHERE (
        (v_has_variant_bom AND pi.variant_id = v_item.variant_id)
        OR ((NOT v_has_variant_bom) AND pi.product_id = v_item.product_id AND pi.variant_id IS NULL)
      )
      ORDER BY pi.inventory_item_id
    LOOP
      v_ing_qty := (v_ing.amount * v_item.quantity * v_ing.conversion_factor);

      IF v_is_post_prep THEN
        INSERT INTO public.waste_logs (
          inventory_item_id, quantity, cost_lost, reason, reported_by_id, notes
        ) VALUES (
          v_ing.inventory_item_id,
          v_ing_qty,
          ROUND((v_ing_qty * v_ing.unit_cost)::numeric, 2),
          v_waste_reason,
          p_staff_id,
          'Post-prep void (' || COALESCE(v_prod_name, 'Item') || '): ' || COALESCE(p_reason, 'Cancelled')
        );
        v_waste_logged := true;
      ELSIF COALESCE(v_item.is_depleted, false) THEN
        SELECT current_stock INTO v_balance_before
        FROM public.inventory_items
        WHERE id = v_ing.inventory_item_id
        FOR UPDATE;

        v_balance_after := COALESCE(v_balance_before, 0) + v_ing_qty;

        UPDATE public.inventory_items
        SET current_stock = v_balance_after, updated_at = now()
        WHERE id = v_ing.inventory_item_id;

        PERFORM public.sync_products_auto_86_for_inventory_item(v_ing.inventory_item_id);

        INSERT INTO public.stock_movements (
          inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
        ) VALUES (
          v_ing.inventory_item_id,
          'CANCEL_RESTORE',
          v_ing_qty,
          COALESCE(v_balance_before, 0),
          v_balance_after,
          'RESTORE-' || substring(p_order_item_id::text from 1 for 8)
        );
        v_restored_stock := true;
      END IF;
    END LOOP;

    -- B. Additive Flavor Option Ingredients
    FOR v_flavor_opt IN
      SELECT
        pvoi.inventory_item_id,
        pvoi.amount,
        COALESCE(pvoi.conversion_factor, 1.0) AS conversion_factor,
        COALESCE(ii.unit_cost, 0.00) AS unit_cost
      FROM public.order_item_variant_selections oivs
      JOIN public.product_variant_option_ingredients pvoi
        ON pvoi.product_id = oivs.product_id AND pvoi.option_id = oivs.option_id
      JOIN public.inventory_items ii ON ii.id = pvoi.inventory_item_id
      WHERE oivs.order_item_id = v_item.id
      ORDER BY pvoi.inventory_item_id
    LOOP
      v_ing_qty := (v_flavor_opt.amount * v_item.quantity * v_flavor_opt.conversion_factor);
      IF v_is_post_prep THEN
        INSERT INTO public.waste_logs (
          inventory_item_id, quantity, cost_lost, reason, reported_by_id, notes
        ) VALUES (
          v_flavor_opt.inventory_item_id,
          v_ing_qty,
          ROUND((v_ing_qty * v_flavor_opt.unit_cost)::numeric, 2),
          v_waste_reason,
          p_staff_id,
          'Post-prep flavor void: ' || COALESCE(p_reason, 'Cancelled')
        );
        v_waste_logged := true;
      ELSIF COALESCE(v_item.is_depleted, false) THEN
        SELECT current_stock INTO v_balance_before
        FROM public.inventory_items
        WHERE id = v_flavor_opt.inventory_item_id
        FOR UPDATE;

        v_balance_after := COALESCE(v_balance_before, 0) + v_ing_qty;
        UPDATE public.inventory_items
        SET current_stock = v_balance_after, updated_at = now()
        WHERE id = v_flavor_opt.inventory_item_id;

        PERFORM public.sync_products_auto_86_for_inventory_item(v_flavor_opt.inventory_item_id);

        INSERT INTO public.stock_movements (
          inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
        ) VALUES (
          v_flavor_opt.inventory_item_id,
          'CANCEL_RESTORE',
          v_ing_qty,
          COALESCE(v_balance_before, 0),
          v_balance_after,
          'RESTORE-' || substring(p_order_item_id::text from 1 for 8)
        );
        v_restored_stock := true;
      END IF;
    END LOOP;

    -- C. Modifier Ingredients
    v_mods := public.fn_normalize_modifiers_jsonb(v_item.modifiers);
    IF v_mods IS NOT NULL AND jsonb_array_length(v_mods) > 0 THEN
      FOR v_mod_text IN SELECT jsonb_array_elements_text(v_mods)
      LOOP
        v_clean_mod_name := regexp_replace(v_mod_text, '\s*\(\+[^\)]+\)\s*$', '');
        FOR v_mod IN
          SELECT pm.inventory_item_id, pm.amount_delta, COALESCE(ii.unit_cost, 0.00) AS unit_cost
          FROM public.product_modifiers pm
          JOIN public.inventory_items ii ON ii.id = pm.inventory_item_id
          WHERE (pm.product_id = v_item.product_id OR pm.product_id IS NULL)
            AND LOWER(pm.name) = LOWER(v_clean_mod_name)
            AND pm.inventory_item_id IS NOT NULL
            AND pm.amount_delta > 0
          ORDER BY (CASE WHEN pm.product_id = v_item.product_id THEN 0 ELSE 1 END), pm.id
          LIMIT 1
        LOOP
          v_ing_qty := (v_mod.amount_delta * v_item.quantity);
          IF v_is_post_prep THEN
            INSERT INTO public.waste_logs (
              inventory_item_id, quantity, cost_lost, reason, reported_by_id, notes
            ) VALUES (
              v_mod.inventory_item_id,
              v_ing_qty,
              ROUND((v_ing_qty * v_mod.unit_cost)::numeric, 2),
              v_waste_reason,
              p_staff_id,
              'Post-prep modifier void (' || v_clean_mod_name || '): ' || COALESCE(p_reason, 'Cancelled')
            );
            v_waste_logged := true;
          ELSIF COALESCE(v_item.is_depleted, false) THEN
            SELECT current_stock INTO v_balance_before
            FROM public.inventory_items
            WHERE id = v_mod.inventory_item_id
            FOR UPDATE;

            v_balance_after := COALESCE(v_balance_before, 0) + v_ing_qty;
            UPDATE public.inventory_items
            SET current_stock = v_balance_after, updated_at = now()
            WHERE id = v_mod.inventory_item_id;

            PERFORM public.sync_products_auto_86_for_inventory_item(v_mod.inventory_item_id);

            INSERT INTO public.stock_movements (
              inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
            ) VALUES (
              v_mod.inventory_item_id,
              'CANCEL_RESTORE',
              v_ing_qty,
              COALESCE(v_balance_before, 0),
              v_balance_after,
              'RESTORE-' || substring(p_order_item_id::text from 1 for 8)
            );
            v_restored_stock := true;
          END IF;
        END LOOP;
      END LOOP;
    END IF;
  END IF;

  UPDATE public.order_items
  SET status = 'CANCELLED',
      is_depleted = false,
      state_changed_at = now(),
      notes = COALESCE(notes || ' | Voided: ' || p_reason, 'Voided: ' || p_reason),
      updated_at = now()
  WHERE id = p_order_item_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_item_id', p_order_item_id,
    'status', 'CANCELLED',
    'restoredStock', v_restored_stock,
    'wasteLogged', v_waste_logged,
    'is_door_charge', v_is_door_charge
  );
END;
$$;

REVOKE ALL ON FUNCTION security.void_order_item_core(UUID, TEXT, UUID) FROM PUBLIC, anon, authenticated;

DROP FUNCTION IF EXISTS public.cancel_order_item_with_restoral(UUID, TEXT, UUID);

CREATE OR REPLACE FUNCTION public.cancel_order_item_with_restoral(
  p_order_item_id UUID,
  p_reason TEXT DEFAULT 'Customer Cancellation',
  p_staff_id UUID DEFAULT NULL::UUID,
  p_override_token TEXT DEFAULT NULL::TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, extensions, pg_temp
AS $$
DECLARE
  v_item RECORD;
  v_cat_slug TEXT;
  v_prod_name TEXT;
  v_is_door_charge BOOLEAN := false;
  v_is_post_prep BOOLEAN := false;
  v_approving_manager_id UUID;
  v_caller_user_id UUID;
  v_effective_staff_id UUID;
BEGIN
  BEGIN
    v_caller_user_id := NULLIF(auth.jwt() -> 'app_metadata' ->> 'pos_user_id', '')::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    v_caller_user_id := NULL;
  END;
  v_effective_staff_id := CASE
    WHEN auth.role() = 'service_role' THEN p_staff_id
    ELSE COALESCE(v_caller_user_id, p_staff_id)
  END;

  SELECT * INTO v_item
  FROM public.order_items
  WHERE id = p_order_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order item not found: %', p_order_item_id;
  END IF;

  IF v_item.status = 'CANCELLED' THEN
    RETURN jsonb_build_object('success', true, 'already_cancelled', true);
  END IF;

  SELECT c.slug, p.name INTO v_cat_slug, v_prod_name
  FROM public.products p
  LEFT JOIN public.categories c ON c.id = p.category_id
  WHERE p.id = v_item.product_id;

  v_is_door_charge := (
    v_cat_slug = 'door_charge'
    OR v_item.product_id = 'd1000001-0000-0000-0000-000000000001'::UUID
    OR COALESCE(v_prod_name, '') ILIKE '%door charge%'
  );

  v_is_post_prep := (NOT v_is_door_charge) AND (v_item.status IN ('PREPARING', 'READY', 'SERVED'));

  IF v_is_post_prep THEN
    v_approving_manager_id := security.consume_override_approval_token(
      p_override_token,
      'post_prep_void',
      v_effective_staff_id
    );

    INSERT INTO public.security_audit_logs (
      event_type,
      actor_user_id,
      success,
      metadata
    ) VALUES (
      'post_prep_void:approved',
      v_approving_manager_id,
      true,
      jsonb_build_object(
        'order_item_id', p_order_item_id,
        'requested_by', v_effective_staff_id,
        'reason', p_reason
      )
    );
  END IF;

  RETURN security.void_order_item_core(p_order_item_id, p_reason, v_effective_staff_id);
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order_item_with_restoral(UUID, TEXT, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order_item_with_restoral(UUID, TEXT, UUID, TEXT) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.cancel_order_items_batch_with_restoral(
  p_order_item_ids UUID[],
  p_reason TEXT DEFAULT 'Cancelled at KDS Station',
  p_staff_id UUID DEFAULT NULL::UUID,
  p_override_token TEXT DEFAULT NULL::TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, extensions, pg_temp
AS $$
DECLARE
  v_item_id UUID;
  v_has_post_prep BOOLEAN := false;
  v_approving_manager_id UUID;
  v_caller_user_id UUID;
  v_effective_staff_id UUID;
  v_cancelled_count INT := 0;
  v_res JSONB;
BEGIN
  IF p_order_item_ids IS NULL OR array_length(p_order_item_ids, 1) IS NULL THEN
    RETURN jsonb_build_object('success', true, 'cancelled_items_count', 0);
  END IF;

  BEGIN
    v_caller_user_id := NULLIF(auth.jwt() -> 'app_metadata' ->> 'pos_user_id', '')::uuid;
  EXCEPTION WHEN invalid_text_representation THEN
    v_caller_user_id := NULL;
  END;
  v_effective_staff_id := CASE
    WHEN auth.role() = 'service_role' THEN p_staff_id
    ELSE COALESCE(v_caller_user_id, p_staff_id)
  END;

  SELECT EXISTS (
    SELECT 1
    FROM public.order_items oi
    LEFT JOIN public.products p ON p.id = oi.product_id
    LEFT JOIN public.categories c ON c.id = p.category_id
    WHERE oi.id = ANY(p_order_item_ids)
      AND oi.status IN ('PREPARING', 'READY', 'SERVED')
      AND NOT (
        c.slug = 'door_charge'
        OR oi.product_id = 'd1000001-0000-0000-0000-000000000001'::UUID
        OR COALESCE(p.name, '') ILIKE '%door charge%'
      )
  ) INTO v_has_post_prep;

  IF v_has_post_prep THEN
    v_approving_manager_id := security.consume_override_approval_token(
      p_override_token,
      'post_prep_void',
      v_effective_staff_id
    );

    INSERT INTO public.security_audit_logs (
      event_type,
      actor_user_id,
      success,
      metadata
    ) VALUES (
      'post_prep_void:batch_approved',
      v_approving_manager_id,
      true,
      jsonb_build_object(
        'order_item_ids', p_order_item_ids,
        'requested_by', v_effective_staff_id,
        'reason', p_reason
      )
    );
  END IF;

  FOREACH v_item_id IN ARRAY p_order_item_ids LOOP
    v_res := security.void_order_item_core(v_item_id, p_reason, v_effective_staff_id);
    IF NOT COALESCE((v_res ->> 'already_cancelled')::boolean, false) THEN
      v_cancelled_count := v_cancelled_count + 1;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'success', true,
    'cancelled_items_count', v_cancelled_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order_items_batch_with_restoral(UUID[], TEXT, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order_items_batch_with_restoral(UUID[], TEXT, UUID, TEXT) TO authenticated, service_role;

DROP FUNCTION IF EXISTS public.cancel_station_ticket_with_restoral(UUID, TEXT, UUID, TEXT);

CREATE OR REPLACE FUNCTION public.cancel_station_ticket_with_restoral(
  p_order_id UUID,
  p_station_target TEXT,
  p_staff_id UUID DEFAULT NULL::UUID,
  p_reason TEXT DEFAULT 'Cancelled at KDS Station',
  p_override_token TEXT DEFAULT NULL::TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, security, extensions, pg_temp
AS $$
DECLARE
  v_item_ids UUID[];
BEGIN
  SELECT array_agg(id) INTO v_item_ids
  FROM public.order_items
  WHERE order_id = p_order_id
    AND station_target = p_station_target::public.station_target
    AND status <> 'CANCELLED';

  RETURN public.cancel_order_items_batch_with_restoral(
    COALESCE(v_item_ids, ARRAY[]::UUID[]),
    p_reason,
    p_staff_id,
    p_override_token
  ) || jsonb_build_object('order_id', p_order_id);
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_station_ticket_with_restoral(UUID, TEXT, UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_station_ticket_with_restoral(UUID, TEXT, UUID, TEXT, TEXT) TO authenticated, service_role;

-- 6. Harden reconcile_operating_mode_6am search_path for authenticated 6AM auto-revert
DO $$
BEGIN
  IF to_regprocedure('public.reconcile_operating_mode_6am()') IS NOT NULL THEN
    ALTER FUNCTION public.reconcile_operating_mode_6am() SET search_path = public, pg_temp;
  END IF;
END $$;
