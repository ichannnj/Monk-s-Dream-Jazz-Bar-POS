import { describe, it, expect } from 'vitest';
import {
  computeHoursBetweenIso,
  computeShiftOvertime,
  manilaDateTimeLocalToIso,
  toManilaDateTimeLocal,
  type OvertimePolicy,
} from '../attendanceOvertimeUtils';

describe('attendanceOvertimeUtils', () => {
  const defaultPolicy: OvertimePolicy = {
    standardShiftHours: 9,
    graceMinutes: 15,
  };

  it('computes overnight shift duration accurately', () => {
    const start = manilaDateTimeLocalToIso('2026-11-24T18:00');
    const end = manilaDateTimeLocalToIso('2026-11-25T02:30');
    expect(computeHoursBetweenIso(start, end)).toBe(8.5);
  });

  it('round-trips Manila datetime-local strings', () => {
    const iso = manilaDateTimeLocalToIso('2026-11-24T21:45');
    expect(iso).toBeTruthy();
    expect(toManilaDateTimeLocal(iso)).toBe('2026-11-24T21:45');
  });

  it('respects overtime grace period for pure time tracking', () => {
    const withinGrace = computeShiftOvertime({
      hoursWorked: 9.2, // 12 mins over 9h (< 15m grace)
      policy: defaultPolicy,
    });
    expect(withinGrace.regularHours).toBe(9.2);
    expect(withinGrace.overtimeHours).toBe(0);

    const pastGrace = computeShiftOvertime({
      hoursWorked: 10.5,
      policy: defaultPolicy,
    });
    expect(pastGrace.regularHours).toBe(9);
    expect(pastGrace.overtimeHours).toBe(1.5);
  });
});
