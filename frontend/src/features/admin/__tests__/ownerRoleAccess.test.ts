import { describe, it, expect } from 'vitest';
import {
  isReadOnlyAuditRole,
  isRouteAllowedForRole,
  READ_ONLY_AUDIT_ROUTES,
} from '../domain/admin.types';
import { getStaffRoleLabel } from '@/features/shared/utils/staffHelpers';
import { getRealtimeSubscriptionPlan } from '@/features/shared/utils/realtimeSubscriptionScope';

describe('Owner read-only Back-Office role', () => {
  it('identifies both owner and accountant as read-only audit roles', () => {
    expect(isReadOnlyAuditRole('owner')).toBe(true);
    expect(isReadOnlyAuditRole('OWNER')).toBe(true);
    expect(isReadOnlyAuditRole('accountant')).toBe(true);
    expect(isReadOnlyAuditRole('admin')).toBe(false);
    expect(isReadOnlyAuditRole('waiter')).toBe(false);
  });

  it('grants Owner read-only access strictly to dashboard, sales, and attendance', () => {
    expect(READ_ONLY_AUDIT_ROUTES).toEqual(['dashboard', 'sales', 'attendance']);
    expect(isRouteAllowedForRole('dashboard', 'owner')).toBe(true);
    expect(isRouteAllowedForRole('sales', 'owner')).toBe(true);
    expect(isRouteAllowedForRole('attendance', 'owner')).toBe(true);

    expect(isRouteAllowedForRole('staff', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('settings', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('inventory', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('menu', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('events', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('tables', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('stations', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('chats', 'owner')).toBe(false);
    expect(isRouteAllowedForRole('profile', 'owner')).toBe(false);
  });

  it('formats Owner role label cleanly', () => {
    expect(getStaffRoleLabel('owner')).toBe('Owner');
  });

  it('scopes owner realtime subscriptions to orders and venue settings only', () => {
    expect(
      getRealtimeSubscriptionPlan({
        currentUser: { id: 'usr_own_001', role: 'owner' },
        headlessMode: null,
      })
    ).toEqual({
      subscribeOrders: true,
      subscribeChat: false,
      subscribeVenueSettings: true,
      subscribeEvents: false,
      trackPresence: false,
      loadInitialChat: false,
      loadEvents: false,
    });
  });
});
