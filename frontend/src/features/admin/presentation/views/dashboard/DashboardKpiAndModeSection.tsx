import React from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  TrendingUp,
  Banknote,
  Smartphone,
  CreditCard,
  LayoutGrid,
  ArrowRight,
  Clock,
  Sparkles,
  Coffee,
  Receipt,
  Ticket,
} from 'lucide-react-native';
import { ACCOUNTING_LABELS } from '@monks/shared';
import { AnimatedNumber, AnimatedProgressBar } from '@/features/shared';
import type { DashboardTelemetry, AdminRoute, TimeframeFilter } from '../../../domain/admin.types';
import { TimeframeOption } from './useAdminDashboardController';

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

  return (
    <>
      {/* 4 Operational KPI Cards (3-Color System: Sand, Charcoal, Burgundy #810021) */}
      <View className="flex-col sm:flex-row sm:flex-wrap gap-4 sm:gap-5">
        {/* Card 1: Net Sales Revenue (Focal Burgundy Card) */}
        <View className="w-full sm:w-[48%] xl:flex-1 min-w-0 rounded-2xl bg-[#810021] p-5 sm:p-6 shadow-xs justify-between min-h-[180px]">
          <View className="min-w-0">
            <View className="flex-row items-center justify-between flex-wrap gap-2">
              <Text className="text-sm font-semibold tracking-wide text-white/90">
                {ACCOUNTING_LABELS.totalSalesVatIncShort}
              </Text>
              <View className="flex-row items-center rounded-full bg-white/20 px-2.5 py-0.5 shrink-0">
                <Text className="text-xs font-bold text-white">
                  {timeframe === 'today' ? 'Live Shift' : activeTimeframeOption.shortLabel}
                </Text>
              </View>
            </View>

            <AnimatedNumber
              value={Number(telemetry.liveSalesTotal || 0)}
              prefix="₱"
              decimals={2}
              className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-white"
            />

            <View className="mt-2 flex-row items-center flex-wrap gap-2">
              <View className="flex-row items-center rounded-md bg-white/20 px-2 py-0.5 shrink-0">
                <TrendingUp size={14} color="#F7F5F2" />
                <Text className="ml-1 text-xs font-bold text-white">
                  {telemetry.salesGrowthPercent >= 0 ? '+' : ''}
                  {telemetry.salesGrowthPercent}%
                </Text>
              </View>
              <Text className="text-xs text-white/80 flex-1 min-w-[100px]" numberOfLines={1}>
                {telemetry.benchmarkLabel || activeTimeframeOption.benchmarkLabel}
              </Text>
            </View>
          </View>

          <View className="mt-4 pt-3 border-t border-white/20 flex-row items-center justify-between flex-wrap gap-2">
            <Text className="text-xs font-medium text-white/90">
              {telemetry.orderCount} checks · {telemetry.guestCount} guests
            </Text>
            {telemetry.hourlySales && telemetry.hourlySales.length > 0 && (
              <View className="items-end shrink-0">
                <View className="flex-row items-end h-6 space-x-1">
                  {telemetry.hourlySales.map((h, idx) => {
                    const maxSales = Math.max(...telemetry.hourlySales.map((s) => s.sales), 100);
                    const barHeight = Math.max(4, Math.round((h.sales / maxSales) * 22));
                    return (
                      <View
                        key={idx}
                        style={{ height: barHeight }}
                        className={`w-1 rounded-t-xs ${h.isPeak ? 'bg-white' : 'bg-white/40'}`}
                      />
                    );
                  })}
                </View>
              </View>
            )}
          </View>
        </View>

        {/* Card 2: Average Ticket */}
        <View className="w-full sm:w-[48%] xl:flex-1 min-w-0 rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs justify-between min-h-[180px]">
          <View className="min-w-0">
            <Text className="text-sm font-semibold tracking-wide text-stone-500">
              Average Ticket
            </Text>
            <AnimatedNumber
              value={Number(telemetry.averageCheck || 0)}
              prefix="₱"
              decimals={2}
              className="mt-2 text-2xl sm:text-3xl font-black text-stone-900 tracking-tight"
            />
            <View className="mt-2 flex-row items-center flex-wrap gap-2">
              <View className="flex-row items-center rounded-md bg-stone-100 border border-stone-200 px-2 py-0.5 shrink-0">
                <TrendingUp size={14} color="#810021" />
                <Text className="ml-1 text-xs font-bold text-stone-800">
                  {telemetry.averageCheckGrowthPercent >= 0 ? '+' : ''}
                  {telemetry.averageCheckGrowthPercent}%
                </Text>
              </View>
            </View>
          </View>
          <View className="mt-4 pt-3 border-t border-stone-100 flex-row items-center justify-between flex-wrap gap-2">
            <Text className="text-xs text-stone-500">Per Guest</Text>
            <AnimatedNumber
              value={Number(telemetry.spendPerGuest || 0)}
              prefix="₱"
              decimals={2}
              className="text-sm font-bold text-stone-900"
            />
          </View>
        </View>

        {/* Card 3: Settled Orders */}
        <View className="w-full sm:w-[48%] xl:flex-1 min-w-0 rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs justify-between min-h-[180px]">
          <View className="min-w-0">
            <Text className="text-sm font-semibold tracking-wide text-stone-500">
              Settled Orders
            </Text>
            <AnimatedNumber
              value={Number(telemetry.orderCount || 0)}
              decimals={0}
              className="mt-2 text-2xl sm:text-3xl font-black text-stone-900 tracking-tight"
            />
            <View className="mt-2 flex-row items-center flex-wrap gap-2">
              <View className="flex-row items-center rounded-md bg-stone-100 border border-stone-200 px-2 py-0.5 shrink-0">
                <Text className="text-xs font-bold text-stone-700">
                  {telemetry.ordersPerHour} / hr
                </Text>
              </View>
            </View>
          </View>
          <View className="mt-4 pt-3 border-t border-stone-100 space-y-1.5">
            <View className="flex-row items-center justify-between text-xs">
              <View className="flex-row items-center">
                <Banknote size={14} color="#78716c" />
                <Text className="ml-1.5 text-xs text-stone-600">Cash</Text>
              </View>
              <AnimatedNumber
                value={Number(telemetry.cashSales || 0)}
                prefix="₱"
                decimals={0}
                className="text-xs font-bold text-stone-900"
              />
            </View>
            <View className="flex-row items-center justify-between text-xs">
              <View className="flex-row items-center">
                <Smartphone size={14} color="#78716c" />
                <Text className="ml-1.5 text-xs text-stone-600">Digital</Text>
              </View>
              <AnimatedNumber
                value={Number(telemetry.digitalSales || 0)}
                prefix="₱"
                decimals={0}
                className="text-xs font-bold text-stone-900"
              />
            </View>
            <View className="flex-row items-center justify-between text-xs">
              <View className="flex-row items-center">
                <CreditCard size={14} color="#78716c" />
                <Text className="ml-1.5 text-xs text-stone-600">Card</Text>
              </View>
              <AnimatedNumber
                value={Number(telemetry.cardSales || 0)}
                prefix="₱"
                decimals={0}
                className="text-xs font-bold text-stone-900"
              />
            </View>
            <Text className="text-[11px] text-stone-400 pt-1">
              {ACCOUNTING_LABELS.paymentsIncludeScNote}
            </Text>
          </View>
        </View>

        {/* Card 4: Floor Occupancy */}
        <View className="w-full sm:w-[48%] xl:flex-1 min-w-0 rounded-2xl border border-stone-200/80 bg-white p-5 sm:p-6 shadow-xs justify-between min-h-[180px]">
          <View className="min-w-0">
            <View className="flex-row items-center justify-between flex-wrap gap-1">
              <Text className="text-sm font-semibold tracking-wide text-stone-500">
                Floor & Tables
              </Text>
              <View className="rounded-full bg-stone-100 px-2 py-0.5 shrink-0">
                <Text className="text-xs font-bold text-stone-800">
                  {telemetry.occupancyPercent}%
                </Text>
              </View>
            </View>
            <Text className="mt-2 text-2xl sm:text-3xl font-black text-stone-900 tracking-tight">
              {telemetry.occupiedTables} / {telemetry.totalTables}{' '}
              <Text className="text-base font-normal text-stone-500">Tables</Text>
            </Text>
            <View className="mt-3 h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
              <AnimatedProgressBar
                percent={Math.min(100, Math.max(5, telemetry.occupancyPercent || 0))}
                className="h-full rounded-full bg-[#810021]"
              />
            </View>
          </View>
          <View className="mt-4 pt-3 border-t border-stone-100 flex-row items-center justify-between flex-wrap gap-2">
            <View className="flex-row items-center">
              <LayoutGrid size={14} color="#810021" />
              <Text className="ml-1.5 text-xs font-medium text-stone-700">
                {telemetry.activeOpenTabs} open tab{telemetry.activeOpenTabs === 1 ? '' : 's'}
              </Text>
            </View>
            {!isReadOnly && (
              <Pressable
                onPress={() => onNavigateRoute('tables')}
                className="px-2.5 py-1 flex-row items-center rounded-lg bg-stone-50 active:bg-stone-100"
              >
                <Text className="text-xs font-bold text-[#810021]">Floor</Text>
                <ArrowRight size={13} color="#810021" className="ml-1" />
              </Pressable>
            )}
          </View>
        </View>
      </View>

      {/* Informative Zero-State Callout (Decluttered) */}
      {hasZeroOrders && (
        <View className="rounded-2xl border border-stone-200/80 bg-white p-5 flex-row items-center justify-between flex-wrap gap-4">
          <View className="flex-row items-center space-x-3 flex-1 min-w-[240px]">
            <View className="h-9 w-9 rounded-full bg-stone-100 items-center justify-center mr-3">
              <Clock size={18} color="#78716c" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-stone-900">
                No settled orders for {activeTimeframeOption.label}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => onSelectTimeframe('all')}
            className="px-4 py-2 items-center justify-center rounded-xl bg-[#810021] active:bg-[#600018]"
          >
            <Text className="text-xs font-bold text-white">View All-Time</Text>
          </Pressable>
        </View>
      )}

      {/* Paired Service Charge (SC) & Door Charge (DC) Strip */}
      <View className="flex-col md:flex-row gap-4">
        {/* Service Charge (SC) Card */}
        <View className="flex-1 min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-xs justify-between">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <View className="w-7 h-7 rounded-lg bg-[#EFECE6] border border-stone-200 items-center justify-center">
                <Receipt size={14} color="#810021" />
              </View>
              <Text className="text-sm font-bold text-[#1A1617]">
                {ACCOUNTING_LABELS.serviceCharge10}
              </Text>
            </View>
            <View className="px-2 py-0.5 rounded-full bg-[#EFECE6] border border-stone-200">
              <Text className="text-[11px] font-bold text-[#1A1617]">100% Staff Pool</Text>
            </View>
          </View>
          <AnimatedNumber
            value={Number(
              telemetry.financialBreakdown?.serviceChargeTotal ?? telemetry.serviceCharge ?? 0
            )}
            prefix="₱"
            decimals={2}
            className="text-2xl font-black text-[#810021] tracking-tight"
          />
          <Text className="text-xs text-[#706864] mt-1">
            Cafe ₱
            {Number(telemetry.financialBreakdown?.cafeServiceCharge || 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            · Event ₱
            {Number(telemetry.financialBreakdown?.eventServiceCharge || 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Door Charge (DC) Card */}
        <View className="flex-1 min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-5 shadow-xs justify-between">
          <View className="flex-row items-center justify-between mb-2">
            <View className="flex-row items-center gap-2">
              <View className="w-7 h-7 rounded-lg bg-[#EFECE6] border border-stone-200 items-center justify-center">
                <Ticket size={14} color="#810021" />
              </View>
              <Text className="text-sm font-bold text-[#1A1617]">
                {ACCOUNTING_LABELS.doorChargeTitle}
              </Text>
            </View>
            <View
              className={`px-2 py-0.5 rounded-full border ${
                (telemetry.doorChargeLedger?.band_unsettled_amount ??
                  telemetry.financialBreakdown?.doorChargeBandUnsettled ??
                  0) > 0.005
                  ? 'bg-[#810021] border-[#810021]'
                  : 'bg-[#EFECE6] border-stone-200'
              }`}
            >
              <Text
                className={`text-[11px] font-bold ${
                  (telemetry.doorChargeLedger?.band_unsettled_amount ??
                    telemetry.financialBreakdown?.doorChargeBandUnsettled ??
                    0) > 0.005
                    ? 'text-white'
                    : 'text-[#1A1617]'
                }`}
              >
                {(telemetry.doorChargeLedger?.band_unsettled_amount ??
                  telemetry.financialBreakdown?.doorChargeBandUnsettled ??
                  0) > 0.005
                  ? `Band Unsettled ₱${Number(
                      telemetry.doorChargeLedger?.band_unsettled_amount ??
                        telemetry.financialBreakdown?.doorChargeBandUnsettled ??
                        0
                    ).toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}`
                  : 'Band vs. Venue'}
              </Text>
            </View>
          </View>
          <AnimatedNumber
            value={Number(
              telemetry.doorChargeLedger?.paid_gross ??
                telemetry.financialBreakdown?.doorChargeGross ??
                0
            )}
            prefix="₱"
            decimals={2}
            className="text-2xl font-black text-[#1A1617] tracking-tight"
          />
          <View className="flex-row items-center justify-between flex-wrap gap-2 mt-1">
            <Text className="text-xs font-semibold text-[#810021]">
              Band ₱
              {Number(
                telemetry.doorChargeLedger?.paid_band_share ??
                  telemetry.financialBreakdown?.doorChargeBandShare ??
                  0
              ).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}{' '}
              · Venue ₱
              {Number(
                telemetry.doorChargeLedger?.paid_venue_share ??
                  telemetry.financialBreakdown?.doorChargeVenueShare ??
                  0
              ).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </Text>
            {(telemetry.doorChargeLedger?.pending_gross ??
              telemetry.financialBreakdown?.pendingDoorChargeGross ??
              0) > 0 && (
              <Text className="text-xs text-[#706864]">
                Pending Open: ₱
                {Number(
                  telemetry.doorChargeLedger?.pending_gross ??
                    telemetry.financialBreakdown?.pendingDoorChargeGross ??
                    0
                ).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </Text>
            )}
          </View>
        </View>
      </View>

      {/* Revenue Split Section (Minimal, 3-Color: Stone, Charcoal, Burgundy #810021) */}
      <View className="w-full min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-xs overflow-hidden">
        <View className="flex-row items-center justify-between flex-wrap gap-3 mb-4">
          <View className="flex-row items-center gap-2.5">
            <View className="w-8 h-8 rounded-lg bg-[#EFECE6] border border-stone-200 items-center justify-center">
              <Sparkles size={16} color="#810021" />
            </View>
            <Text className="text-lg font-bold text-stone-900">Revenue Split</Text>
          </View>

          <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-[#EFECE6] border border-stone-200">
            {telemetry.activeOperatingMode === 'EVENT' ? (
              <>
                <Sparkles size={13} color="#810021" />
                <Text className="text-xs font-bold text-[#810021]">Event Mode</Text>
              </>
            ) : (
              <>
                <Coffee size={13} color="#1A1617" />
                <Text className="text-xs font-bold text-stone-900">Cafe Mode</Text>
              </>
            )}
          </View>
        </View>

        {/* Minimal Progress Bar (Burgundy for Cafe, Charcoal for Event) */}
        <View className="mb-5">
          <View className="flex-row items-center justify-between text-xs mb-1.5">
            <Text className="text-xs font-bold text-[#810021]">
              Cafe ({telemetry.cafePercentage || 0}%)
            </Text>
            <Text className="text-xs font-bold text-stone-900">
              Event ({telemetry.eventPercentage || 0}%)
            </Text>
          </View>
          <View className="h-2.5 w-full bg-stone-100 rounded-full overflow-hidden flex-row">
            <AnimatedProgressBar
              percent={telemetry.cafePercentage || 0}
              className="h-full bg-[#810021]"
            />
            <AnimatedProgressBar
              percent={telemetry.eventPercentage || 0}
              className="h-full bg-stone-900"
            />
          </View>
        </View>

        {/* 3 Unified Clean Cards */}
        <View className="flex-col md:flex-row gap-4">
          <View className="flex-1 min-w-0 rounded-xl border border-stone-200/80 bg-[#EFECE6] p-4 justify-between">
            <View className="min-w-0">
              <View className="flex-row items-center justify-between flex-wrap gap-2">
                <Text className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                  Cafe Sales
                </Text>
                <Text className="text-xs font-bold text-[#810021]">
                  {telemetry.cafePercentage || 0}%
                </Text>
              </View>
              <AnimatedNumber
                value={Number(telemetry.cafeSales || 0)}
                prefix="₱"
                decimals={2}
                className="mt-2 text-xl font-black text-stone-900"
              />
            </View>
            <View className="mt-3 pt-2.5 border-t border-stone-200/80 flex-row items-center justify-between text-xs">
              <Text className="text-xs text-stone-500">
                {telemetry.cafeOrdersCount || 0} checks
              </Text>
              <Text className="text-xs text-stone-600 font-semibold">
                Avg ₱{Number(telemetry.cafeAvgCheck || 0).toFixed(2)}
              </Text>
            </View>
          </View>

          <View className="flex-1 min-w-0 rounded-xl border border-stone-200/80 bg-[#EFECE6] p-4 justify-between">
            <View className="min-w-0">
              <View className="flex-row items-center justify-between flex-wrap gap-2">
                <Text className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                  Event Sales
                </Text>
                <Text className="text-xs font-bold text-stone-900">
                  {telemetry.eventPercentage || 0}%
                </Text>
              </View>
              <AnimatedNumber
                value={Number(telemetry.eventSales || 0)}
                prefix="₱"
                decimals={2}
                className="mt-2 text-xl font-black text-stone-900"
              />
            </View>
            <View className="mt-3 pt-2.5 border-t border-stone-200/80 flex-row items-center justify-between text-xs">
              <Text className="text-xs text-stone-500">
                {telemetry.eventOrdersCount || 0} checks
              </Text>
              <Text className="text-xs text-stone-600 font-semibold">
                Avg ₱{Number(telemetry.eventAvgCheck || 0).toFixed(2)}
              </Text>
            </View>
          </View>

          <View className="flex-1 min-w-0 rounded-xl border border-stone-200/80 bg-[#EFECE6] p-4 justify-between">
            <View className="min-w-0">
              <View className="flex-row items-center justify-between flex-wrap gap-2">
                <Text className="text-xs font-bold text-stone-600 uppercase tracking-wider">
                  Total Sales
                </Text>
                <Text className="text-xs font-bold text-stone-700">100%</Text>
              </View>
              <AnimatedNumber
                value={Number(telemetry.liveSalesTotal || 0)}
                prefix="₱"
                decimals={2}
                className="mt-2 text-xl font-black text-stone-900"
              />
            </View>
            <View className="mt-3 pt-2.5 border-t border-stone-200/80 flex-row items-center justify-between text-xs">
              <Text className="text-xs text-stone-500">{telemetry.orderCount || 0} checks</Text>
              <Text className="text-xs text-stone-600 font-semibold">
                Avg ₱{Number(telemetry.averageCheck || 0).toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </>
  );
};
