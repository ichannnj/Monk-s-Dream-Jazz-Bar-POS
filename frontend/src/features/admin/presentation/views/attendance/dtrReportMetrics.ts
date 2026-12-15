import type { AttendancePunchLog } from '../../../data/admin.api';
import type { AttendanceDailyLogEntry } from './attendance.types';

const MANILA_OFFSET_MS = 8 * 3600000;
const DAY_MS = 24 * 3600000;
const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_NAMES_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export interface ManilaDayInfo {
  isoDate: string;
  yearMonth: string;
  dayNum: number;
  dayShort: (typeof DAY_NAMES_SHORT)[number];
  dayOfWeek: number; // 0 = Sun, 1 = Mon, ..., 6 = Sat
  isWeekend: boolean;
  halfMonth: '1st' | '2nd';
  weekStartDate: string;
  shortDateLabel: string; // e.g. "Dec 1"
}

export interface MonSunWeekGroup {
  weekNumber: number;
  weekStart: string;
  weekEnd: string;
  label: string;
  shortLabel: string;
  dates: ManilaDayInfo[];
}

export interface DtrSubtotalMetrics {
  daysWorked: number;
  regularHours: number;
  overtimeHours: number;
  nightDiffHours: number;
  lateMinutes: number;
  undertimeMinutes: number;
  totalHours: number;
}

export type EmployeeDtrTimelineRow =
  | {
      kind: 'day';
      dayInfo: ManilaDayInfo;
      log: AttendanceDailyLogEntry | null;
      isPresent: boolean;
      isWeekend: boolean;
    }
  | ({
      kind: 'week_subtotal';
      weekNumber: number;
      label: string;
    } & DtrSubtotalMetrics)
  | ({
      kind: 'cutoff_subtotal';
      cutoff: '1st' | '2nd';
      label: string;
    } & DtrSubtotalMetrics);

export interface EmployeeDtrTimeline {
  rows: EmployeeDtrTimelineRow[];
  grandTotal: DtrSubtotalMetrics & { absentDays: number };
}

const round2 = (v: number): number => Math.round(v * 100) / 100;

function addDaysUtc(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function getManilaDayInfo(dateStr: string): ManilaDayInfo {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayOfWeek = dt.getUTCDay();
  const distFromMonday = (dayOfWeek + 6) % 7;
  const weekStartDate = addDaysUtc(dateStr, -distFromMonday);
  return {
    isoDate: dateStr,
    yearMonth: dateStr.slice(0, 7),
    dayNum: d,
    dayShort: DAY_NAMES_SHORT[dayOfWeek],
    dayOfWeek,
    isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
    halfMonth: d <= 15 ? '1st' : '2nd',
    weekStartDate,
    shortDateLabel: `${MONTH_NAMES_SHORT[(m || 1) - 1]} ${d}`,
  };
}

/**
 * Computes DOLE Night Differential hours (10:00 PM - 6:00 AM Asia/Manila)
 * across one or more shift intervals.
 */
export function computeNightDiffHours(params: {
  clockInAt?: string | null;
  clockOutAt?: string | null;
  punches?: AttendancePunchLog[];
  isPresent?: boolean;
  shiftStatus?: string;
  nowMs?: number;
}): number {
  const {
    clockInAt,
    clockOutAt,
    punches,
    isPresent = true,
    shiftStatus,
    nowMs = Date.now(),
  } = params;
  if (!isPresent) return 0;

  const intervals: Array<[number, number]> = [];
  const relevantPunches = (punches || [])
    .filter((p) => p.punch_type === 'CLOCK_IN' || p.punch_type === 'CLOCK_OUT')
    .slice()
    .sort((a, b) => new Date(a.punched_at).getTime() - new Date(b.punched_at).getTime());

  if (relevantPunches.length > 0) {
    let pendingIn: number | null = null;
    for (const p of relevantPunches) {
      const ms = new Date(p.punched_at).getTime();
      if (Number.isNaN(ms)) continue;
      if (p.punch_type === 'CLOCK_IN') {
        if (pendingIn === null) pendingIn = ms;
      } else if (p.punch_type === 'CLOCK_OUT') {
        if (pendingIn !== null && ms > pendingIn) {
          intervals.push([pendingIn, ms]);
          pendingIn = null;
        }
      }
    }
    if (pendingIn !== null && shiftStatus === 'CLOCKED_IN' && nowMs > pendingIn) {
      intervals.push([pendingIn, nowMs]);
    }
  } else if (clockInAt) {
    const startMs = new Date(clockInAt).getTime();
    const endMs = clockOutAt
      ? new Date(clockOutAt).getTime()
      : shiftStatus === 'CLOCKED_IN'
        ? nowMs
        : NaN;
    if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs > startMs) {
      intervals.push([startMs, endMs]);
    }
  }

  if (intervals.length === 0) return 0;

  let totalNdMs = 0;
  for (const [rawStart, rawEnd] of intervals) {
    const startManila = rawStart + MANILA_OFFSET_MS;
    const endManila = rawEnd + MANILA_OFFSET_MS;
    const firstDayIdx = Math.floor(startManila / DAY_MS) - 1;
    const lastDayIdx = Math.floor(endManila / DAY_MS);

    for (let dayIdx = firstDayIdx; dayIdx <= lastDayIdx; dayIdx++) {
      const ndStart = dayIdx * DAY_MS + 22 * 3600000; // 22:00 Manila
      const ndEnd = dayIdx * DAY_MS + 30 * 3600000; // 06:00 next day Manila
      const overlap = Math.min(endManila, ndEnd) - Math.max(startManila, ndStart);
      if (overlap > 0) totalNdMs += overlap;
    }
  }

  return round2(totalNdMs / 3600000);
}

/**
 * Groups ordered YYYY-MM-DD dates into calendar Mon-Sun week buckets.
 */
export function groupDatesIntoMonSunWeeks(dates: string[]): MonSunWeekGroup[] {
  if (dates.length === 0) return [];
  const groups: MonSunWeekGroup[] = [];
  let currentWeekStart = '';
  let currentGroup: MonSunWeekGroup | null = null;

  dates.forEach((d) => {
    const info = getManilaDayInfo(d);
    if (info.weekStartDate !== currentWeekStart || !currentGroup) {
      currentWeekStart = info.weekStartDate;
      const weekNumber = groups.length + 1;
      currentGroup = {
        weekNumber,
        weekStart: d,
        weekEnd: d,
        label: `Week ${weekNumber} (${info.dayShort} ${info.shortDateLabel})`,
        shortLabel: `Wk ${weekNumber}`,
        dates: [info],
      };
      groups.push(currentGroup);
    } else {
      currentGroup.weekEnd = d;
      currentGroup.dates.push(info);
      const first = currentGroup.dates[0];
      currentGroup.label = `Week ${currentGroup.weekNumber} (${first.dayShort} ${first.shortDateLabel} – ${info.dayShort} ${info.shortDateLabel})`;
    }
  });

  return groups;
}

function emptyMetrics(): DtrSubtotalMetrics {
  return {
    daysWorked: 0,
    regularHours: 0,
    overtimeHours: 0,
    nightDiffHours: 0,
    lateMinutes: 0,
    undertimeMinutes: 0,
    totalHours: 0,
  };
}

function addLogToMetrics(acc: DtrSubtotalMetrics, log: AttendanceDailyLogEntry): void {
  acc.daysWorked += 1;
  acc.regularHours = round2(acc.regularHours + Number(log.regularHours || 0));
  acc.overtimeHours = round2(acc.overtimeHours + Number(log.overtimeHours || 0));
  acc.nightDiffHours = round2(acc.nightDiffHours + Number(log.nightDiffHours || 0));
  acc.lateMinutes += Math.round(Number(log.lateMinutes || 0));
  acc.undertimeMinutes += Math.round(Number(log.undertimeMinutes || 0));
  acc.totalHours = round2(acc.totalHours + Number(log.hoursWorked || 0));
}

/**
 * Builds a continuous Mon-Sun calendar timeline for one employee with inline
 * Weekly (Mon-Sun) subtotals and Semi-Monthly (1st-15th / 16th-End) cutoffs.
 */
export function buildEmployeeDtrTimeline(params: {
  dates: string[];
  logs: AttendanceDailyLogEntry[];
}): EmployeeDtrTimeline {
  const { dates, logs } = params;
  const logByDate = new Map<string, AttendanceDailyLogEntry>();
  logs.forEach((l) => logByDate.set(l.date, l));

  const effectiveDates =
    dates.length > 0 ? dates : Array.from(new Set(logs.map((l) => l.date))).sort();

  const rows: EmployeeDtrTimelineRow[] = [];
  const grand = emptyMetrics();
  let absentDays = 0;

  let weekAcc = emptyMetrics();
  let weekNum = 1;
  const firstHalfAcc = emptyMetrics();
  const secondHalfAcc = emptyMetrics();
  let hasFirstHalf = false;
  let hasSecondHalf = false;

  effectiveDates.forEach((d, idx) => {
    const dayInfo = getManilaDayInfo(d);
    const log = logByDate.get(d) || null;
    const isPresent = Boolean(log && log.status !== 'Absent');

    rows.push({
      kind: 'day',
      dayInfo,
      log,
      isPresent,
      isWeekend: dayInfo.isWeekend,
    });

    if (isPresent && log) {
      addLogToMetrics(grand, log);
      addLogToMetrics(weekAcc, log);
      if (dayInfo.halfMonth === '1st') {
        addLogToMetrics(firstHalfAcc, log);
      } else {
        addLogToMetrics(secondHalfAcc, log);
      }
    } else {
      absentDays += 1;
    }

    if (dayInfo.halfMonth === '1st') hasFirstHalf = true;
    else hasSecondHalf = true;

    const nextDate = effectiveDates[idx + 1];
    const nextInfo = nextDate ? getManilaDayInfo(nextDate) : null;
    const isEndOfWeek = !nextInfo || nextInfo.weekStartDate !== dayInfo.weekStartDate;

    if (isEndOfWeek && effectiveDates.length > 1) {
      rows.push({
        kind: 'week_subtotal',
        weekNumber: weekNum,
        label: `Week ${weekNum} Subtotal (Mon–Sun)`,
        ...weekAcc,
      });
      weekNum += 1;
      weekAcc = emptyMetrics();
    }

    const isEndOf1stHalf =
      dayInfo.dayNum === 15 && hasFirstHalf && hasSecondHalf === false && Boolean(nextInfo);
    if (isEndOf1stHalf) {
      rows.push({
        kind: 'cutoff_subtotal',
        cutoff: '1st',
        label: '1st Cutoff Subtotal (1st–15th)',
        ...firstHalfAcc,
      });
    }
  });

  if (hasFirstHalf && hasSecondHalf) {
    rows.push({
      kind: 'cutoff_subtotal',
      cutoff: '2nd',
      label: '2nd Cutoff Subtotal (16th–End)',
      ...secondHalfAcc,
    });
  }

  return {
    rows,
    grandTotal: {
      ...grand,
      absentDays,
    },
  };
}
