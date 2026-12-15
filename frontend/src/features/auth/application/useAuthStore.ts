import { create } from 'zustand';
import { supabase } from '../../shared/infrastructure/supabase';
import { toast } from '../../shared/toast/useToastStore';

export interface User {
  id: string;
  username: string;
  displayName: string;
  role:
    | 'admin'
    | 'accountant'
    | 'owner'
    | 'waiter'
    | 'cashier'
    | 'barista'
    | 'kitchen'
    | 'bartender'
    | 'station_bar'
    | 'station_cafe'
    | 'station_food'
    | 'printer_station';
  isActive?: boolean;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  baseDailyRate?: number;
  jobTitle?: string;
  lastLoginAt?: string;
  lastActivityAt?: string;
  passwordUpdatedAt?: string;
  pinUpdatedAt?: string;
  mustRotateCredentials?: boolean;
  must_rotate_credentials?: boolean;
}

interface AuthState {
  currentUser: User | null;
  isRestoringSession: boolean;
  sessionExpired: boolean;
  serverUrl: string;
  isOnline: boolean;
  isTrainingMode: boolean;
  setUser: (user: User | null) => void;
  setSessionExpired: (expired: boolean) => void;
  restoreSession: () => Promise<void>;
  updateCurrentUser: (patch: Partial<User>) => void;
  setServerUrl: (url: string) => void;
  setIsOnline: (online: boolean) => void;
  setIsTrainingMode: (val: boolean) => void;
  lockTerminal: () => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  currentUser: null,
  isRestoringSession: false,
  sessionExpired: false,
  serverUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  isOnline: true,
  isTrainingMode: false,
  setUser: (user) => set({ currentUser: user, sessionExpired: false }),
  setSessionExpired: (sessionExpired) => set({ sessionExpired }),
  restoreSession: async () => {
    set({ isRestoringSession: true });
    try {
      const { data } = await supabase.auth.getSession();
      const session = data?.session;
      if (!session?.user) {
        set({ isRestoringSession: false });
        return;
      }

      const authUserId = session.user.id;
      const meta = (session.user.user_metadata || {}) as Record<string, any>;
      const { data: userRow } = await (supabase
        .from('users')
        .select(
          'id, username, display_name, role, is_active, email, phone, avatar_url, base_daily_rate, job_title, last_login_at, last_activity_at, password_updated_at, pin_updated_at, must_rotate_credentials'
        )
        .eq('auth_user_id', authUserId)
        .maybeSingle() as any);

      if (userRow && userRow.is_active !== false) {
        set({
          currentUser: {
            id: userRow.id,
            username: userRow.username,
            displayName: userRow.display_name,
            role: userRow.role,
            isActive: userRow.is_active,
            email: userRow.email ?? undefined,
            phone: userRow.phone ?? undefined,
            avatarUrl: userRow.avatar_url ?? undefined,
            baseDailyRate: userRow.base_daily_rate ?? undefined,
            jobTitle: userRow.job_title ?? undefined,
            lastLoginAt: userRow.last_login_at ?? undefined,
            lastActivityAt: userRow.last_activity_at ?? undefined,
            passwordUpdatedAt: userRow.password_updated_at ?? undefined,
            pinUpdatedAt: userRow.pin_updated_at ?? undefined,
            mustRotateCredentials: Boolean(userRow.must_rotate_credentials),
          },
          sessionExpired: false,
        });
      } else if (meta.user_id && meta.role) {
        set({
          currentUser: {
            id: String(meta.user_id),
            username: String(meta.username || ''),
            displayName: String(meta.display_name || meta.username || 'Staff'),
            role: meta.role,
          },
          sessionExpired: false,
        });
      }
    } catch (err) {
      console.warn('Failed to restore Supabase auth session:', err);
    } finally {
      set({ isRestoringSession: false });
    }
  },
  updateCurrentUser: (patch) =>
    set((state) => ({
      currentUser: state.currentUser ? { ...state.currentUser, ...patch } : null,
    })),
  setServerUrl: (serverUrl) => set({ serverUrl }),
  setIsOnline: (isOnline) => set({ isOnline }),
  setIsTrainingMode: (isTrainingMode) => set({ isTrainingMode }),
  lockTerminal: () => {
    // End active workstation session locally without mutating attendance
    set({ currentUser: null, sessionExpired: false });
    void supabase.auth.signOut().catch(() => {});
    toast.info('Terminal locked / signed out.', {
      title: 'Session Ended',
    });
  },
  logout: () => {
    // End active workstation session locally without mutating attendance
    set({ currentUser: null, sessionExpired: false });
    void supabase.auth.signOut().catch(() => {});
  },
}));
