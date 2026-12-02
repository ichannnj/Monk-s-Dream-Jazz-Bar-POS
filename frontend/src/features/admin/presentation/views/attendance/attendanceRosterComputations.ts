import { AttendanceRecordAdmin, StaffMemberAdmin } from '../../../data/admin.api';
import { SingleDayStaffItem, MultiDayAggregateItem, ShiftStatusFilter } from './attendance.types';
import { enumerateDatesInRange } from './attendanceDateUtils';

export function computeSingleDayStaffList(
  staffRoster: StaffMemberAdmin[],
  attendanceRecords: AttendanceRecordAdmin[]
): SingleDayStaffItem[] {
  const recordByUserId = new Map<string, AttendanceRecordAdmin>();
  attendanceRecords.forEach((r) => {
    recordByUserId.set(r.user_id, r);
  });

  return staffRoster
    .filter((s) => s.is_active)
    .map((staff) => {
      const rec = recordByUserId.get(staff.id);
      const isPresent = rec ? rec.is_present : false;
      const shiftStatus: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT' = rec
        ? (rec.shift_status as any) || (rec.is_present ? 'CLOCKED_IN' : 'ABSENT')
        : 'ABSENT';

      let computedHours = Number(rec?.hours_worked || 0);
      if (shiftStatus === 'CLOCKED_IN' && rec?.clock_in_at) {
        const inMillis = new Date(rec.clock_in_at).getTime();
        const liveElapsed = Math.max(0, (Date.now() - inMillis) / 3600000);
        computedHours = Math.round((computedHours + liveElapsed) * 10) / 10;
      } else if (shiftStatus === 'COMPLETED' && computedHours === 0) {
        computedHours = 8.0;
      }

      const overtimeHours = Number(rec?.overtime_hours || 0);
      const regularHours =
        Number(rec?.regular_hours || 0) || Math.max(0, computedHours - overtimeHours);

      return {
        staff,
        rec,
        isPresent,
        shiftStatus,
        firstClockInAt: rec?.first_clock_in_at || rec?.clock_in_at || null,
        clockInAt: rec?.clock_in_at || null,
        clockOutAt: rec?.clock_out_at || null,
        hoursWorked: computedHours,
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
  endDate?: string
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
      const hoursWorked = isPresent ? Number(rec?.hours_worked || 0) : 0;
      const overtimeHours = isPresent ? Number(rec?.overtime_hours || 0) : 0;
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
      const hrs = Number(rec.hours_worked || 8.0);
      const ot = Number(rec.overtime_hours || 0);
      const reg = Number(rec.regular_hours || 0) || Math.max(0, hrs - ot);
      existing.shiftsWorked += 1;
      existing.hoursLogged += hrs;
      existing.regularHoursSum += reg;
      existing.overtimeHoursSum += ot;
    }
  });

  return Array.from(map.values()).filter((item) => {
    if (statusFilter === 'pos_only' && !item.staff.is_workflow_staff) return false;
    if (statusFilter === 'support_only' && item.staff.is_workflow_staff) return false;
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
