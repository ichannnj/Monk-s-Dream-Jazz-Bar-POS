import { describe, it, expect } from 'vitest';
import { computeAttendanceDateRange } from '../attendanceDateUtils';

describe('computeAttendanceDateRange', () => {
  it('handles custom_range and normalizes reversed dates', () => {
    const res = computeAttendanceDateRange(
      'custom_range',
      '2026-12-16',
      '2026-12-16',
      null,
      { year: 2026, month: 11 },
      { start: '2026-12-14', end: '2026-12-10' }
    );
    expect(res.start).toBe('2026-12-10');
    expect(res.end).toBe('2026-12-14');
    expect(res.label).toBe('Dec 10–14, 2026');
    expect(res.isSingleDay).toBe(false);
  });

  it('marks single-day custom_range as isSingleDay', () => {
    const res = computeAttendanceDateRange(
      'custom_range',
      '2026-12-16',
      '2026-12-16',
      null,
      { year: 2026, month: 11 },
      { start: '2026-12-12', end: '2026-12-12' }
    );
    expect(res.isSingleDay).toBe(true);
    expect(res.label).toBe('Dec 12, 2026');
  });
});
