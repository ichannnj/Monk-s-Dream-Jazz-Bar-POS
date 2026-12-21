import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { Calendar } from 'lucide-react-native';
import type { DashboardTelemetry, AdminRoute, TimeframeFilter } from '../../domain/admin.types';
import { PosDropdown, AnimatedFadeTransition } from '@/features/shared';
import { TodaysEventBanner } from '@/features/events';
import {
  TIMEFRAME_OPTIONS,
  useAdminDashboardController,
} from './dashboard/useAdminDashboardController';
import { DashboardKpiAndModeSection } from './dashboard/DashboardKpiAndModeSection';
import { DashboardLaborAndPayrollSection } from './dashboard/DashboardLaborAndPayrollSection';
import { DashboardChartsAndTendersSection } from './dashboard/DashboardChartsAndTendersSection';
import { DashboardBestSellersAndStationsSection } from './dashboard/DashboardBestSellersAndStationsSection';
import { DashboardAlertsSection } from './dashboard/DashboardAlertsSection';
import { DashboardSkeleton } from './dashboard/DashboardSkeleton';
import { SalesReconciliationCard } from '../components/SalesReconciliationCard';

export interface AdminDashboardViewProps {
  telemetry: DashboardTelemetry | null;
  onRefresh?: () => void;
  onNavigateRoute: (route: AdminRoute) => void;
  isLoading?: boolean;
  isReadOnly?: boolean;
  userRole?: string | null;
  timeframe?: TimeframeFilter;
  onChangeTimeframe?: (timeframe: TimeframeFilter) => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  telemetry,
  onRefresh,
  onNavigateRoute,
  isLoading = false,
  isReadOnly = false,
  userRole,
  timeframe = 'today',
  onChangeTimeframe,
}) => {
  const ctrl = useAdminDashboardController({
    telemetry: telemetry || ({} as DashboardTelemetry),
    timeframe,
    onChangeTimeframe,
  });

  if (!telemetry && isLoading) {
    return (
      <ScrollView className="flex-1 min-w-0 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
        <DashboardSkeleton />
      </ScrollView>
    );
  }

  if (!telemetry) {
    return (
      <View className="flex-1 items-center justify-center bg-[#EAE6DA] p-6">
        <Text className="text-base font-semibold text-[#706864]">No telemetry data available.</Text>
      </View>
    );
  }

  return (
    <ScrollView className="flex-1 min-w-0 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
      <View className="w-full min-w-0 max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-6 overflow-hidden">
        {/* Tier 1 Header: Title, Active-Night Event Strip & Period Selector */}
        <View className="flex-col sm:flex-row sm:items-center justify-between gap-3">
          <View className="flex-row items-center flex-wrap gap-3 min-w-0">
            <Text className="hidden md:flex text-pos-xl sm:text-pos-2xl font-bold tracking-tight text-[#1A1617]">
              Overview
            </Text>
            <TodaysEventBanner compact />
          </View>

          <PosDropdown
            options={TIMEFRAME_OPTIONS.map((opt) => ({
              value: opt.key,
              label: opt.label,
              description: opt.description,
              icon: Calendar,
            }))}
            value={timeframe}
            onChange={(key) => onChangeTimeframe?.(key)}
            prefixLabel="Period:"
            sheetTitle="Select Analytics Timeframe"
            className="w-full sm:w-auto"
          />
        </View>

        <AnimatedFadeTransition transitionKey={timeframe} duration={240}>
          <View className="space-y-6">
            {/* Tier 1: 4 Single-Value KPI Cards */}
            <DashboardKpiAndModeSection
              telemetry={telemetry}
              timeframe={timeframe}
              activeTimeframeOption={ctrl.activeTimeframeOption}
              onNavigateRoute={onNavigateRoute}
              onSelectTimeframe={(key) => onChangeTimeframe?.(key)}
              isReadOnly={isReadOnly}
            />

            {/* Tier 2: Reconciliation Ledger & Visual Mix */}
            <SalesReconciliationCard
              breakdown={telemetry.financialBreakdown}
              doorChargeLedger={telemetry.doorChargeLedger}
              totalCogs={telemetry.estimatedCogs}
              estimatedNetProfit={telemetry.estimatedNetProfit}
              periodLabel={ctrl.activeTimeframeOption.label}
              isReadOnly={isReadOnly}
              onPayoutSettled={onRefresh}
            />

            <DashboardChartsAndTendersSection
              telemetry={telemetry}
              departmentShares={ctrl.departmentShares}
            />

            {/* Tier 3: Operations Snapshot (Live Stations, Attention Alerts, Staff DTR) */}
            <View className="grid grid-cols-1 lg:grid-cols-3 gap-5 pb-4">
              <DashboardBestSellersAndStationsSection
                telemetry={telemetry}
                nowMs={ctrl.nowMs}
                onNavigateRoute={onNavigateRoute}
                isReadOnly={isReadOnly}
              />

              <DashboardAlertsSection
                alerts={ctrl.alerts}
                onClearAlerts={ctrl.handleClearAlerts}
                onNavigateRoute={onNavigateRoute}
                userRole={userRole}
              />

              <DashboardLaborAndPayrollSection
                telemetry={telemetry}
                onNavigateRoute={onNavigateRoute}
              />
            </View>
          </View>
        </AnimatedFadeTransition>
      </View>
    </ScrollView>
  );
};

export default AdminDashboardView;
