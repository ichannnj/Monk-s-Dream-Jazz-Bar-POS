import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { AlertTriangle, Award, Clock, History } from 'lucide-react-native';
import {
  ResponsiveModal,
  PosTimeInput,
  addBusinessDays,
  buildManilaDateTimeLocal,
  format12hDisplay,
  formatHumanDate,
  nudge24hTime,
  shouldDefaultNextDay,
  splitManilaDateTimeLocal,
} from '@/features/shared';
import { AdminInput } from '../../components';
import { adminApi, type AttendancePunchLog } from '../../../data/admin.api';
import { EditingRecordState } from './attendance.types';
import {
  computeHoursBetweenIso,
  computeShiftOvertime,
  manilaDateTimeLocalToIso,
  toManilaDateTimeLocal,
  type OvertimePolicy,
} from './attendanceOvertimeUtils';
import { formatManilaPunchTime } from './attendanceRosterComputations';

interface AttendanceEditAndBonusModalsProps {
  editingRecord: EditingRecordState | null;
  setEditingRecord: React.Dispatch<React.SetStateAction<EditingRecordState | null>>;
  handleSaveRecord: () => void | Promise<void>;
  overtimePolicy: OvertimePolicy;
  venueShiftStartTime?: string;
  isSaving?: boolean;
}

const AUDIT_REASON_PRESETS = [
  'Forgot to clock out',
  'Forgot to clock in',
  'Auto clock-out fix',
  'Break / schedule adjustment',
  'Manual override',
];

export const AttendanceEditAndBonusModals: React.FC<AttendanceEditAndBonusModalsProps> = ({
  editingRecord,
  setEditingRecord,
  handleSaveRecord,
  overtimePolicy,
  venueShiftStartTime = '16:00',
  isSaving = false,
}) => {
  const [punches, setPunches] = useState<AttendancePunchLog[]>([]);
  const [showPunches, setShowPunches] = useState(false);

  useEffect(() => {
    if (!editingRecord) {
      setPunches([]);
      setShowPunches(false);
      return;
    }
    adminApi
      .getAttendancePunches(editingRecord.userId, editingRecord.date)
      .then(setPunches)
      .catch(() => setPunches([]));
  }, [editingRecord?.userId, editingRecord?.date]);

  const clockInParts = useMemo(
    () => splitManilaDateTimeLocal(editingRecord?.clockInLocal, editingRecord?.date || ''),
    [editingRecord?.clockInLocal, editingRecord?.date]
  );

  const clockOutParts = useMemo(
    () => splitManilaDateTimeLocal(editingRecord?.clockOutLocal, editingRecord?.date || ''),
    [editingRecord?.clockOutLocal, editingRecord?.date]
  );

  const liveComputation = useMemo(() => {
    if (!editingRecord || !editingRecord.isPresent) {
      return { totalHours: 0, regularHours: 0, overtimeHours: 0, isInvalidRange: false };
    }
    const inIso = manilaDateTimeLocalToIso(editingRecord.clockInLocal);
    const outIso =
      editingRecord.shiftStatus === 'COMPLETED'
        ? manilaDateTimeLocalToIso(editingRecord.clockOutLocal)
        : new Date().toISOString();

    const isInvalidRange =
      editingRecord.shiftStatus === 'COMPLETED' &&
      Boolean(inIso && outIso) &&
      new Date(outIso!).getTime() <= new Date(inIso!).getTime();

    const hours = isInvalidRange ? 0 : computeHoursBetweenIso(inIso, outIso);
    const ot = computeShiftOvertime({ hoursWorked: hours, policy: overtimePolicy });
    return { ...ot, isInvalidRange };
  }, [editingRecord, overtimePolicy]);

  const hasTimeOrStatusChanged = useMemo(() => {
    if (!editingRecord) return false;
    return (
      editingRecord.shiftStatus !== editingRecord.originalShiftStatus ||
      editingRecord.clockInLocal !== editingRecord.originalClockInLocal ||
      editingRecord.clockOutLocal !== editingRecord.originalClockOutLocal
    );
  }, [editingRecord]);

  const requiresReason = Boolean(
    editingRecord && (editingRecord.needsReview || hasTimeOrStatusChanged)
  );
  const missingReason = Boolean(requiresReason && !editingRecord?.editReason.trim());

  const canSave = Boolean(
    editingRecord &&
    !isSaving &&
    !liveComputation.isInvalidRange &&
    !missingReason &&
    (!editingRecord.isPresent ||
      (Boolean(manilaDateTimeLocalToIso(editingRecord.clockInLocal)) &&
        (editingRecord.shiftStatus !== 'COMPLETED' ||
          Boolean(manilaDateTimeLocalToIso(editingRecord.clockOutLocal)))))
  );

  const nextDayLabel = editingRecord
    ? formatHumanDate(addBusinessDays(editingRecord.date, 1)).slice(0, 11)
    : '';
  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  const updateClockInTime = (nextTime24: string) => {
    setEditingRecord((prev) => {
      if (!prev) return null;
      const nextInLocal = buildManilaDateTimeLocal(prev.date, nextTime24, false);
      const outParts = splitManilaDateTimeLocal(prev.clockOutLocal, prev.date);
      let nextOutLocal = prev.clockOutLocal;
      if (prev.shiftStatus === 'COMPLETED' && outParts.time24) {
        const autoNextDay = shouldDefaultNextDay(nextTime24, outParts.time24);
        nextOutLocal = buildManilaDateTimeLocal(prev.date, outParts.time24, autoNextDay);
      }
      return { ...prev, clockInLocal: nextInLocal, clockOutLocal: nextOutLocal };
    });
  };

  const updateClockOutTime = (nextTime24: string, explicitNextDay?: boolean) => {
    setEditingRecord((prev) => {
      if (!prev) return null;
      const inParts = splitManilaDateTimeLocal(prev.clockInLocal, prev.date);
      const isNextDay =
        explicitNextDay !== undefined
          ? explicitNextDay
          : shouldDefaultNextDay(inParts.time24 || venueShiftStartTime, nextTime24);
      return {
        ...prev,
        clockOutLocal: buildManilaDateTimeLocal(prev.date, nextTime24, isNextDay),
      };
    });
  };

  const applyStandardShift = () => {
    setEditingRecord((prev) => {
      if (!prev) return null;
      const inParts = splitManilaDateTimeLocal(prev.clockInLocal, prev.date);
      const start24 = inParts.time24 || venueShiftStartTime;
      const stdMins = Math.round((overtimePolicy.standardShiftHours || 9) * 60);
      const { time24: end24, dayDelta } = nudge24hTime(start24, stdMins);
      return {
        ...prev,
        shiftStatus: 'COMPLETED',
        isPresent: true,
        clockInLocal: buildManilaDateTimeLocal(prev.date, start24, false),
        clockOutLocal: buildManilaDateTimeLocal(prev.date, end24, dayDelta > 0),
      };
    });
  };

  return (
    <ResponsiveModal
      visible={Boolean(editingRecord)}
      onClose={() => setEditingRecord(null)}
      closeDisabled={isSaving}
      title={`Edit Attendance: ${editingRecord?.displayName || ''}`}
      subtitle={`${editingRecord?.roleOrTitle || ''} · ${formatHumanDate(editingRecord?.date)}`}
      headerIcon={<Award size={20} color="#810021" />}
      size="md"
      footer={
        <View className="w-full flex-row items-center justify-end gap-3">
          <Pressable
            onPress={() => setEditingRecord(null)}
            disabled={isSaving}
            style={touchStyle}
            className={`min-h-[48px] px-5 items-center justify-center rounded-xl bg-ledger-canvas border border-ledger-border ${
              isSaving ? 'opacity-40' : 'active:opacity-80'
            }`}
          >
            <Text className="text-base font-bold text-ledger-ink">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSaveRecord}
            disabled={!canSave}
            style={touchStyle}
            className={`min-h-[48px] px-6 items-center justify-center rounded-xl bg-velvet ${
              !canSave ? 'opacity-45' : 'active:opacity-90'
            }`}
          >
            <Text className="text-base font-bold text-ledger-surface">
              {isSaving ? 'Saving…' : 'Save Shift'}
            </Text>
          </Pressable>
        </View>
      }
    >
      {editingRecord && (
        <View className="gap-4">
          {editingRecord.needsReview && (
            <View className="rounded-xl border border-status-prep bg-status-prep-subtle p-3.5 flex-row items-start gap-2.5">
              <AlertTriangle size={20} color="#B86B12" aria-hidden={true} />
              <Text className="flex-1 text-base font-bold text-status-prep">
                Missed Clock-Out Flagged · Set the actual Clock-Out time below to resolve.
              </Text>
            </View>
          )}

          {/* Shift Status Segmented Control */}
          <View>
            <Text className="mb-2 text-base font-bold text-ledger-ink">Shift Status</Text>
            <View className="flex-row rounded-xl bg-ledger-canvas border border-ledger-border p-1 gap-1">
              {(
                [
                  { key: 'CLOCKED_IN', label: 'Clocked In', present: true },
                  { key: 'COMPLETED', label: 'Completed', present: true },
                  { key: 'ABSENT', label: 'Absent', present: false },
                ] as const
              ).map((opt) => {
                const isSel = editingRecord.shiftStatus === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    style={touchStyle}
                    onPress={() =>
                      setEditingRecord((prev) => {
                        if (!prev) return null;
                        const inParts = splitManilaDateTimeLocal(prev.clockInLocal, prev.date);
                        const start24 = inParts.time24 || venueShiftStartTime;
                        const stdMins = Math.round((overtimePolicy.standardShiftHours || 9) * 60);
                        const { time24: defaultOut24, dayDelta } = nudge24hTime(start24, stdMins);
                        return {
                          ...prev,
                          shiftStatus: opt.key,
                          isPresent: opt.present,
                          clockInLocal:
                            opt.present && !prev.clockInLocal
                              ? buildManilaDateTimeLocal(prev.date, start24, false)
                              : prev.clockInLocal,
                          clockOutLocal:
                            opt.key === 'COMPLETED' && !prev.clockOutLocal
                              ? buildManilaDateTimeLocal(prev.date, defaultOut24, dayDelta > 0)
                              : prev.clockOutLocal,
                          editReason:
                            prev.needsReview && !prev.editReason
                              ? 'Auto clock-out fix'
                              : prev.editReason,
                        };
                      })
                    }
                    className={`flex-1 min-h-[48px] items-center justify-center rounded-lg ${
                      isSel ? 'bg-ledger-surface border border-ledger-border' : 'active:opacity-80'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${isSel ? 'text-velvet' : 'text-ledger-muted'}`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {editingRecord.isPresent ? (
            <>
              {/* Shift Timestamps Card */}
              <View className="rounded-xl border border-ledger-border bg-ledger-card p-3.5 gap-3.5">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <View className="flex-row items-center gap-2">
                    <Clock size={18} color="#810021" aria-hidden={true} />
                    <Text className="text-base font-bold text-ledger-ink">
                      Shift Times (Manila PHT)
                    </Text>
                  </View>

                  <View className="flex-row flex-wrap gap-2">
                    <Pressable
                      onPress={applyStandardShift}
                      style={touchStyle}
                      className="min-h-[48px] px-3.5 items-center justify-center rounded-xl border border-ledger-border bg-ledger-canvas active:opacity-80"
                    >
                      <Text className="text-base font-bold text-ledger-ink">
                        +{overtimePolicy.standardShiftHours}h Shift
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        const nowLocal = toManilaDateTimeLocal(new Date().toISOString());
                        setEditingRecord((prev) =>
                          prev
                            ? {
                                ...prev,
                                shiftStatus: 'COMPLETED',
                                isPresent: true,
                                clockOutLocal: nowLocal,
                              }
                            : null
                        );
                      }}
                      style={touchStyle}
                      className="min-h-[48px] px-3.5 items-center justify-center rounded-xl border border-velvet bg-velvet-subtle active:opacity-80"
                    >
                      <Text className="text-base font-bold text-velvet">Out = Now</Text>
                    </Pressable>
                  </View>
                </View>

                <PosTimeInput
                  label="Clock-In"
                  value={clockInParts.time24 || venueShiftStartTime}
                  onChange={updateClockInTime}
                  required
                />

                {editingRecord.shiftStatus === 'COMPLETED' && (
                  <PosTimeInput
                    label="Clock-Out"
                    value={clockOutParts.time24 || '01:00'}
                    onChange={(t) => updateClockOutTime(t)}
                    showNextDayToggle
                    isNextDay={clockOutParts.isNextDay}
                    onToggleNextDay={(next) =>
                      updateClockOutTime(clockOutParts.time24 || '01:00', next)
                    }
                    nextDayDateLabel={nextDayLabel}
                    error={
                      liveComputation.isInvalidRange
                        ? 'Clock-Out must be later than Clock-In. Toggle +1d if this shift ended after midnight.'
                        : undefined
                    }
                    required
                  />
                )}

                {/* Live Shift Timeline & Duration Summary */}
                <View className="rounded-xl bg-ledger-canvas border border-ledger-border p-3 gap-2">
                  <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <Text className="text-base font-bold text-ledger-ink tabular-nums">
                      {format12hDisplay(clockInParts.time24)} →{' '}
                      {editingRecord.shiftStatus === 'COMPLETED'
                        ? `${format12hDisplay(clockOutParts.time24)}${clockOutParts.isNextDay ? ' (+1d)' : ''}`
                        : 'Active (Now)'}
                    </Text>
                    <Text className="text-base font-black text-velvet tabular-nums">
                      {liveComputation.totalHours.toFixed(2)}h total
                    </Text>
                  </View>
                  <Text className="text-base text-ledger-muted tabular-nums">
                    {liveComputation.regularHours.toFixed(2)}h regular ·{' '}
                    {liveComputation.overtimeHours.toFixed(2)}h overtime
                  </Text>

                  {liveComputation.totalHours > 14 && (
                    <View className="mt-1 rounded-lg border border-status-prep bg-status-prep-subtle p-2.5 flex-row items-center gap-2">
                      <AlertTriangle size={16} color="#B86B12" aria-hidden={true} />
                      <Text className="flex-1 text-base font-semibold text-status-prep">
                        Long shift ({liveComputation.totalHours.toFixed(1)}h) — double-check AM/PM
                        and +1d toggle.
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              {/* 1-Tap Audit Reason Chips + Custom Input */}
              <View className="gap-2">
                <Text className="text-base font-bold text-ledger-ink">
                  Audit Reason{' '}
                  {requiresReason ? <Text className="text-status-error">*</Text> : null}
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {AUDIT_REASON_PRESETS.map((preset) => {
                    const active = editingRecord.editReason.trim() === preset;
                    return (
                      <Pressable
                        key={preset}
                        onPress={() =>
                          setEditingRecord((prev) =>
                            prev ? { ...prev, editReason: preset } : null
                          )
                        }
                        style={touchStyle}
                        className={`min-h-[48px] px-3.5 rounded-xl border items-center justify-center ${
                          active
                            ? 'bg-velvet border-velvet'
                            : 'bg-ledger-canvas border-ledger-border active:opacity-80'
                        }`}
                      >
                        <Text
                          className={`text-base font-bold ${
                            active ? 'text-ledger-surface' : 'text-ledger-ink'
                          }`}
                        >
                          {preset}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                <AdminInput
                  placeholder="Or type custom audit reason…"
                  value={editingRecord.editReason}
                  onChangeText={(val: string) =>
                    setEditingRecord((prev) => (prev ? { ...prev, editReason: val } : null))
                  }
                  error={
                    missingReason
                      ? 'Select or enter an audit reason for this adjustment.'
                      : undefined
                  }
                />
              </View>

              <AdminInput
                label="Shift Notes (Optional)"
                placeholder="e.g. Stayed late for band load-out"
                value={editingRecord.notes}
                onChangeText={(val: string) =>
                  setEditingRecord((prev) => (prev ? { ...prev, notes: val } : null))
                }
              />
            </>
          ) : (
            <View className="rounded-xl border border-ledger-border bg-ledger-canvas p-4">
              <Text className="text-base font-bold text-ledger-ink">Staff Marked Absent</Text>
              <Text className="text-base text-ledger-muted mt-1">
                0.00 hours logged for this shift.
              </Text>
            </View>
          )}

          {/* Manila 12h Punch Audit Trail */}
          {punches.length > 0 && (
            <View className="rounded-xl border border-ledger-border bg-ledger-card p-3.5">
              <Pressable
                onPress={() => setShowPunches(!showPunches)}
                style={touchStyle}
                className="min-h-[48px] flex-row items-center justify-between"
              >
                <View className="flex-row items-center gap-2">
                  <History size={18} color="#706864" aria-hidden={true} />
                  <Text className="text-base font-bold text-ledger-ink">
                    Punch Audit Trail ({punches.length})
                  </Text>
                </View>
                <Text className="text-base font-bold text-velvet">
                  {showPunches ? 'Hide' : 'Show'}
                </Text>
              </Pressable>
              {showPunches && (
                <View className="mt-2 gap-2 border-t border-ledger-border pt-3">
                  {punches.map((p) => {
                    const isIn = p.punch_type === 'CLOCK_IN';
                    return (
                      <View
                        key={p.id}
                        className="flex-row items-center justify-between gap-2 rounded-lg bg-ledger-canvas px-3 py-2"
                      >
                        <View className="flex-row items-center gap-2">
                          <View
                            className={`rounded-md px-2 py-0.5 ${
                              isIn ? 'bg-status-ready-subtle' : 'bg-velvet-subtle'
                            }`}
                          >
                            <Text
                              className={`text-base font-bold ${
                                isIn ? 'text-status-ready' : 'text-velvet'
                              }`}
                            >
                              {isIn ? 'IN' : 'OUT'}
                            </Text>
                          </View>
                          <Text className="text-base font-bold text-ledger-ink tabular-nums">
                            {formatManilaPunchTime(p.punched_at) || '—'}
                          </Text>
                        </View>
                        <Text className="text-base text-ledger-muted capitalize">{p.source}</Text>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </View>
      )}
    </ResponsiveModal>
  );
};
