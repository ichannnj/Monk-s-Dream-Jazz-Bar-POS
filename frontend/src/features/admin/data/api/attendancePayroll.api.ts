import { supabase } from '@/features/shared/infrastructure/supabase';
import type { Tables, Json } from '@monks/shared';
import type { AttendanceRecordAdmin, AttendancePunchLog } from '../admin.types';

type AttendanceDbRow = Tables<'attendance_records'> & {
  users?: Pick<
    Tables<'users'>,
    'username' | 'display_name' | 'role' | 'job_title' | 'is_workflow_staff'
  > | null;
};

export const attendancePayrollApi = {
  async getAttendanceRecords(
    startDate: string,
    endDate?: string
  ): Promise<AttendanceRecordAdmin[]> {
    let query = supabase
      .from('attendance_records')
      .select(
        '*, users!attendance_records_user_id_fkey(username, display_name, role, job_title, is_workflow_staff)'
      );

    if (endDate && endDate !== startDate) {
      query = query.gte('date', startDate).lte('date', endDate);
    } else {
      query = query.eq('date', startDate);
    }

    const { data, error } = await query.order('date', { ascending: false });

    if (error) throw error;
    return ((data || []) as unknown as AttendanceDbRow[]).map((row) => ({
      ...row,
      base_daily_pay: 0,
      overtime_pay: 0,
      addon_pay: 0,
      total_day_pay: 0,
      user: row.users,
    })) as unknown as AttendanceRecordAdmin[];
  },

  async getAttendancePunches(userId: string, date: string): Promise<AttendancePunchLog[]> {
    const { data, error } = await (supabase.from as any)('attendance_punches')
      .select('*')
      .eq('user_id', userId)
      .eq('business_date', date)
      .order('punched_at', { ascending: true });
    if (error) return [];
    return (data || []) as AttendancePunchLog[];
  },

  async getAttendancePunchesForRange(
    startDate: string,
    endDate?: string
  ): Promise<AttendancePunchLog[]> {
    let query = (supabase.from as any)('attendance_punches').select('*');
    if (endDate && endDate !== startDate) {
      query = query.gte('business_date', startDate).lte('business_date', endDate);
    } else {
      query = query.eq('business_date', startDate);
    }
    const { data, error } = await query.order('punched_at', { ascending: true });
    if (error) return [];
    return (data || []) as AttendancePunchLog[];
  },

  async adminUpsertAttendance(params: {
    userId: string;
    date: string;
    isPresent: boolean;
    shiftStatus: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT';
    notes?: string;
    clockInAt?: string | null;
    clockOutAt?: string | null;
    hoursWorked?: number | null;
    clearReview?: boolean;
    editedBy?: string | null;
    editReason?: string | null;
  }): Promise<Json> {
    const { data, error } = await (supabase.rpc as any)('admin_upsert_attendance_record', {
      p_user_id: params.userId,
      p_date: params.date,
      p_is_present: params.isPresent,
      p_shift_status: params.shiftStatus,
      p_base_daily_pay: 0,
      p_addon_pay: 0,
      p_notes: params.notes || undefined,
      p_clock_in_at: params.clockInAt || undefined,
      p_clock_out_at: params.clockOutAt || undefined,
      p_hours_worked: params.hoursWorked ?? undefined,
      p_overtime_pay: 0,
      p_overtime_override: false,
      p_clear_review: params.clearReview ?? true,
      p_edited_by: params.editedBy || undefined,
      p_edit_reason: params.editReason || undefined,
    });

    if (error) throw error;
    return data;
  },
};
