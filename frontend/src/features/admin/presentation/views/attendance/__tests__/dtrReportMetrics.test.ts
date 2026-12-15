import { describe, expect, it } from 'vitest';
import {
  buildEmployeeDtrTimeline,
  computeNightDiffHours,
  getManilaDayInfo,
  groupDatesIntoMonSunWeeks,
} from '../dtrReportMetrics';
import { enumerateDatesInRange } from '../attendanceDateUtils';

describe('dtrReportMetrics', () => {
  it('computes Night Differential hours (10 PM - 6 AM Manila) accurately', () => {
    // Daytime shift: 10:00 AM - 6:00 PM Manila -> 0h ND
    expect(
      computeNightDiffHours({
        clockInAt: '2026-12-01T02:00:00Z', // 10:00 AM Manila
        clockOutAt: '2026-12-01T10:00:00Z', // 6:00 PM Manila
      })
    ).toBe(0);

    // Jazz Bar evening shift: 4:00 PM - 2:00 AM Manila -> 10:00 PM to 2:00 AM = 4h ND
    expect(
      computeNightDiffHours({
        clockInAt: '2026-12-01T08:00:00Z', // 4:00 PM Manila
        clockOutAt: '2026-12-01T18:00:00Z', // 2:00 AM Manila next day
      })
    ).toBe(4);

    // Full graveyard shift: 10:00 PM - 6:00 AM Manila -> 8h ND
    expect(
      computeNightDiffHours({
        clockInAt: '2026-12-01T14:00:00Z', // 10:00 PM Manila
        clockOutAt: '2026-12-01T22:00:00Z', // 6:00 AM Manila
      })
    ).toBe(8);
  });

  it('groups Dec 2026 dates into Mon-Sun weeks cleanly', () => {
    const dates = enumerateDatesInRange('2026-12-01', '2026-12-31', 31);
    const weeks = groupDatesIntoMonSunWeeks(dates);

    // Dec 1, 2026 is Tuesday -> Week 1 is Tue Dec 1 - Sun Dec 6 (6 days)
    expect(getManilaDayInfo('2026-12-01').dayShort).toBe('Tue');
    expect(weeks[0].dates).toHaveLength(6);
    expect(weeks[0].dates[0].dayShort).toBe('Tue');
    expect(weeks[0].dates[5].dayShort).toBe('Sun');

    // Week 2 is Mon Dec 7 - Sun Dec 13 (7 days)
    expect(weeks[1].dates).toHaveLength(7);
    expect(weeks[1].dates[0].dayShort).toBe('Mon');
    expect(weeks[1].dates[6].dayShort).toBe('Sun');

    // Week 5 ends Thu Dec 31 (4 days)
    expect(weeks).toHaveLength(5);
    expect(weeks[4].dates).toHaveLength(4);
    expect(weeks[4].dates[3].dayShort).toBe('Thu');
  });

  it('builds continuous daily timeline with Weekly, 1st-15th, and 16th-End subtotals', () => {
    const dates = enumerateDatesInRange('2026-12-01', '2026-12-20', 31);
    const timeline = buildEmployeeDtrTimeline({
      dates,
      logs: [
        {
          userId: 'u1',
          name: 'Miles',
          username: 'miles',
          role: 'Bartender',
          isPosUser: true,
          date: '2026-12-05',
          dayName: 'Sat',
          status: 'Completed',
          firstIn: '04:00 PM',
          lastOut: '01:00 AM',
          splitPunches: '04:00 PM -> 01:00 AM',
          regularHours: 8,
          overtimeHours: 1,
          nightDiffHours: 3,
          lateMinutes: 10,
          undertimeMinutes: 0,
          hoursWorked: 9,
        },
        {
          userId: 'u1',
          name: 'Miles',
          username: 'miles',
          role: 'Bartender',
          isPosUser: true,
          date: '2026-12-18',
          dayName: 'Fri',
          status: 'Completed',
          firstIn: '04:00 PM',
          lastOut: '12:00 AM',
          splitPunches: '04:00 PM -> 12:00 AM',
          regularHours: 8,
          overtimeHours: 0,
          nightDiffHours: 2,
          lateMinutes: 0,
          undertimeMinutes: 60,
          hoursWorked: 8,
        },
      ],
    });

    const weekSubtotals = timeline.rows.filter((r) => r.kind === 'week_subtotal');
    const cutoffSubtotals = timeline.rows.filter((r) => r.kind === 'cutoff_subtotal');

    expect(weekSubtotals).toHaveLength(3);
    expect(cutoffSubtotals).toHaveLength(2);
    expect(cutoffSubtotals[0].totalHours).toBe(9);
    expect(cutoffSubtotals[1].totalHours).toBe(8);
    expect(timeline.grandTotal.daysWorked).toBe(2);
    expect(timeline.grandTotal.absentDays).toBe(18);
    expect(timeline.grandTotal.nightDiffHours).toBe(5);
    expect(timeline.grandTotal.lateMinutes).toBe(10);
    expect(timeline.grandTotal.undertimeMinutes).toBe(60);
    expect(timeline.grandTotal.totalHours).toBe(17);
  });
});
