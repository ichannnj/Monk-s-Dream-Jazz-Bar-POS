import { describe, it, expect } from 'vitest';
import type {
  AttendancePunchLog,
  AttendanceRecordAdmin,
  StaffMemberAdmin,
} from '../../../../data/admin.api';
import {
  buildDailyLogs,
  computeMultiDayAggregates,
  computePeriodTotalsFromMultiDay,
  computePeriodTotalsFromSingleDay,
  computeSingleDayStaffList,
  filterSingleDayStaffList,
  formatSplitShiftPunches,
} from '../attendanceRosterComputations';

const makeStaff = (overrides: Partial<StaffMemberAdmin> = {}): StaffMemberAdmin => ({
  id: 'u-1',
  username: 'juan',
  display_name: 'Juan Dela Cruz',
  role: 'station_bar',
  job_title: 'Bartender',
  is_workflow_staff: true,
  is_active: true,
  base_daily_rate: 0,
  overtime_hourly_rate_override: null,
  created_at: '2026-01-01T00:00:00Z',
  ...overrides,
});

const makeRecord = (overrides: Partial<AttendanceRecordAdmin> = {}): AttendanceRecordAdmin => ({
  id: 'rec-1',
  user_id: 'u-1',
  date: '2026-12-09',
  is_present: true,
  shift_status: 'COMPLETED',
  clock_in_at: '2026-12-09T08:00:00Z',
  clock_out_at: '2026-12-09T12:00:00Z',
  first_clock_in_at: '2026-12-09T08:00:00Z',
  hours_worked: 4,
  regular_hours: 4,
  overtime_hours: 0,
  base_daily_pay: 0,
  addon_pay: 0,
  total_day_pay: 0,
  ...overrides,
});

describe('attendanceRosterComputations (DTR)', () => {
  it('never fabricates 8.0h defaults for 0h or unclosed records in single-day and multi-day', () => {
    const staff = [makeStaff({ id: 'u-1' })];
    const zeroHourCompleted = makeRecord({
      user_id: 'u-1',
      date: '2026-12-09',
      shift_status: 'COMPLETED',
      hours_worked: 0,
      regular_hours: 0,
      overtime_hours: 0,
      clock_out_at: null,
    });

    const singleDay = computeSingleDayStaffList(staff, [zeroHourCompleted], [], Date.now());
    expect(singleDay[0].hoursWorked).toBe(0);
    expect(singleDay[0].regularHours).toBe(0);

    const multiDay = computeMultiDayAggregates(
      staff,
      [zeroHourCompleted],
      'all',
      '',
      '2026-12-09',
      '2026-12-09',
      Date.now()
    );
    expect(multiDay[0].hoursLogged).toBe(0);
    expect(multiDay[0].regularHoursSum).toBe(0);
    expect(multiDay[0].dailyBreakdown[0].hoursWorked).toBe(0);
  });

  it('includes live elapsed hours for active CLOCKED_IN staff in single-day, multi-day, and periodTotals', () => {
    const nowMs = new Date('2026-12-09T11:30:00Z').getTime();
    const staff = [
      makeStaff({ id: 'u-1', display_name: 'Alice', username: 'alice' }),
      makeStaff({ id: 'u-2', display_name: 'Bob', username: 'bob', role: 'waiter' }),
    ];

    const records = [
      makeRecord({
        id: 'r-1',
        user_id: 'u-1',
        date: '2026-12-09',
        shift_status: 'CLOCKED_IN',
        clock_in_at: '2026-12-09T09:00:00Z', // 2.5h elapsed at nowMs
        clock_out_at: null,
        hours_worked: 2.0, // prior split-shift segment
        regular_hours: 2.0,
        overtime_hours: 0,
      }),
      makeRecord({
        id: 'r-2',
        user_id: 'u-2',
        date: '2026-12-09',
        shift_status: 'COMPLETED',
        hours_worked: 9.0,
        regular_hours: 8.0,
        overtime_hours: 1.0,
      }),
    ];

    const singleDay = computeSingleDayStaffList(staff, records, [], nowMs);
    expect(singleDay[0].hoursWorked).toBe(4.5);
    expect(singleDay[0].regularHours).toBe(4.5);
    expect(singleDay[1].hoursWorked).toBe(9.0);

    const singleTotals = computePeriodTotalsFromSingleDay(singleDay);
    expect(singleTotals.presentCount).toBe(2);
    expect(singleTotals.clockedInCount).toBe(1);
    expect(singleTotals.completedCount).toBe(1);
    expect(singleTotals.totalHoursLogged).toBe(13.5);
    expect(singleTotals.regularHoursTotal).toBe(12.5);
    expect(singleTotals.overtimeHoursTotal).toBe(1.0);

    // Filtered totals match filtered list
    const filteredOnlyAlice = filterSingleDayStaffList(singleDay, 'clocked_in', '');
    const filteredTotals = computePeriodTotalsFromSingleDay(filteredOnlyAlice);
    expect(filteredTotals.presentCount).toBe(1);
    expect(filteredTotals.totalHoursLogged).toBe(4.5);

    // Multi-day aggregates and totals reconcile identically
    const multiDay = computeMultiDayAggregates(
      staff,
      records,
      'all',
      '',
      '2026-12-09',
      '2026-12-09',
      nowMs
    );
    expect(multiDay[0].hoursLogged).toBe(4.5);
    expect(multiDay[1].hoursLogged).toBe(9.0);

    const multiTotals = computePeriodTotalsFromMultiDay(multiDay, records);
    expect(multiTotals.totalHoursLogged).toBe(13.5);
    expect(multiTotals.regularHoursTotal).toBe(12.5);
    expect(multiTotals.overtimeHoursTotal).toBe(1.0);
  });

  it('formats split-shift IN -> OUT punch sequences and ignores ADMIN_EDIT markers', () => {
    const punches: AttendancePunchLog[] = [
      {
        id: 'p1',
        attendance_record_id: 'r1',
        user_id: 'u-1',
        business_date: '2026-12-09',
        punch_type: 'CLOCK_IN',
        punched_at: '2026-12-09T01:00:00Z', // 09:00 AM Manila
        source: 'TIMECLOCK_KIOSK',
      },
      {
        id: 'p2',
        attendance_record_id: 'r1',
        user_id: 'u-1',
        business_date: '2026-12-09',
        punch_type: 'CLOCK_OUT',
        punched_at: '2026-12-09T05:00:00Z', // 01:00 PM Manila
        source: 'TIMECLOCK_KIOSK',
      },
      {
        id: 'p3',
        attendance_record_id: 'r1',
        user_id: 'u-1',
        business_date: '2026-12-09',
        punch_type: 'ADMIN_EDIT',
        punched_at: '2026-12-09T06:00:00Z',
        source: 'ADMIN_OVERRIDE',
      },
      {
        id: 'p4',
        attendance_record_id: 'r1',
        user_id: 'u-1',
        business_date: '2026-12-09',
        punch_type: 'CLOCK_IN',
        punched_at: '2026-12-09T08:00:00Z', // 04:00 PM Manila
        source: 'TIMECLOCK_KIOSK',
      },
    ];

    const formatted = formatSplitShiftPunches(punches, 'CLOCKED_IN');
    expect(formatted).toBe('09:00 AM -> 01:00 PM, 04:00 PM -> Active');
  });

  it('generates date-by-date dailyLogs for single-day and multi-day ranges', () => {
    const nowMs = new Date('2026-12-09T10:00:00Z').getTime();
    const staff = [makeStaff({ id: 'u-1', display_name: 'Juan Dela Cruz', username: 'juan' })];
    const records = [
      makeRecord({
        id: 'r1',
        user_id: 'u-1',
        date: '2026-12-08',
        shift_status: 'COMPLETED',
        first_clock_in_at: '2026-12-08T08:00:00Z',
        clock_in_at: '2026-12-08T08:00:00Z',
        clock_out_at: '2026-12-08T16:00:00Z',
        hours_worked: 8,
        regular_hours: 8,
        overtime_hours: 0,
      }),
      makeRecord({
        id: 'r2',
        user_id: 'u-1',
        date: '2026-12-09',
        shift_status: 'CLOCKED_IN',
        first_clock_in_at: '2026-12-09T08:00:00Z',
        clock_in_at: '2026-12-09T08:00:00Z',
        clock_out_at: null,
        hours_worked: 0,
        regular_hours: 0,
        overtime_hours: 0,
      }),
    ];
    const punches: AttendancePunchLog[] = [
      {
        id: 'p1',
        attendance_record_id: 'r1',
        user_id: 'u-1',
        business_date: '2026-12-08',
        punch_type: 'CLOCK_IN',
        punched_at: '2026-12-08T08:00:00Z',
        source: 'TIMECLOCK_KIOSK',
      },
      {
        id: 'p2',
        attendance_record_id: 'r1',
        user_id: 'u-1',
        business_date: '2026-12-08',
        punch_type: 'CLOCK_OUT',
        punched_at: '2026-12-08T16:00:00Z',
        source: 'TIMECLOCK_KIOSK',
      },
    ];

    const multiDay = computeMultiDayAggregates(
      staff,
      records,
      'all',
      '',
      '2026-12-08',
      '2026-12-09',
      nowMs
    );
    const logs = buildDailyLogs({
      isSingleDay: false,
      singleDayDate: '2026-12-09',
      filteredSingleDayList: [],
      multiDayAggregates: multiDay,
      attendanceRecords: records,
      punches,
      nowMs,
    });

    expect(logs).toHaveLength(2);
    expect(logs[0].date).toBe('2026-12-08');
    expect(logs[0].hoursWorked).toBe(8);
    expect(logs[0].splitPunches).toBe('04:00 PM -> 12:00 AM');
    expect(logs[1].date).toBe('2026-12-09');
    expect(logs[1].status).toBe('Clocked In');
    expect(logs[1].hoursWorked).toBe(2);
  });
});
