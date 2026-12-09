import type { VenueSettings } from '../../../data/admin.types';

export interface OvertimePolicy {
  standardShiftHours: number;
  graceMinutes: number;
}

export interface ComputedShiftOvertime {
  totalHours: number;
  regularHours: number;
  overtimeHours: number;
}

export const DEFAULT_OVERTIME_POLICY: OvertimePolicy = {
  standardShiftHours: 9,
  graceMinutes: 15,
};

export function extractOvertimePolicy(settings?: Partial<VenueSettings> | null): OvertimePolicy {
  return {
    standardShiftHours: Number(settings?.standard_shift_hours ?? 9) || 9,
    graceMinutes: Number(settings?.overtime_grace_minutes ?? 15) || 0,
  };
}

export function computeHoursBetweenIso(
  startIso?: string | null,
  endIso?: string | null,
  breakMinutes: number = 0
): number {
  if (!startIso || !endIso) return 0;
  const startMs = new Date(startIso).getTime();
  const endMs = new Date(endIso).getTime();
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) return 0;
  const rawHours = (endMs - startMs) / 3600000;
  const netHours = Math.max(0, rawHours - Math.max(0, breakMinutes) / 60);
  return Math.round(netHours * 100) / 100;
}

export function computeShiftOvertime(params: {
  hoursWorked: number;
  policy?: OvertimePolicy;
}): ComputedShiftOvertime {
  const totalHours = Math.max(0, Math.round((params.hoursWorked || 0) * 100) / 100);
  const policy = params.policy || DEFAULT_OVERTIME_POLICY;
  const stdHours = Math.max(1, policy.standardShiftHours);

  const excessMins = (totalHours - stdHours) * 60;
  if (excessMins > policy.graceMinutes) {
    const overtimeHours = Math.round((totalHours - stdHours) * 100) / 100;
    return {
      totalHours,
      regularHours: stdHours,
      overtimeHours,
    };
  }

  return {
    totalHours,
    regularHours: totalHours,
    overtimeHours: 0,
  };
}

/**
 * Computes tardiness in minutes past `shiftStartTime` (HH:mm Manila) + `lateGraceMinutes`.
 * Returns 0 if `trackTardiness` is false or `clockInIso` is missing.
 */
export function computeShiftTardinessMinutes(params: {
  clockInIso?: string | null;
  shiftStartTime?: string;
  lateGraceMinutes?: number;
  trackTardiness?: boolean;
}): number {
  if (params.trackTardiness === false || !params.clockInIso) return 0;
  const clockInMs = new Date(params.clockInIso).getTime();
  if (Number.isNaN(clockInMs)) return 0;

  const [hhStr, mmStr] = (params.shiftStartTime || '16:00').split(':');
  const shiftH = Number(hhStr) || 16;
  const shiftM = Number(mmStr) || 0;
  const grace = Math.max(0, Number(params.lateGraceMinutes ?? 15));

  // Convert clockInMs to Manila (UTC+8)
  const manilaDate = new Date(clockInMs + 8 * 3600000);
  const clockInMins = manilaDate.getUTCHours() * 60 + manilaDate.getUTCMinutes();
  const shiftStartMins = shiftH * 60 + shiftM;

  const diff = clockInMins - shiftStartMins;
  return diff > grace ? diff - grace : 0;
}

/**
 * Computes undertime in minutes below `standardShiftHours`.
 * Returns 0 if `trackTardiness` is false or `hoursWorked <= 0`.
 */
export function computeShiftUndertimeMinutes(params: {
  hoursWorked: number;
  standardShiftHours?: number;
  trackTardiness?: boolean;
}): number {
  if (params.trackTardiness === false || !params.hoursWorked || params.hoursWorked <= 0) return 0;
  const stdMins = Math.max(1, Number(params.standardShiftHours ?? 9)) * 60;
  const workedMins = Math.round(params.hoursWorked * 60);
  return workedMins < stdMins ? stdMins - workedMins : 0;
}

/**
 * Formats an ISO timestamp into `YYYY-MM-DDTHH:mm` in Asia/Manila (UTC+8)
 * for datetime-local inputs.
 */
export function toManilaDateTimeLocal(iso?: string | null): string {
  if (!iso) return '';
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return '';
  const manila = new Date(ms + 8 * 60 * 60 * 1000);
  const y = manila.getUTCFullYear();
  const m = String(manila.getUTCMonth() + 1).padStart(2, '0');
  const d = String(manila.getUTCDate()).padStart(2, '0');
  const hh = String(manila.getUTCHours()).padStart(2, '0');
  const mm = String(manila.getUTCMinutes()).padStart(2, '0');
  return `${y}-${m}-${d}T${hh}:${mm}`;
}

/**
 * Converts a `YYYY-MM-DDTHH:mm` Manila wall-clock string into a UTC ISO string.
 */
export function manilaDateTimeLocalToIso(localStr: string): string | null {
  if (!localStr || !localStr.includes('T')) return null;
  const [datePart, timePart] = localStr.split('T');
  const [y, m, d] = datePart.split('-').map(Number);
  const [hh, mm] = timePart.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;
  const utcMs = Date.UTC(y, m - 1, d, hh, mm) - 8 * 60 * 60 * 1000;
  return new Date(utcMs).toISOString();
}
