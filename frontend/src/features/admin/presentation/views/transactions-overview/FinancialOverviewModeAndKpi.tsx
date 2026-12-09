import React from 'react';
import { View, Text } from 'react-native';
import {
  DollarSign,
  TrendingUp,
  Receipt,
  Percent,
  Layers,
  Coffee,
  Sparkles,
  Ticket,
} from 'lucide-react-native';
import { ACCOUNTING_LABELS, VENUE_BRAND } from '@monks/shared';
import { FEATURE_FLAGS, AnimatedNumber } from '@/features/shared';
import type { SalesAnalyticsOverview } from '../../../data/admin.api';
import { type ModeFilter, type StationOption } from './transactionsOverview.types';
import { SalesReconciliationCard } from '../../components/SalesReconciliationCard';

interface FinancialOverviewModeAndKpiProps {
  effectiveAnalytics: SalesAnalyticsOverview | null;
  grossSales: number;
  orderCount: number;
  averageTicket: number;
  estimatedNetProfit: number;
  profitMargin: number;
  timeframeDisplayLabel: string;
  activeStationOption: StationOption;
  selectedMode: ModeFilter;
  isReadOnly?: boolean;
  onPayoutSettled?: () => void;
}

export const FinancialOverviewModeAndKpi: React.FC<FinancialOverviewModeAndKpiProps> = ({
  effectiveAnalytics,
  grossSales,
  orderCount,
  averageTicket,
  estimatedNetProfit,
  profitMargin,
  timeframeDisplayLabel,
  activeStationOption,
  selectedMode,
  isReadOnly = false,
  onPayoutSettled,
}) => {
  return (
    <>
      {/* Print-Only Executive Summary Sheet */}
      <View className="mb-4 pb-2 border-b border-stone-900 print-only">
        <View className="flex-row justify-between items-end">
          <View>
            <Text className="text-xs font-bold tracking-widest text-[#810021] uppercase">
              {VENUE_BRAND.venueNameUpper}
            </Text>
            <Text className="text-xl font-bold text-stone-900 mt-0.5">
              Financial &amp; Sales Summary
            </Text>
            <Text className="text-xs font-medium text-stone-500 mt-0.5">
              Scope:{' '}
              {activeStationOption.key === 'ALL' ? 'All Stations' : activeStationOption.label} ·
              Timeframe: {timeframeDisplayLabel}
            </Text>
          </View>
          <View className="items-end">
            <Text className="text-xs text-stone-500">
              Generated: {new Date().toLocaleDateString()}{' '}
              {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </Text>
            <Text className="text-xs font-bold text-stone-700">
              Filter:{' '}
              {selectedMode === 'ALL'
                ? 'Consolidated'
                : selectedMode === 'CAFE'
                  ? 'Cafe Mode'
                  : 'Event Mode'}
            </Text>
          </View>
        </View>
      </View>

      {/* Top Executive KPI Grid (Responsive 1 -> 2 -> 3 -> 5 cols so 1024px never clips) */}
      <View className="report-grid-5col grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 mb-5 print-avoid-break">
        {/* Total Collected */}
        <View className="min-w-0 rounded-2xl border border-[#810021] bg-[#810021] p-4">
          <View className="flex-row items-center justify-between mb-1.5 gap-2">
            <Text className="text-base font-bold text-white/90 flex-1" numberOfLines={1}>
              {ACCOUNTING_LABELS.totalAmountDue}
            </Text>
            <DollarSign size={18} color="#F5F3EB" className="print-hidden shrink-0" />
          </View>
          <AnimatedNumber
            value={
              effectiveAnalytics?.financialBreakdown?.totalCollected ??
              effectiveAnalytics?.totalTender ??
              grossSales
            }
            prefix="₱"
            decimals={2}
            className="text-xl sm:text-2xl font-black text-white tracking-tight tabular-nums"
          />
          <Text className="text-base text-white/85 mt-1 tabular-nums" numberOfLines={1}>
            {orderCount} check{orderCount === 1 ? '' : 's'} · Avg ₱
            {averageTicket.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Net Sales (Ex-VAT) */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
          <View className="flex-row items-center justify-between mb-1.5 gap-2">
            <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
              {ACCOUNTING_LABELS.netSalesNetOfVat}
            </Text>
            <TrendingUp size={18} color="#1A1617" className="print-hidden shrink-0" />
          </View>
          <AnimatedNumber
            value={effectiveAnalytics?.financialBreakdown?.netSalesExVat ?? 0}
            prefix="₱"
            decimals={2}
            className="text-xl sm:text-2xl font-black text-[#1A1617] tracking-tight tabular-nums"
          />
          <Text className="text-base text-[#706864] mt-1 tabular-nums" numberOfLines={1}>
            Gross ₱
            {grossSales.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Est. 12% Output VAT */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
          <View className="flex-row items-center justify-between mb-1.5 gap-2">
            <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
              {ACCOUNTING_LABELS.vatLabel}
            </Text>
            <Percent size={18} color="#1A1617" className="print-hidden shrink-0" />
          </View>
          <AnimatedNumber
            value={effectiveAnalytics?.financialBreakdown?.vatAmount ?? 0}
            prefix="₱"
            decimals={2}
            className="text-xl sm:text-2xl font-black text-[#1A1617] tracking-tight tabular-nums"
          />
          <Text className="text-base text-[#706864] mt-1 tabular-nums" numberOfLines={1}>
            Exempt ₱
            {(effectiveAnalytics?.financialBreakdown?.vatExemptSales ?? 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Service Charge Total */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
          <View className="flex-row items-center justify-between mb-1.5 gap-2">
            <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
              {ACCOUNTING_LABELS.serviceCharge10}
            </Text>
            <Receipt size={18} color="#810021" className="print-hidden shrink-0" />
          </View>
          <AnimatedNumber
            value={effectiveAnalytics?.financialBreakdown?.serviceChargeTotal ?? 0}
            prefix="₱"
            decimals={2}
            className="text-xl sm:text-2xl font-black text-[#810021] tracking-tight tabular-nums"
          />
          <Text className="text-base text-[#706864] mt-1 tabular-nums" numberOfLines={1}>
            {FEATURE_FLAGS.COSTING_ENABLED
              ? `Net Profit ₱${estimatedNetProfit.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} (${profitMargin}%)`
              : ACCOUNTING_LABELS.serviceChargeSubtitle}
          </Text>
        </View>

        {/* Door Charge (DC) Paired KPI Card */}
        <View className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:col-span-2 lg:col-span-2 xl:col-span-1">
          <View className="flex-row items-center justify-between mb-1.5 gap-2">
            <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
              {ACCOUNTING_LABELS.doorChargeTitle}
            </Text>
            <Ticket size={18} color="#810021" className="print-hidden shrink-0" />
          </View>
          <AnimatedNumber
            value={
              effectiveAnalytics?.doorChargeLedger?.paid_gross ??
              effectiveAnalytics?.financialBreakdown?.doorChargeGross ??
              0
            }
            prefix="₱"
            decimals={2}
            className="text-xl sm:text-2xl font-black text-[#1A1617] tracking-tight tabular-nums"
          />
          <Text
            className="text-base text-[#810021] font-semibold mt-1 no-truncate-print tabular-nums"
            numberOfLines={1}
          >
            Band ₱
            {(
              effectiveAnalytics?.doorChargeLedger?.paid_band_share ??
              effectiveAnalytics?.financialBreakdown?.doorChargeBandShare ??
              0
            ).toLocaleString('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}{' '}
            · Venue ₱
            {(
              effectiveAnalytics?.doorChargeLedger?.paid_venue_share ??
              effectiveAnalytics?.financialBreakdown?.doorChargeVenueShare ??
              0
            ).toLocaleString('en-US', {
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            })}
          </Text>
          {(effectiveAnalytics?.doorChargeLedger?.pending_gross ??
            effectiveAnalytics?.financialBreakdown?.pendingDoorChargeGross ??
            0) > 0 && (
            <Text
              className="text-base text-[#706864] mt-0.5 no-truncate-print tabular-nums"
              numberOfLines={1}
            >
              Pending Open: ₱
              {(
                effectiveAnalytics?.doorChargeLedger?.pending_gross ??
                effectiveAnalytics?.financialBreakdown?.pendingDoorChargeGross ??
                0
              ).toLocaleString('en-US', {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}
            </Text>
          )}
        </View>
      </View>

      {/* Full Gross → Net → VAT → Service Charge Waterfall */}
      <View className="mb-5">
        <SalesReconciliationCard
          breakdown={effectiveAnalytics?.financialBreakdown}
          doorChargeLedger={effectiveAnalytics?.doorChargeLedger}
          totalCogs={effectiveAnalytics?.totalCogs || 0}
          estimatedNetProfit={estimatedNetProfit}
          periodLabel={timeframeDisplayLabel}
          isReadOnly={isReadOnly}
          onPayoutSettled={onPayoutSettled}
        />
      </View>

      {/* Operating Mode Revenue Split Card (Flat Velvet Ledger, zero nested cards) */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 mb-5">
        <View className="flex-row items-center justify-between flex-wrap gap-2 mb-3">
          <View className="flex-row items-center gap-2">
            <Layers size={18} color="#810021" />
            <Text className="text-lg font-bold text-[#1A1617]">Revenue Split</Text>
          </View>

          <Text className="text-base font-semibold text-[#706864]">
            {selectedMode === 'EVENT'
              ? 'Event Mode'
              : selectedMode === 'CAFE'
                ? 'Cafe Mode'
                : 'Consolidated'}
          </Text>
        </View>

        {/* Segmented bar */}
        <View className="mb-4">
          <View className="flex-row items-center justify-between mb-1.5">
            <View className="flex-row items-center gap-1.5">
              <Coffee size={16} color="#1A1617" />
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                Cafe ({effectiveAnalytics?.modeBreakdown?.cafePercent || 0}%)
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={16} color="#810021" />
              <Text className="text-base font-bold text-[#810021] tabular-nums">
                Event ({effectiveAnalytics?.modeBreakdown?.eventPercent || 0}%)
              </Text>
            </View>
          </View>
          <View className="h-2.5 w-full bg-[#EAE6DA] rounded-full overflow-hidden flex-row">
            <View
              style={{ width: `${effectiveAnalytics?.modeBreakdown?.cafePercent || 0}%` }}
              className="h-full bg-[#1A1617] rounded-l-full"
            />
            <View
              style={{ width: `${effectiveAnalytics?.modeBreakdown?.eventPercent || 0}%` }}
              className="h-full bg-[#810021] rounded-r-full"
            />
          </View>
        </View>

        {/* 3 Flat Split Columns */}
        <View className="report-grid-3col grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-[#E2DED6] print-avoid-break">
          <View className="justify-between">
            <View>
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-[#706864]">Cafe Sales</Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                  {effectiveAnalytics?.modeBreakdown?.cafePercent || 0}%
                </Text>
              </View>
              <Text className="mt-1 text-lg sm:text-xl font-black text-[#1A1617] tabular-nums">
                ₱
                {Number(effectiveAnalytics?.modeBreakdown?.cafeSales || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
            <Text className="text-base text-[#706864] mt-0.5 tabular-nums">
              {effectiveAnalytics?.modeBreakdown?.cafeOrderCount || 0} checks
            </Text>
          </View>

          <View className="justify-between md:border-l md:border-[#E2DED6] md:pl-4">
            <View>
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-[#706864]">Event Sales</Text>
                <Text className="text-base font-bold text-[#810021] tabular-nums">
                  {effectiveAnalytics?.modeBreakdown?.eventPercent || 0}%
                </Text>
              </View>
              <Text className="mt-1 text-lg sm:text-xl font-black text-[#1A1617] tabular-nums">
                ₱
                {Number(effectiveAnalytics?.modeBreakdown?.eventSales || 0).toLocaleString(
                  'en-US',
                  { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                )}
              </Text>
            </View>
            <Text className="text-base text-[#706864] mt-0.5 tabular-nums">
              {effectiveAnalytics?.modeBreakdown?.eventOrderCount || 0} checks
            </Text>
          </View>

          <View className="justify-between md:border-l md:border-[#E2DED6] md:pl-4">
            <View>
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-bold text-[#706864]">
                  {ACCOUNTING_LABELS.totalSalesVatIncShort}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">100%</Text>
              </View>
              <Text className="mt-1 text-lg sm:text-xl font-black text-[#1A1617] tabular-nums">
                ₱
                {Number(effectiveAnalytics?.modeBreakdown?.totalSales || grossSales).toLocaleString(
                  'en-US',
                  {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  }
                )}
              </Text>
            </View>
            <Text className="text-base text-[#706864] mt-0.5 tabular-nums">
              {orderCount} checks
            </Text>
          </View>
        </View>
      </View>
    </>
  );
};
