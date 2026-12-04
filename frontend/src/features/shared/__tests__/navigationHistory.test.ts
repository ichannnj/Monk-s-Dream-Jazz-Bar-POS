import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useNavigationHistoryStore } from '../navigation/navigationHistory.store';

describe('useNavigationHistoryStore', () => {
  beforeEach(() => {
    useNavigationHistoryStore.setState({
      authSessionKey: '',
      routeStack: [{ scope: 'auth', mode: 'staff' }],
      overlayStack: [],
      adminView: 'admin',
      adminRoute: 'dashboard',
      floorTab: 'tables',
      kdsTab: 'board',
      loginAuthMode: 'staff',
    });
  });

  it('closes overlays in LIFO order before popping route stack', () => {
    const store = useNavigationHistoryStore.getState();
    store.syncAuthAndMode({ userId: 'u-1', role: 'admin', searchString: '' });
    store.navigateTo({ scope: 'admin', route: 'inventory' });

    const closeOuter = vi.fn();
    const closeInner = vi.fn();
    store.registerOverlay({ id: 'outer', close: closeOuter, label: 'OuterModal' });
    store.registerOverlay({ id: 'inner', close: closeInner, label: 'InnerModal' });

    const r1 = useNavigationHistoryStore.getState().handleSystemBack();
    expect(r1).toEqual({ handled: true, action: 'closed_overlay', label: 'InnerModal' });
    expect(closeInner).toHaveBeenCalledTimes(1);
    expect(closeOuter).not.toHaveBeenCalled();

    useNavigationHistoryStore.getState().unregisterOverlay('inner');

    const r2 = useNavigationHistoryStore.getState().handleSystemBack();
    expect(r2).toEqual({ handled: true, action: 'closed_overlay', label: 'OuterModal' });
    expect(closeOuter).toHaveBeenCalledTimes(1);

    useNavigationHistoryStore.getState().unregisterOverlay('outer');

    const r3 = useNavigationHistoryStore.getState().handleSystemBack();
    expect(r3).toEqual({
      handled: true,
      action: 'popped_route',
      target: { scope: 'admin', route: 'dashboard' },
    });
    expect(useNavigationHistoryStore.getState().adminRoute).toBe('dashboard');
  });

  it('blocks Back when topmost overlay is disabled/busy', () => {
    const store = useNavigationHistoryStore.getState();
    const closePayment = vi.fn();
    store.registerOverlay({
      id: 'payment',
      close: closePayment,
      disabled: true,
      label: 'BillSettlement',
    });

    const res = useNavigationHistoryStore.getState().handleSystemBack();
    expect(res).toEqual({ handled: true, action: 'blocked_busy', label: 'BillSettlement' });
    expect(closePayment).not.toHaveBeenCalled();

    useNavigationHistoryStore.getState().updateOverlay('payment', { disabled: false });
    const res2 = useNavigationHistoryStore.getState().handleSystemBack();
    expect(res2).toEqual({ handled: true, action: 'closed_overlay', label: 'BillSettlement' });
    expect(closePayment).toHaveBeenCalledTimes(1);
  });

  it('steps back from Floor POS to Admin Back-Office on preserved AdminRoute', () => {
    const store = useNavigationHistoryStore.getState();
    store.syncAuthAndMode({ userId: 'u-admin', role: 'admin', searchString: '' });
    store.navigateTo({ scope: 'admin', route: 'inventory' });
    store.navigateTo({ scope: 'floor', tab: 'tables' });
    store.navigateTo({ scope: 'floor', tab: 'foh' });

    expect(useNavigationHistoryStore.getState().adminView).toBe('floor');
    expect(useNavigationHistoryStore.getState().floorTab).toBe('foh');

    useNavigationHistoryStore.getState().handleSystemBack();
    expect(useNavigationHistoryStore.getState().floorTab).toBe('tables');
    expect(useNavigationHistoryStore.getState().adminView).toBe('floor');

    useNavigationHistoryStore.getState().handleSystemBack();
    expect(useNavigationHistoryStore.getState().adminView).toBe('admin');
    expect(useNavigationHistoryStore.getState().adminRoute).toBe('inventory');

    useNavigationHistoryStore.getState().handleSystemBack();
    expect(useNavigationHistoryStore.getState().adminRoute).toBe('dashboard');

    const rootRes = useNavigationHistoryStore.getState().handleSystemBack();
    expect(rootRes).toEqual({ handled: false, action: 'at_root' });
    expect(useNavigationHistoryStore.getState().adminRoute).toBe('dashboard');
  });

  it('wipes authenticated history on logout/lock so Back cannot re-enter', () => {
    const store = useNavigationHistoryStore.getState();
    store.syncAuthAndMode({ userId: 'u-waiter', role: 'waiter', searchString: '' });
    store.navigateTo({ scope: 'floor', tab: 'checks' });
    expect(useNavigationHistoryStore.getState().routeStack).toHaveLength(2);

    // Logout / lock
    store.syncAuthAndMode({ userId: null, role: null, searchString: '' });
    expect(useNavigationHistoryStore.getState().routeStack).toEqual([
      { scope: 'auth', mode: 'staff' },
    ]);

    const res = useNavigationHistoryStore.getState().handleSystemBack();
    expect(res).toEqual({ handled: false, action: 'at_root' });
  });

  it('seeds headless ?mode=events without leaving headless scope', () => {
    const store = useNavigationHistoryStore.getState();
    store.syncAuthAndMode({ userId: null, role: null, searchString: '?mode=events' });
    expect(useNavigationHistoryStore.getState().routeStack).toEqual([
      { scope: 'headless', mode: 'events' },
    ]);
    expect(useNavigationHistoryStore.getState().handleSystemBack()).toEqual({
      handled: false,
      action: 'at_root',
    });
  });
});
