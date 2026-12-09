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
      tone: 'border-[#E2DED6] bg-[#F5F3EB] text-[#1A1617]',
      valueTone: 'text-[#1A1617]',
    },
    {
      label: 'Active',
      value: periodTotals.clockedInCount,
      tone:
        periodTotals.clockedInCount > 0
          ? 'border-[#1F7A4C]/40 bg-[#F5F3EB] text-[#1F7A4C]'
          : 'border-[#E2DED6] bg-[#F5F3EB] text-[#706864]',
      valueTone: periodTotals.clockedInCount > 0 ? 'text-[#1F7A4C]' : 'text-[#706864]',
    },
    {
      label: 'Completed',
      value: periodTotals.completedCount,
      tone: 'border-[#E2DED6] bg-[#F5F3EB] text-[#1A1617]',
      valueTone: 'text-[#1A1617]',
    },
    {
      label: 'Needs Review',
      value: periodTotals.needsReviewCount,
      tone:
        periodTotals.needsReviewCount > 0
          ? 'border-[#B86B12]/40 bg-[#F5F3EB] text-[#B86B12]'
          : 'border-[#E2DED6] bg-[#F5F3EB] text-[#706864]',
      valueTone: periodTotals.needsReviewCount > 0 ? 'text-[#B86B12]' : 'text-[#706864]',
    },
    {
      label: 'Absent',
      value: periodTotals.absentCount,
      tone: 'border-[#E2DED6] bg-[#F5F3EB] text-[#706864]',
      valueTone: 'text-[#706864]',
    },
  ];

  return (
    <View className="space-y-3 mb-4">
      {/* 4-Metric DTR Summary Strip */}
      <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-4 justify-between">
          <Text className="text-base font-semibold text-[#706864]">Staff Present</Text>
          <Text
            className="mt-1 text-xl font-black text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.presentCount}
          </Text>
        </View>

        <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-4 justify-between">
          <Text className="text-base font-semibold text-[#706864]">Total DTR Hours</Text>
          <Text
            className="mt-1 text-xl font-black text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.totalHoursLogged.toFixed(1)}h
          </Text>
        </View>

        <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-4 justify-between">
          <Text className="text-base font-semibold text-[#706864]">Regular Hours</Text>
          <Text
            className="mt-1 text-xl font-black text-[#1A1617]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {periodTotals.regularHoursTotal.toFixed(1)}h
          </Text>
        </View>

        <View className="rounded-xl border border-[#810021]/30 bg-[#F5F3EB] p-4 justify-between">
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
      <View className="flex-row flex-wrap items-center gap-2 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3">
        <Text className="text-base font-bold text-[#1A1617] px-1">Status Breakdown:</Text>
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
