import { describe, it, expect } from 'vitest';
import {
  buildManilaDateTimeLocal,
  format12hDisplay,
  format12hTo24h,
  generateCalendarMatrix,
  nudge24hTime,
  parse24hTo12h,
  shouldDefaultNextDay,
  splitManilaDateTimeLocal,
} from '../timeInputUtils';

describe('timeInputUtils', () => {
  it('converts 24h <-> 12h AM/PM accurately including midnight and noon', () => {
    expect(parse24hTo12h('00:00')).toEqual({ hour12: '12', minute: '00', period: 'AM' });
    expect(parse24hTo12h('12:00')).toEqual({ hour12: '12', minute: '00', period: 'PM' });
    expect(parse24hTo12h('16:15')).toEqual({ hour12: '04', minute: '15', period: 'PM' });
    expect(parse24hTo12h('01:30')).toEqual({ hour12: '01', minute: '30', period: 'AM' });

    expect(format12hTo24h(12, 0, 'AM')).toBe('00:00');
    expect(format12hTo24h(12, 0, 'PM')).toBe('12:00');
    expect(format12hTo24h(4, 15, 'PM')).toBe('16:15');
    expect(format12hTo24h(1, 30, 'AM')).toBe('01:30');
    expect(format12hDisplay('16:00')).toBe('4:00 PM');
  });

  it('nudges 24h time across midnight with dayDelta', () => {
    expect(nudge24hTime('23:45', 30)).toEqual({ time24: '00:15', dayDelta: 1 });
    expect(nudge24hTime('00:15', -30)).toEqual({ time24: '23:45', dayDelta: -1 });
    expect(nudge24hTime('16:00', 15)).toEqual({ time24: '16:15', dayDelta: 0 });
  });

  it('builds and splits Manila overnight shift timestamps accurately', () => {
    const local = buildManilaDateTimeLocal('2026-12-15', '01:30', true);
    expect(local).toBe('2026-12-16T01:30');
    expect(splitManilaDateTimeLocal(local, '2026-12-15')).toEqual({
      time24: '01:30',
      isNextDay: true,
      date: '2026-12-16',
    });
    expect(shouldDefaultNextDay('16:00', '01:30')).toBe(true);
    expect(shouldDefaultNextDay('09:00', '17:00')).toBe(false);
  });

  it('generates a fixed 42-cell (6-row) calendar matrix for Monday-first and Sunday-first', () => {
    const decMonFirst = generateCalendarMatrix(2026, 11, 1); // Dec 2026 starts on Tue
    expect(decMonFirst).toHaveLength(42);
    expect(decMonFirst[0].dateString).toBe('2026-11-30');
    expect(decMonFirst[0].isCurrentMonth).toBe(false);
    expect(decMonFirst[1].dateString).toBe('2026-12-01');
    expect(decMonFirst[1].isCurrentMonth).toBe(true);

    const decSunFirst = generateCalendarMatrix(2026, 11, 0);
    expect(decSunFirst).toHaveLength(42);
    expect(decSunFirst[0].dateString).toBe('2026-11-29');
    expect(decSunFirst[2].dateString).toBe('2026-12-01');
  });
});
