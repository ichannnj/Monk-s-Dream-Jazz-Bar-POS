import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import type { DashboardTelemetry, AdminRoute } from '../../../domain/admin.types';

interface DashboardLaborAndPayrollSectionProps {
  telemetry: DashboardTelemetry;
  onNavigateRoute: (route: AdminRoute) => void;
}

export const DashboardLaborAndPayrollSection: React.FC<DashboardLaborAndPayrollSectionProps> = ({
  telemetry,
  onNavigateRoute,
}) => {
  const regularHours = Math.max(
    0,
    Number(telemetry.totalHoursLogged || 0) - Number(telemetry.overtimeHoursTotal || 0)
  );

  return (
    <View className="flex-1 min-w-0 rounded-2xl border border-[#D8D2C5] bg-[#F5F3EB] p-4 sm:p-5 overflow-hidden justify-between">
      <View>
        <View className="flex-row items-center justify-between mb-3 flex-wrap gap-2">
          <Text className="text-pos-lg font-bold text-[#1A1617]">Staff DTR</Text>
          <Pressable
            onPress={() => onNavigateRoute('attendance')}
            accessibilityRole="button"
            className="min-h-[48px] min-w-[48px] px-3.5 flex-row items-center justify-center rounded-xl bg-transparent border border-[#D8D2C5] active:bg-[#EAE6DA]/60"
          >
            <Text className="text-base font-bold text-[#810021]">Attendance</Text>
            <ArrowRight size={16} color="#810021" className="ml-1.5" />
          </Pressable>
        </View>

        <View className="divide-y divide-[#D8D2C5]">
          <View className="py-3 first:pt-1 flex-row items-center justify-between gap-2 flex-wrap">
            <Text className="text-base text-[#706864]">Staff Present</Text>
            <Text className="text-base font-bold text-[#1A1617] tabular-nums">
              {telemetry.presentStaffCount || 0} / {telemetry.totalActiveStaffCount || 0}
            </Text>
          </View>

          <View className="py-3 flex-row items-center justify-between gap-2 flex-wrap">
            <Text className="text-base text-[#706864]">Active / Completed</Text>
            <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
              {telemetry.clockedInStaffCount || 0} on-shift · {telemetry.completedShiftsCount || 0}{' '}
              done
            </Text>
          </View>

          <View className="py-3 flex-row items-center justify-between gap-2 flex-wrap">
            <Text className="text-base text-[#706864]">Hours Logged</Text>
            <Text className="text-base font-bold text-[#1A1617] tabular-nums">
              {Number(telemetry.totalHoursLogged || 0).toFixed(1)}h ({regularHours.toFixed(1)}h reg)
            </Text>
          </View>

          <View className="py-3 last:pb-1 flex-row items-center justify-between gap-2 flex-wrap">
            <Text className="text-base text-[#706864]">Overtime</Text>
            <Text className="text-base font-bold text-[#810021] tabular-nums">
              {Number(telemetry.overtimeHoursTotal || 0).toFixed(1)}h
            </Text>
          </View>
        </View>
      </View>

      {(telemetry.needsReviewCount || 0) > 0 && (
        <Pressable
          onPress={() => onNavigateRoute('attendance')}
          accessibilityRole="button"
          className="mt-3 min-h-[48px] flex-row items-center justify-between rounded-xl bg-[#FAF3E8] border border-[#E2DED6] px-4 py-2 active:opacity-85"
        >
          <Text className="text-base font-bold text-[#B86B12] tabular-nums">
            {telemetry.needsReviewCount} Missed Clock-Out
            {(telemetry.needsReviewCount || 0) > 1 ? 's' : ''}
          </Text>
          <ArrowRight size={16} color="#B86B12" />
        </Pressable>
      )}
    </View>
  );
};
