import { addBusinessDays } from '../utils/businessDay';

export interface Parsed12hTime {
  hour12: string;
  minute: string;
  period: 'AM' | 'PM';
}

export interface CalendarMatrixCell {
  dateString: string;
  day: number;
  isCurrentMonth: boolean;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

/**
 * Parses a 24-hour 'HH:mm' string into 12-hour display segments.
 */
export function parse24hTo12h(hhmm?: string | null): Parsed12hTime {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) {
    return { hour12: '04', minute: '00', period: 'PM' };
  }
  const [hRaw, mRaw] = hhmm.trim().split(':').map(Number);
  const h = Math.max(0, Math.min(23, Number.isFinite(hRaw) ? hRaw : 0));
  const m = Math.max(0, Math.min(59, Number.isFinite(mRaw) ? mRaw : 0));
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {
    hour12: pad2(h12),
    minute: pad2(m),
    period,
  };
}

/**
 * Converts 12-hour segments into a 24-hour 'HH:mm' string.
 */
export function format12hTo24h(hour12: number, minute: number, period: 'AM' | 'PM'): string {
  const clampedH12 = Math.max(1, Math.min(12, Math.floor(hour12) || 12));
  const clampedMin = Math.max(0, Math.min(59, Math.floor(minute) || 0));
  let h24 = clampedH12 % 12;
  if (period === 'PM') h24 += 12;
  return `${pad2(h24)}:${pad2(clampedMin)}`;
}

/**
 * Formats a 24-hour 'HH:mm' string into a human-friendly 'h:mm AM/PM' label.
 */
export function format12hDisplay(hhmm?: string | null): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) return '—';
  const { hour12, minute, period } = parse24hTo12h(hhmm);
  return `${Number(hour12)}:${minute} ${period}`;
}

/**
 * Nudges a 24-hour 'HH:mm' string by `deltaMinutes`, wrapping around 24 hours.
 */
export function nudge24hTime(
  hhmm: string,
  deltaMinutes: number
): { time24: string; dayDelta: -1 | 0 | 1 } {
  const [hRaw, mRaw] = (hhmm || '00:00').split(':').map(Number);
  const total =
    (Number.isFinite(hRaw) ? hRaw : 0) * 60 + (Number.isFinite(mRaw) ? mRaw : 0) + deltaMinutes;
  let dayDelta: -1 | 0 | 1 = 0;
  let wrapped = total;
  if (total < 0) {
    wrapped = ((total % 1440) + 1440) % 1440;
    dayDelta = -1;
  } else if (total >= 1440) {
    wrapped = total % 1440;
    dayDelta = 1;
  }
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return { time24: `${pad2(h)}:${pad2(m)}`, dayDelta };
}

/**
 * Builds a Manila 'YYYY-MM-DDTHH:mm' string from a business date, 24h time, and overnight flag.
 */
export function buildManilaDateTimeLocal(
  businessDate: string,
  time24: string,
  isNextDay: boolean = false
): string {
  if (!businessDate || !/^\d{4}-\d{2}-\d{2}$/.test(businessDate)) return '';
  if (!time24 || !/^\d{2}:\d{2}$/.test(time24)) return '';
  const targetDate = isNextDay ? addBusinessDays(businessDate, 1) : businessDate;
  return `${targetDate}T${time24}`;
}

/**
 * Splits a Manila 'YYYY-MM-DDTHH:mm' string into 24h time + whether it falls on the day after `anchorDate`.
 */
export function splitManilaDateTimeLocal(
  localStr: string | null | undefined,
  anchorDate: string
): { time24: string; isNextDay: boolean; date: string } {
  if (!localStr || !localStr.includes('T')) {
    return { time24: '', isNextDay: false, date: anchorDate };
  }
  const [datePart, timePart] = localStr.split('T');
  const time24 = (timePart || '').slice(0, 5);
  const isNextDay = Boolean(anchorDate && datePart && datePart > anchorDate);
  return { time24, isNextDay, date: datePart || anchorDate };
}

/**
 * Infers whether a Clock-Out time belongs to the next calendar day (+1d)
 * when compared to Clock-In (e.g., 16:00 -> 01:30).
 */
export function shouldDefaultNextDay(clockIn24: string, clockOut24: string): boolean {
  if (!/^\d{2}:\d{2}$/.test(clockIn24) || !/^\d{2}:\d{2}$/.test(clockOut24)) return false;
  return clockOut24 < clockIn24;
}

/**
 * Generates a fixed 6-row (42-cell) calendar matrix with leading/trailing outside-month days
 * so month transitions never cause vertical layout shift.
 */
export function generateCalendarMatrix(
  year: number,
  month: number,
  weekStartsOn: 0 | 1 = 1
): CalendarMatrixCell[] {
  const firstOfMonth = new Date(year, month, 1);
  const firstWeekday = firstOfMonth.getDay(); // 0 = Sun ... 6 = Sat
  const leadingCount = weekStartsOn === 1 ? (firstWeekday + 6) % 7 : firstWeekday;
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells: CalendarMatrixCell[] = [];

  // Leading days from previous month
  const prevMonthDays = new Date(year, month, 0).getDate();
  const prevYear = month === 0 ? year - 1 : year;
  const prevMonth = month === 0 ? 11 : month - 1;
  for (let i = leadingCount - 1; i >= 0; i--) {
    const day = prevMonthDays - i;
    cells.push({
      dateString: `${prevYear}-${pad2(prevMonth + 1)}-${pad2(day)}`,
      day,
      isCurrentMonth: false,
    });
  }

  // Current month days
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateString: `${year}-${pad2(month + 1)}-${pad2(day)}`,
      day,
      isCurrentMonth: true,
    });
  }

  // Trailing days from next month to always fill 42 cells (6 rows x 7 cols)
  const nextYear = month === 11 ? year + 1 : year;
  const nextMonth = month === 11 ? 0 : month + 1;
  let nextDay = 1;
  while (cells.length < 42) {
    cells.push({
      dateString: `${nextYear}-${pad2(nextMonth + 1)}-${pad2(nextDay)}`,
      day: nextDay,
      isCurrentMonth: false,
    });
    nextDay++;
  }

  return cells;
}

/**
 * Formats a 'YYYY-MM-DD' date string into a human-readable label (e.g. 'Tue, Dec 16, 2026').
 */
export function formatHumanDate(dateStr?: string | null): string {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return 'Select date';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
