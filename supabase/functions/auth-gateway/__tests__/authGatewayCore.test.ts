import { describe, it, expect } from 'vitest';
import {
  buildScopeKeys,
  computeNextRateLimitState,
  evaluateRateLimit,
  isOperationalWorkstationUser,
  isValidPinFormat,
  unwrapAuthRpcResult,
  type RateLimitRecord,
} from '../authGatewayCore';

describe('authGatewayCore', () => {
  it('enforces 60s cooldown at 5 failures and 15m lock at 10 failures for staff-login', () => {
    const now = 1_700_000_000_000;
    let rec: RateLimitRecord | null = null;

    for (let i = 1; i <= 4; i++) {
      rec = computeNextRateLimitState(rec, 'acct:waiter1', 'staff-login', now + i * 1000);
      expect(evaluateRateLimit(rec, now + i * 1000).allowed).toBe(true);
    }

    // 5th failure -> 60s cooldown
    rec = computeNextRateLimitState(rec, 'acct:waiter1', 'staff-login', now + 5000);
    const eval5 = evaluateRateLimit(rec, now + 5000);
    expect(eval5.allowed).toBe(false);
    expect(eval5.retryAfterSeconds).toBe(60);

    // 6th..9th failures
    for (let i = 6; i <= 9; i++) {
      rec = computeNextRateLimitState(rec, 'acct:waiter1', 'staff-login', now + i * 1000);
    }

    // 10th failure -> 15m (900s) lock
    rec = computeNextRateLimitState(rec, 'acct:waiter1', 'staff-login', now + 10_000);
    const eval10 = evaluateRateLimit(rec, now + 10_000);
    expect(eval10.allowed).toBe(false);
    expect(eval10.retryAfterSeconds).toBe(900);
  });

  it('enforces 2m cooldown at 5 failures and 30m lock at 10 failures for admin-login', () => {
    const now = 1_700_000_000_000;
    let rec: RateLimitRecord | null = null;

    for (let i = 1; i <= 5; i++) {
      rec = computeNextRateLimitState(rec, 'acct:admin', 'admin-login', now + i * 1000);
    }
    expect(evaluateRateLimit(rec, now + 5000).retryAfterSeconds).toBe(120);

    for (let i = 6; i <= 10; i++) {
      rec = computeNextRateLimitState(rec, 'acct:admin', 'admin-login', now + i * 1000);
    }
    expect(evaluateRateLimit(rec, now + 10_000).retryAfterSeconds).toBe(1800);
  });

  it('enforces 5m cooldown at 5 failures in 10m per (manager_id, staff_session) for override-verify', () => {
    const now = 1_700_000_000_000;
    const { accountScopeKey } = buildScopeKeys('override-verify', 'mgr1', 'iphash', 'sess-abc');
    expect(accountScopeKey).toBe('override:mgr1:sess-abc');

    let rec: RateLimitRecord | null = null;
    for (let i = 1; i <= 5; i++) {
      rec = computeNextRateLimitState(rec, accountScopeKey, 'override-verify', now + i * 1000);
    }
    const eval5 = evaluateRateLimit(rec, now + 5000);
    expect(eval5.allowed).toBe(false);
    expect(eval5.retryAfterSeconds).toBe(300);
  });

  it('does not lock out unrelated staff on the same venue IP when one staff hits 5 failures', () => {
    const now = 1_700_000_000_000;
    let ipRec: RateLimitRecord | null = null;
    for (let i = 1; i <= 5; i++) {
      ipRec = computeNextRateLimitState(ipRec, 'ip:venue1', 'staff-login', now + i * 1000, true);
    }
    expect(evaluateRateLimit(ipRec, now + 5000).allowed).toBe(true);
  });

  it('rejects support personnel (is_workflow_staff = false) and back-office roles from workstation login', () => {
    expect(isOperationalWorkstationUser({ role: 'waiter', is_workflow_staff: false, is_active: true }).ok).toBe(false);
    expect(isOperationalWorkstationUser({ role: 'admin', is_workflow_staff: true, is_active: true }).ok).toBe(false);
    expect(isOperationalWorkstationUser({ role: 'accountant', is_workflow_staff: true, is_active: true }).ok).toBe(false);
    expect(isOperationalWorkstationUser({ role: 'owner', is_workflow_staff: true, is_active: true }).ok).toBe(false);
    expect(isOperationalWorkstationUser({ role: 'waiter', is_workflow_staff: true, is_active: false }).ok).toBe(false);
    expect(isOperationalWorkstationUser({ role: 'waiter', is_workflow_staff: true, is_active: true }).ok).toBe(true);
  });

  it('validates 4-digit PIN format', () => {
    expect(isValidPinFormat('2222')).toBe(true);
    expect(isValidPinFormat('123')).toBe(false);
    expect(isValidPinFormat('abcd')).toBe(false);
  });

  it('unwraps JSONB { success, user, error } envelopes and rejects failures', () => {
    expect(
      unwrapAuthRpcResult({ success: false, error: 'Invalid Back-Office credentials. Access denied.' })
    ).toEqual({
      ok: false,
      error: 'Invalid Back-Office credentials. Access denied.',
    });

    expect(
      unwrapAuthRpcResult({
        success: true,
        user: { id: 'u1', username: 'stacy', role: 'admin' },
      })
    ).toEqual({
      ok: true,
      user: { id: 'u1', username: 'stacy', role: 'admin' },
    });

    expect(unwrapAuthRpcResult({ success: true })).toEqual({
      ok: false,
      error: 'Authentication response missing user record',
    });

    expect(unwrapAuthRpcResult({ id: 'u2', role: 'waiter' })).toEqual({
      ok: true,
      user: { id: 'u2', role: 'waiter' },
    });
  });

  it('supports camelCase isWorkflowStaff and isActive from RPC user envelopes', () => {
    expect(
      isOperationalWorkstationUser({ role: 'waiter', isWorkflowStaff: false, isActive: true }).ok
    ).toBe(false);
    expect(
      isOperationalWorkstationUser({ role: 'waiter', isWorkflowStaff: true, isActive: false }).ok
    ).toBe(false);
    expect(
      isOperationalWorkstationUser({ role: 'waiter', isWorkflowStaff: true }).ok
    ).toBe(true);
  });
});
