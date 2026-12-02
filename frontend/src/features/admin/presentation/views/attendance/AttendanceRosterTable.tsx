import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Users, FileText, CheckCircle2, Clock, Edit3 } from 'lucide-react-native';
import { adminApi } from '../../../data/admin.api';
import { toast } from '@/features/shared/toast/useToastStore';
import { SingleDayStaffItem, MultiDayAggregateItem, EditingRecordState } from './attendance.types';
import { DateRangeResult } from './attendanceDateUtils';
import { toManilaDateTimeLocal } from './attendanceOvertimeUtils';

interface AttendanceRosterTableProps {
  dateRange: DateRangeResult;
  filteredSingleDayList: SingleDayStaffItem[];
  multiDayAggregates: MultiDayAggregateItem[];
  loadData: () => void;
  setEditingRecord: (rec: EditingRecordState | null) => void;
  isReadOnly?: boolean;
}

export const AttendanceRosterTable: React.FC<AttendanceRosterTableProps> = ({
  dateRange,
  filteredSingleDayList,
  multiDayAggregates,
  loadData,
  setEditingRecord,
  isReadOnly = false,
}) => {
  if (dateRange.isSingleDay) {
    return (
      <View className="rounded-2xl border border-stone-200/80 bg-white p-3 sm:p-4 shadow-xs">
        {filteredSingleDayList.length === 0 ? (
          <View className="py-10 items-center justify-center">
            <Users size={32} color="#a8a29e" />
            <Text className="mt-2 text-xs font-bold text-stone-700">No records found</Text>
          </View>
        ) : (
          <View className="space-y-2">
            {filteredSingleDayList.map((item) => {
              const isClockedIn = item.shiftStatus === 'CLOCKED_IN';
              const isCompleted = item.shiftStatus === 'COMPLETED';
              const roleDisplay = item.staff.is_workflow_staff
                ? item.staff.job_title || item.staff.role
                : item.staff.job_title || 'Support Staff';

              const initials =
                (item.staff.display_name || '')
                  .replace(/[^a-zA-Z\s]/g, '')
                  .split(/\s+/)
                  .filter(Boolean)
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase() || 'ST';

              const inTimeFormatted = item.clockInAt
                ? new Date(item.clockInAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : null;

              const outTimeFormatted = item.clockOutAt
                ? new Date(item.clockOutAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })
                : null;

              return (
                <View
                  key={item.staff.id}
                  className={`flex-col md:flex-row md:items-center justify-between rounded-xl border p-3 gap-2.5 ${
                    isClockedIn
                      ? 'border-[#810021]/30 bg-[#EFECE6]'
                      : isCompleted
                        ? 'border-stone-200 bg-white'
                        : 'border-stone-200 bg-stone-50/50'
                  }`}
                >
                  {/* Left: Staff Identity & Role */}
                  <View className="flex-row items-center space-x-2.5 flex-1 min-w-[180px]">
                    <View
                      className={`h-9 w-9 items-center justify-center rounded-xl border ${
                        isClockedIn
                          ? 'bg-[#810021] border-[#810021] text-white'
                          : 'bg-stone-100 border-stone-200 text-stone-700'
                      }`}
                    >
                      <Text
                        className={`text-xs font-black ${isClockedIn ? 'text-white' : 'text-stone-700'}`}
                      >
                        {initials}
                      </Text>
                    </View>

                    <View className="ml-2.5 flex-1 min-w-0">
                      <View className="flex-row flex-wrap items-center gap-1.5">
                        <Text className="text-sm font-bold text-stone-900 truncate">
                          {item.staff.display_name}
                        </Text>
                        <View className="rounded-full bg-white px-2 py-0.2 border border-stone-200">
                          <Text className="text-[10px] font-bold text-stone-700 capitalize">
                            {roleDisplay}
                          </Text>
                        </View>
                        {item.needsReview && (
                          <View className="rounded-full bg-amber-100 border border-amber-300 px-2 py-0.5">
                            <Text className="text-[10px] font-bold text-amber-900">
                              Needs Review · Missed Out
                            </Text>
                          </View>
                        )}
                        {item.editedAt && (
                          <View className="rounded-full bg-stone-100 border border-stone-200 px-2 py-0.5">
                            <Text className="text-[10px] font-semibold text-stone-600">
                              Admin Edited
                            </Text>
                          </View>
                        )}
                      </View>

                      {/* Punch & Shift Status Line */}
                      <View className="mt-0.5 flex-row items-center flex-wrap gap-2">
                        {isClockedIn && (
                          <View className="flex-row items-center">
                            <View className="h-1.5 w-1.5 rounded-full bg-[#810021] mr-1.5" />
                            <Text className="text-xs font-bold text-[#810021]">
                              In since {inTimeFormatted} ({item.hoursWorked}h)
                            </Text>
                          </View>
                        )}

                        {isCompleted && (
                          <View className="flex-row items-center">
                            <View className="h-1.5 w-1.5 rounded-full bg-stone-400 mr-1.5" />
                            <Text className="text-xs font-medium text-stone-700">
                              {inTimeFormatted} – {outTimeFormatted} ({item.hoursWorked}h)
                            </Text>
                          </View>
                        )}

                        {!item.isPresent && (
                          <Text className="text-xs text-stone-400 font-medium">Not clocked in</Text>
                        )}
                      </View>
                    </View>
                  </View>

                  {/* Right: Hours Logged & Actions */}
                  <View className="flex-row items-center justify-between md:justify-end gap-2.5 pt-2 md:pt-0 border-t border-stone-100 md:border-t-0">
                    <View className="items-start md:items-end mr-1">
                      <Text className="text-sm font-black text-stone-900">
                        {item.isPresent ? `${item.hoursWorked.toFixed(1)}h` : '—'}
                      </Text>
                      {item.isPresent && item.overtimeHours > 0 && (
                        <Text className="text-xs font-bold text-[#810021]">
                          +{item.overtimeHours.toFixed(1)}h OT
                        </Text>
                      )}
                    </View>

                    {/* Interactive Buttons (Hidden in Read-Only Audit Mode) */}
                    {!isReadOnly && (
                      <View className="flex-row items-center gap-1.5 no-print">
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
                            className="h-8 px-2.5 flex-row items-center justify-center rounded-lg bg-[#810021] active:bg-[#600018]"
                          >
                            <CheckCircle2 size={13} color="#F7F5F2" />
                            <Text className="ml-1 text-xs font-bold text-white">Clock In</Text>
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
                            className="h-8 px-2.5 flex-row items-center justify-center rounded-lg bg-[#810021] active:bg-[#600018]"
                          >
                            <Clock size={13} color="#F7F5F2" />
                            <Text className="ml-1 text-xs font-bold text-white">Clock Out</Text>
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
                            className="h-8 px-2.5 flex-row items-center justify-center rounded-lg border border-stone-200 bg-white active:bg-stone-50"
                          >
                            <CheckCircle2 size={13} color="#810021" />
                            <Text className="ml-1 text-xs font-bold text-[#810021]">Resume</Text>
                          </Pressable>
                        ) : null}

                        {/* Adjust / OT Dialog */}
                        <Pressable
                          onPress={() => {
                            setEditingRecord({
                              userId: item.staff.id,
                              displayName: item.staff.display_name,
                              roleOrTitle: item.staff.job_title || item.staff.role,
                              isPosUser: item.staff.is_workflow_staff,
                              date: dateRange.start,
                              isPresent: item.isPresent,
                              shiftStatus: item.shiftStatus,
                              clockInLocal: toManilaDateTimeLocal(item.clockInAt),
                              clockOutLocal: toManilaDateTimeLocal(item.clockOutAt),
                              notes: item.notes,
                              editReason: item.editReason || '',
                              needsReview: item.needsReview,
                            });
                          }}
                          className={`h-8 px-2.5 flex-row items-center justify-center rounded-lg border ${
                            item.needsReview
                              ? 'border-amber-300 bg-amber-50 active:bg-amber-100'
                              : 'border-stone-200 bg-stone-50 active:bg-stone-100'
                          }`}
                        >
                          <Edit3 size={13} color="#1A1617" />
                          <Text className="ml-1 text-xs font-bold text-stone-800">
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

  // Multi-day Summary Table
  return (
    <View className="rounded-2xl border border-stone-200/80 bg-white p-3 sm:p-4 shadow-xs">
      {multiDayAggregates.length === 0 ? (
        <View className="py-10 items-center justify-center">
          <FileText size={32} color="#a8a29e" />
          <Text className="mt-2 text-xs font-bold text-stone-700">No shift records found</Text>
        </View>
      ) : (
        <View className="space-y-2">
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
              <View key={item.staff.id} className="border-b border-stone-100 py-3 gap-2">
                <View className="flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <View className="flex-row items-center space-x-2.5">
                    <View className="h-8 w-8 items-center justify-center rounded-lg bg-stone-100 border border-stone-200">
                      <Text className="text-xs font-black text-stone-700">{initials}</Text>
                    </View>
                    <View className="ml-2">
                      <Text className="text-sm font-bold text-stone-900">
                        {item.staff.display_name}
                      </Text>
                      <Text className="text-xs text-stone-500">
                        {item.staff.job_title || item.staff.role}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center justify-between sm:justify-end gap-4 flex-wrap">
                    <View className="items-start sm:items-end">
                      <Text className="text-xs font-bold text-stone-700">
                        {item.shiftsWorked} shifts
                      </Text>
                    </View>

                    <View className="items-start sm:items-end">
                      <Text className="text-xs text-stone-500">
                        Reg: {item.regularHoursSum.toFixed(1)}h
                        {item.overtimeHoursSum > 0
                          ? ` · OT: ${item.overtimeHoursSum.toFixed(1)}h`
                          : ''}
                      </Text>
                    </View>

                    <View className="items-start sm:items-end min-w-[70px]">
                      <Text className="text-base font-black text-[#810021]">
                        {item.hoursLogged.toFixed(1)}h
                      </Text>
                    </View>
                  </View>
                </View>

                {item.dailyBreakdown.length > 0 && (
                  <View className="flex-row flex-wrap gap-1.5 pl-10">
                    {item.dailyBreakdown.map((d) => (
                      <View
                        key={d.date}
                        className={`rounded-lg border px-2 py-1 ${
                          d.isPresent
                            ? d.overtimeHours > 0
                              ? 'border-[#810021]/30 bg-[#EFECE6]'
                              : 'border-stone-200 bg-stone-50'
                            : 'border-stone-100 bg-white opacity-60'
                        }`}
                      >
                        <Text className="text-[10px] font-semibold text-stone-500">
                          {d.shortLabel}
                        </Text>
                        <Text
                          className={`text-xs font-bold ${
                            d.isPresent
                              ? d.overtimeHours > 0
                                ? 'text-[#810021]'
                                : 'text-stone-900'
                              : 'text-stone-400'
                          }`}
                        >
                          {d.isPresent ? `${d.hoursWorked.toFixed(1)}h` : '—'}
                        </Text>
                      </View>
                    ))}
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
