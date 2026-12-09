// @ts-nocheck — Deno Edge Function runtime
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  type AuthGatewayAction,
  type RateLimitRecord,
  buildScopeKeys,
  computeNextRateLimitState,
  evaluateRateLimit,
  isOperationalWorkstationUser,
  isValidPinFormat,
} from './authGatewayCore.ts';

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(body: unknown, status = 200, extraHeaders: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') || '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || '';
  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: 'Server misconfiguration' }, 500);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  let payload: Record<string, any> = {};
  try {
    payload = await req.json();
  } catch {
    return jsonResponse({ error: 'Invalid JSON body' }, 400);
  }

  const urlPath = new URL(req.url).pathname.split('/').filter(Boolean).pop();
  const action = (payload.action || (urlPath !== 'auth-gateway' ? urlPath : '')) as AuthGatewayAction;
  const validActions: AuthGatewayAction[] = [
    'staff-login',
    'admin-login',
    'timeclock-punch',
    'timeclock-status',
    'station-pair',
    'override-verify',
    'unlock-account',
  ];

  if (!validActions.includes(action)) {
    return jsonResponse({ error: 'Unsupported auth-gateway action' }, 400);
  }

  const ipHash = await sha256Hex(getClientIp(req));
  const userAgent = req.headers.get('user-agent') || '';
  const nowMs = Date.now();

  const identifier = String(
    payload.username || payload.identifier || payload.email || payload.managerId || payload.pairingCode || 'unknown'
  );
  const { accountScopeKey, ipScopeKey } = buildScopeKeys(
    action,
    identifier,
    ipHash,
    payload.staffSessionId ? String(payload.staffSessionId) : undefined
  );

  async function writeAuditLog(entry: {
    eventType: string;
    actorUserId?: string | null;
    actorUsername?: string | null;
    targetUserId?: string | null;
    stationId?: string | null;
    success: boolean;
    reason?: string;
    metadata?: Record<string, unknown>;
  }) {
    await adminClient.from('security_audit_logs').insert({
      event_type: entry.eventType,
      actor_user_id: entry.actorUserId ?? null,
      actor_username: entry.actorUsername ?? null,
      target_user_id: entry.targetUserId ?? null,
      station_id: entry.stationId ?? null,
      ip_hash: ipHash,
      user_agent: userAgent,
      success: entry.success,
      reason: entry.reason ?? null,
      metadata: entry.metadata ?? {},
    });
  }

  async function checkRateLimits(): Promise<Response | null> {
    const { data: rows } = await adminClient
      .from('auth_rate_limits')
      .select('scope_key, action, window_started_at, attempt_count, locked_until')
      .in('scope_key', [accountScopeKey, ipScopeKey])
      .eq('action', action);

    for (const row of (rows || []) as RateLimitRecord[]) {
      const evalResult = evaluateRateLimit(row, nowMs);
      if (!evalResult.allowed) {
        await writeAuditLog({
          eventType: `${action}:rate_limited`,
          actorUsername: identifier,
          success: false,
          reason: `Locked until ${evalResult.lockedUntil}`,
          metadata: { scope_key: row.scope_key, retryAfterSeconds: evalResult.retryAfterSeconds },
        });
        return jsonResponse(
          {
            error: 'Too many failed attempts. Please wait before trying again.',
            retryAfterSeconds: evalResult.retryAfterSeconds,
            lockedUntil: evalResult.lockedUntil,
          },
          429,
          { 'Retry-After': String(evalResult.retryAfterSeconds) }
        );
      }
    }
    return null;
  }

  async function recordFailure() {
    const { data: rows } = await adminClient
      .from('auth_rate_limits')
      .select('scope_key, action, window_started_at, attempt_count, locked_until')
      .in('scope_key', [accountScopeKey, ipScopeKey])
      .eq('action', action);

    const existingAcct = (rows || []).find((r: RateLimitRecord) => r.scope_key === accountScopeKey) || null;
    const existingIp = (rows || []).find((r: RateLimitRecord) => r.scope_key === ipScopeKey) || null;

    const nextAcct = computeNextRateLimitState(existingAcct, accountScopeKey, action, nowMs, false);
    const nextIp = computeNextRateLimitState(existingIp, ipScopeKey, action, nowMs, true);

    await adminClient
      .from('auth_rate_limits')
      .upsert([nextAcct, nextIp], { onConflict: 'scope_key,action' });
  }

  async function clearAccountRateLimit() {
    await adminClient
      .from('auth_rate_limits')
      .delete()
      .eq('scope_key', accountScopeKey)
      .eq('action', action);
  }

  async function mintShadowSession(params: {
    posUserId: string | null;
    posRole: string;
    stationScope: string | null;
    email: string;
  }) {
    const shadowPassword = crypto.randomUUID() + crypto.randomUUID();
    let authUserId: string | null = null;

    if (params.posUserId) {
      const { data: userRow } = await adminClient
        .from('users')
        .select('auth_user_id')
        .eq('id', params.posUserId)
        .maybeSingle();
      authUserId = userRow?.auth_user_id || null;
    }

    const appMetadata = {
      pos_user_id: params.posUserId,
      pos_role: params.posRole,
      station_scope: params.stationScope,
    };

    if (authUserId) {
      await adminClient.auth.admin.updateUserById(authUserId, {
        password: shadowPassword,
        app_metadata: appMetadata,
      });
    } else {
      const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
        email: params.email,
        password: shadowPassword,
        email_confirm: true,
        app_metadata: appMetadata,
      });
      if (createErr || !created.user) {
        throw new Error(createErr?.message || 'Failed to provision shadow auth identity');
      }
      authUserId = created.user.id;
      if (params.posUserId) {
        await adminClient.from('users').update({ auth_user_id: authUserId }).eq('id', params.posUserId);
      }
    }

    const anonClient = createClient(supabaseUrl, anonKey || serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: signInData, error: signInErr } = await anonClient.auth.signInWithPassword({
      email: params.email,
      password: shadowPassword,
    });
    if (signInErr || !signInData.session) {
      throw new Error(signInErr?.message || 'Failed to mint Supabase Auth session');
    }
    return signInData.session;
  }

  // Enforce rate limits before processing
  if (action !== 'unlock-account') {
    const rateLimitRes = await checkRateLimits();
    if (rateLimitRes) return rateLimitRes;
  }

  try {
    if (action === 'staff-login') {
      const username = String(payload.username || '').trim();
      const pin = String(payload.pin || '').trim();
      if (!username || !isValidPinFormat(pin)) {
        return jsonResponse({ error: 'Username and 4-digit PIN are required' }, 400);
      }

      const { data, error } = await adminClient.rpc('authenticate_staff_credentials', {
        p_username: username,
        p_pin: pin,
      });

      const user = Array.isArray(data) ? data[0] : data;
      if (error || !user) {
        await recordFailure();
        await writeAuditLog({ eventType: 'staff-login:failed', actorUsername: username, success: false, reason: 'Invalid credentials' });
        return jsonResponse({ error: 'Invalid username or PIN' }, 401);
      }

      const check = isOperationalWorkstationUser(user);
      if (!check.ok) {
        await writeAuditLog({
          eventType: 'staff-login:rejected',
          actorUserId: user.id,
          actorUsername: user.username,
          success: false,
          reason: check.reason,
        });
        return jsonResponse({ error: check.reason }, 403);
      }

      await clearAccountRateLimit();
      const session = await mintShadowSession({
        posUserId: user.id,
        posRole: user.role,
        stationScope: null,
        email: `staff-${user.id}@pos.monksdream.local`,
      });
      await writeAuditLog({ eventType: 'staff-login:success', actorUserId: user.id, actorUsername: user.username, success: true });
      return jsonResponse({ user, session });
    }

    if (action === 'admin-login') {
      const usernameOrEmail = String(payload.username || payload.email || '').trim();
      const password = String(payload.password || '');
      if (!usernameOrEmail || !password) {
        return jsonResponse({ error: 'Username/email and password are required' }, 400);
      }

      const { data, error } = await adminClient.rpc('authenticate_admin_credentials', {
        p_identifier: usernameOrEmail,
        p_password: password,
      });
      const user = Array.isArray(data) ? data[0] : data;
      if (error || !user) {
        await recordFailure();
        await writeAuditLog({ eventType: 'admin-login:failed', actorUsername: usernameOrEmail, success: false, reason: 'Invalid credentials' });
        return jsonResponse({ error: 'Invalid credentials' }, 401);
      }

      await clearAccountRateLimit();
      const session = await mintShadowSession({
        posUserId: user.id,
        posRole: user.role,
        stationScope: 'back_office',
        email: `admin-${user.id}@pos.monksdream.local`,
      });
      await writeAuditLog({ eventType: 'admin-login:success', actorUserId: user.id, actorUsername: user.username, success: true });
      return jsonResponse({ user, session });
    }

    if (action === 'timeclock-punch') {
      const username = String(payload.username || '').trim();
      const pin = String(payload.pin || '').trim();
      if (!username || !isValidPinFormat(pin)) {
        return jsonResponse({ error: 'Username and 4-digit PIN are required' }, 400);
      }
      const { data, error } = await adminClient.rpc('punch_staff_timeclock', {
        p_username: username,
        p_pin: pin,
      });
      if (error || !data) {
        await recordFailure();
        await writeAuditLog({ eventType: 'timeclock-punch:failed', actorUsername: username, success: false, reason: error?.message || 'Invalid PIN' });
        return jsonResponse({ error: error?.message || 'Invalid username or PIN' }, 401);
      }
      await clearAccountRateLimit();
      await writeAuditLog({ eventType: 'timeclock-punch:success', actorUsername: username, success: true });
      return jsonResponse({ result: data });
    }

    if (action === 'timeclock-status') {
      const username = String(payload.username || '').trim();
      const { data: userRow } = await adminClient
        .from('users')
        .select('id, username, display_name, role, is_active')
        .ilike('username', username)
        .maybeSingle();
      if (!userRow) {
        return jsonResponse({ error: 'Staff member not found' }, 404);
      }
      const { data: record } = await adminClient
        .from('attendance_records')
        .select('id, status, clock_in_at, clock_out_at, business_date')
        .eq('user_id', userRow.id)
        .order('clock_in_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      return jsonResponse({ user: userRow, attendance: record || null });
    }

    if (action === 'station-pair') {
      const pairingCode = String(payload.pairingCode || '').trim();
      if (!pairingCode) {
        return jsonResponse({ error: 'Pairing code is required' }, 400);
      }
      const codeHash = await sha256Hex(pairingCode);
      const { data: codeRow } = await adminClient
        .from('station_pairing_codes')
        .select('*')
        .eq('code_hash', codeHash)
        .is('used_at', null)
        .gt('expires_at', new Date().toISOString())
        .maybeSingle();

      if (!codeRow) {
        await recordFailure();
        await writeAuditLog({ eventType: 'station-pair:failed', success: false, reason: 'Invalid or expired pairing code' });
        return jsonResponse({ error: 'Invalid or expired pairing code' }, 401);
      }

      await adminClient.from('station_pairing_codes').update({ used_at: new Date().toISOString() }).eq('id', codeRow.id);
      const session = await mintShadowSession({
        posUserId: null,
        posRole: 'station',
        stationScope: codeRow.station_scope,
        email: `station-${codeRow.station_scope}-${codeRow.id}@pos.monksdream.local`,
      });
      await clearAccountRateLimit();
      await writeAuditLog({
        eventType: 'station-pair:success',
        success: true,
        metadata: { station_scope: codeRow.station_scope },
      });
      return jsonResponse({ stationScope: codeRow.station_scope, session });
    }

    if (action === 'override-verify') {
      const pin = String(payload.pin || '').trim();
      const managerId = payload.managerId ? String(payload.managerId).trim() : null;
      const staffUserId = payload.staffUserId ? String(payload.staffUserId).trim() : null;
      const targetAction = String(payload.targetAction || 'post_prep_void').trim();

      if (!isValidPinFormat(pin)) {
        return jsonResponse({ error: '4-digit Manager Override PIN is required' }, 400);
      }
      if (targetAction !== 'post_prep_void' && targetAction !== 'operating_mode_switch') {
        return jsonResponse({ error: 'Invalid override targetAction' }, 400);
      }

      const { data, error } = await adminClient.rpc('verify_manager_override_pin', {
        p_pin: pin,
        p_manager_id: managerId,
      });
      const result = Array.isArray(data) ? data[0] : data;
      if (error || !result || !result.success) {
        await recordFailure();
        await writeAuditLog({
          eventType: 'override-verify:failed',
          actorUserId: managerId || undefined,
          actorUsername: identifier,
          success: false,
          reason: result?.error || 'Invalid override PIN',
        });
        return jsonResponse({ error: result?.error || 'Invalid Manager Override PIN' }, 401);
      }

      const tokenBytes = new Uint8Array(32);
      crypto.getRandomValues(tokenBytes);
      const rawToken = Array.from(tokenBytes, (b) => b.toString(16).padStart(2, '0')).join('');
      const digestBuf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rawToken));
      const tokenHash = Array.from(new Uint8Array(digestBuf), (b) => b.toString(16).padStart(2, '0')).join('');
      const expiresAt = new Date(Date.now() + 60_000).toISOString();

      const { error: tokenInsertErr } = await adminClient
        .schema('security')
        .from('override_approval_tokens')
        .insert({
          token_hash: tokenHash,
          manager_id: result.managerId,
          staff_user_id: staffUserId,
          action: targetAction,
          expires_at: expiresAt,
        });

      if (tokenInsertErr) {
        return jsonResponse({ error: 'Failed to mint Override Approval Token' }, 500);
      }

      await clearAccountRateLimit();
      await writeAuditLog({
        eventType: 'override-verify:success',
        actorUserId: result.managerId,
        actorUsername: result.managerUsername,
        success: true,
      });
      return jsonResponse({
        success: true,
        verified: true,
        overrideToken: rawToken,
        expiresAt,
        managerId: result.managerId,
        managerName: result.managerName,
        managerUsername: result.managerUsername,
      });
    }

    if (action === 'unlock-account') {
      const authHeader = req.headers.get('authorization') || '';
      const token = authHeader.replace(/^Bearer\s+/i, '').trim();
      if (!token) {
        return jsonResponse({ error: 'Admin authorization required' }, 401);
      }
      const { data: callerData, error: callerErr } = await adminClient.auth.getUser(token);
      const callerRole = callerData?.user?.app_metadata?.pos_role;
      if (callerErr || callerRole !== 'admin') {
        return jsonResponse({ error: 'Forbidden: Admin role required' }, 403);
      }

      const targetUsername = String(payload.targetUsername || '').trim().toLowerCase();
      if (!targetUsername) {
        return jsonResponse({ error: 'targetUsername is required' }, 400);
      }
      await adminClient.from('auth_rate_limits').delete().eq('scope_key', `acct:${targetUsername}`);
      await writeAuditLog({
        eventType: 'unlock-account:success',
        actorUserId: callerData.user.app_metadata?.pos_user_id || null,
        actorUsername: callerData.user.email || 'admin',
        success: true,
        metadata: { targetUsername },
      });
      return jsonResponse({ unlocked: true, targetUsername });
    }
  } catch (err: any) {
    return jsonResponse({ error: err?.message || 'Internal server error' }, 500);
  }

  return jsonResponse({ error: 'Unhandled action' }, 400);
});
