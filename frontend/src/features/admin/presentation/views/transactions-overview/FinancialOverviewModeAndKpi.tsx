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
import { ACCOUNTING_LABELS } from '@monks/shared';
import { FEATURE_FLAGS } from '@/features/shared';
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
              Monk's Dream Jazz Bar &amp; Bistro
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

      {/* Top Executive KPI Grid (Responsive Flex-Wrap for Mobile/Tablet/Desktop) */}
      <View className="flex-col sm:flex-row sm:flex-wrap gap-3 mb-5">
        {/* Total Collected */}
        <View className="w-full sm:w-[48%] lg:flex-1 min-w-0 rounded-xl border border-[#810021] bg-[#810021] p-3.5 sm:p-4 shadow-xs">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-xs font-bold text-white/90">
              {ACCOUNTING_LABELS.totalAmountDue}
            </Text>
            <View className="w-7 h-7 rounded-lg bg-white/15 items-center justify-center print-hidden">
              <DollarSign size={14} color="#F7F5F2" />
            </View>
          </View>
          <Text className="text-xl sm:text-2xl font-black text-white tracking-tight">
            ₱
            {(
              effectiveAnalytics?.financialBreakdown?.totalCollected ??
              effectiveAnalytics?.totalTender ??
              grossSales
            ).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <Text className="text-xs text-white/80 mt-1">
            {orderCount} check{orderCount === 1 ? '' : 's'} · Avg ₱
            {averageTicket.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Net Sales (Ex-VAT) */}
        <View className="w-full sm:w-[48%] lg:flex-1 min-w-0 rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-4 shadow-xs">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-xs font-bold text-stone-500">
              {ACCOUNTING_LABELS.netSalesNetOfVat}
            </Text>
            <View className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 items-center justify-center print-hidden">
              <TrendingUp size={14} color="#1A1617" />
            </View>
          </View>
          <Text className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            ₱
            {(effectiveAnalytics?.financialBreakdown?.netSalesExVat ?? 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <Text className="text-xs text-stone-400 mt-1">
            Gross ₱
            {grossSales.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Est. 12% Output VAT */}
        <View className="w-full sm:w-[48%] lg:flex-1 min-w-0 rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-4 shadow-xs">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-xs font-bold text-stone-500">{ACCOUNTING_LABELS.vatLabel}</Text>
            <View className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 items-center justify-center print-hidden">
              <Percent size={14} color="#1A1617" />
            </View>
          </View>
          <Text className="text-xl sm:text-2xl font-black text-stone-900 tracking-tight">
            ₱
            {(effectiveAnalytics?.financialBreakdown?.vatAmount ?? 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <Text className="text-xs text-stone-400 mt-1">
            Exempt ₱
            {(effectiveAnalytics?.financialBreakdown?.vatExemptSales ?? 0).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
        </View>

        {/* Service Charge Total */}
        <View className="w-full sm:w-[48%] lg:flex-1 min-w-0 rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-4 shadow-xs">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-xs font-bold text-stone-500">
              {ACCOUNTING_LABELS.serviceCharge10}
            </Text>
            <View className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 items-center justify-center print-hidden">
              <Receipt size={14} color="#810021" />
            </View>
          </View>
          <Text className="text-xl sm:text-2xl font-black text-[#810021] tracking-tight">
            ₱
            {(effectiveAnalytics?.financialBreakdown?.serviceChargeTotal ?? 0).toLocaleString(
              'en-US',
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              }
            )}
          </Text>
          <Text className="text-xs text-stone-400 mt-1">
            {FEATURE_FLAGS.COSTING_ENABLED
              ? `Net Profit ₱${estimatedNetProfit.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })} (${profitMargin}%)`
              : ACCOUNTING_LABELS.serviceChargeSubtitle}
          </Text>
        </View>

        {/* Door Charge (DC) Paired KPI Card */}
        <View className="w-full sm:w-[48%] lg:flex-1 min-w-0 rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-4 shadow-xs">
          <View className="flex-row items-center justify-between mb-1">
            <Text className="text-xs font-bold text-stone-500">
              {ACCOUNTING_LABELS.doorChargeTitle}
            </Text>
            <View className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 items-center justify-center print-hidden">
              <Ticket size={14} color="#810021" />
            </View>
          </View>
          <Text className="text-xl sm:text-2xl font-black text-[#1A1617] tracking-tight">
            ₱
            {(
              effectiveAnalytics?.doorChargeLedger?.paid_gross ??
              effectiveAnalytics?.financialBreakdown?.doorChargeGross ??
              0
            ).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </Text>
          <Text className="text-xs text-[#810021] font-semibold mt-1" numberOfLines={1}>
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
            <Text className="text-[11px] text-stone-400 mt-0.5" numberOfLines={1}>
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

      {/* Operating Mode Revenue Split Card */}
      <View className="rounded-xl border border-stone-200/90 bg-white p-3.5 sm:p-4 shadow-xs mb-5">
        <View className="flex-row items-center justify-between flex-wrap gap-2 mb-3">
          <View className="flex-row items-center gap-2">
            <View className="w-7 h-7 rounded-lg bg-stone-100 border border-stone-200 items-center justify-center">
              <Layers size={15} color="#810021" />
            </View>
            <Text className="text-base font-bold text-stone-900">Revenue Split</Text>
          </View>

          {/* Filter indicator */}
          <View className="px-2.5 py-0.5 rounded-full border border-stone-200 bg-[#EFECE6]">
            <Text className="text-xs font-semibold text-stone-700">
              {selectedMode === 'EVENT'
                ? 'Event Mode'
                : selectedMode === 'CAFE'
                  ? 'Cafe Mode'
                  : 'Consolidated'}
            </Text>
          </View>
        </View>

        {/* Segmented bar */}
        <View className="mb-3.5">
          <View className="flex-row items-center justify-between mb-1.5">
            <View className="flex-row items-center gap-1.5">
              <Coffee size={13} color="#1A1617" />
              <Text className="text-xs font-bold text-stone-700">
                Cafe ({effectiveAnalytics?.modeBreakdown?.cafePercent || 0}%)
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Sparkles size={13} color="#810021" />
              <Text className="text-xs font-bold text-[#810021]">
                Event ({effectiveAnalytics?.modeBreakdown?.eventPercent || 0}%)
              </Text>
            </View>
          </View>
          <View className="h-2 w-full bg-stone-100 rounded-full overflow-hidden flex-row">
            <View
              style={{ width: `${effectiveAnalytics?.modeBreakdown?.cafePercent || 0}%` }}
              className="h-full bg-stone-800 rounded-l-full"
            />
            <View
              style={{ width: `${effectiveAnalytics?.modeBreakdown?.eventPercent || 0}%` }}
              className="h-full bg-[#810021] rounded-r-full"
            />
          </View>
        </View>

        {/* 3 Split Cards */}
        <View className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          <View className="p-3 rounded-xl border border-stone-200 bg-[#EFECE6] justify-between">
            <View>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-bold text-stone-600">Cafe Sales</Text>
                <View className="px-1.5 py-0.2 rounded bg-white border border-stone-200">
                  <Text className="text-xs font-bold text-stone-700">
                    {effectiveAnalytics?.modeBreakdown?.cafePercent || 0}%
                  </Text>
                </View>
              </View>
              <Text className="mt-1 text-lg sm:text-xl font-bold text-stone-900">
                ₱
                {Number(effectiveAnalytics?.modeBreakdown?.cafeSales || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
            <Text className="text-xs text-stone-500 mt-0.5">
              {effectiveAnalytics?.modeBreakdown?.cafeOrderCount || 0} checks
            </Text>
          </View>

          <View className="p-3 rounded-xl border border-stone-200 bg-[#EFECE6] justify-between">
            <View>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-bold text-stone-600">Event Sales</Text>
                <View className="px-1.5 py-0.2 rounded bg-white border border-stone-200">
                  <Text className="text-xs font-bold text-[#810021]">
                    {effectiveAnalytics?.modeBreakdown?.eventPercent || 0}%
                  </Text>
                </View>
              </View>
              <Text className="mt-1 text-lg sm:text-xl font-bold text-stone-900">
                ₱
                {Number(effectiveAnalytics?.modeBreakdown?.eventSales || 0).toLocaleString(
                  'en-US',
                  { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                )}
              </Text>
            </View>
            <Text className="text-xs text-stone-500 mt-0.5">
              {effectiveAnalytics?.modeBreakdown?.eventOrderCount || 0} checks
            </Text>
          </View>

          <View className="p-3 rounded-xl border border-stone-200 bg-[#EFECE6] justify-between">
            <View>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-bold text-stone-600">
                  {ACCOUNTING_LABELS.totalSalesVatIncShort}
                </Text>
                <View className="px-1.5 py-0.2 rounded bg-white border border-stone-200">
                  <Text className="text-xs font-bold text-stone-700">100%</Text>
                </View>
              </View>
              <Text className="mt-1 text-lg sm:text-xl font-bold text-stone-900">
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
            <Text className="text-xs text-stone-500 mt-0.5">{orderCount} checks</Text>
          </View>
        </View>
      </View>
    </>
  );
};
