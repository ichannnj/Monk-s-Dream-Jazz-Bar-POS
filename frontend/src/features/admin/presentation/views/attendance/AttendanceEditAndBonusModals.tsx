import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Award, Clock, History, Calendar } from 'lucide-react-native';
import { AdminModal, AdminInput } from '../../components';
import { PosDatePickerModal, PosTimePickerModal, formatTime12h } from '@/features/shared';
import { formatHumanDateLabel } from '@/features/shared/utils/businessDay';
import { adminApi, type StaffMemberAdmin, type AttendancePunchLog } from '../../../data/admin.api';
import { EditingRecordState } from './attendance.types';
import {
  computeHoursBetweenIso,
  computeShiftOvertime,
  manilaDateTimeLocalToIso,
  toManilaDateTimeLocal,
  type OvertimePolicy,
} from './attendanceOvertimeUtils';

interface AttendanceEditAndBonusModalsProps {
  editingRecord: EditingRecordState | null;
  setEditingRecord: React.Dispatch<React.SetStateAction<EditingRecordState | null>>;
  handleSaveRecord: () => void | Promise<void>;
  staffRoster: StaffMemberAdmin[];
  overtimePolicy: OvertimePolicy;
  isSaving?: boolean;
}

export const AttendanceEditAndBonusModals: React.FC<AttendanceEditAndBonusModalsProps> = ({
  editingRecord,
  setEditingRecord,
  handleSaveRecord,
  staffRoster,
  overtimePolicy,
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

  const [pickerTarget, setPickerTarget] = useState<null | {
    field: 'clockInLocal' | 'clockOutLocal';
    kind: 'date' | 'time';
  }>(null);

  const splitLocal = (val: string | undefined, fallbackDate: string) => {
    const [d, t] = (val || '').split('T');
    return {
      date: d && /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : fallbackDate,
      time: t && /^\d{2}:\d{2}/.test(t) ? t.slice(0, 5) : '09:00',
    };
  };

  const liveComputation = useMemo(() => {
    if (!editingRecord || !editingRecord.isPresent) {
      return {
        totalHours: 0,
        regularHours: 0,
        overtimeHours: 0,
      };
    }
    const inIso = manilaDateTimeLocalToIso(editingRecord.clockInLocal);
    const outIso =
      editingRecord.shiftStatus === 'COMPLETED'
        ? manilaDateTimeLocalToIso(editingRecord.clockOutLocal)
        : new Date().toISOString();
    const hours = computeHoursBetweenIso(inIso, outIso);
    return computeShiftOvertime({
      hoursWorked: hours,
      policy: overtimePolicy,
    });
  }, [editingRecord, overtimePolicy]);

  return (
    <>
      <AdminModal
        visible={!!editingRecord}
        onClose={() => setEditingRecord(null)}
        isBusy={isSaving}
        title={`Edit Attendance: ${editingRecord?.displayName || ''}`}
        subtitle={`Role: ${editingRecord?.roleOrTitle || ''} · Date: ${editingRecord?.date || ''}`}
        icon={<Award size={22} color="#810021" />}
        size="md"
        footer={
          <>
            <Pressable
              onPress={() => setEditingRecord(null)}
              disabled={isSaving}
              className={`min-h-[48px] px-5 items-center justify-center rounded-xl bg-stone-100 ${
                isSaving ? 'opacity-40' : 'active:bg-stone-200'
              }`}
            >
              <Text className="text-base font-semibold text-stone-700">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleSaveRecord}
              disabled={isSaving}
              className={`min-h-[48px] px-6 items-center justify-center rounded-xl bg-[#810021] flex-row gap-2 ${
                isSaving ? 'opacity-70' : 'active:opacity-90'
              }`}
            >
              <Text className="text-base font-bold text-white">
                {isSaving ? 'Saving…' : 'Save'}
              </Text>
            </Pressable>
          </>
        }
      >
        {editingRecord && (
          <View className="space-y-4">
            {editingRecord.needsReview && (
              <View className="rounded-xl border border-[#B86B12] bg-[#F5F3EB] p-3.5">
                <Text className="text-base font-bold text-[#B86B12]">
                  Missed Clock-Out Flagged · Enter the actual Clock-Out time below to resolve.
                </Text>
              </View>
            )}

            {/* Shift Status Selector */}
            <View>
              <Text className="mb-2 text-base font-bold text-[#1A1617]">Shift Status</Text>
              <View className="flex-row rounded-xl bg-[#EAE6DA] border border-[#E2DED6] p-1 gap-1">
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
                      onPress={() =>
                        setEditingRecord((prev) =>
                          prev
                            ? {
                                ...prev,
                                shiftStatus: opt.key,
                                isPresent: opt.present,
                                clockInLocal:
                                  opt.present && !prev.clockInLocal
                                    ? `${prev.date}T09:00`
                                    : prev.clockInLocal,
                                clockOutLocal:
                                  opt.key === 'COMPLETED' && !prev.clockOutLocal
                                    ? `${prev.date}T17:00`
                                    : prev.clockOutLocal,
                              }
                            : null
                        )
                      }
                      className={`flex-1 min-h-[48px] items-center justify-center rounded-lg ${
                        isSel ? 'bg-[#F5F3EB] border border-[#E2DED6]' : 'active:opacity-85'
                      }`}
                    >
                      <Text
                        className={`text-base font-bold ${isSel ? 'text-[#810021]' : 'text-[#706864]'}`}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {editingRecord.isPresent && (
              <>
                {/* Exact Clock-In / Clock-Out Time Editor */}
                <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 space-y-3">
                  <View className="flex-row flex-wrap items-center justify-between gap-2">
                    <View className="flex-row items-center gap-1.5">
                      <Clock size={16} color="#810021" />
                      <Text className="text-base font-bold text-[#1A1617]">
                        Shift Timestamps (Manila PHT)
                      </Text>
                    </View>
                    <View className="flex-row gap-2">
                      <Pressable
                        onPress={() =>
                          setEditingRecord((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  shiftStatus: 'COMPLETED',
                                  clockInLocal: prev.clockInLocal || `${prev.date}T09:00`,
                                  clockOutLocal: `${prev.date}T17:00`,
                                }
                              : null
                          )
                        }
                        className="min-h-[48px] items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] px-3.5 active:opacity-85"
                      >
                        <Text className="text-base font-bold text-[#1A1617]">8h Preset</Text>
                      </Pressable>
                      <Pressable
                        onPress={() =>
                          setEditingRecord((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  shiftStatus: 'COMPLETED',
                                  clockOutLocal: toManilaDateTimeLocal(new Date().toISOString()),
                                }
                              : null
                          )
                        }
                        className="min-h-[48px] items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] px-3.5 active:opacity-85"
                      >
                        <Text className="text-base font-bold text-[#810021]">Out = Now</Text>
                      </Pressable>
                    </View>
                  </View>

                  <View className="flex-col sm:flex-row gap-3">
                    <View className="w-full sm:flex-1">
                      <Text className="text-base font-bold text-[#1A1617] mb-1.5">Clock-In</Text>
                      <View className="flex-row gap-2">
                        <Pressable
                          onPress={() => setPickerTarget({ field: 'clockInLocal', kind: 'date' })}
                          className="flex-1 min-h-[48px] px-3 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] flex-row items-center gap-2 active:opacity-80"
                        >
                          <Calendar size={16} color="#810021" />
                          <Text
                            className="text-base font-bold text-[#1A1617]"
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {formatHumanDateLabel(
                              splitLocal(editingRecord.clockInLocal, editingRecord.date).date
                            )}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => setPickerTarget({ field: 'clockInLocal', kind: 'time' })}
                          className="min-h-[48px] px-3.5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] flex-row items-center gap-2 active:opacity-80"
                        >
                          <Clock size={16} color="#810021" />
                          <Text
                            className="text-base font-bold text-[#1A1617]"
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {formatTime12h(
                              splitLocal(editingRecord.clockInLocal, editingRecord.date).time
                            )}
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                    {editingRecord.shiftStatus === 'COMPLETED' && (
                      <View className="w-full sm:flex-1">
                        <Text className="text-base font-bold text-[#1A1617] mb-1.5">Clock-Out</Text>
                        <View className="flex-row gap-2">
                          <Pressable
                            onPress={() =>
                              setPickerTarget({ field: 'clockOutLocal', kind: 'date' })
                            }
                            className="flex-1 min-h-[48px] px-3 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] flex-row items-center gap-2 active:opacity-80"
                          >
                            <Calendar size={16} color="#810021" />
                            <Text
                              className="text-base font-bold text-[#1A1617]"
                              style={{ fontVariant: ['tabular-nums'] }}
                            >
                              {formatHumanDateLabel(
                                splitLocal(editingRecord.clockOutLocal, editingRecord.date).date
                              )}
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() =>
                              setPickerTarget({ field: 'clockOutLocal', kind: 'time' })
                            }
                            className="min-h-[48px] px-3.5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] flex-row items-center gap-2 active:opacity-80"
                          >
                            <Clock size={16} color="#810021" />
                            <Text
                              className="text-base font-bold text-[#1A1617]"
                              style={{ fontVariant: ['tabular-nums'] }}
                            >
                              {formatTime12h(
                                splitLocal(editingRecord.clockOutLocal, editingRecord.date).time
                              )}
                            </Text>
                          </Pressable>
                        </View>
                      </View>
                    )}
                  </View>

                  <View className="flex-row items-center justify-between pt-2 border-t border-[#E2DED6]">
                    <Text
                      className="text-base font-semibold text-[#706864]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      Computed: {liveComputation.totalHours.toFixed(2)}h total (
                      {liveComputation.regularHours.toFixed(2)}h reg ·{' '}
                      {liveComputation.overtimeHours.toFixed(2)}h OT)
                    </Text>
                  </View>
                </View>

                <AdminInput
                  label="Audit Reason / Notes"
                  placeholder="e.g. Forgot to clock out at close, verified by manager"
                  value={editingRecord.editReason}
                  onChangeText={(val: string) =>
                    setEditingRecord((prev) => (prev ? { ...prev, editReason: val } : null))
                  }
                />
              </>
            )}

            {!editingRecord.isPresent && (
              <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
                <Text className="text-base font-bold text-[#1A1617]">Staff Marked Absent</Text>
                <Text className="text-base text-[#706864] mt-1">
                  0.00 hours logged for this shift.
                </Text>
              </View>
            )}

            {punches.length > 0 && (
              <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5">
                <Pressable
                  onPress={() => setShowPunches(!showPunches)}
                  className="min-h-[48px] flex-row items-center justify-between"
                >
                  <View className="flex-row items-center gap-2">
                    <History size={16} color="#706864" />
                    <Text className="text-base font-bold text-[#1A1617]">
                      Punch Audit Trail ({punches.length})
                    </Text>
                  </View>
                  <Text className="text-base font-bold text-[#810021]">
                    {showPunches ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
                {showPunches && (
                  <View className="mt-2 space-y-1.5 border-t border-[#E2DED6] pt-2">
                    {punches.map((p) => (
                      <Text key={p.id} className="text-base text-[#706864]">
                        • {p.punch_type} at {new Date(p.punched_at).toLocaleString()} ({p.source})
                        {p.notes ? ` — ${p.notes}` : ''}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        )}
      </AdminModal>
      {editingRecord && (
        <>
          <PosDatePickerModal
            visible={pickerTarget?.kind === 'date'}
            onClose={() => setPickerTarget(null)}
            title={pickerTarget?.field === 'clockOutLocal' ? 'Clock-Out Date' : 'Clock-In Date'}
            allowedModes={['day']}
            initialMode="day"
            selectedDate={
              pickerTarget
                ? splitLocal(editingRecord[pickerTarget.field], editingRecord.date).date
                : editingRecord.date
            }
            onApply={(sel) => {
              if (!pickerTarget || !sel.date) return;
              const current = splitLocal(editingRecord[pickerTarget.field], editingRecord.date);
              setEditingRecord((prev) =>
                prev ? { ...prev, [pickerTarget.field]: `${sel.date}T${current.time}` } : null
              );
            }}
          />

          <PosTimePickerModal
            visible={pickerTarget?.kind === 'time'}
            onClose={() => setPickerTarget(null)}
            title={pickerTarget?.field === 'clockOutLocal' ? 'Clock-Out Time' : 'Clock-In Time'}
            value={
              pickerTarget
                ? splitLocal(editingRecord[pickerTarget.field], editingRecord.date).time
                : '09:00'
            }
            onApply={(time24) => {
              if (!pickerTarget) return;
              const current = splitLocal(editingRecord[pickerTarget.field], editingRecord.date);
              setEditingRecord((prev) =>
                prev ? { ...prev, [pickerTarget.field]: `${current.date}T${time24}` } : null
              );
            }}
          />
        </>
      )}
    </>
  );
};
