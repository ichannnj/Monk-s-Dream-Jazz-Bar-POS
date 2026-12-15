/**
 * Pure TypeScript core for the Supabase Edge `auth-gateway` function.
 * Separated from Deno runtime imports so it can be unit-tested in Vitest.
 */

export type AuthGatewayAction =
  | 'staff-login'
  | 'admin-login'
  | 'timeclock-punch'
  | 'timeclock-status'
  | 'station-pair'
  | 'station-validate'
  | 'override-verify'
  | 'unlock-account';

export interface RateLimitPolicy {
  windowSeconds: number;
  softThreshold: number;
  softCooldownSeconds: number;
  hardThreshold: number;
  hardLockSeconds: number;
  ipHardThreshold: number;
}

export const RATE_LIMIT_POLICIES: Record<AuthGatewayAction, RateLimitPolicy> = {
  'staff-login': {
    windowSeconds: 900,
    softThreshold: 5,
    softCooldownSeconds: 60,
    hardThreshold: 10,
    hardLockSeconds: 900, // 15m
    ipHardThreshold: 25,
  },
  'timeclock-punch': {
    windowSeconds: 900,
    softThreshold: 5,
    softCooldownSeconds: 60,
    hardThreshold: 10,
    hardLockSeconds: 900,
    ipHardThreshold: 25,
  },
  'timeclock-status': {
    windowSeconds: 900,
    softThreshold: 5,
    softCooldownSeconds: 60,
    hardThreshold: 10,
    hardLockSeconds: 900,
    ipHardThreshold: 25,
  },
  'admin-login': {
    windowSeconds: 1800,
    softThreshold: 5,
    softCooldownSeconds: 120, // 2m
    hardThreshold: 10,
    hardLockSeconds: 1800, // 30m
    ipHardThreshold: 25,
  },
  'override-verify': {
    windowSeconds: 600, // 10m
    softThreshold: 5,
    softCooldownSeconds: 300, // 5m
    hardThreshold: 5,
    hardLockSeconds: 300,
    ipHardThreshold: 20,
  },
  'station-pair': {
    windowSeconds: 900,
    softThreshold: 5,
    softCooldownSeconds: 120,
    hardThreshold: 10,
    hardLockSeconds: 1800,
    ipHardThreshold: 25,
  },
  'station-validate': {
    windowSeconds: 900,
    softThreshold: 10,
    softCooldownSeconds: 60,
    hardThreshold: 20,
    hardLockSeconds: 900,
    ipHardThreshold: 50,
  },
  'unlock-account': {
    windowSeconds: 600,
    softThreshold: 10,
    softCooldownSeconds: 60,
    hardThreshold: 20,
    hardLockSeconds: 600,
    ipHardThreshold: 30,
  },
};

export interface RateLimitRecord {
  scope_key: string;
  action: string;
  window_started_at: string;
  attempt_count: number;
  locked_until: string | null;
}

export interface RateLimitEvaluation {
  allowed: boolean;
  retryAfterSeconds: number;
  lockedUntil: string | null;
}

export function evaluateRateLimit(
  record: RateLimitRecord | null,
  nowMs: number
): RateLimitEvaluation {
  if (!record || !record.locked_until) {
    return { allowed: true, retryAfterSeconds: 0, lockedUntil: null };
  }
  const lockedMs = Date.parse(record.locked_until);
  if (Number.isNaN(lockedMs) || lockedMs <= nowMs) {
    return { allowed: true, retryAfterSeconds: 0, lockedUntil: null };
  }
  return {
    allowed: false,
    retryAfterSeconds: Math.max(1, Math.ceil((lockedMs - nowMs) / 1000)),
    lockedUntil: record.locked_until,
  };
}

export function computeNextRateLimitState(
  existing: RateLimitRecord | null,
  scopeKey: string,
  action: AuthGatewayAction,
  nowMs: number,
  isIpScope = false
): RateLimitRecord {
  const policy = RATE_LIMIT_POLICIES[action];
  const windowMs = policy.windowSeconds * 1000;

  let attemptCount = 1;
  let windowStartedAt = new Date(nowMs).toISOString();

  if (existing) {
    const prevWindowMs = Date.parse(existing.window_started_at);
    if (!Number.isNaN(prevWindowMs) && nowMs - prevWindowMs < windowMs) {
      attemptCount = existing.attempt_count + 1;
      windowStartedAt = existing.window_started_at;
    }
  }

  let lockedUntil: string | null = null;
  if (isIpScope) {
    if (attemptCount >= policy.ipHardThreshold) {
      lockedUntil = new Date(nowMs + policy.hardLockSeconds * 1000).toISOString();
    }
  } else {
    if (attemptCount >= policy.hardThreshold) {
      lockedUntil = new Date(nowMs + policy.hardLockSeconds * 1000).toISOString();
    } else if (attemptCount >= policy.softThreshold) {
      lockedUntil = new Date(nowMs + policy.softCooldownSeconds * 1000).toISOString();
    }
  }

  return {
    scope_key: scopeKey,
    action,
    window_started_at: windowStartedAt,
    attempt_count: attemptCount,
    locked_until: lockedUntil,
  };
}

export function buildScopeKeys(
  action: AuthGatewayAction,
  identifier: string,
  ipHash: string,
  staffSessionId?: string
): { accountScopeKey: string; ipScopeKey: string } {
  const normalizedId = identifier.trim().toLowerCase() || 'unknown';
  if (action === 'override-verify') {
    const sessionPart = (staffSessionId || 'anon').trim().toLowerCase();
    return {
      accountScopeKey: `override:${normalizedId}:${sessionPart}`,
      ipScopeKey: `ip:${ipHash}`,
    };
  }
  return {
    accountScopeKey: `acct:${normalizedId}`,
    ipScopeKey: `ip:${ipHash}`,
  };
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4}$/.test(pin.trim());
}

export interface RpcEnvelopeUser {
  id?: string;
  username?: string;
  role?: string | null;
  is_workflow_staff?: boolean | null;
  isWorkflowStaff?: boolean | null;
  is_active?: boolean | null;
  isActive?: boolean | null;
  [key: string]: unknown;
}

export function unwrapAuthRpcResult(data: unknown): {
  ok: boolean;
  user?: RpcEnvelopeUser;
  error?: string;
} {
  const row = Array.isArray(data) ? data[0] : data;
  if (!row || typeof row !== 'object') {
    return { ok: false, error: 'Invalid credentials' };
  }
  const obj = row as Record<string, unknown>;
  if ('success' in obj) {
    if (obj.success !== true) {
      return { ok: false, error: typeof obj.error === 'string' ? obj.error : 'Invalid credentials' };
    }
    const inner = obj.user;
    if (!inner || typeof inner !== 'object') {
      return { ok: false, error: 'Authentication response missing user record' };
    }
    return { ok: true, user: inner as RpcEnvelopeUser };
  }
  if (!obj.id) {
    return { ok: false, error: 'Invalid credentials' };
  }
  return { ok: true, user: obj as RpcEnvelopeUser };
}

export function isOperationalWorkstationUser(user: {
  role?: string | null;
  is_workflow_staff?: boolean | null;
  isWorkflowStaff?: boolean | null;
  is_active?: boolean | null;
  isActive?: boolean | null;
}): { ok: boolean; reason?: string } {
  const isActive = user.is_active ?? user.isActive;
  const isWorkflowStaff = user.is_workflow_staff ?? user.isWorkflowStaff;
  if (isActive === false) {
    return { ok: false, reason: 'Account is inactive' };
  }
  if (isWorkflowStaff === false) {
    return { ok: false, reason: 'Support personnel cannot log into POS workstations' };
  }
  if (user.role === 'admin' || user.role === 'accountant' || user.role === 'owner') {
    return { ok: false, reason: 'Back-office accounts must use Admin Portal login' };
  }
  return { ok: true };
}
