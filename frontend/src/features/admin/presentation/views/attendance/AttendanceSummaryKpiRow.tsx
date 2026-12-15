import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { AttendancePeriodTotals, ShiftStatusFilter } from './attendance.types';
import { DateRangeResult } from './attendanceDateUtils';

interface AttendanceSummaryKpiRowProps {
  periodTotals: AttendancePeriodTotals;
  dateRange: DateRangeResult;
  statusFilter?: ShiftStatusFilter;
  onSelectStatusFilter?: (filter: ShiftStatusFilter) => void;
}

export const AttendanceSummaryKpiRow: React.FC<AttendanceSummaryKpiRowProps> = ({
  periodTotals,
  statusFilter = 'all',
  onSelectStatusFilter,
}) => {
  const statusItems: {
    label: string;
    filterKey: ShiftStatusFilter;
    value: number;
    tone: string;
    valueTone: string;
  }[] = [
    {
      label: 'Present',
      filterKey: 'all',
      value: periodTotals.presentCount,
      tone: 'border-[#E2DED6] bg-[#F5F3EB] text-[#1A1617]',
      valueTone: 'text-[#1A1617]',
    },
    {
      label: 'Active',
      filterKey: 'clocked_in',
      value: periodTotals.clockedInCount,
      tone:
        periodTotals.clockedInCount > 0
          ? 'border-[#1F7A4C]/40 bg-[#F5F3EB] text-[#1F7A4C]'
          : 'border-[#E2DED6] bg-[#F5F3EB] text-[#706864]',
      valueTone: periodTotals.clockedInCount > 0 ? 'text-[#1F7A4C]' : 'text-[#706864]',
    },
    {
      label: 'Completed',
      filterKey: 'completed',
      value: periodTotals.completedCount,
      tone: 'border-[#E2DED6] bg-[#F5F3EB] text-[#1A1617]',
      valueTone: 'text-[#1A1617]',
    },
    {
      label: 'Needs Review',
      filterKey: 'needs_review',
      value: periodTotals.needsReviewCount,
      tone:
        periodTotals.needsReviewCount > 0
          ? 'border-[#B86B12]/40 bg-[#F5F3EB] text-[#B86B12]'
          : 'border-[#E2DED6] bg-[#F5F3EB] text-[#706864]',
      valueTone: periodTotals.needsReviewCount > 0 ? 'text-[#B86B12]' : 'text-[#706864]',
    },
    {
      label: 'Absent',
      filterKey: 'absent',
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
        {statusItems.map((s) => {
          const isSelected = s.filterKey !== 'all' && statusFilter === s.filterKey;
          return (
            <Pressable
              key={s.label}
              onPress={() => {
                if (!onSelectStatusFilter) return;
                onSelectStatusFilter(
                  s.filterKey !== 'all' && statusFilter === s.filterKey ? 'all' : s.filterKey
                );
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Filter by ${s.label}: ${s.value}`}
              style={Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined}
              className={`min-h-[48px] flex-row items-center gap-1.5 rounded-xl border px-3.5 py-1.5 active:opacity-80 ${
                isSelected ? 'border-[#810021] bg-[#F5EBEF]' : s.tone
              }`}
            >
              <Text className={`text-base font-semibold ${isSelected ? 'text-[#810021]' : ''}`}>
                {s.label}
              </Text>
              <Text
                className={`text-base font-black ${isSelected ? 'text-[#810021]' : s.valueTone}`}
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {s.value}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
