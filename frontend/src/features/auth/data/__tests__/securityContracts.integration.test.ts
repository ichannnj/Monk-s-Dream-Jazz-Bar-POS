import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'http://127.0.0.1:54321';
const ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0';
const SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU';

const runIntegration = process.env.SUPABASE_INTEGRATION === '1';

function makeClient(accessToken?: string): SupabaseClient {
  return createClient(SUPABASE_URL, ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
  });
}

async function invokeGateway(body: Record<string, unknown>, bearerToken?: string) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/auth-gateway`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: ANON_KEY,
      Authorization: `Bearer ${bearerToken || ANON_KEY}`,
    },
    body: JSON.stringify(body),
  });
  const json = await res.json();
  return { status: res.status, json };
}

describe.runIf(runIntegration)(
  'Security Contracts Integration (Real Postgres + Edge Gateway)',
  () => {
    let serviceClient: SupabaseClient;
    let anonClient: SupabaseClient;
    let adminToken: string;
    let adminUserId: string;
    let waiterToken: string;
    let waiterUserId: string;
    let testTableId: string;
    const testWaiterUsername = 'int_test_waiter';
    const testWaiterPin = '2468';

    beforeAll(async () => {
      serviceClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      anonClient = makeClient();

      // Clear rate limits so repeated integration runs are deterministic
      await serviceClient
        .from('auth_rate_limits')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000');

      // Ensure isolated test waiter & table exist even on a fresh `supabase db reset`
      await serviceClient.from('users').upsert(
        {
          username: testWaiterUsername,
          display_name: 'Integration Waiter',
          role: 'waiter',
          job_title: 'Floor Waiter',
          pin: testWaiterPin,
          is_workflow_staff: true,
          is_active: true,
          base_daily_rate: 645,
        },
        { onConflict: 'username' }
      );

      const { data: tableUpsert } = await serviceClient
        .from('tables')
        .upsert(
          { table_number: 'INT-T1', zone: 'CAFE_AREA', capacity: 2, is_occupied: false },
          { onConflict: 'table_number' }
        )
        .select('id')
        .single();
      testTableId = tableUpsert!.id;

      const adminLogin = await invokeGateway({
        action: 'admin-login',
        identifier: 'stacy',
        password: '@MonksDream8',
      });
      expect(adminLogin.status).toBe(200);
      adminToken = adminLogin.json.session.access_token;
      adminUserId = adminLogin.json.user.id;

      const waiterLogin = await invokeGateway({
        action: 'staff-login',
        username: testWaiterUsername,
        pin: testWaiterPin,
      });
      expect(waiterLogin.status).toBe(200);
      waiterToken = waiterLogin.json.session.access_token;
      waiterUserId = waiterLogin.json.user.id;
    });

    afterAll(async () => {
      if (!serviceClient) return;
      if (testTableId) {
        await serviceClient.from('tables').delete().eq('id', testTableId);
      }
      if (waiterUserId) {
        await serviceClient.from('attendance_punches').delete().eq('user_id', waiterUserId);
        await serviceClient.from('attendance_records').delete().eq('user_id', waiterUserId);
        await serviceClient.from('users').delete().eq('id', waiterUserId);
      }
    });

    describe('1. station_credentials & station-pair & headless RLS', () => {
      it('prevents non-admin staff from generating, listing, or revoking station pairing codes', async () => {
        const waiterClient = makeClient(waiterToken);
        const { error: createErr } = await waiterClient.rpc('create_station_pairing_code', {
          p_station_type: 'PRINTER_STATION',
          p_station_name: 'Unauthorized Waiter',
        });
        expect(createErr).toBeTruthy();
        expect(createErr?.message || '').toMatch(/admin|permission|42501/i);

        const { error: listErr } = await waiterClient.rpc('list_station_credentials');
        expect(listErr).toBeTruthy();
        expect(listErr?.message || '').toMatch(/admin|permission|42501/i);
      });

      it('creates pairing code as admin, pairs PRINTER_STATION via auth-gateway, mints JWT, and enforces RLS', async () => {
        const adminClient = makeClient(adminToken);

        const { data: pairing, error: pairCodeErr } = await adminClient.rpc(
          'create_station_pairing_code',
          {
            p_station_type: 'PRINTER_STATION',
            p_station_name: 'Integration Test Printer',
          }
        );
        expect(pairCodeErr).toBeNull();
        expect(pairing?.pairing_code).toBeTruthy();

        // Exchange 1-time pairing code via auth-gateway station-pair
        const pairRes = await invokeGateway({
          action: 'station-pair',
          pairingCode: pairing.pairing_code,
          stationType: 'PRINTER_STATION',
        });
        expect(pairRes.status).toBe(200);
        expect(pairRes.json.session?.access_token).toBeTruthy();
        expect(pairRes.json.stationId).toBeTruthy();
        expect(pairRes.json.stationToken).toBeTruthy();

        const printerClient = makeClient(pairRes.json.session.access_token);

        // PRINTER_STATION can read venue_settings, print_jobs, station_status
        const { error: vsErr } = await printerClient.from('venue_settings').select('id').limit(1);
        expect(vsErr).toBeNull();
        const { error: pjErr } = await printerClient.from('print_jobs').select('id').limit(1);
        expect(pjErr).toBeNull();

        // PRINTER_STATION CANNOT read sensitive tables (users, payments, payroll_runs)
        const { data: usersRows } = await printerClient.from('users').select('id').limit(1);
        expect(usersRows ?? []).toHaveLength(0);
        const { data: paymentRows } = await printerClient.from('payments').select('id').limit(1);
        expect(paymentRows ?? []).toHaveLength(0);

        // Validate persisted station credential succeeds before revocation
        const validateOk = await invokeGateway({
          action: 'station-validate',
          stationId: pairRes.json.stationId,
          stationToken: pairRes.json.stationToken,
          stationType: 'PRINTER_STATION',
        });
        expect(validateOk.status).toBe(200);
        expect(validateOk.json.valid).toBe(true);
        expect(validateOk.json.session?.access_token).toBeTruthy();

        // Revoke and verify rejection
        const { data: revoked, error: revokeErr } = await adminClient.rpc(
          'revoke_station_credential',
          { p_station_id: pairRes.json.stationId }
        );
        expect(revokeErr).toBeNull();
        expect(revoked).toBe(true);

        const validateRevoked = await invokeGateway({
          action: 'station-validate',
          stationId: pairRes.json.stationId,
          stationToken: pairRes.json.stationToken,
          stationType: 'PRINTER_STATION',
        });
        expect(validateRevoked.json.valid).toBe(false);

        // Revoked station's existing JWT is immediately blocked by RLS
        const { data: postRevokeSettings } = await printerClient
          .from('venue_settings')
          .select('id')
          .limit(1);
        expect(postRevokeSettings ?? []).toHaveLength(0);
      });

      it('enforces TIMECLOCK_KIOSK RLS isolation and PIN-verified timeclock-status/punch via auth-gateway', async () => {
        const adminClient = makeClient(adminToken);
        const { data: pairing, error: pairCodeErr } = await adminClient.rpc(
          'create_station_pairing_code',
          {
            p_station_type: 'TIMECLOCK_KIOSK',
            p_station_name: 'Integration Test Kiosk',
          }
        );
        expect(pairCodeErr).toBeNull();

        const pairRes = await invokeGateway({
          action: 'station-pair',
          pairingCode: pairing.pairing_code,
          stationType: 'TIMECLOCK_KIOSK',
        });
        expect(pairRes.status).toBe(200);
        expect(pairRes.json.session?.access_token).toBeTruthy();

        const kioskClient = makeClient(pairRes.json.session.access_token);

        // TIMECLOCK_KIOSK must NOT read print_jobs, cash_drawer_transactions, or users directly
        const { data: pjRows } = await kioskClient.from('print_jobs').select('id').limit(1);
        expect(pjRows ?? []).toHaveLength(0);
        const { data: drawerRows } = await kioskClient
          .from('cash_drawer_transactions')
          .select('id')
          .limit(1);
        expect(drawerRows ?? []).toHaveLength(0);
        const { data: userRows } = await kioskClient.from('users').select('id').limit(1);
        expect(userRows ?? []).toHaveLength(0);

        // timeclock-status without valid PIN must be rejected
        const badStatus = await invokeGateway({
          action: 'timeclock-status',
          username: testWaiterUsername,
          pin: '0000',
        });
        expect(badStatus.status).toBe(401);

        // timeclock-status with valid PIN succeeds
        const okStatus = await invokeGateway({
          action: 'timeclock-status',
          username: testWaiterUsername,
          pin: testWaiterPin,
        });
        expect(okStatus.status).toBe(200);
        expect(okStatus.json.success).toBe(true);

        // timeclock-punch CLOCK_IN and CLOCK_OUT succeed via auth-gateway
        const punchIn = await invokeGateway({
          action: 'timeclock-punch',
          username: testWaiterUsername,
          pin: testWaiterPin,
          clockAction: 'CLOCK_IN',
        });
        expect(punchIn.status).toBe(200);
        expect(punchIn.json.result?.actionTaken).toBe('CLOCKED_IN');

        const punchOut = await invokeGateway({
          action: 'timeclock-punch',
          username: testWaiterUsername,
          pin: testWaiterPin,
          clockAction: 'CLOCK_OUT',
        });
        expect(punchOut.status).toBe(200);
        expect(punchOut.json.result?.actionTaken).toBe('CLOCKED_OUT');

        // Clean up test station credential
        await adminClient.rpc('revoke_station_credential', {
          p_station_id: pairRes.json.stationId,
        });
      });
    });

    describe('2. set_operating_mode & 6:00 AM auto-revert', () => {
      it('blocks non-admin set_operating_mode without token, allows with single-use token, and reverts via reconcile_operating_mode_6am', async () => {
        const waiterClient = makeClient(waiterToken);
        const adminClient = makeClient(adminToken);

        // Waiter without override token must fail
        const { error: deniedErr } = await waiterClient.rpc('set_operating_mode', {
          p_mode: 'EVENT',
          p_staff_id: waiterUserId,
          p_override_token: null,
        });
        expect(deniedErr).toBeTruthy();

        // Waiter spoofing admin UUID as p_staff_id without token must STILL fail
        const { error: spoofErr } = await waiterClient.rpc('set_operating_mode', {
          p_mode: 'EVENT',
          p_staff_id: adminUserId,
          p_override_token: null,
        });
        expect(spoofErr).toBeTruthy();

        // Non-admin waiter must be blocked from privileged admin RPCs
        const { error: resetErr } = await waiterClient.rpc('admin_reset_user_password', {
          p_target_user_id: adminUserId,
          p_new_password: 'NewPassword123!',
        });
        expect(resetErr).toBeTruthy();
        expect(resetErr?.message || '').toMatch(/admin|42501|authorization/i);

        const { error: zReadErr } = await waiterClient.rpc('close_shift_and_generate_z_reading', {
          p_drawer: 'consolidated',
          p_counted_cash: 0,
        });
        expect(zReadErr).toBeTruthy();
        expect(zReadErr?.message || '').toMatch(/admin|42501|authorization/i);

        // Mint override token for operating_mode_switch
        const overrideRes = await invokeGateway({
          action: 'override-verify',
          pin: '8888',
          managerId: adminUserId,
          staffUserId: waiterUserId,
          targetAction: 'operating_mode_switch',
        });
        expect(overrideRes.status).toBe(200);
        expect(overrideRes.json.overrideToken).toBeTruthy();

        // Single-use token allows switch to EVENT
        const { error: okErr } = await waiterClient.rpc('set_operating_mode', {
          p_mode: 'EVENT',
          p_staff_id: waiterUserId,
          p_override_token: overrideRes.json.overrideToken,
        });
        expect(okErr).toBeNull();

        // Replay with same token must fail
        const { error: replayErr } = await waiterClient.rpc('set_operating_mode', {
          p_mode: 'CAFE',
          p_staff_id: waiterUserId,
          p_override_token: overrideRes.json.overrideToken,
        });
        expect(replayErr).toBeTruthy();

        // Simulate mode_switched_at before 6 AM cutoff and verify waiter can auto-revert via reconcile_operating_mode_6am
        await serviceClient
          .from('venue_settings')
          .update({ mode_switched_at: new Date(Date.now() - 48 * 3600 * 1000).toISOString() })
          .eq('id', '00000000-0000-0000-0000-000000000001');

        const { data: reconciled, error: reconcileErr } = await waiterClient.rpc(
          'reconcile_operating_mode_6am'
        );
        expect(reconcileErr).toBeNull();
        expect(reconciled?.operating_mode).toBe('CAFE');

        // Ensure CAFE restored
        await adminClient.rpc('set_operating_mode', {
          p_mode: 'CAFE',
          p_staff_id: adminUserId,
          p_override_token: null,
        });
      });
    });

    describe('3. cancel_order_item_with_restoral (post-prep override enforcement)', () => {
      it('requires single-use post_prep_void override token for PREPARING items and rejects replay', async () => {
        const waiterClient = makeClient(waiterToken);

        // Seed a test tab + order + PREPARING item via serviceClient
        const { data: productRow } = await serviceClient
          .from('products')
          .select('id, base_price')
          .neq('id', 'd1000001-0000-0000-0000-000000000001')
          .neq('id', 'c0000001-0000-0000-0000-000000000001')
          .eq('station_target', 'bar')
          .limit(1)
          .single();
        expect(testTableId).toBeTruthy();
        expect(productRow?.id).toBeTruthy();

        const { data: tabRow, error: tabErr } = await serviceClient
          .from('tabs')
          .insert({
            table_id: testTableId,
            customer_name: 'Integration Void Test Tab',
            status: 'OPEN',
          })
          .select('id')
          .single();
        expect(tabErr).toBeNull();

        const { data: orderRow, error: orderErr } = await serviceClient
          .from('orders')
          .insert({
            tab_id: tabRow!.id,
            order_number: `INT-${Date.now()}`,
            status: 'OPEN',
          })
          .select('id')
          .single();
        expect(orderErr).toBeNull();

        const { data: insertedItems, error: itemErr } = await serviceClient
          .from('order_items')
          .insert([
            {
              order_id: orderRow!.id,
              product_id: productRow!.id,
              quantity: 1,
              unit_price: productRow!.base_price,
              status: 'PREPARING',
              station_target: 'bar',
            },
            {
              order_id: orderRow!.id,
              product_id: productRow!.id,
              quantity: 1,
              unit_price: productRow!.base_price,
              status: 'PREPARING',
              station_target: 'bar',
            },
            {
              order_id: orderRow!.id,
              product_id: productRow!.id,
              quantity: 1,
              unit_price: productRow!.base_price,
              status: 'PREPARING',
              station_target: 'bar',
            },
          ])
          .select('id');
        expect(itemErr).toBeNull();
        expect(insertedItems).toHaveLength(3);
        const [itemRow, batchItem1, batchItem2] = insertedItems!;

        try {
          // Without override token -> MUST fail
          const { error: missingTokenErr } = await waiterClient.rpc(
            'cancel_order_item_with_restoral',
            {
              p_order_item_id: itemRow.id,
              p_reason: 'Spilled',
              p_staff_id: waiterUserId,
              p_override_token: null,
            }
          );
          expect(missingTokenErr).toBeTruthy();

          // Mint post_prep_void override token for single item void
          const overrideRes = await invokeGateway({
            action: 'override-verify',
            pin: '8888',
            managerId: adminUserId,
            staffUserId: waiterUserId,
            targetAction: 'post_prep_void',
          });
          expect(overrideRes.status).toBe(200);
          const token = overrideRes.json.overrideToken;

          // With token -> succeeds
          const { data: voidRes, error: voidErr } = await waiterClient.rpc(
            'cancel_order_item_with_restoral',
            {
              p_order_item_id: itemRow.id,
              p_reason: 'Spilled',
              p_staff_id: waiterUserId,
              p_override_token: token,
            }
          );
          expect(voidErr).toBeNull();
          expect(voidRes?.success).toBe(true);
          expect(voidRes?.status).toBe('CANCELLED');

          // Replay of single-use token on batch void MUST fail
          const { error: replayBatchErr } = await waiterClient.rpc(
            'cancel_order_items_batch_with_restoral',
            {
              p_order_item_ids: [batchItem1.id, batchItem2.id],
              p_reason: 'Ticket cancelled',
              p_staff_id: waiterUserId,
              p_override_token: token,
            }
          );
          expect(replayBatchErr).toBeTruthy();

          // Fresh token cancels entire multi-item batch atomically
          const batchOverrideRes = await invokeGateway({
            action: 'override-verify',
            pin: '8888',
            managerId: adminUserId,
            staffUserId: waiterUserId,
            targetAction: 'post_prep_void',
          });
          expect(batchOverrideRes.status).toBe(200);
          const { data: batchRes, error: batchErr } = await waiterClient.rpc(
            'cancel_order_items_batch_with_restoral',
            {
              p_order_item_ids: [batchItem1.id, batchItem2.id],
              p_reason: 'Ticket cancelled',
              p_staff_id: waiterUserId,
              p_override_token: batchOverrideRes.json.overrideToken,
            }
          );
          expect(batchErr).toBeNull();
          expect(batchRes?.success).toBe(true);
          expect(batchRes?.cancelled_items_count).toBe(2);
        } finally {
          await serviceClient.from('order_items').delete().eq('order_id', orderRow!.id);
          await serviceClient.from('orders').delete().eq('id', orderRow!.id);
          await serviceClient.from('tabs').delete().eq('id', tabRow!.id);
        }
      });
    });

    describe('4. Public anon surface isolation', () => {
      it('allows get_public_events_calendar for anon while blocking sensitive tables and RPCs', async () => {
        const { error: pubErr } = await anonClient.rpc('get_public_events_calendar');
        expect(pubErr).toBeNull();

        const { data: usersRows } = await anonClient.from('users').select('id').limit(1);
        expect(usersRows ?? []).toHaveLength(0);

        const { data: paymentRows } = await anonClient.from('payments').select('id').limit(1);
        expect(paymentRows ?? []).toHaveLength(0);

        const { error: anonPunchErr } = await anonClient.rpc('punch_staff_timeclock', {
          p_username: 'ella_waiter',
          p_pin: '2222',
        });
        expect(anonPunchErr).toBeTruthy();

        const { error: anonModeErr } = await anonClient.rpc('set_operating_mode', {
          p_mode: 'EVENT',
        });
        expect(anonModeErr).toBeTruthy();
      });
    });
  }
);
