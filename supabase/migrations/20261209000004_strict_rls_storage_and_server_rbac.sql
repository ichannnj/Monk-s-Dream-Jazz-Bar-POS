-- ============================================================================
-- Migration: Strict PostgreSQL RLS, Storage Lockdown & Server RBAC Enforcement
-- Issue: #56
-- ============================================================================

-- 1. Role & Station Helper Functions (STABLE, reading JWT app_metadata)
CREATE OR REPLACE FUNCTION public.current_pos_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'pos_role', '');
$$;

CREATE OR REPLACE FUNCTION public.current_station_type()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'station_type', '');
$$;

CREATE OR REPLACE FUNCTION public.is_pos_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() = 'admin';
$$;

CREATE OR REPLACE FUNCTION public.is_pos_accountant()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() = 'accountant';
$$;

CREATE OR REPLACE FUNCTION public.is_pos_floor()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() IN ('admin', 'cashier', 'waiter', 'foh_runner');
$$;

CREATE OR REPLACE FUNCTION public.is_pos_bar()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() IN ('station_bar', 'station_cafe');
$$;

CREATE OR REPLACE FUNCTION public.is_pos_kitchen()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() = 'station_food';
$$;

CREATE OR REPLACE FUNCTION public.is_pos_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT public.current_pos_role() IN (
    'admin', 'accountant', 'cashier', 'waiter', 'foh_runner',
    'station_bar', 'station_cafe', 'station_food'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_printer_station()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT (
    public.current_pos_role() = 'PRINTER_STATION'
    OR public.current_station_type() = 'PRINTER_STATION'
  )
  AND EXISTS (
    SELECT 1
    FROM public.station_credentials sc
    WHERE sc.auth_user_id = auth.uid()
      AND sc.station_type = 'PRINTER_STATION'
      AND sc.is_active = true
      AND sc.revoked_at IS NULL
  );
$$;

CREATE OR REPLACE FUNCTION public.is_timeclock_kiosk()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT (
    public.current_pos_role() = 'TIMECLOCK_KIOSK'
    OR public.current_station_type() = 'TIMECLOCK_KIOSK'
  )
  AND EXISTS (
    SELECT 1
    FROM public.station_credentials sc
    WHERE sc.auth_user_id = auth.uid()
      AND sc.station_type = 'TIMECLOCK_KIOSK'
      AND sc.is_active = true
      AND sc.revoked_at IS NULL
  );
$$;

-- 2. Drop all legacy permissive policies on public tables
DO $$
DECLARE
  pol RECORD;
  target_tables text[] := ARRAY[
    'users', 'categories', 'products', 'inventory_items', 'product_ingredients',
    'product_modifiers', 'modifier_ingredient_deltas', 'stock_movements', 'waste_logs',
    'tables', 'tabs', 'orders', 'order_items', 'table_transfer_logs',
    'attendance_records', 'attendance_punches', 'print_jobs', 'payments',
    'cash_drawer_transactions', 'venue_settings', 'chat_conversations',
    'chat_participants', 'chat_messages', 'suppliers', 'modifier_groups',
    'stocktake_sessions', 'stocktake_items', 'station_status',
    'pos_z_readings', 'pos_y_readings', 'product_media_uploads',
    'venue_events', 'venue_qr_payment_channels', 'inventory_categories',
    'product_variant_groups', 'product_variant_options',
    'product_variant_group_assignments', 'product_variant_option_assignments',
    'order_item_variant_selections', 'product_variant_option_ingredients',
    'payroll_runs', 'payroll_run_items', 'payroll_audit_logs'
  ];
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = ANY(target_tables)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

-- 3. Enforce Strict RBAC Matrix across all public tables

-- 3a. users (staff read-only; admin full write; zero anon access)
CREATE POLICY "rbac_users_select" ON public.users
  FOR SELECT TO authenticated
  USING (public.is_pos_staff());
CREATE POLICY "rbac_users_admin_all" ON public.users
  FOR ALL TO authenticated
  USING (public.is_pos_admin())
  WITH CHECK (public.is_pos_admin());

-- 3b. venue_settings (staff + printer read; admin write)
CREATE POLICY "rbac_venue_settings_select" ON public.venue_settings
  FOR SELECT TO authenticated
  USING (public.is_pos_staff() OR public.is_printer_station());
CREATE POLICY "rbac_venue_settings_admin_write" ON public.venue_settings
  FOR ALL TO authenticated
  USING (public.is_pos_admin())
  WITH CHECK (public.is_pos_admin());

-- 3c. Catalog & Menu (staff read; admin write)
DO $$
DECLARE
  tbl text;
  catalog_tables text[] := ARRAY[
    'categories', 'products', 'product_ingredients', 'product_modifiers',
    'modifier_groups', 'modifier_ingredient_deltas', 'product_media_uploads',
    'product_variant_groups', 'product_variant_options',
    'product_variant_group_assignments', 'product_variant_option_assignments',
    'product_variant_option_ingredients', 'suppliers', 'inventory_categories',
    'stocktake_sessions', 'stocktake_items', 'venue_events', 'venue_qr_payment_channels'
  ];
BEGIN
  FOREACH tbl IN ARRAY catalog_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_pos_staff())',
      'rbac_' || tbl || '_select', tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_pos_admin()) WITH CHECK (public.is_pos_admin())',
      'rbac_' || tbl || '_admin_write', tbl
    );
  END LOOP;
END $$;

-- 3d. Inventory & Waste (staff read; operational staff write, accountant blocked)
DO $$
DECLARE
  tbl text;
  inv_tables text[] := ARRAY['inventory_items', 'stock_movements', 'waste_logs'];
BEGIN
  FOREACH tbl IN ARRAY inv_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_pos_staff())',
      'rbac_' || tbl || '_select', tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_pos_staff() AND NOT public.is_pos_accountant()) WITH CHECK (public.is_pos_staff() AND NOT public.is_pos_accountant())',
      'rbac_' || tbl || '_write', tbl
    );
  END LOOP;
END $$;

-- 3e. Floor POS, Tabs, Orders & Payments
DO $$
DECLARE
  tbl text;
  floor_tables text[] := ARRAY[
    'tables', 'tabs', 'table_transfer_logs', 'payments', 'order_item_variant_selections'
  ];
BEGIN
  FOREACH tbl IN ARRAY floor_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_pos_staff())',
      'rbac_' || tbl || '_select', tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_pos_floor() OR public.is_pos_bar()) WITH CHECK (public.is_pos_floor() OR public.is_pos_bar())',
      'rbac_' || tbl || '_write', tbl
    );
  END LOOP;
END $$;

-- orders & order_items: floor/bar full write; kitchen (station_food) UPDATE only for KDS prep
CREATE POLICY "rbac_orders_select" ON public.orders
  FOR SELECT TO authenticated
  USING (public.is_pos_staff());
CREATE POLICY "rbac_orders_floor_bar_write" ON public.orders
  FOR ALL TO authenticated
  USING (public.is_pos_floor() OR public.is_pos_bar())
  WITH CHECK (public.is_pos_floor() OR public.is_pos_bar());
CREATE POLICY "rbac_orders_kitchen_update" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_pos_kitchen())
  WITH CHECK (public.is_pos_kitchen());

CREATE POLICY "rbac_order_items_select" ON public.order_items
  FOR SELECT TO authenticated
  USING (public.is_pos_staff());
CREATE POLICY "rbac_order_items_floor_bar_write" ON public.order_items
  FOR ALL TO authenticated
  USING (public.is_pos_floor() OR public.is_pos_bar())
  WITH CHECK (public.is_pos_floor() OR public.is_pos_bar());
CREATE POLICY "rbac_order_items_kitchen_update" ON public.order_items
  FOR UPDATE TO authenticated
  USING (public.is_pos_kitchen())
  WITH CHECK (public.is_pos_kitchen());

-- 3f. Cash Drawer (zero access for station_food, TIMECLOCK_KIOSK, anon; accountant read-only)
CREATE POLICY "rbac_cash_drawer_select" ON public.cash_drawer_transactions
  FOR SELECT TO authenticated
  USING (public.is_pos_admin() OR public.is_pos_accountant() OR public.is_pos_floor() OR public.is_pos_bar() OR public.is_printer_station());
CREATE POLICY "rbac_cash_drawer_write" ON public.cash_drawer_transactions
  FOR ALL TO authenticated
  USING (public.is_pos_floor() OR public.is_pos_bar() OR public.is_printer_station())
  WITH CHECK (public.is_pos_floor() OR public.is_pos_bar() OR public.is_printer_station());

-- 3g. Print Jobs & Station Status
CREATE POLICY "rbac_print_jobs_select" ON public.print_jobs
  FOR SELECT TO authenticated
  USING (public.is_pos_staff() OR public.is_printer_station());
CREATE POLICY "rbac_print_jobs_write" ON public.print_jobs
  FOR INSERT TO authenticated
  WITH CHECK (public.is_pos_floor() OR public.is_pos_bar() OR public.is_printer_station());
CREATE POLICY "rbac_print_jobs_update" ON public.print_jobs
  FOR UPDATE TO authenticated
  USING (public.is_pos_floor() OR public.is_pos_bar() OR public.is_printer_station())
  WITH CHECK (public.is_pos_floor() OR public.is_pos_bar() OR public.is_printer_station());
CREATE POLICY "rbac_print_jobs_delete" ON public.print_jobs
  FOR DELETE TO authenticated
  USING (public.is_pos_admin());

CREATE POLICY "rbac_station_status_select" ON public.station_status
  FOR SELECT TO authenticated
  USING (public.is_pos_staff() OR public.is_printer_station());
CREATE POLICY "rbac_station_status_write" ON public.station_status
  FOR ALL TO authenticated
  USING (public.is_pos_staff() OR public.is_printer_station())
  WITH CHECK (public.is_pos_staff() OR public.is_printer_station());

-- 3h. Attendance, Payroll & Readings
DO $$
DECLARE
  tbl text;
  hr_tables text[] := ARRAY[
    'attendance_records', 'attendance_punches', 'payroll_runs',
    'payroll_run_items', 'payroll_audit_logs', 'pos_z_readings', 'pos_y_readings'
  ];
BEGIN
  FOREACH tbl IN ARRAY hr_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_pos_admin() OR public.is_pos_accountant())',
      'rbac_' || tbl || '_select', tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_pos_admin()) WITH CHECK (public.is_pos_admin())',
      'rbac_' || tbl || '_admin_write', tbl
    );
  END LOOP;
END $$;

-- 3i. Chat (staff read; operational staff write, accountant read-only)
DO $$
DECLARE
  tbl text;
  chat_tables text[] := ARRAY['chat_conversations', 'chat_participants', 'chat_messages'];
BEGIN
  FOREACH tbl IN ARRAY chat_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_pos_staff())',
      'rbac_' || tbl || '_select', tbl
    );
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO authenticated USING (public.is_pos_staff() AND NOT public.is_pos_accountant()) WITH CHECK (public.is_pos_staff() AND NOT public.is_pos_accountant())',
      'rbac_' || tbl || '_write', tbl
    );
  END LOOP;
END $$;

-- 4. Storage Lockdown (payment-qr-codes, menu-images, inventory-images, event-posters)
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "rbac_storage_authenticated_read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id IN ('payment-qr-codes', 'menu-images', 'inventory-images', 'event-posters'));

CREATE POLICY "rbac_storage_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('payment-qr-codes', 'menu-images', 'inventory-images', 'event-posters')
    AND public.is_pos_admin()
  );

CREATE POLICY "rbac_storage_admin_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('payment-qr-codes', 'menu-images', 'inventory-images', 'event-posters')
    AND public.is_pos_admin()
  )
  WITH CHECK (
    bucket_id IN ('payment-qr-codes', 'menu-images', 'inventory-images', 'event-posters')
    AND public.is_pos_admin()
  );

CREATE POLICY "rbac_storage_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('payment-qr-codes', 'menu-images', 'inventory-images', 'event-posters')
    AND public.is_pos_admin()
  );

-- 5. Revoke anon EXECUTE on privileged & gateway-mediated RPCs
DO $$
DECLARE
  fn RECORD;
  privileged_names text[] := ARRAY[
    'admin_reset_user_password',
    'create_staff_account_with_secrets',
    'update_admin_profile',
    'admin_upsert_attendance_record',
    'close_shift_and_generate_z_reading',
    'generate_y_reading',
    'create_station_pairing_code',
    'list_station_credentials',
    'revoke_station_credential',
    'reconcile_operating_mode_6am',
    'set_operating_mode',
    'cancel_order_item_with_restoral',
    'cancel_order_items_batch_with_restoral',
    'cancel_station_ticket_with_restoral'
  ];
  gateway_only_names text[] := ARRAY[
    'punch_staff_timeclock',
    'verify_timeclock_staff_status',
    'redeem_station_pairing_code',
    'validate_station_credential'
  ];
BEGIN
  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY(privileged_names)
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, PUBLIC', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', fn.sig);
  END LOOP;

  FOR fn IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname = ANY(gateway_only_names)
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM anon, authenticated, PUBLIC', fn.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn.sig);
  END LOOP;
END $$;
