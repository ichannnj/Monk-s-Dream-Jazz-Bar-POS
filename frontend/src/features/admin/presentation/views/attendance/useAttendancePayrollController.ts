import { useState, useEffect, useMemo } from 'react';
import { toast } from '@/features/shared/toast/useToastStore';
import { realtimeGateway, useWindowVisibilitySync } from '@/features/shared';
import { useAuthStore } from '@/features/auth';
import {
  adminApi,
  getManilaBusinessDateString,
  type AttendanceRecordAdmin,
  type StaffMemberAdmin,
} from '../../../data/admin.api';
import {
  extractOvertimePolicy,
  manilaDateTimeLocalToIso,
  DEFAULT_OVERTIME_POLICY,
  type OvertimePolicy,
} from './attendanceOvertimeUtils';
import {
  exportAttendancePayrollToExcel,
  type AttendanceExportItem,
} from '../../../utils/readingExcelExport';
import {
  PeriodFilter,
  ShiftStatusFilter,
  EditingRecordState,
  AttendancePeriodTotals,
} from './attendance.types';
import { computeAttendanceDateRange, calculateCalendarDays } from './attendanceDateUtils';
import {
  computeSingleDayStaffList,
  filterSingleDayStaffList,
  computeMultiDayAggregates,
} from './attendanceRosterComputations';

export function useAttendancePayrollController(onRefresh?: () => void) {
  const [period, setPeriod] = useState<PeriodFilter>('today');
  const [statusFilter, setStatusFilter] = useState<ShiftStatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedDate, setSelectedDate] = useState<string>(() => getManilaBusinessDateString());
  const [selectedWeekRange, setSelectedWeekRange] = useState<{ start: string; end: string } | null>(
    null
  );
  const [selectedMonthYear, setSelectedMonthYear] = useState<{ year: number; month: number }>(
    () => {
      const bDateStr = getManilaBusinessDateString();
      const [y, m] = bDateStr.split('-').map(Number);
      return { year: y, month: m - 1 };
    }
  );

  const [isDatePickerModalOpen, setIsDatePickerModalOpen] = useState(false);
  const [datePickerMode, setDatePickerMode] = useState<'day' | 'week' | 'month'>('day');
  const [calendarYear, setCalendarYear] = useState<number>(() => {
    return Number(getManilaBusinessDateString().split('-')[0]);
  });
  const [calendarMonth, setCalendarMonth] = useState<number>(() => {
    return Number(getManilaBusinessDateString().split('-')[1]) - 1;
  });

  const [staffRoster, setStaffRoster] = useState<StaffMemberAdmin[]>([]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecordAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const currentUser = useAuthStore((s) => s.currentUser);
  const [editingRecord, setEditingRecord] = useState<EditingRecordState | null>(null);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [isOtPolicyModalOpen, setIsOtPolicyModalOpen] = useState(false);
  const [overtimePolicy, setOvertimePolicy] = useState<OvertimePolicy>(DEFAULT_OVERTIME_POLICY);

  const todayStr = useMemo(() => getManilaBusinessDateString(), []);

  const dateRange = useMemo(() => {
    return computeAttendanceDateRange(
      period,
      todayStr,
      selectedDate,
      selectedWeekRange,
      selectedMonthYear
    );
  }, [period, selectedDate, selectedWeekRange, selectedMonthYear, todayStr]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [roster, records, settings] = await Promise.all([
        adminApi.getStaffRoster(),
        adminApi.getAttendanceRecords(dateRange.start, dateRange.end),
        adminApi.getVenueSettings().catch(() => null),
      ]);
      const floorRoster = roster.filter((s) => (s.role || '').toLowerCase() !== 'accountant');
      const floorUserIds = new Set(floorRoster.map((s) => s.id));
      setStaffRoster(floorRoster);
      setAttendanceRecords(records.filter((r) => floorUserIds.has(r.user_id)));
      if (settings) setOvertimePolicy(extractOvertimePolicy(settings));
    } catch (e) {
      console.warn('Failed to load attendance records:', e);
      toast.error('Failed to load attendance records', { title: 'Network Notice' });
    } finally {
      setIsLoading(false);
    }
  };

  useWindowVisibilitySync(loadData);

  useEffect(() => {
    loadData();

    const interval = setInterval(() => {
      loadData();
    }, 10000);

    const unsub = realtimeGateway.subscribeGlobalPOSRealtime({
      onAttendanceChange: () => loadData(),
      onUserChange: () => loadData(),
      onPosSyncNeeded: () => loadData(),
    });

    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [dateRange.start, dateRange.end]);

  const singleDayStaffList = useMemo(() => {
    if (!dateRange.isSingleDay) return [];
    return computeSingleDayStaffList(staffRoster, attendanceRecords);
  }, [dateRange.isSingleDay, staffRoster, attendanceRecords]);

  const filteredSingleDayList = useMemo(() => {
    return filterSingleDayStaffList(singleDayStaffList, statusFilter, searchQuery);
  }, [singleDayStaffList, statusFilter, searchQuery]);

  const multiDayAggregates = useMemo(() => {
    if (dateRange.isSingleDay) return [];
    return computeMultiDayAggregates(
      staffRoster,
      attendanceRecords,
      statusFilter,
      searchQuery,
      dateRange.start,
      dateRange.end
    );
  }, [
    dateRange.isSingleDay,
    dateRange.start,
    dateRange.end,
    staffRoster,
    attendanceRecords,
    statusFilter,
    searchQuery,
  ]);

  const adminUserIds = useMemo(() => {
    return new Set(staffRoster.filter((s) => s.role === 'admin').map((s) => s.id));
  }, [staffRoster]);

  const periodTotals: AttendancePeriodTotals = useMemo(() => {
    const presentRecords = attendanceRecords.filter((r) => r.is_present);
    const presentCount = presentRecords.length;
    const clockedInCount = attendanceRecords.filter((r) => r.shift_status === 'CLOCKED_IN').length;
    const completedCount = attendanceRecords.filter((r) => r.shift_status === 'COMPLETED').length;
    const needsReviewCount = attendanceRecords.filter((r) => Boolean(r.needs_review)).length;
    const totalHoursLogged = presentRecords.reduce(
      (sum, r) => sum + Number(r.hours_worked || 0),
      0
    );
    const overtimeHoursTotal = presentRecords.reduce(
      (sum, r) => sum + Number(r.overtime_hours || 0),
      0
    );
    const regularHoursTotal = Math.max(0, totalHoursLogged - overtimeHoursTotal);

    return {
      presentCount,
      clockedInCount,
      completedCount,
      needsReviewCount,
      totalHoursLogged,
      regularHoursTotal,
      overtimeHoursTotal,
    };
  }, [attendanceRecords]);

  const handleStepDay = (step: -1 | 1) => {
    const current = new Date(dateRange.start + 'T00:00:00');
    current.setDate(current.getDate() + step);
    const nextStr = current.toISOString().split('T')[0];

    if (nextStr > todayStr) {
      toast.warning('Future dates cannot be selected.', { title: 'Invalid Date' });
      return;
    }

    setSelectedDate(nextStr);
    setPeriod('specific_day');
  };

  const calendarDays = useMemo(() => {
    return calculateCalendarDays(calendarYear, calendarMonth);
  }, [calendarYear, calendarMonth]);

  const handleSelectDay = (day: number) => {
    const yyyy = calendarYear;
    const mm = String(calendarMonth + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    const dateStr = `${yyyy}-${mm}-${dd}`;

    if (dateStr > todayStr) {
      toast.warning('Future dates cannot be selected.', { title: 'Invalid Selection' });
      return;
    }

    if (datePickerMode === 'week') {
      const targetDate = new Date(yyyy, calendarMonth, day);
      const currentDay = targetDate.getDay();
      const dist = (currentDay + 6) % 7;
      const startW = new Date(yyyy, calendarMonth, day - dist).toISOString().split('T')[0];
      const endW = new Date(yyyy, calendarMonth, day - dist + 6).toISOString().split('T')[0];
      setSelectedWeekRange({ start: startW, end: endW > todayStr ? todayStr : endW });
      setPeriod('select_week');
      setIsDatePickerModalOpen(false);
      return;
    }

    setSelectedDate(dateStr);
    setPeriod('specific_day');
    setIsDatePickerModalOpen(false);
  };

  const handleSelectMonth = (mIdx: number, yNum: number) => {
    const now = new Date();
    if (yNum > now.getFullYear() || (yNum === now.getFullYear() && mIdx > now.getMonth())) {
      toast.warning('Future months cannot be selected.', { title: 'Invalid Selection' });
      return;
    }
    setSelectedMonthYear({ year: yNum, month: mIdx });
    setPeriod('select_month');
    setIsDatePickerModalOpen(false);
  };

  const handleSaveRecord = async () => {
    if (!editingRecord) return;
    const clockInIso = editingRecord.isPresent
      ? manilaDateTimeLocalToIso(editingRecord.clockInLocal)
      : null;
    const clockOutIso =
      editingRecord.isPresent && editingRecord.shiftStatus === 'COMPLETED'
        ? manilaDateTimeLocalToIso(editingRecord.clockOutLocal)
        : null;

    if (
      clockInIso &&
      clockOutIso &&
      new Date(clockOutIso).getTime() < new Date(clockInIso).getTime()
    ) {
      toast.error('Clock-out time cannot be earlier than clock-in time.', {
        title: 'Invalid Shift Times',
      });
      return;
    }

    try {
      await adminApi.adminUpsertAttendance({
        userId: editingRecord.userId,
        date: editingRecord.date,
        isPresent: editingRecord.isPresent,
        shiftStatus: editingRecord.shiftStatus,
        notes: editingRecord.notes.trim() || undefined,
        clockInAt: clockInIso,
        clockOutAt: clockOutIso,
        clearReview: true,
        editedBy: currentUser?.id || null,
        editReason: editingRecord.editReason.trim() || 'Admin shift time adjustment',
      });

      toast.success(`Updated attendance for ${editingRecord.displayName}`, {
        title: 'Attendance Saved',
      });
      setEditingRecord(null);
      loadData();
      onRefresh?.();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update attendance record', { title: 'Error Saving' });
    }
  };

  const exportItems: AttendanceExportItem[] = useMemo(() => {
    return dateRange.isSingleDay
      ? filteredSingleDayList.map((item) => ({
          name: item.staff.display_name,
          username: item.staff.username,
          role: item.staff.job_title || item.staff.role,
          isPosUser: item.staff.is_workflow_staff,
          status:
            item.shiftStatus === 'CLOCKED_IN'
              ? 'Clocked In'
              : item.shiftStatus === 'COMPLETED'
                ? 'Completed'
                : 'Absent',
          clockIn: item.clockInAt ? new Date(item.clockInAt).toLocaleTimeString() : null,
          clockOut: item.clockOutAt ? new Date(item.clockOutAt).toLocaleTimeString() : null,
          regularHours: item.regularHours,
          overtimeHours: item.overtimeHours,
          hoursWorked: item.hoursWorked,
          notes: item.notes,
        }))
      : multiDayAggregates.map((item) => ({
          name: item.staff.display_name,
          username: item.staff.username,
          role: item.staff.job_title || item.staff.role,
          isPosUser: item.staff.is_workflow_staff,
          status: `${item.shiftsWorked} shifts`,
          regularHours: item.regularHoursSum,
          overtimeHours: item.overtimeHoursSum,
          hoursWorked: item.hoursLogged,
          dailyHours: item.dailyBreakdown.map((d) => ({
            date: d.date,
            label: d.shortLabel,
            hoursWorked: d.hoursWorked,
            isPresent: d.isPresent,
          })),
        }));
  }, [dateRange.isSingleDay, filteredSingleDayList, multiDayAggregates]);

  const handleExportExcel = async () => {
    try {
      await exportAttendancePayrollToExcel({
        dateRangeLabel: dateRange.label,
        isSingleDay: dateRange.isSingleDay,
        items: exportItems,
        totals: periodTotals,
      });

      toast.success('Daily Time Record exported to Excel (.xlsx)', {
        title: 'Excel Export Ready',
      });
    } catch (err: any) {
      console.error('[AdminAttendancePayrollView] Excel export error:', err);
      toast.error('Failed to export report to Excel', { title: 'Export Error' });
    }
  };

  return {
    period,
    setPeriod,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    selectedDate,
    setSelectedDate,
    selectedWeekRange,
    selectedMonthYear,
    isDatePickerModalOpen,
    setIsDatePickerModalOpen,
    datePickerMode,
    setDatePickerMode,
    calendarYear,
    setCalendarYear,
    calendarMonth,
    setCalendarMonth,
    staffRoster,
    isLoading,
    editingRecord,
    setEditingRecord,
    isReportModalOpen,
    setIsReportModalOpen,
    isOtPolicyModalOpen,
    setIsOtPolicyModalOpen,
    overtimePolicy,
    todayStr,
    dateRange,
    loadData,
    filteredSingleDayList,
    multiDayAggregates,
    adminUserIds,
    periodTotals,
    handleStepDay,
    calendarDays,
    handleSelectDay,
    handleSelectMonth,
    handleSaveRecord,
    exportItems,
    handleExportExcel,
  };
}
