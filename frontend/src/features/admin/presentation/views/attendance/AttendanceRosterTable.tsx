import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Users, FileText, CheckCircle2, Clock, Edit3 } from 'lucide-react-native';
import { adminApi, type AttendanceRecordAdmin } from '../../../data/admin.api';
import { toast } from '@/features/shared/toast/useToastStore';
import { SingleDayStaffItem, MultiDayAggregateItem, EditingRecordState } from './attendance.types';
import { DateRangeResult } from './attendanceDateUtils';
import { toManilaDateTimeLocal } from './attendanceOvertimeUtils';
import { formatManilaPunchTime } from './attendanceRosterComputations';

const ProportionalHoursBar: React.FC<{
  regularHours: number;
  overtimeHours: number;
  maxScaleHours: number;
}> = ({ regularHours, overtimeHours, maxScaleHours }) => {
  const safeMax = Math.max(maxScaleHours, 1);
  const regPct = Math.min(100, Math.max(0, (regularHours / safeMax) * 100));
  const otPct = Math.min(100 - regPct, Math.max(0, (overtimeHours / safeMax) * 100));

  return (
    <View className="w-full sm:w-44">
      <View className="h-2.5 w-full rounded-full bg-[#EAE6DA] overflow-hidden flex-row">
        {regPct > 0 && <View className="h-full bg-[#1A1617]" style={{ width: `${regPct}%` }} />}
        {otPct > 0 && <View className="h-full bg-[#810021]" style={{ width: `${otPct}%` }} />}
      </View>
      <View className="flex-row justify-between mt-1 gap-2">
        <Text
          className="text-base font-medium text-[#706864]"
          style={{ fontVariant: ['tabular-nums'] }}
        >
          Reg {regularHours.toFixed(1)}h
        </Text>
        {overtimeHours > 0 && (
          <Text
            className="text-base font-bold text-[#810021]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            +{overtimeHours.toFixed(1)}h OT
          </Text>
        )}
      </View>
    </View>
  );
};

interface AttendanceRosterTableProps {
  dateRange: DateRangeResult;
  filteredSingleDayList: SingleDayStaffItem[];
  multiDayAggregates: MultiDayAggregateItem[];
  attendanceRecords?: AttendanceRecordAdmin[];
  loadData: () => void;
  setEditingRecord: (rec: EditingRecordState | null) => void;
  isReadOnly?: boolean;
}

export const AttendanceRosterTable: React.FC<AttendanceRosterTableProps> = ({
  dateRange,
  filteredSingleDayList,
  multiDayAggregates,
  attendanceRecords = [],
  loadData,
  setEditingRecord,
  isReadOnly = false,
}) => {
  if (dateRange.isSingleDay) {
    const maxSingleDayHours = Math.max(8, ...filteredSingleDayList.map((i) => i.hoursWorked || 0));

    return (
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-3 sm:p-5">
        {filteredSingleDayList.length === 0 ? (
          <View className="py-10 items-center justify-center">
            <Users size={32} color="#706864" />
            <Text className="mt-2 text-base font-bold text-[#1A1617]">No records found</Text>
          </View>
        ) : (
          <View className="space-y-3">
            {filteredSingleDayList.map((item) => {
              const isClockedIn = item.shiftStatus === 'CLOCKED_IN';
              const isCompleted = item.shiftStatus === 'COMPLETED';
              const roleDisplay = item.staff.is_workflow_staff
                ? item.staff.job_title || item.staff.role
                : item.staff.job_title || 'Support Personnel';

              const initials =
                (item.staff.display_name || '')
                  .replace(/[^a-zA-Z\s]/g, '')
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase() || 'ST';

              const inTimeFormatted = formatManilaPunchTime(item.firstClockInAt || item.clockInAt);
              const outTimeFormatted = formatManilaPunchTime(item.clockOutAt);

              return (
                <View
                  key={item.staff.id}
                  className={`flex-col md:flex-row md:items-center justify-between rounded-xl border p-3.5 sm:p-4 gap-3 ${
                    isClockedIn
                      ? 'border-[#810021]/40 bg-[#EAE6DA]'
                      : isCompleted
                        ? 'border-[#E2DED6] bg-[#F5F3EB]'
                        : 'border-[#E2DED6] bg-[#F5F3EB]'
                  }`}
                >
                  {/* Left: Staff Identity & Role */}
                  <View className="flex-row items-start sm:items-center gap-3 flex-1 min-w-0">
                    <View
                      className={`h-11 w-11 items-center justify-center rounded-xl border ${
                        isClockedIn
                          ? 'bg-[#810021] border-[#810021]'
                          : 'bg-[#F5F3EB] border-[#E2DED6]'
                      }`}
                    >
                      <Text
                        className={`text-base font-bold ${
                          isClockedIn ? 'text-white' : 'text-[#1A1617]'
                        }`}
                      >
                        {initials}
                      </Text>
                    </View>

                    <View className="flex-1 min-w-0">
                      <View className="flex-row flex-wrap items-center gap-2">
                        <Text className="text-base font-bold text-[#1A1617]">
                          {item.staff.display_name}
                        </Text>
                        <View className="rounded-full bg-[#F5F3EB] px-2.5 py-0.5 border border-[#E2DED6]">
                          <Text className="text-base font-semibold text-[#1A1617] capitalize">
                            {roleDisplay}
                          </Text>
                        </View>
                        {item.needsReview && (
                          <View className="rounded-full bg-[#F5F3EB] border border-[#B86B12] px-2.5 py-0.5">
                            <Text className="text-base font-bold text-[#B86B12]">
                              Needs Review · Missed Out
                            </Text>
                          </View>
                        )}
                        {item.editedAt && (
                          <View className="rounded-full bg-[#F5F3EB] border border-[#E2DED6] px-2.5 py-0.5">
                            <Text className="text-base font-semibold text-[#706864]">
                              Admin Edited
                            </Text>
                          </View>
                        )}
                      </View>

                      {/* Punch & Shift Status Line */}
                      <View className="mt-1 flex-row items-center flex-wrap gap-2">
                        {isClockedIn && (
                          <View className="flex-row items-center">
                            <View className="h-2 w-2 rounded-full bg-[#810021] mr-2" />
                            <Text
                              className="text-base font-bold text-[#810021]"
                              style={{ fontVariant: ['tabular-nums'] }}
                            >
                              In since {inTimeFormatted} ({item.hoursWorked}h)
                            </Text>
                          </View>
                        )}

                        {isCompleted && (
                          <View className="flex-row items-center">
                            <View className="h-2 w-2 rounded-full bg-[#706864] mr-2" />
                            <Text
                              className="text-base font-medium text-[#1A1617]"
                              style={{ fontVariant: ['tabular-nums'] }}
                            >
                              {inTimeFormatted} – {outTimeFormatted} ({item.hoursWorked}h)
                            </Text>
                          </View>
                        )}

                        {!item.isPresent && (
                          <Text className="text-base text-[#706864] font-medium">
                            Not clocked in
                          </Text>
                        )}

                        {item.splitPunches && item.splitPunches !== '—' && (
                          <Text
                            className="text-base text-[#706864] font-medium"
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            Punches: {item.splitPunches}
                          </Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Right: Proportional Hours Bar, Total & Actions */}
                  <View className="flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 pt-3 md:pt-0 border-t border-[#E2DED6] md:border-t-0">
                    <View className="flex-row items-center justify-between sm:justify-end gap-3 flex-1 sm:flex-initial">
                      {item.isPresent && (
                        <View className="flex-1 sm:flex-initial">
                          <ProportionalHoursBar
                            regularHours={item.regularHours}
                            overtimeHours={item.overtimeHours}
                            maxScaleHours={maxSingleDayHours}
                          />
                        </View>
                      )}
                      <View className="items-end min-w-[60px]">
                        <Text
                          className="text-lg font-black text-[#1A1617]"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {item.isPresent ? `${item.hoursWorked.toFixed(1)}h` : '—'}
                        </Text>
                      </View>
                    </View>

                    {/* Interactive Buttons (Hidden in Read-Only Audit Mode) */}
                    {!isReadOnly && (
                      <View className="flex-row flex-wrap items-center justify-between sm:justify-end gap-2 no-print">
                        {!item.isPresent ? (
                          <Pressable
                            onPress={async () => {
                              try {
                                await adminApi.adminUpsertAttendance({
                                  userId: item.staff.id,
                                  date: dateRange.start,
                                  isPresent: true,
                                  shiftStatus: 'CLOCKED_IN',
                                });
                                toast.success(`Clocked in ${item.staff.display_name}`);
                                loadData();
                              } catch (err: any) {
                                toast.error(err?.message || 'Clock-in failed');
                              }
                            }}
                            className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl bg-[#810021] active:opacity-90"
                          >
                            <CheckCircle2 size={16} color="#F5F3EB" />
                            <Text className="ml-1.5 text-base font-bold text-[#F5F3EB]">
                              Clock In
                            </Text>
                          </Pressable>
                        ) : isClockedIn ? (
                          <Pressable
                            onPress={async () => {
                              try {
                                await adminApi.adminUpsertAttendance({
                                  userId: item.staff.id,
                                  date: dateRange.start,
                                  isPresent: true,
                                  shiftStatus: 'COMPLETED',
                                });
                                toast.success(`Completed shift for ${item.staff.display_name}`);
                                loadData();
                              } catch (err: any) {
                                toast.error(err?.message || 'Clock-out failed');
                              }
                            }}
                            className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl bg-[#810021] active:opacity-90"
                          >
                            <Clock size={16} color="#F5F3EB" />
                            <Text className="ml-1.5 text-base font-bold text-[#F5F3EB]">
                              Clock Out
                            </Text>
                          </Pressable>
                        ) : isCompleted ? (
                          <Pressable
                            onPress={async () => {
                              try {
                                await adminApi.adminUpsertAttendance({
                                  userId: item.staff.id,
                                  date: dateRange.start,
                                  isPresent: true,
                                  shiftStatus: 'CLOCKED_IN',
                                });
                                toast.success(`Resumed shift for ${item.staff.display_name}`);
                                loadData();
                              } catch (err: any) {
                                toast.error(err?.message || 'Resume failed');
                              }
                            }}
                            className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-85"
                          >
                            <CheckCircle2 size={16} color="#810021" />
                            <Text className="ml-1.5 text-base font-bold text-[#810021]">
                              Resume
                            </Text>
                          </Pressable>
                        ) : null}

                        {/* Adjust / OT Dialog */}
                        <Pressable
                          onPress={() => {
                            const clockInLocal = toManilaDateTimeLocal(item.clockInAt);
                            const clockOutLocal = toManilaDateTimeLocal(item.clockOutAt);
                            setEditingRecord({
                              userId: item.staff.id,
                              displayName: item.staff.display_name,
                              roleOrTitle: item.staff.job_title || item.staff.role,
                              isPosUser: item.staff.is_workflow_staff,
                              date: dateRange.start,
                              isPresent: item.isPresent,
                              shiftStatus: item.shiftStatus,
                              clockInLocal,
                              clockOutLocal,
                              originalClockInLocal: clockInLocal,
                              originalClockOutLocal: clockOutLocal,
                              originalShiftStatus: item.shiftStatus,
                              notes: item.notes,
                              editReason: item.editReason || '',
                              needsReview: item.needsReview,
                            });
                          }}
                          className={`flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border ${
                            item.needsReview
                              ? 'border-[#B86B12] bg-[#F5F3EB] active:opacity-85'
                              : 'border-[#E2DED6] bg-[#F5F3EB] active:opacity-85'
                          }`}
                        >
                          <Edit3 size={16} color="#1A1617" />
                          <Text className="ml-1.5 text-base font-bold text-[#1A1617]">
                            {item.needsReview ? 'Fix Times' : 'Adjust'}
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    );
  }

  // Multi-day Summary Ledger
  const maxMultiDayHours = Math.max(8, ...multiDayAggregates.map((i) => i.hoursLogged || 0));

  return (
    <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-3 sm:p-5">
      {multiDayAggregates.length === 0 ? (
        <View className="py-10 items-center justify-center">
          <FileText size={32} color="#706864" />
          <Text className="mt-2 text-base font-bold text-[#1A1617]">No shift records found</Text>
        </View>
      ) : (
        <View className="space-y-3">
          {multiDayAggregates.map((item) => {
            const initials =
              (item.staff.display_name || '')
                .replace(/[^a-zA-Z\s]/g, '')
                .split(/\s+/)
                .filter(Boolean)
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase() || 'ST';

            return (
              <View
                key={item.staff.id}
                className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 sm:p-4 gap-3"
              >
                <View className="flex-col md:flex-row md:items-center justify-between gap-3">
                  <View className="flex-row items-center gap-3 min-w-0">
                    <View className="h-11 w-11 items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6]">
                      <Text className="text-base font-bold text-[#1A1617]">{initials}</Text>
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text className="text-base font-bold text-[#1A1617]">
                        {item.staff.display_name}
                      </Text>
                      <Text className="text-base text-[#706864] capitalize">
                        {item.staff.job_title || item.staff.role}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-col sm:flex-row sm:items-center justify-between md:justify-end gap-3 pt-2 md:pt-0 border-t border-[#E2DED6] md:border-t-0">
                    <Text
                      className="text-base font-bold text-[#1A1617]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {item.shiftsWorked} shifts
                    </Text>

                    <View className="flex-1 sm:flex-initial">
                      <ProportionalHoursBar
                        regularHours={item.regularHoursSum}
                        overtimeHours={item.overtimeHoursSum}
                        maxScaleHours={maxMultiDayHours}
                      />
                    </View>

                    <View className="items-start sm:items-end min-w-[70px]">
                      <Text
                        className="text-lg font-black text-[#810021]"
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {item.hoursLogged.toFixed(1)}h
                      </Text>
                    </View>
                  </View>
                </View>

                {item.dailyBreakdown.length > 0 && (
                  <View className="flex-row flex-wrap gap-2">
                    {item.dailyBreakdown.map((d) => {
                      const handleEditDay = () => {
                        if (isReadOnly) return;
                        const rec = attendanceRecords.find(
                          (r) => r.user_id === item.staff.id && r.date === d.date
                        );
                        const isPresent = rec ? rec.is_present : false;
                        const shiftStatus: 'CLOCKED_IN' | 'COMPLETED' | 'ABSENT' = rec
                          ? (rec.shift_status as any) || (rec.is_present ? 'CLOCKED_IN' : 'ABSENT')
                          : 'ABSENT';
                        const clockInLocal = toManilaDateTimeLocal(rec?.clock_in_at);
                        const clockOutLocal = toManilaDateTimeLocal(rec?.clock_out_at);

                        setEditingRecord({
                          userId: item.staff.id,
                          displayName: item.staff.display_name,
                          roleOrTitle: item.staff.job_title || item.staff.role,
                          isPosUser: item.staff.is_workflow_staff,
                          date: d.date,
                          isPresent,
                          shiftStatus,
                          clockInLocal,
                          clockOutLocal,
                          originalClockInLocal: clockInLocal,
                          originalClockOutLocal: clockOutLocal,
                          originalShiftStatus: shiftStatus,
                          notes: rec?.notes || '',
                          editReason: rec?.edit_reason || '',
                          needsReview: Boolean(rec?.needs_review),
                        });
                      };

                      const pillClass = `min-h-[48px] justify-center rounded-xl border px-3 py-1.5 ${
                        d.isPresent
                          ? d.overtimeHours > 0
                            ? 'border-[#810021]/40 bg-[#EAE6DA]'
                            : 'border-[#E2DED6] bg-[#F5F3EB]'
                          : 'border-[#E2DED6] bg-[#F5F3EB] opacity-70'
                      } ${!isReadOnly ? 'active:opacity-80' : ''}`;

                      const content = (
                        <>
                          <Text className="text-base font-semibold text-[#706864]">
                            {d.shortLabel}
                          </Text>
                          <Text
                            className={`text-base font-bold ${
                              d.isPresent
                                ? d.overtimeHours > 0
                                  ? 'text-[#810021]'
                                  : 'text-[#1A1617]'
                                : 'text-[#706864]'
                            }`}
                            style={{ fontVariant: ['tabular-nums'] }}
                          >
                            {d.isPresent ? `${d.hoursWorked.toFixed(1)}h` : '—'}
                          </Text>
                        </>
                      );

                      if (isReadOnly) {
                        return (
                          <View key={d.date} className={pillClass}>
                            {content}
                          </View>
                        );
                      }

                      return (
                        <Pressable
                          key={d.date}
                          onPress={handleEditDay}
                          accessibilityRole="button"
                          accessibilityLabel={`Edit ${item.staff.display_name} attendance for ${d.shortLabel}`}
                          style={
                            Platform.OS === 'web'
                              ? ({ touchAction: 'manipulation' } as any)
                              : undefined
                          }
                          className={pillClass}
                        >
                          {content}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};
