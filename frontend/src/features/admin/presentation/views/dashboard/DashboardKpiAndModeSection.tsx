import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ArrowRight, Clock } from 'lucide-react-native';
import { AnimatedNumber, AnimatedProgressBar } from '@/features/shared';
import type { DashboardTelemetry, AdminRoute, TimeframeFilter } from '../../../domain/admin.types';
import type { TimeframeOption } from './useAdminDashboardController';

interface DashboardKpiAndModeSectionProps {
  telemetry: DashboardTelemetry;
  timeframe: TimeframeFilter;
  activeTimeframeOption: TimeframeOption;
  onNavigateRoute: (route: AdminRoute) => void;
  onSelectTimeframe: (selectedKey: TimeframeFilter) => void;
  isReadOnly?: boolean;
}

export const DashboardKpiAndModeSection: React.FC<DashboardKpiAndModeSectionProps> = ({
  telemetry,
  timeframe,
  activeTimeframeOption,
  onNavigateRoute,
  onSelectTimeframe,
  isReadOnly = false,
}) => {
  const hasZeroOrders = (telemetry.orderCount || 0) === 0;
  const totalCollected =
    telemetry.financialBreakdown?.totalCollected ?? telemetry.liveSalesTotal ?? 0;

  return (
    <View className="w-full min-w-0 space-y-4">
      {/* 4 Single-Value Velvet Ledger KPI Cards */}
      <View className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Card 1: Total Collected (Focal Velvet Wine) */}
        <View className="min-w-0 rounded-2xl bg-[#810021] p-5 justify-between min-h-[156px]">
          <View className="min-w-0">
            <View className="flex-row items-center justify-between flex-wrap gap-2">
              <Text className="text-base font-semibold text-[#F5F3EB]/90">Total Collected</Text>
              <View className="rounded-full bg-[#F5F3EB]/15 px-3 py-0.5 shrink-0">
                <Text className="text-base font-bold text-[#F5F3EB]">
                  {timeframe === 'today' ? 'Live' : activeTimeframeOption.shortLabel}
                </Text>
              </View>
            </View>

            <AnimatedNumber
              value={Number(totalCollected)}
              prefix="₱"
              decimals={2}
              className="mt-2.5 text-pos-2xl sm:text-pos-3xl font-bold tracking-tight text-[#F5F3EB] tabular-nums"
            />
          </View>

          <View className="mt-4 pt-3 border-t border-[#F5F3EB]/20 flex-row items-center justify-between flex-wrap gap-2">
            <Text className="text-base font-medium text-[#F5F3EB]/90 tabular-nums">
              {telemetry.orderCount} checks · {telemetry.guestCount} guests
            </Text>
            <Text className="text-base font-bold text-[#F5F3EB] tabular-nums">
              {telemetry.salesGrowthPercent >= 0 ? '+' : ''}
              {telemetry.salesGrowthPercent}%
            </Text>
          </View>
        </View>

        {/* Card 2: Average Ticket */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5 justify-between min-h-[156px]">
          <View className="min-w-0">
            <Text className="text-base font-semibold text-[#706864]">Average Ticket</Text>
            <AnimatedNumber
              value={Number(telemetry.averageCheck || 0)}
              prefix="₱"
              decimals={2}
              className="mt-2.5 text-pos-2xl sm:text-pos-3xl font-bold text-[#1A1617] tracking-tight tabular-nums"
            />
          </View>

          <View className="mt-4 pt-3 border-t border-[#E2DED6] flex-row items-center justify-between flex-wrap gap-2">
            <Text className="text-base text-[#706864]">Per guest</Text>
            <AnimatedNumber
              value={Number(telemetry.spendPerGuest || 0)}
              prefix="₱"
              decimals={2}
              className="text-base font-bold text-[#1A1617] tabular-nums"
            />
          </View>
        </View>

        {/* Card 3: Settled Checks */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5 justify-between min-h-[156px]">
          <View className="min-w-0">
            <Text className="text-base font-semibold text-[#706864]">Settled Checks</Text>
            <AnimatedNumber
              value={Number(telemetry.orderCount || 0)}
              decimals={0}
              className="mt-2.5 text-pos-2xl sm:text-pos-3xl font-bold text-[#1A1617] tracking-tight tabular-nums"
            />
          </View>

          <View className="mt-4 pt-3 border-t border-[#E2DED6] flex-row items-center justify-between flex-wrap gap-2">
            <Text className="text-base text-[#706864]">Pace</Text>
            <Text className="text-base font-bold text-[#1A1617] tabular-nums">
              {telemetry.ordersPerHour} / hr
            </Text>
          </View>
        </View>

        {/* Card 4: Floor Occupancy */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5 justify-between min-h-[156px]">
          <View className="min-w-0">
            <View className="flex-row items-center justify-between flex-wrap gap-2">
              <Text className="text-base font-semibold text-[#706864]">Floor Occupancy</Text>
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                {telemetry.occupancyPercent}%
              </Text>
            </View>
            <Text className="mt-2.5 text-pos-2xl sm:text-pos-3xl font-bold text-[#1A1617] tracking-tight tabular-nums">
              {telemetry.occupiedTables} / {telemetry.totalTables}{' '}
              <Text className="text-base font-normal text-[#706864]">Tables</Text>
            </Text>
            <View className="mt-3 h-1.5 w-full rounded-full bg-[#EAE6DA] overflow-hidden">
              <AnimatedProgressBar
                percent={Math.min(100, Math.max(4, telemetry.occupancyPercent || 0))}
                className="h-full rounded-full bg-[#810021]"
              />
            </View>
          </View>

          <View className="mt-3 pt-3 border-t border-[#E2DED6] flex-row items-center justify-between flex-wrap gap-2">
            <Text className="text-base font-medium text-[#706864] tabular-nums">
              {telemetry.activeOpenTabs} open tab{telemetry.activeOpenTabs === 1 ? '' : 's'}
            </Text>
            {!isReadOnly && (
              <Pressable
                onPress={() => onNavigateRoute('tables')}
                accessibilityRole="button"
                accessibilityLabel="Open floor tables"
                className="min-h-[48px] min-w-[48px] px-3 flex-row items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85"
              >
                <Text className="text-base font-bold text-[#810021]">Floor</Text>
                <ArrowRight size={16} color="#810021" className="ml-1.5" />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Zero-State Callout */}
      {hasZeroOrders && (
        <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 flex-row items-center justify-between flex-wrap gap-4">
          <View className="flex-row items-center gap-3 flex-1 min-w-[220px]">
            <Clock size={20} color="#706864" />
            <Text className="text-base font-semibold text-[#1A1617] flex-1">
              No settled checks for {activeTimeframeOption.label}
            </Text>
          </View>
          <Pressable
            onPress={() => onSelectTimeframe('all')}
            accessibilityRole="button"
            className="min-h-[48px] min-w-[48px] px-5 items-center justify-center rounded-xl bg-[#810021] active:bg-[#630019]"
          >
            <Text className="text-base font-bold text-white">View All-Time</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
};
