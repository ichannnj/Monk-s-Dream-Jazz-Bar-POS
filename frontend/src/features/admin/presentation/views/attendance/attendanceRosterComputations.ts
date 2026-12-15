import type {
  AttendancePunchLog,
  AttendanceRecordAdmin,
  StaffMemberAdmin,
} from '../../../data/admin.api';
import type {
  AttendanceDailyLogEntry,
  AttendancePeriodTotals,
  MultiDayAggregateItem,
  ShiftStatusFilter,
  SingleDayStaffItem,
} from './attendance.types';
import { enumerateDatesInRange } from './attendanceDateUtils';
import { getServerNowMs } from '../../../../shared/utils/elapsedTime';
import {
  computeShiftTardinessMinutes,
  computeShiftUndertimeMinutes,
} from './attendanceOvertimeUtils';
import { computeNightDiffHours, getManilaDayInfo } from './dtrReportMetrics';

const roundHours = (val: number): number => Math.round(val * 10) / 10;

export function formatManilaPunchTime(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleTimeString('en-US', {
    timeZone: 'Asia/Manila',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Computes live hours for an attendance record, adding elapsed time for active
 * CLOCKED_IN shifts and never fabricating an 8.0h fallback for 0h/unclosed records.
 */
export function computeRecordLiveHours(
  rec: AttendanceRecordAdmin | undefined,
  nowMs: number = getServerNowMs()
): { hoursWorked: number; regularHours: number; overtimeHours: number } {
  if (!rec || !rec.is_present) {
    return { hoursWorked: 0, regularHours: 0, overtimeHours: 0 };
  }

  const shiftStatus = (rec.shift_status as string) || (rec.is_present ? 'CLOCKED_IN' : 'ABSENT');
  let hoursWorked = Number(rec.hours_worked || 0);

  if (shiftStatus === 'CLOCKED_IN' && rec.clock_in_at) {
    const inMillis = new Date(rec.clock_in_at).getTime();
    if (!Number.isNaN(inMillis)) {
      const liveElapsed = Math.max(0, (nowMs - inMillis) / 3600000);
      hoursWorked = roundHours(hoursWorked + liveElapsed);
    }
  } else {
    hoursWorked = roundHours(hoursWorked);
  }

  const overtimeHours = roundHours(Number(rec.overtime_hours || 0));
  const regularHours =
    shiftStatus === 'CLOCKED_IN'
      ? roundHours(Math.max(0, hoursWorked - overtimeHours))
      : roundHours(Number(rec.regular_hours || 0) || Math.max(0, hoursWorked - overtimeHours));

  return { hoursWorked, regularHours, overtimeHours };
}

/**
 * Formats raw attendance_punches into chronological `IN -> OUT` split-shift pairs.
 */
export function formatSplitShiftPunches(
  punches: AttendancePunchLog[],
  shiftStatus?: string
): string {
  const relevant = punches
    .filter((p) => p.punch_type === 'CLOCK_IN' || p.punch_type === 'CLOCK_OUT')
    .slice()
    .sort((a, b) => new Date(a.punched_at).getTime() - new Date(b.punched_at).getTime());

  if (relevant.length === 0) return '—';

  const pairs: string[] = [];
  let pendingIn: string | null = null;

  for (const punch of relevant) {
    const label = formatManilaPunchTime(punch.punched_at) || '—';
    if (punch.punch_type === 'CLOCK_IN') {
      if (pendingIn !== null) {
        pairs.push(`${pendingIn} -> —`);
      }
      pendingIn = label;
    } else if (punch.punch_type === 'CLOCK_OUT') {
      if (pendingIn !== null) {
        pairs.push(`${pendingIn} -> ${label}`);
        pendingIn = null;
      } else {
        pairs.push(`— -> ${label}`);
      }
    }
  }

  if (pendingIn !== null) {
    const tail = shiftStatus === 'CLOCKED_IN' ? 'Active' : '—';
    pairs.push(`${pendingIn} -> ${tail}`);
  }

  return pairs.length > 0 ? pairs.join(', ') : '—';
}

export function computeSingleDayStaffList(
  staffRoster: StaffMemberAdmin[],
  attendanceRecords: AttendanceRecordAdmin[],
  punches: AttendancePunchLog[] = [],
  nowMs: number = getServerNowMs()
): SingleDayStaffItem[] {
  const recordByUserId = new Map<string, AttendanceRecordAdmin>();
  attendanceRecords.forEach((r) => {
    recordByUserId.set(r.user_id, r);
  });

  const punchesByUserId = new Map<string, AttendancePunchLog[]>();
  punches.forEach((p) => {
    const list = punchesByUserId.get(p.user_id) || [];
    list.push(p);
    punchesByUserId.set(p.user_id, list);
  });

  return staffRoster
    .filter((s) => s.is_active)
    .map((staff) => {
      const rec = recordByUserId.get(staff.id);
      const isPresent = rec ? rec.is_present : false;
      const shiftStatus: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT' = rec
        ? (rec.shift_status as any) || (rec.is_present ? 'CLOCKED_IN' : 'ABSENT')
        : 'ABSENT';

      const { hoursWorked, regularHours, overtimeHours } = computeRecordLiveHours(rec, nowMs);
      const userPunches = punchesByUserId.get(staff.id) || [];
      const splitPunches = formatSplitShiftPunches(userPunches, shiftStatus);

      return {
        staff,
        rec,
        isPresent,
        shiftStatus,
        firstClockInAt: rec?.first_clock_in_at || rec?.clock_in_at || null,
        clockInAt: rec?.clock_in_at || null,
        clockOutAt: rec?.clock_out_at || null,
        splitPunches,
        hoursWorked,
        regularHours,
        overtimeHours,
        needsReview: Boolean(rec?.needs_review),
        reviewReason: rec?.review_reason || null,
        editedAt: rec?.edited_at || null,
        editReason: rec?.edit_reason || null,
        notes: rec?.notes || '',
      };
    });
}

export function filterSingleDayStaffList(
  items: SingleDayStaffItem[],
  statusFilter: ShiftStatusFilter,
  searchQuery: string
): SingleDayStaffItem[] {
  return items.filter((item) => {
    if (statusFilter === 'clocked_in' && item.shiftStatus !== 'CLOCKED_IN') return false;
    if (statusFilter === 'completed' && item.shiftStatus !== 'COMPLETED') return false;
    if (statusFilter === 'absent' && item.isPresent) return false;
    if (statusFilter === 'needs_review' && !item.needsReview) return false;
    if (statusFilter === 'pos_only' && !item.staff.is_workflow_staff) return false;
    if (statusFilter === 'support_only' && item.staff.is_workflow_staff) return false;

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = item.staff.display_name?.toLowerCase().includes(q);
      const matchUser = item.staff.username?.toLowerCase().includes(q);
      const matchRole = item.staff.role?.toLowerCase().includes(q);
      const matchJob = item.staff.job_title?.toLowerCase().includes(q);
      return matchName || matchUser || matchRole || matchJob;
    }
    return true;
  });
}

export function computeMultiDayAggregates(
  staffRoster: StaffMemberAdmin[],
  attendanceRecords: AttendanceRecordAdmin[],
  statusFilter: ShiftStatusFilter,
  searchQuery: string,
  startDate?: string,
  endDate?: string,
  nowMs: number = getServerNowMs()
): MultiDayAggregateItem[] {
  const dates = startDate && endDate ? enumerateDatesInRange(startDate, endDate, 31) : [];
  const recByUserDate = new Map<string, AttendanceRecordAdmin>();
  attendanceRecords.forEach((rec) => {
    recByUserDate.set(`${rec.user_id}::${rec.date}`, rec);
  });

  const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const map = new Map<string, MultiDayAggregateItem>();
  staffRoster.forEach((s) => {
    const dailyBreakdown = dates.map((d) => {
      const [y, m, day] = d.split('-').map(Number);
      const dt = new Date(y, m - 1, day);
      const rec = recByUserDate.get(`${s.id}::${d}`);
      const isPresent = Boolean(rec?.is_present);
      const { hoursWorked, overtimeHours } = computeRecordLiveHours(rec, nowMs);
      return {
        date: d,
        shortLabel: `${DAY_NAMES[dt.getDay()]} ${day}`,
        hoursWorked,
        overtimeHours,
        isPresent,
      };
    });

    map.set(s.id, {
      staff: s,
      shiftsWorked: 0,
      hoursLogged: 0,
      regularHoursSum: 0,
      overtimeHoursSum: 0,
      dailyBreakdown,
    });
  });

  attendanceRecords.forEach((rec) => {
    if (!rec.is_present) return;
    const existing = map.get(rec.user_id);
    if (existing) {
      const { hoursWorked, regularHours, overtimeHours } = computeRecordLiveHours(rec, nowMs);
      existing.shiftsWorked += 1;
      existing.hoursLogged = roundHours(existing.hoursLogged + hoursWorked);
      existing.regularHoursSum = roundHours(existing.regularHoursSum + regularHours);
      existing.overtimeHoursSum = roundHours(existing.overtimeHoursSum + overtimeHours);
    }
  });

  return Array.from(map.values()).filter((item) => {
    if (statusFilter === 'pos_only' && !item.staff.is_workflow_staff) return false;
    if (statusFilter === 'support_only' && item.staff.is_workflow_staff) return false;
    if (statusFilter === 'absent' && item.shiftsWorked > 0) return false;
    if (
      statusFilter === 'clocked_in' &&
      !attendanceRecords.some((r) => r.user_id === item.staff.id && r.shift_status === 'CLOCKED_IN')
    ) {
      return false;
    }
    if (
      statusFilter === 'completed' &&
      !attendanceRecords.some((r) => r.user_id === item.staff.id && r.shift_status === 'COMPLETED')
    ) {
      return false;
    }
    if (
      statusFilter === 'needs_review' &&
      !attendanceRecords.some((r) => r.user_id === item.staff.id && Boolean(r.needs_review))
    ) {
      return false;
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        item.staff.display_name?.toLowerCase().includes(q) ||
        item.staff.username?.toLowerCase().includes(q) ||
        item.staff.job_title?.toLowerCase().includes(q)
      );
    }
    return true;
  });
}

export function computePeriodTotalsFromSingleDay(
  items: SingleDayStaffItem[]
): AttendancePeriodTotals {
  let presentCount = 0;
  let clockedInCount = 0;
  let completedCount = 0;
  let needsReviewCount = 0;
  let absentCount = 0;
  let totalHoursLogged = 0;
  let regularHoursTotal = 0;
  let overtimeHoursTotal = 0;

  for (const item of items) {
    if (item.isPresent) presentCount += 1;
    else absentCount += 1;
    if (item.shiftStatus === 'CLOCKED_IN') clockedInCount += 1;
    if (item.shiftStatus === 'COMPLETED') completedCount += 1;
    if (item.needsReview) needsReviewCount += 1;
    totalHoursLogged += item.hoursWorked;
    regularHoursTotal += item.regularHours;
    overtimeHoursTotal += item.overtimeHours;
  }

  return {
    presentCount,
    clockedInCount,
    completedCount,
    needsReviewCount,
    absentCount,
    totalHoursLogged: roundHours(totalHoursLogged),
    regularHoursTotal: roundHours(regularHoursTotal),
    overtimeHoursTotal: roundHours(overtimeHoursTotal),
  };
}

export function computePeriodTotalsFromMultiDay(
  items: MultiDayAggregateItem[],
  attendanceRecords: AttendanceRecordAdmin[]
): AttendancePeriodTotals {
  const activeUserIds = new Set(items.map((i) => i.staff.id));
  const filteredRecords = attendanceRecords.filter((r) => activeUserIds.has(r.user_id));

  const presentCount = filteredRecords.filter((r) => r.is_present).length;
  const clockedInCount = filteredRecords.filter((r) => r.shift_status === 'CLOCKED_IN').length;
  const completedCount = filteredRecords.filter((r) => r.shift_status === 'COMPLETED').length;
  const needsReviewCount = filteredRecords.filter((r) => Boolean(r.needs_review)).length;
  const absentCount = items.filter((i) => i.shiftsWorked === 0).length;

  const totalHoursLogged = roundHours(items.reduce((sum, i) => sum + i.hoursLogged, 0));
  const regularHoursTotal = roundHours(items.reduce((sum, i) => sum + i.regularHoursSum, 0));
  const overtimeHoursTotal = roundHours(items.reduce((sum, i) => sum + i.overtimeHoursSum, 0));

  return {
    presentCount,
    clockedInCount,
    completedCount,
    needsReviewCount,
    absentCount,
    totalHoursLogged,
    regularHoursTotal,
    overtimeHoursTotal,
  };
}

/**
 * Builds date-by-date DTR punch logs for Per-Employee A4 DTR cards and Excel Sheet 2.
 */
export function buildDailyLogs(params: {
  isSingleDay: boolean;
  singleDayDate: string;
  filteredSingleDayList: SingleDayStaffItem[];
  multiDayAggregates: MultiDayAggregateItem[];
  attendanceRecords: AttendanceRecordAdmin[];
  punches: AttendancePunchLog[];
  shiftStartTime?: string;
  standardShiftHours?: number;
  lateGraceMinutes?: number;
  nowMs?: number;
}): AttendanceDailyLogEntry[] {
  const {
    isSingleDay,
    singleDayDate,
    filteredSingleDayList,
    multiDayAggregates,
    attendanceRecords,
    punches,
    shiftStartTime = '16:00',
    standardShiftHours = 9,
    lateGraceMinutes = 15,
    nowMs = getServerNowMs(),
  } = params;

  const punchesByUserDate = new Map<string, AttendancePunchLog[]>();
  punches.forEach((p) => {
    const key = `${p.user_id}::${p.business_date}`;
    const list = punchesByUserDate.get(key) || [];
    list.push(p);
    punchesByUserDate.set(key, list);
  });

  if (isSingleDay) {
    return filteredSingleDayList.map((item) => {
      const date = item.rec?.date || singleDayDate;
      const userPunches = punchesByUserDate.get(`${item.staff.id}::${date}`) || [];
      const splitPunches =
        item.splitPunches || formatSplitShiftPunches(userPunches, item.shiftStatus);

      return {
        userId: item.staff.id,
        name: item.staff.display_name,
        username: item.staff.username,
        role: item.staff.job_title || item.staff.role,
        isPosUser: item.staff.is_workflow_staff,
        date,
        dayName: getManilaDayInfo(date).dayShort,
        status:
          item.shiftStatus === 'CLOCKED_IN'
            ? 'Clocked In'
            : item.shiftStatus === 'COMPLETED'
              ? 'Completed'
              : 'Absent',
        firstIn: formatManilaPunchTime(item.firstClockInAt || item.clockInAt),
        lastOut: formatManilaPunchTime(item.clockOutAt),
        splitPunches,
        regularHours: item.regularHours,
        overtimeHours: item.overtimeHours,
        nightDiffHours: computeNightDiffHours({
          clockInAt: item.firstClockInAt || item.clockInAt,
          clockOutAt: item.clockOutAt,
          punches: userPunches,
          isPresent: item.isPresent,
          shiftStatus: item.shiftStatus,
          nowMs,
        }),
        lateMinutes: item.isPresent
          ? computeShiftTardinessMinutes({
              clockInIso: item.firstClockInAt || item.clockInAt,
              shiftStartTime,
              lateGraceMinutes,
            })
          : 0,
        undertimeMinutes:
          item.shiftStatus === 'COMPLETED'
            ? computeShiftUndertimeMinutes({
                hoursWorked: item.hoursWorked,
                standardShiftHours,
              })
            : 0,
        hoursWorked: item.hoursWorked,
        needsReview: item.needsReview,
        notes: item.notes || null,
      };
    });
  }

  const staffById = new Map<string, StaffMemberAdmin>();
  multiDayAggregates.forEach((item) => staffById.set(item.staff.id, item.staff));

  const logs: AttendanceDailyLogEntry[] = [];
  attendanceRecords.forEach((rec) => {
    const staff = staffById.get(rec.user_id);
    if (!staff || !rec.is_present) return;

    const shiftStatus = (rec.shift_status as string) || (rec.is_present ? 'CLOCKED_IN' : 'ABSENT');
    const { hoursWorked, regularHours, overtimeHours } = computeRecordLiveHours(rec, nowMs);
    const userPunches = punchesByUserDate.get(`${rec.user_id}::${rec.date}`) || [];

    logs.push({
      userId: staff.id,
      name: staff.display_name,
      username: staff.username,
      role: staff.job_title || staff.role,
      isPosUser: staff.is_workflow_staff,
      date: rec.date,
      dayName: getManilaDayInfo(rec.date).dayShort,
      status:
        shiftStatus === 'CLOCKED_IN'
          ? 'Clocked In'
          : shiftStatus === 'COMPLETED'
            ? 'Completed'
            : 'Absent',
      firstIn: formatManilaPunchTime(rec.first_clock_in_at || rec.clock_in_at),
      lastOut: formatManilaPunchTime(rec.clock_out_at),
      splitPunches: formatSplitShiftPunches(userPunches, shiftStatus),
      regularHours,
      overtimeHours,
      nightDiffHours: computeNightDiffHours({
        clockInAt: rec.first_clock_in_at || rec.clock_in_at,
        clockOutAt: rec.clock_out_at,
        punches: userPunches,
        isPresent: rec.is_present,
        shiftStatus,
        nowMs,
      }),
      lateMinutes: computeShiftTardinessMinutes({
        clockInIso: rec.first_clock_in_at || rec.clock_in_at,
        shiftStartTime,
        lateGraceMinutes,
      }),
      undertimeMinutes:
        shiftStatus === 'COMPLETED'
          ? computeShiftUndertimeMinutes({
              hoursWorked,
              standardShiftHours,
            })
          : 0,
      hoursWorked,
      needsReview: Boolean(rec.needs_review),
      notes: rec.notes || null,
    });
  });

  logs.sort((a, b) => {
    const nameCmp = a.name.localeCompare(b.name);
    if (nameCmp !== 0) return nameCmp;
    return a.date.localeCompare(b.date);
  });

  return logs;
}
