-- ==============================================================================
-- Monk's Dream Jazz Bar POS — Pack-Aware Restock/Waste & Period Stocktake RPCs
-- Migration: 20261129000002_inventory_audit_periods_and_rpcs.sql
-- ==============================================================================

-- 1. Extend waste_logs for Pack/Base entry & notes
ALTER TABLE public.waste_logs
  ADD COLUMN IF NOT EXISTS entry_unit TEXT,
  ADD COLUMN IF NOT EXISTS entry_quantity NUMERIC(12, 4),
  ADD COLUMN IF NOT EXISTS notes TEXT;

CREATE OR REPLACE FUNCTION public.log_inventory_waste(
  p_inventory_item_id UUID,
  p_quantity NUMERIC,
  p_reason public.waste_reason,
  p_reported_by_id UUID DEFAULT NULL,
  p_entry_unit TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_base_qty NUMERIC;
  v_new_stock NUMERIC;
  v_cost_lost NUMERIC;
  v_unit_norm TEXT;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Waste quantity must be positive: %', p_quantity;
  END IF;

  SELECT id, name, unit, purchase_unit, pack_size, current_stock, unit_cost
  INTO v_item
  FROM public.inventory_items
  WHERE id = p_inventory_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item not found: %', p_inventory_item_id;
  END IF;

  v_unit_norm := lower(trim(COALESCE(p_entry_unit, v_item.unit)));
  IF v_unit_norm IN (lower(COALESCE(v_item.purchase_unit, 'unit')), 'bottle', 'pack', 'can', 'bag', 'box', 'case')
     AND v_unit_norm <> lower(v_item.unit)
     AND COALESCE(v_item.pack_size, 1) > 0 THEN
    v_base_qty := p_quantity * v_item.pack_size;
  ELSE
    v_base_qty := p_quantity;
  END IF;

  v_new_stock := v_item.current_stock - v_base_qty;
  v_cost_lost := round((v_base_qty * v_item.unit_cost)::numeric, 2);

  UPDATE public.inventory_items
  SET current_stock = v_new_stock,
      updated_at = now()
  WHERE id = p_inventory_item_id;

  PERFORM public.sync_products_auto_86_for_inventory_item(p_inventory_item_id);

  INSERT INTO public.waste_logs (
    inventory_item_id, quantity, cost_lost, reason, reported_by_id,
    entry_unit, entry_quantity, notes
  ) VALUES (
    p_inventory_item_id, v_base_qty, v_cost_lost, p_reason, p_reported_by_id,
    COALESCE(p_entry_unit, v_item.unit), p_quantity, p_notes
  );

  INSERT INTO public.stock_movements (
    inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
  ) VALUES (
    p_inventory_item_id, 'SPOILAGE_WASTE', -v_base_qty, v_item.current_stock, v_new_stock,
    COALESCE(p_notes, p_reason::text)
  );

  RETURN jsonb_build_object(
    'success', true,
    'inventoryItemId', p_inventory_item_id,
    'baseQuantity', v_base_qty,
    'newStock', v_new_stock,
    'costLost', v_cost_lost
  );
END;
$$;

-- 2. Upgrade intake_inventory_restock for Pack-or-Base entry & 4-decimal yield-adjusted MAC
CREATE OR REPLACE FUNCTION public.intake_inventory_restock(
  p_inventory_item_id UUID,
  p_quantity NUMERIC,
  p_invoice_unit_cost NUMERIC,
  p_supplier_name TEXT DEFAULT NULL,
  p_invoice_number TEXT DEFAULT NULL,
  p_supplier_id UUID DEFAULT NULL,
  p_entry_unit TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item RECORD;
  v_unit_norm TEXT;
  v_is_pack BOOLEAN := false;
  v_base_qty NUMERIC;
  v_incoming_base_cost NUMERIC;
  v_new_stock NUMERIC;
  v_new_mac NUMERIC;
  v_gross_pack_price NUMERIC;
  v_net_vat_price NUMERIC;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Restock quantity must be positive: %', p_quantity;
  END IF;

  IF p_invoice_unit_cost IS NULL OR p_invoice_unit_cost < 0 THEN
    RAISE EXCEPTION 'Invoice unit cost cannot be negative: %', p_invoice_unit_cost;
  END IF;

  SELECT id, name, unit, purchase_unit, pack_size, yield_percent, is_vat_exempt,
         current_stock, unit_cost, purchase_price_gross, purchase_price_net_vat
  INTO v_item
  FROM public.inventory_items
  WHERE id = p_inventory_item_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Inventory item not found: %', p_inventory_item_id;
  END IF;

  v_unit_norm := lower(trim(COALESCE(p_entry_unit, v_item.unit)));
  v_is_pack := v_unit_norm IN (lower(COALESCE(v_item.purchase_unit, 'unit')), 'bottle', 'pack', 'can', 'bag', 'box', 'case')
               AND v_unit_norm <> lower(v_item.unit)
               AND COALESCE(v_item.pack_size, 1) > 0;

  IF v_is_pack THEN
    v_base_qty := p_quantity * v_item.pack_size;
    v_gross_pack_price := round(p_invoice_unit_cost::numeric, 2);
    v_incoming_base_cost := round((p_invoice_unit_cost / (v_item.pack_size * COALESCE(v_item.yield_percent, 1)))::numeric, 4);
  ELSE
    v_base_qty := p_quantity;
    v_incoming_base_cost := round(p_invoice_unit_cost::numeric, 4);
    v_gross_pack_price := round((p_invoice_unit_cost * COALESCE(v_item.pack_size, 1) * COALESCE(v_item.yield_percent, 1))::numeric, 2);
  END IF;

  v_net_vat_price := CASE
    WHEN COALESCE(v_item.is_vat_exempt, false) THEN v_gross_pack_price
    ELSE round((v_gross_pack_price / 1.12)::numeric, 4)
  END;

  v_new_stock := GREATEST(v_item.current_stock, 0) + v_base_qty;

  IF v_item.current_stock <= 0 THEN
    v_new_mac := v_incoming_base_cost;
  ELSE
    v_new_mac := round((((v_item.current_stock * v_item.unit_cost) + (v_base_qty * v_incoming_base_cost)) / (v_item.current_stock + v_base_qty))::numeric, 4);
  END IF;

  UPDATE public.inventory_items
  SET current_stock = v_new_stock,
      unit_cost = v_new_mac,
      last_purchase_cost = v_incoming_base_cost,
      purchase_price_gross = v_gross_pack_price,
      purchase_price_net_vat = v_net_vat_price,
      supplier_id = COALESCE(p_supplier_id, supplier_id),
      supplier_name = COALESCE(p_supplier_name, supplier_name),
      updated_at = now()
  WHERE id = p_inventory_item_id;

  PERFORM public.sync_products_auto_86_for_inventory_item(p_inventory_item_id);

  INSERT INTO public.stock_movements (
    inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
  ) VALUES (
    p_inventory_item_id, 'RESTOCK_DELIVERY', v_base_qty, v_item.current_stock, v_new_stock,
    COALESCE(p_invoice_number, 'RESTOCK-' || to_char(now(), 'YYYYMMDD-HH24MI'))
  );

  RETURN jsonb_build_object(
    'success', true,
    'itemId', p_inventory_item_id,
    'itemName', v_item.name,
    'baseQuantityAdded', v_base_qty,
    'oldStock', v_item.current_stock,
    'newStock', v_new_stock,
    'oldMac', v_item.unit_cost,
    'newMac', v_new_mac
  );
END;
$$;

-- 3. Extend stocktake_sessions & stocktake_items for Period Audits
ALTER TABLE public.stocktake_sessions
  ADD COLUMN IF NOT EXISTS department public.inventory_department,
  ADD COLUMN IF NOT EXISTS period_start_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS period_end_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS variance_tolerance_percent NUMERIC(5, 2) NOT NULL DEFAULT 2.00,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

ALTER TABLE public.stocktake_items
  ADD COLUMN IF NOT EXISTS opening_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS restock_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS theoretical_usage_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS waste_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS pack_count NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS remainder_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0.000,
  ADD COLUMN IF NOT EXISTS variance_percent NUMERIC(8, 2) NOT NULL DEFAULT 0.00,
  ADD COLUMN IF NOT EXISTS variance_reason TEXT,
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.stocktake_items
  ALTER COLUMN unit_cost TYPE NUMERIC(12, 4);

-- 4. RPC: Get Period Movement Snapshot for Stocktake
CREATE OR REPLACE FUNCTION public.get_stocktake_period_snapshot(
  p_department public.inventory_department DEFAULT NULL,
  p_period_start TIMESTAMPTZ DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_start TIMESTAMPTZ;
  v_rows JSONB;
BEGIN
  IF p_period_start IS NOT NULL THEN
    v_start := p_period_start;
  ELSE
    SELECT COALESCE(
      (SELECT MAX(COALESCE(period_end_at, created_at))
       FROM public.stocktake_sessions
       WHERE status = 'COMPLETED'
         AND (p_department IS NULL OR department = p_department)),
      now() - INTERVAL '30 days'
    ) INTO v_start;
  END IF;

  SELECT COALESCE(jsonb_agg(row_to_json(t)), '[]'::jsonb)
  INTO v_rows
  FROM (
    SELECT
      ii.id AS inventory_item_id,
      ii.current_stock,
      COALESCE(SUM(CASE WHEN sm.movement_type = 'RESTOCK_DELIVERY' THEN sm.change_amount ELSE 0 END), 0) AS restock_quantity,
      COALESCE(SUM(CASE WHEN sm.movement_type IN ('SALE_DEPLETION', 'CANCEL_RESTORE') THEN -sm.change_amount ELSE 0 END), 0) AS theoretical_usage_quantity,
      COALESCE(SUM(CASE WHEN sm.movement_type = 'SPOILAGE_WASTE' THEN -sm.change_amount ELSE 0 END), 0) AS waste_quantity
    FROM public.inventory_items ii
    LEFT JOIN public.stock_movements sm
      ON sm.inventory_item_id = ii.id
      AND sm.created_at >= v_start
    WHERE p_department IS NULL OR ii.department = p_department
    GROUP BY ii.id, ii.current_stock
  ) t;

  RETURN jsonb_build_object(
    'periodStart', v_start,
    'periodEnd', now(),
    'items', v_rows
  );
END;
$$;

-- 5. RPC: Save Stocktake Draft / In-Review (Non-Destructive)
CREATE OR REPLACE FUNCTION public.save_stocktake_draft(
  p_session_id UUID DEFAULT NULL,
  p_conducted_by_id UUID DEFAULT NULL,
  p_department public.inventory_department DEFAULT NULL,
  p_status TEXT DEFAULT 'DRAFT',
  p_notes TEXT DEFAULT NULL,
  p_tolerance_percent NUMERIC DEFAULT 2.00,
  p_items JSONB DEFAULT '[]'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session_id UUID := p_session_id;
  v_total_variance NUMERIC(12, 2) := 0.00;
BEGIN
  IF p_status NOT IN ('DRAFT', 'IN_REVIEW') THEN
    RAISE EXCEPTION 'Draft status must be DRAFT or IN_REVIEW: %', p_status;
  END IF;

  IF v_session_id IS NULL THEN
    INSERT INTO public.stocktake_sessions (
      conducted_by_id, department, status, notes, variance_tolerance_percent, period_end_at
    ) VALUES (
      p_conducted_by_id, p_department, p_status, p_notes, COALESCE(p_tolerance_percent, 2.00), now()
    )
    RETURNING id INTO v_session_id;
  ELSE
    UPDATE public.stocktake_sessions
    SET department = COALESCE(p_department, department),
        status = p_status,
        notes = COALESCE(p_notes, notes),
        variance_tolerance_percent = COALESCE(p_tolerance_percent, variance_tolerance_percent),
        period_end_at = now(),
        updated_at = now()
    WHERE id = v_session_id AND status <> 'COMPLETED';

    DELETE FROM public.stocktake_items WHERE session_id = v_session_id;
  END IF;

  INSERT INTO public.stocktake_items (
    session_id, inventory_item_id, expected_quantity, actual_quantity,
    variance_quantity, unit_cost, variance_cost, opening_quantity,
    restock_quantity, theoretical_usage_quantity, waste_quantity,
    pack_count, remainder_quantity, variance_percent, variance_reason, notes
  )
  SELECT
    v_session_id,
    x.inventory_item_id,
    x.expected_quantity,
    x.actual_quantity,
    (x.actual_quantity - x.expected_quantity),
    x.unit_cost,
    round(((x.actual_quantity - x.expected_quantity) * x.unit_cost)::numeric, 2),
    COALESCE(x.opening_quantity, 0),
    COALESCE(x.restock_quantity, 0),
    COALESCE(x.theoretical_usage_quantity, 0),
    COALESCE(x.waste_quantity, 0),
    COALESCE(x.pack_count, 0),
    COALESCE(x.remainder_quantity, 0),
    COALESCE(x.variance_percent, 0),
    x.variance_reason,
    x.notes
  FROM jsonb_to_recordset(p_items) AS x(
    inventory_item_id UUID,
    expected_quantity NUMERIC,
    actual_quantity NUMERIC,
    unit_cost NUMERIC,
    opening_quantity NUMERIC,
    restock_quantity NUMERIC,
    theoretical_usage_quantity NUMERIC,
    waste_quantity NUMERIC,
    pack_count NUMERIC,
    remainder_quantity NUMERIC,
    variance_percent NUMERIC,
    variance_reason TEXT,
    notes TEXT
  );

  SELECT COALESCE(SUM(variance_cost), 0.00)
  INTO v_total_variance
  FROM public.stocktake_items
  WHERE session_id = v_session_id;

  UPDATE public.stocktake_sessions
  SET total_variance_cost = v_total_variance,
      updated_at = now()
  WHERE id = v_session_id;

  RETURN jsonb_build_object(
    'sessionId', v_session_id,
    'status', p_status,
    'totalVarianceCost', v_total_variance
  );
END;
$$;

-- 6. RPC: Commit Stocktake Session Atomically
CREATE OR REPLACE FUNCTION public.commit_stocktake_session(
  p_session_id UUID,
  p_conducted_by_id UUID DEFAULT NULL,
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_session RECORD;
  v_line RECORD;
BEGIN
  SELECT id, status, total_variance_cost
  INTO v_session
  FROM public.stocktake_sessions
  WHERE id = p_session_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Stocktake session not found: %', p_session_id;
  END IF;

  IF v_session.status = 'COMPLETED' THEN
    RAISE EXCEPTION 'Stocktake session already completed: %', p_session_id;
  END IF;

  FOR v_line IN
    SELECT inventory_item_id, expected_quantity, actual_quantity, variance_quantity
    FROM public.stocktake_items
    WHERE session_id = p_session_id
  LOOP
    UPDATE public.inventory_items
    SET current_stock = v_line.actual_quantity,
        updated_at = now()
    WHERE id = v_line.inventory_item_id;

    PERFORM public.sync_products_auto_86_for_inventory_item(v_line.inventory_item_id);

    IF v_line.variance_quantity <> 0 THEN
      INSERT INTO public.stock_movements (
        inventory_item_id, movement_type, change_amount, balance_before, balance_after, reference_id
      ) VALUES (
        v_line.inventory_item_id, 'STOCKTAKE_ADJUST', v_line.variance_quantity,
        v_line.expected_quantity, v_line.actual_quantity,
        'AUDIT-' || substring(p_session_id::text from 1 for 8)
      );
    END IF;
  END LOOP;

  UPDATE public.stocktake_sessions
  SET status = 'COMPLETED',
      conducted_by_id = COALESCE(p_conducted_by_id, conducted_by_id),
      notes = COALESCE(p_notes, notes),
      period_end_at = now(),
      updated_at = now()
  WHERE id = p_session_id;

  RETURN jsonb_build_object(
    'sessionId', p_session_id,
    'status', 'COMPLETED',
    'totalVarianceCost', v_session.total_variance_cost
  );
END;
$$;
