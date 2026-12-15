import { create } from 'zustand';
import type { AdminRoute } from '../../admin/domain/admin.types';
export type NavTabId =
  'tables' | 'foh' | 'board' | 'chat' | 'checks' | 'drawer' | 'printer' | 'alerts' | 'settings';

export type AuthMode = 'staff' | 'admin' | 'timeclock';
export type HeadlessMode = 'printer' | 'events' | 'timeclock' | 'grocery';

export type RouteHistoryEntry =
  | { scope: 'auth'; mode: AuthMode }
  | { scope: 'admin'; route: AdminRoute }
  | { scope: 'floor'; tab: NavTabId }
  | { scope: 'kds'; tab: NavTabId }
  | { scope: 'headless'; mode: HeadlessMode };

export interface OverlayEntry {
  id: string;
  close: () => void;
  disabled?: boolean;
  label?: string;
}

export type BackHandleResult =
  | { handled: true; action: 'closed_overlay'; label?: string }
  | { handled: true; action: 'blocked_busy'; label?: string }
  | { handled: true; action: 'popped_route'; target: RouteHistoryEntry }
  | { handled: false; action: 'at_root' };

interface NavigationHistoryState {
  authSessionKey: string;
  routeStack: RouteHistoryEntry[];
  overlayStack: OverlayEntry[];
  adminView: 'admin' | 'floor';
  adminRoute: AdminRoute;
  floorTab: NavTabId;
  kdsTab: NavTabId;
  loginAuthMode: AuthMode;
  syncAuthAndMode: (params: {
    userId?: string | null;
    role?: string | null;
    searchString?: string;
  }) => void;
  navigateTo: (entry: RouteHistoryEntry) => void;
  registerOverlay: (entry: OverlayEntry) => void;
  unregisterOverlay: (id: string) => void;
  updateOverlay: (id: string, patch: Partial<Pick<OverlayEntry, 'disabled' | 'label'>>) => void;
  handleSystemBack: () => BackHandleResult;
}

const MAX_ROUTE_STACK_SIZE = 50;

function parseHeadlessMode(searchString?: string): HeadlessMode | null {
  if (!searchString) return null;
  if (searchString.includes('mode=printer')) return 'printer';
  if (searchString.includes('mode=events')) return 'events';
  if (searchString.includes('mode=timeclock')) return 'timeclock';
  if (searchString.includes('mode=grocery')) return 'grocery';
  return null;
}

function getInitialEntryForUser(
  role?: string | null,
  headlessMode?: HeadlessMode | null
): RouteHistoryEntry {
  if (headlessMode) {
    return { scope: 'headless', mode: headlessMode };
  }
  if (!role) {
    return { scope: 'auth', mode: 'staff' };
  }
  const normalizedRole = role.toLowerCase();
  if (
    normalizedRole === 'admin' ||
    normalizedRole === 'manager' ||
    normalizedRole === 'administrator' ||
    normalizedRole === 'accountant' ||
    normalizedRole === 'owner'
  ) {
    return { scope: 'admin', route: 'dashboard' };
  }
  if (
    normalizedRole === 'station_bar' ||
    normalizedRole === 'barista' ||
    normalizedRole === 'bartender' ||
    normalizedRole === 'station_cafe' ||
    normalizedRole === 'station_food' ||
    normalizedRole === 'kitchen'
  ) {
    return { scope: 'kds', tab: 'board' };
  }
  return { scope: 'floor', tab: 'tables' };
}

function isSameEntry(a: RouteHistoryEntry | undefined, b: RouteHistoryEntry): boolean {
  if (!a || a.scope !== b.scope) return false;
  switch (a.scope) {
    case 'auth':
      return b.scope === 'auth' && a.mode === b.mode;
    case 'admin':
      return b.scope === 'admin' && a.route === b.route;
    case 'floor':
      return b.scope === 'floor' && a.tab === b.tab;
    case 'kds':
      return b.scope === 'kds' && a.tab === b.tab;
    case 'headless':
      return b.scope === 'headless' && a.mode === b.mode;
  }
}

function derivePointersFromEntry(
  entry: RouteHistoryEntry,
  current: Pick<
    NavigationHistoryState,
    'adminView' | 'adminRoute' | 'floorTab' | 'kdsTab' | 'loginAuthMode'
  >
) {
  switch (entry.scope) {
    case 'auth':
      return { ...current, loginAuthMode: entry.mode };
    case 'admin':
      return { ...current, adminView: 'admin' as const, adminRoute: entry.route };
    case 'floor':
      return { ...current, adminView: 'floor' as const, floorTab: entry.tab };
    case 'kds':
      return { ...current, kdsTab: entry.tab };
    case 'headless':
      return current;
  }
}

export const useNavigationHistoryStore = create<NavigationHistoryState>((set, get) => ({
  authSessionKey: '',
  routeStack: [{ scope: 'auth', mode: 'staff' }],
  overlayStack: [],
  adminView: 'admin',
  adminRoute: 'dashboard',
  floorTab: 'tables',
  kdsTab: 'board',
  loginAuthMode: 'staff',

  syncAuthAndMode: ({ userId, role, searchString }) => {
    const headlessMode = parseHeadlessMode(searchString);
    const nextKey = headlessMode
      ? `headless:${headlessMode}`
      : userId
        ? `user:${userId}:${(role || '').toLowerCase()}`
        : 'auth:logged_out';

    if (get().authSessionKey === nextKey) return;

    const initialEntry = getInitialEntryForUser(userId ? role : null, headlessMode);
    set({
      authSessionKey: nextKey,
      routeStack: [initialEntry],
      overlayStack: [],
      adminView: 'admin',
      adminRoute: 'dashboard',
      floorTab: 'tables',
      kdsTab: 'board',
      loginAuthMode: 'staff',
    });
  },

  navigateTo: (entry) => {
    const state = get();
    const top = state.routeStack[state.routeStack.length - 1];
    if (isSameEntry(top, entry)) return;

    const nextStack = [...state.routeStack, entry].slice(-MAX_ROUTE_STACK_SIZE);
    const pointers = derivePointersFromEntry(entry, state);
    set({
      ...pointers,
      routeStack: nextStack,
    });
  },

  registerOverlay: (entry) => {
    set((state) => {
      const existingIndex = state.overlayStack.findIndex((o) => o.id === entry.id);
      if (existingIndex >= 0) {
        const updated = [...state.overlayStack];
        updated[existingIndex] = entry;
        return { overlayStack: updated };
      }
      return { overlayStack: [...state.overlayStack, entry] };
    });
  },

  unregisterOverlay: (id) => {
    set((state) => {
      if (!state.overlayStack.some((o) => o.id === id)) return state;
      return { overlayStack: state.overlayStack.filter((o) => o.id !== id) };
    });
  },

  updateOverlay: (id, patch) => {
    set((state) => {
      const idx = state.overlayStack.findIndex((o) => o.id === id);
      if (idx < 0) return state;
      const updated = [...state.overlayStack];
      updated[idx] = { ...updated[idx], ...patch };
      return { overlayStack: updated };
    });
  },

  handleSystemBack: () => {
    const state = get();

    // 1. Always close topmost overlay first (LIFO)
    if (state.overlayStack.length > 0) {
      const topOverlay = state.overlayStack[state.overlayStack.length - 1];
      if (topOverlay.disabled) {
        return { handled: true, action: 'blocked_busy', label: topOverlay.label };
      }
      topOverlay.close();
      return { handled: true, action: 'closed_overlay', label: topOverlay.label };
    }

    // 2. Step back through visited routes/tabs
    if (state.routeStack.length > 1) {
      const nextStack = state.routeStack.slice(0, -1);
      const target = nextStack[nextStack.length - 1];
      const pointers = derivePointersFromEntry(target, state);
      set({
        ...pointers,
        routeStack: nextStack,
      });
      return { handled: true, action: 'popped_route', target };
    }

    // 3. At root screen: stay put (never exit APK or leave website)
    return { handled: false, action: 'at_root' };
  },
}));
