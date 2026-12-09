/**
 * Auth & Staff Credentials API
 * Monk's Dream Jazz Bar POS (Supabase BaaS)
 */
import { supabase } from '../../shared/infrastructure/supabase';

export interface AuthStaffUser {
  id: string;
  username: string;
  displayName: string;
  role: string;
  jobTitle?: string;
  email?: string;
  phone?: string;
  avatarUrl?: string;
  baseDailyRate?: number;
  lastLoginAt?: string;
  passwordUpdatedAt?: string;
  pinUpdatedAt?: string;
  mustRotateCredentials?: boolean;
  must_rotate_credentials?: boolean;
}

export interface AuthResponse {
  success: boolean;
  user?: AuthStaffUser;
  error?: string;
}

class AuthGatewayHttpError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthGatewayHttpError';
  }
}

async function extractEdgeFunctionError(error: any, fallbackMessage: string): Promise<Error> {
  if (!error) return new Error(fallbackMessage);

  const isHttpError =
    error.name === 'FunctionsHttpError' ||
    (error.context && typeof error.context.json === 'function');

  if (isHttpError) {
    try {
      const body = await error.context.json();
      if (body && typeof body.error === 'string' && body.error.trim()) {
        if (typeof body.retryAfterSeconds === 'number' && body.retryAfterSeconds > 0) {
          const mins = Math.ceil(body.retryAfterSeconds / 60);
          const waitText = body.retryAfterSeconds >= 60 ? `${mins}m` : `${body.retryAfterSeconds}s`;
          return new AuthGatewayHttpError(`${body.error} (Try again in ${waitText}.)`);
        }
        return new AuthGatewayHttpError(body.error);
      }
    } catch {
      // Response body was not JSON; still an HTTP response from the gateway, not offline.
    }
    return new AuthGatewayHttpError(fallbackMessage);
  }

  return error instanceof Error ? error : new Error(error.message || fallbackMessage);
}

export class AuthApi {
  /**
   * Authenticate staff member with strict Username and 4-digit PIN pairing.
   * Calls PostgreSQL stored procedure `authenticate_staff_credentials`.
   */
  async loginWithCredentials(username: string, pin: string): Promise<AuthResponse> {
    const cleanUsername = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    if (!cleanUsername) {
      throw new Error('Staff ID / Username is required.');
    }
    if (!cleanPin || cleanPin.length !== 4) {
      throw new Error('4-digit PIN is required.');
    }

    try {
      const { data, error } = await supabase.functions.invoke('auth-gateway', {
        body: {
          action: 'staff-login',
          username: cleanUsername,
          pin: cleanPin,
        },
      });

      if (error) {
        throw await extractEdgeFunctionError(error, 'Invalid Staff ID or PIN. Access denied.');
      }

      if (data?.error) {
        throw new AuthGatewayHttpError(data.error);
      }

      if (data?.session?.access_token && data?.session?.refresh_token) {
        await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
      }

      if (data?.user) {
        return { success: true, user: data.user };
      }
    } catch (err: any) {
      if (
        err instanceof AuthGatewayHttpError ||
        (err.message &&
          (err.message.includes('Invalid') ||
            err.message.includes('required') ||
            err.message.includes('denied') ||
            err.message.includes('inactive') ||
            err.message.includes('locked') ||
            err.message.includes('Too many')))
      ) {
        throw err;
      }
      console.warn('Supabase offline or unreachable during staff login:', err);
    }

    throw new Error('Authentication failed. Please check network connection and credentials.');
  }

  /**
   * Legacy PIN-only RPC (delegates to loginWithCredentials with empty username).
   */
  async loginWithPin(pin: string): Promise<AuthResponse> {
    return this.loginWithCredentials('', pin);
  }

  /**
   * Authenticate Administrator with Username/Email and secure Password.
   * Calls PostgreSQL stored procedure `authenticate_admin_credentials`.
   */
  async loginAdminWithPassword(identifier: string, password: string): Promise<AuthResponse> {
    const cleanIdent = identifier.trim().toLowerCase();
    const cleanPass = password;

    if (!cleanIdent) {
      throw new Error('Admin Username or Email is required.');
    }
    if (!cleanPass) {
      throw new Error('Admin Password is required.');
    }

    try {
      const { data, error } = await supabase.functions.invoke('auth-gateway', {
        body: {
          action: 'admin-login',
          identifier: cleanIdent,
          password: cleanPass,
        },
      });

      if (error) {
        throw await extractEdgeFunctionError(error, 'Invalid Admin credentials. Access denied.');
      }

      if (data?.error) {
        throw new AuthGatewayHttpError(data.error);
      }

      if (data?.session?.access_token && data?.session?.refresh_token) {
        await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        });
      }

      if (data?.user) {
        return { success: true, user: data.user };
      }
    } catch (err: any) {
      if (
        err instanceof AuthGatewayHttpError ||
        (err.message &&
          (err.message.includes('Invalid') ||
            err.message.includes('required') ||
            err.message.includes('denied') ||
            err.message.includes('inactive') ||
            err.message.includes('configured') ||
            err.message.includes('locked') ||
            err.message.includes('Too many')))
      ) {
        throw err;
      }
      console.warn('Supabase offline or unreachable during admin login:', err);
    }

    throw new Error(
      'Admin authentication failed. Please verify credentials and network connection.'
    );
  }

  /**
   * List active Admin accounts for explicit Manager Override attribution.
   */
  async listActiveAdmins(): Promise<Array<{ id: string; displayName: string; username: string }>> {
    const { data, error } = await supabase
      .from('users')
      .select('id, display_name, username')
      .eq('role', 'admin')
      .eq('is_active', true)
      .order('display_name', { ascending: true });

    if (error || !data) {
      return [];
    }

    return data.map((row: any) => ({
      id: row.id,
      displayName: row.display_name || row.username || 'Admin',
      username: row.username || '',
    }));
  }

  /**
   * Verify quick Floor POS Manager Override PIN (4-digit numeric code).
   * Mints a 60s single-use Override Approval Token via `auth-gateway`.
   */
  async verifyManagerPin(
    pin: string,
    options?: {
      managerId?: string;
      staffUserId?: string;
      targetAction?: 'post_prep_void' | 'operating_mode_switch';
    }
  ): Promise<{
    success: boolean;
    managerId?: string;
    managerName?: string;
    overrideToken?: string;
    expiresAt?: string;
    error?: string;
  }> {
    const cleanPin = pin.trim();
    if (!cleanPin || cleanPin.length !== 4) {
      return { success: false, error: '4-digit Manager PIN is required.' };
    }

    try {
      const { data, error } = await supabase.functions.invoke('auth-gateway', {
        body: {
          action: 'override-verify',
          pin: cleanPin,
          managerId: options?.managerId,
          staffUserId: options?.staffUserId,
          targetAction: options?.targetAction || 'post_prep_void',
        },
      });

      if (!error && data && ((data as any).success || (data as any).verified)) {
        return {
          success: true,
          managerId: (data as any).managerId,
          managerName: (data as any).managerName,
          overrideToken: (data as any).overrideToken,
          expiresAt: (data as any).expiresAt,
        };
      }

      if (data && ((data as any).error || !(data as any).success)) {
        return { success: false, error: (data as any).error || 'Invalid Manager PIN.' };
      }

      if (error) {
        const parsed = await extractEdgeFunctionError(error, 'Invalid Manager PIN.');
        return { success: false, error: parsed.message };
      }
    } catch (err: any) {
      return { success: false, error: err?.message || 'Unable to verify Manager PIN.' };
    }

    return { success: false, error: 'Invalid Manager PIN. Authorization denied.' };
  }

  /**
   * Unlock a throttled or locked staff/admin account via auth-gateway.
   */
  async unlockAccount(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { data, error } = await supabase.functions.invoke('auth-gateway', {
        body: {
          action: 'unlock-account',
          userId,
        },
      });
      if (error) {
        const parsed = await extractEdgeFunctionError(error, 'Failed to unlock account.');
        return { success: false, error: parsed.message };
      }
      if (data?.error) {
        return { success: false, error: data.error };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'Failed to unlock account.' };
    }
  }

  /**
   * Update Administrator Profile (Display Name, Username, Job Title, Email, Phone)
   */
  async updateAdminProfile(payload: {
    userId: string;
    displayName: string;
    username: string;
    jobTitle?: string;
    email?: string;
    phone?: string;
  }): Promise<AuthResponse> {
    const { data, error } = await (supabase.rpc as any)('update_admin_profile', {
      p_user_id: payload.userId,
      p_display_name: payload.displayName.trim(),
      p_username: payload.username.trim().toLowerCase(),
      p_job_title: payload.jobTitle?.trim() || null,
      p_email: payload.email?.trim() || null,
      p_phone: payload.phone?.trim() || null,
    });

    if (error) throw new Error(error.message);
    if (!data || !(data as any).success) {
      throw new Error((data as any)?.error || 'Failed to update admin profile.');
    }

    return { success: true, user: (data as any).user };
  }

  /**
   * Change Administrator Password (requires current password verification)
   */
  async changeAdminPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; passwordUpdatedAt?: string }> {
    const { data, error } = await (supabase.rpc as any)('change_admin_password', {
      p_user_id: userId,
      p_current_password: currentPassword,
      p_new_password: newPassword,
    });

    if (error) throw new Error(error.message);
    if (!data || !(data as any).success) {
      throw new Error((data as any)?.error || 'Failed to update admin password.');
    }

    return { success: true, passwordUpdatedAt: (data as any).passwordUpdatedAt };
  }

  /**
   * Change Administrator Floor Override PIN (requires current password verification)
   */
  async changeAdminOverridePin(
    userId: string,
    currentPassword: string,
    newPin: string
  ): Promise<{ success: boolean; pinUpdatedAt?: string }> {
    const { data, error } = await (supabase.rpc as any)('change_admin_override_pin', {
      p_user_id: userId,
      p_current_password: currentPassword,
      p_new_pin: newPin.trim(),
    });

    if (error) throw new Error(error.message);
    if (!data || !(data as any).success) {
      throw new Error((data as any)?.error || 'Failed to update manager override PIN.');
    }

    return { success: true, pinUpdatedAt: (data as any).pinUpdatedAt };
  }

  async verifyTimeclockStaffStatus(
    username: string,
    pin: string
  ): Promise<{
    success: boolean;
    businessDate: string;
    recommendedAction: 'CLOCK_IN' | 'CLOCK_OUT';
    user: AuthStaffUser & { isWorkflowStaff?: boolean };
    currentShift: {
      id: string;
      shiftStatus: string;
      firstClockInAt: string | null;
      clockInAt: string | null;
      clockOutAt: string | null;
      hoursWorked: number;
    } | null;
    unclosedPriorShift: {
      date: string;
      clockInAt: string | null;
    } | null;
  }> {
    const cleanUsername = username.trim().toLowerCase();
    const cleanPin = pin.trim();
    if (!cleanUsername) throw new Error('Staff ID / Username is required.');
    if (!cleanPin || cleanPin.length !== 4) throw new Error('4-digit PIN is required.');

    const { data, error } = await supabase.functions.invoke('auth-gateway', {
      body: {
        action: 'timeclock-status',
        username: cleanUsername,
        pin: cleanPin,
      },
    });

    if (error) {
      throw await extractEdgeFunctionError(error, 'Verification failed.');
    }
    if (!data || !(data as any).success) {
      throw new Error((data as any)?.error || 'Invalid Staff ID or PIN.');
    }
    return data as any;
  }

  async getStaffTodayClockStatus(userId: string): Promise<{
    isPresentToday: boolean;
    isClockedInToday: boolean;
    shiftStatus: string | null;
    clockInAt: string | null;
  }> {
    if (!userId) {
      return { isPresentToday: false, isClockedInToday: false, shiftStatus: null, clockInAt: null };
    }
    try {
      const { data, error } = await (supabase.rpc as any)('get_staff_today_clock_status', {
        p_user_id: userId,
      });
      if (error || !data) {
        return {
          isPresentToday: false,
          isClockedInToday: false,
          shiftStatus: null,
          clockInAt: null,
        };
      }
      return data as any;
    } catch {
      return { isPresentToday: false, isClockedInToday: false, shiftStatus: null, clockInAt: null };
    }
  }

  /**
   * Universal Timeclock Punch for ALL venue staff (POS users + non-POS support personnel).
   * Calls PostgreSQL stored procedure `punch_staff_timeclock`.
   */
  async punchStaffTimeclock(
    username: string,
    pin: string,
    action: 'AUTO' | 'CLOCK_IN' | 'CLOCK_OUT' = 'AUTO'
  ): Promise<{
    success: boolean;
    actionTaken: 'CLOCKED_IN' | 'CLOCKED_OUT';
    user: AuthStaffUser;
    date: string;
    firstClockInAt?: string | null;
    clockInAt: string;
    clockOutAt: string | null;
    hoursWorked: number;
    regularHours?: number;
    overtimeHours?: number;
    overtimeRateApplied?: number;
    overtimePay?: number;
    baseDailyPay: number;
    addonPay: number;
    totalDayPay: number;
    isAdmin?: boolean;
  }> {
    const cleanUsername = username.trim().toLowerCase();
    const cleanPin = pin.trim();

    if (!cleanUsername) {
      throw new Error('Staff ID / Username is required.');
    }
    if (!cleanPin || cleanPin.length !== 4) {
      throw new Error('4-digit PIN is required.');
    }

    const { data, error } = await supabase.functions.invoke('auth-gateway', {
      body: {
        action: 'timeclock-punch',
        username: cleanUsername,
        pin: cleanPin,
        clockAction: action,
      },
    });

    if (error) {
      throw await extractEdgeFunctionError(error, 'Timeclock punch failed.');
    }
    const result = (data as any)?.result ?? data;
    if (!result || !result.success) {
      throw new Error(result?.error || 'Timeclock punch failed. Please verify credentials.');
    }

    return result as any;
  }

  /**
   * Automatic logout punch for POS workflow staff.
   * Pauses their active attendance session, accumulates worked hours,
   * and marks their shift paused until they log back in.
   */
  async recordPosStaffLogoutPunch(userId: string): Promise<{
    success: boolean;
    exempt?: boolean;
    actionTaken?: string;
    sessionHours?: number;
    totalHours?: number;
    displayName?: string;
    message?: string;
  }> {
    if (!userId) {
      return { success: false, message: 'No user ID provided.' };
    }

    try {
      const { data, error } = await (supabase.rpc as any)('record_pos_staff_logout_punch', {
        p_user_id: userId,
      });

      if (error) {
        console.warn('Auto logout punch error:', error);
        return { success: false, message: error.message };
      }

      return data as any;
    } catch (err: any) {
      console.warn('Auto logout punch failed:', err);
      return { success: false, message: err?.message || 'Auto logout punch failed' };
    }
  }

  /**
   * Update staff member's last active timestamp in database (throttled keep-alive).
   */
  async touchActivity(userId: string): Promise<boolean> {
    if (!userId) return false;
    try {
      const { error } = await (supabase.rpc as any)('touch_user_activity', {
        p_user_id: userId,
      });
      return !error;
    } catch {
      return false;
    }
  }

  /**
   * Auto clock out inactive staff user session and mark attendance shift completed.
   */
  async autoClockOutInactiveUser(
    userId: string,
    lastActivityAt?: string
  ): Promise<{
    success: boolean;
    attendanceClosed?: boolean;
    recordId?: string;
    clockOutAt?: string;
    hoursWorked?: number;
    notes?: string;
    message?: string;
  }> {
    if (!userId) return { success: false, message: 'No user ID provided' };
    try {
      const { data, error } = await (supabase.rpc as any)('auto_clock_out_inactive_user', {
        p_user_id: userId,
        p_last_activity_at: lastActivityAt || new Date().toISOString(),
      });
      if (error) {
        console.warn('Auto clock out inactive user error:', error);
        return { success: false, message: error.message };
      }
      return data as any;
    } catch (err: any) {
      console.warn('Auto clock out inactive user failed:', err);
      return { success: false, message: err?.message || 'Failed to auto clock out' };
    }
  }

  /**
   * Sweep and reconcile abandoned attendance shifts across the venue.
   */
  async reconcileInactiveShifts(): Promise<{
    success: boolean;
    closedCount?: number;
    thresholdHours?: number;
  }> {
    try {
      const { data, error } = await (supabase.rpc as any)('reconcile_inactive_attendance_shifts');
      if (error) {
        return { success: false };
      }
      return data as any;
    } catch {
      return { success: false };
    }
  }

  /**
   * Fetch active staff directory for administrative shift overviews.
   */
  async getStaffList() {
    try {
      const { data, error } = await supabase
        .from('users')
        .select('id, username, display_name, role, is_active')
        .eq('is_active', true);

      if (!error && data && data.length > 0) {
        return data;
      }
    } catch (err) {
      console.warn('Failed to fetch staff from Supabase:', err);
    }

    return [];
  }
}

export const authApi = new AuthApi();
