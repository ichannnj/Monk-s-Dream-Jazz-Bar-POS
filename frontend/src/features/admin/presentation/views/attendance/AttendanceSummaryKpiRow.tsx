import React from 'react';
import { View, Text } from 'react-native';
import { AttendancePeriodTotals } from './attendance.types';
import { DateRangeResult } from './attendanceDateUtils';

interface AttendanceSummaryKpiRowProps {
  periodTotals: AttendancePeriodTotals;
  dateRange: DateRangeResult;
}

export const AttendanceSummaryKpiRow: React.FC<AttendanceSummaryKpiRowProps> = ({
  periodTotals,
}) => {
  const statusItems = [
    {
      label: 'Present',
      value: periodTotals.presentCount,
      tone: 'border-stone-200 bg-[#F7F5F2] text-[#1A1617]',
      valueTone: 'text-[#1A1617]',
    },
    {
      label: 'Active',
      value: periodTotals.clockedInCount,
      tone:
        periodTotals.clockedInCount > 0
          ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
          : 'border-stone-200 bg-[#F7F5F2] text-[#706864]',
      valueTone: periodTotals.clockedInCount > 0 ? 'text-emerald-800' : 'text-[#706864]',
    },
    {
      label: 'Completed',
      value: periodTotals.completedCount,
      tone: 'border-stone-200 bg-[#F7F5F2] text-[#1A1617]',
      valueTone: 'text-[#1A1617]',
    },
    {
      label: 'Needs Review',
      value: periodTotals.needsReviewCount,
      tone:
        periodTotals.needsReviewCount > 0
          ? 'border-amber-300 bg-amber-50 text-amber-900'
          : 'border-stone-200 bg-[#F7F5F2] text-[#706864]',
      valueTone: periodTotals.needsReviewCount > 0 ? 'text-amber-800' : 'text-[#706864]',
    },
    {
      label: 'Absent',
      value: periodTotals.absentCount,
      tone: 'border-stone-200 bg-[#F7F5F2] text-[#706864]',
      valueTone: 'text-[#706864]',
    },
  ];

  return (
    <View className="space-y-3 mb-4">
      {/* 4-Metric DTR Summary Strip */}
      <View className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-base font-semibold text-[#706864]">Staff Present</Text>
          <Text
            className="mt-1 text-xl font-black text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.presentCount}
          </Text>
        </View>

        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-base font-semibold text-[#706864]">Total DTR Hours</Text>
          <Text
            className="mt-1 text-xl font-black text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.totalHoursLogged.toFixed(1)}h
          </Text>
        </View>

        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-base font-semibold text-[#706864]">Regular Hours</Text>
          <Text
            className="mt-1 text-xl font-black text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.regularHoursTotal.toFixed(1)}h
          </Text>
        </View>

        <View className="flex-1 min-w-[150px] rounded-xl border border-[#810021]/25 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-base font-bold text-[#810021]">Overtime Hours</Text>
          <Text
            className="mt-1 text-xl font-black text-[#810021]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.overtimeHoursTotal.toFixed(1)}h
          </Text>
        </View>
      </View>

      {/* Attendance Status Breakdown Strip */}
      <View className="flex-row flex-wrap items-center gap-2 rounded-xl border border-stone-200/80 bg-white p-2.5 shadow-xs">
        <Text className="text-base font-bold text-[#1A1617] px-1.5">Status Breakdown:</Text>
        {statusItems.map((s) => (
          <View
            key={s.label}
            className={`flex-row items-center gap-1.5 rounded-lg border px-3 py-1.5 ${s.tone}`}
          >
            <Text className="text-base font-semibold">{s.label}</Text>
            <Text
              className={`text-base font-black ${s.valueTone}`}
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {s.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};
