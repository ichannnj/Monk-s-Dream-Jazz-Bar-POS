import type { AttendanceRecordAdmin, StaffMemberAdmin } from '../../../data/admin.api';

export type PeriodFilter =
  | 'today'
  | 'yesterday'
  | 'specific_day'
  | 'this_week'
  | 'select_week'
  | '1st_half'
  | '2nd_half'
  | 'this_month'
  | 'select_month'
  | 'custom_range'
  | 'all';

export type ShiftStatusFilter =
  'all' | 'clocked_in' | 'completed' | 'absent' | 'needs_review' | 'pos_only' | 'support_only';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface SingleDayStaffItem {
  staff: StaffMemberAdmin;
  rec?: AttendanceRecordAdmin;
  isPresent: boolean;
  shiftStatus: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT';
  firstClockInAt: string | null;
  clockInAt: string | null;
  clockOutAt: string | null;
  splitPunches?: string;
  hoursWorked: number;
  regularHours: number;
  overtimeHours: number;
  needsReview: boolean;
  reviewReason: string | null;
  editedAt: string | null;
  editReason: string | null;
  notes: string;
}

export interface AttendanceDailyLogEntry {
  userId: string;
  name: string;
  username: string;
  role: string;
  isPosUser: boolean;
  date: string;
  dayName?: string;
  status: string;
  firstIn: string | null;
  lastOut: string | null;
  splitPunches: string;
  regularHours: number;
  overtimeHours: number;
  nightDiffHours?: number;
  lateMinutes?: number;
  undertimeMinutes?: number;
  hoursWorked: number;
  needsReview?: boolean;
  notes?: string | null;
}

export interface DailyHoursEntry {
  date: string;
  shortLabel: string;
  hoursWorked: number;
  overtimeHours: number;
  isPresent: boolean;
}

export interface MultiDayAggregateItem {
  staff: StaffMemberAdmin;
  shiftsWorked: number;
  hoursLogged: number;
  regularHoursSum: number;
  overtimeHoursSum: number;
  dailyBreakdown: DailyHoursEntry[];
}

export interface EditingRecordState {
  userId: string;
  displayName: string;
  roleOrTitle: string;
  isPosUser: boolean;
  date: string;
  isPresent: boolean;
  shiftStatus: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT';
  clockInLocal: string;
  clockOutLocal: string;
  originalClockInLocal?: string;
  originalClockOutLocal?: string;
  originalShiftStatus?: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT';
  notes: string;
  editReason: string;
  needsReview?: boolean;
}

export interface AttendancePeriodTotals {
  presentCount: number;
  clockedInCount: number;
  completedCount: number;
  needsReviewCount: number;
  absentCount: number;
  totalHoursLogged: number;
  regularHoursTotal: number;
  overtimeHoursTotal: number;
}
