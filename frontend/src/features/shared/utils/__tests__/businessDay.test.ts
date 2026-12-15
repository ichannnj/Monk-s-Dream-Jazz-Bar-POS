import { describe, it, expect } from 'vitest';
import {
  getReportBounds,
  getMonthGridCells,
  getWeekRangeForDate,
  formatHumanDateLabel,
  formatHumanRangeLabel,
} from '../businessDay';

describe('businessDay calendar & range helpers', () => {
  it('computes last_7_days bounds in Asia/Manila 6:00 AM business days', () => {
    // 2026-12-16 14:00 Manila (06:00 UTC)
    const now = new Date('2026-12-16T06:00:00.000Z');
    const bounds = getReportBounds(
      'last_7_days',
      '2026-12-16',
      null,
      { year: 2026, month: 11 },
      now
    );
    expect(bounds.businessStartDate).toBe('2026-12-10');
    expect(bounds.businessEndDate).toBe('2026-12-16');
  });

  it('computes custom_range bounds and normalizes reversed start/end', () => {
    const bounds = getReportBounds(
      'custom_range',
      '2026-12-16',
      null,
      { year: 2026, month: 11 },
      new Date('2026-12-16T06:00:00.000Z'),
      { startDate: '2026-12-15', endDate: '2026-12-05' }
    );
    expect(bounds.businessStartDate).toBe('2026-12-05');
    expect(bounds.businessEndDate).toBe('2026-12-15');
    expect(bounds.label).toBe('Dec 5–15, 2026');
  });

  it('computes Monday-Sunday week range without UTC off-by-one drift', () => {
    const now = new Date('2026-12-16T06:00:00.000Z'); // Wednesday Dec 16
    const week = getWeekRangeForDate('2026-12-16', true, now);
    expect(week).toEqual({ start: '2026-12-14', end: '2026-12-16' });

    const pastWeek = getWeekRangeForDate('2026-12-02', true, now);
    expect(pastWeek).toEqual({ start: '2026-11-30', end: '2026-12-06' });
  });

  it('builds Sunday-first month grid cells', () => {
    // December 2026 starts on Tuesday (index 2) and has 31 days
    const cells = getMonthGridCells(2026, 11);
    expect(cells.slice(0, 3)).toEqual([null, null, 1]);
    expect(cells[cells.length - 1]).toBe(31);
    expect(cells.length).toBe(33);
  });

  it('formats human date and range labels cleanly', () => {
    expect(formatHumanDateLabel('2026-12-16')).toBe('Dec 16, 2026');
    expect(formatHumanRangeLabel('2026-12-10', '2026-12-16')).toBe('Dec 10–16, 2026');
    expect(formatHumanRangeLabel('2026-11-28', '2026-12-03')).toBe('Nov 28 – Dec 3, 2026');
  });
});
