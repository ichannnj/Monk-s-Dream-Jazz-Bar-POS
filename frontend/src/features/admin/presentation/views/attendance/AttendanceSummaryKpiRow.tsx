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
  dateRange,
}) => {
  return (
    <>
      {/* Printable Formal Header */}
      <View className="hidden print:block mb-4 p-4 border-b-2 border-stone-800">
        <Text className="text-lg font-black text-[#810021] uppercase tracking-wide">
          MONK'S DREAM JAZZ BAR
        </Text>
        <Text className="text-base font-bold text-stone-900 mt-0.5">
          STAFF ATTENDANCE TIMESHEET
        </Text>
        <Text className="text-xs text-stone-600 mt-0.5">
          {dateRange.label} · Generated {new Date().toLocaleDateString()}
        </Text>
      </View>

      {/* 4-Metric Time Tracking Summary Strip (Strict 3-Color Hierarchy: Sand, Charcoal, Burgundy #810021) */}
      <View className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-xs font-semibold text-stone-500">Staff Present</Text>
          <Text className="mt-1 text-xl font-black text-stone-900">
            {periodTotals.presentCount}
            <Text className="text-xs font-normal text-stone-500">
              {' '}
              ({periodTotals.clockedInCount} in · {periodTotals.completedCount} done)
            </Text>
          </Text>
        </View>

        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-xs font-semibold text-stone-500">Total Hours Logged</Text>
          <Text className="mt-1 text-xl font-black text-stone-900">
            {periodTotals.totalHoursLogged.toFixed(1)}h
          </Text>
        </View>

        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-xs font-semibold text-stone-500">Regular Hours</Text>
          <Text className="mt-1 text-xl font-black text-stone-900">
            {periodTotals.regularHoursTotal.toFixed(1)}h
          </Text>
        </View>

        <View className="flex-1 min-w-[150px] rounded-xl border border-stone-200/80 bg-white p-3.5 shadow-xs justify-between">
          <Text className="text-xs font-bold text-[#810021]">Overtime Hours</Text>
          <Text className="mt-1 text-xl font-black text-[#810021]">
            {periodTotals.overtimeHoursTotal.toFixed(1)}h
          </Text>
        </View>
      </View>
    </>
  );
};
