import React from 'react';
import { View, Text } from 'react-native';
import { Coffee, Wine, ShoppingBag, Bike, Layers } from 'lucide-react-native';
import { ACCOUNTING_LABELS, VENUE_BRAND } from '@monks/shared';
import { FEATURE_FLAGS } from '@/features/shared';
import { HourlySalesVelocityChart } from '../analytics/HourlySalesVelocityChart';
import { PaymentTenderMixBar } from '../analytics/PaymentTenderMixBar';
import type { SalesAnalyticsOverview } from '../../../data/admin.api';

interface FinancialOverviewChartsAndBreakdownProps {
  effectiveAnalytics: SalesAnalyticsOverview | null;
  channelEntries: [string, any][];
  grossSales: number;
  orderCount: number;
  totalCogs: number;
  cogsMargin: number;
  estimatedNetProfit: number;
  profitMargin: number;
}

export const FinancialOverviewChartsAndBreakdown: React.FC<
  FinancialOverviewChartsAndBreakdownProps
> = ({
  effectiveAnalytics,
  channelEntries,
  grossSales,
  orderCount,
  totalCogs,
  cogsMargin,
  estimatedNetProfit,
  profitMargin,
}) => {
  const getChannelMeta = (channelKey: string) => {
    const normalized = channelKey.toLowerCase();
    if (normalized.includes('cafe')) {
      return {
        label: 'CAFE AREA',
        subtext: 'Espresso & Handcrafted Beverages',
        icon: <Coffee size={18} color="#1A1617" />,
        progressBg: 'bg-stone-800',
      };
    }
    if (normalized.includes('bar')) {
      return {
        label: 'MUSIC LOUNGE',
        subtext: 'Cocktails, Wine & Spirits',
        icon: <Wine size={18} color="#810021" />,
        progressBg: 'bg-[#810021]',
      };
    }
    if (normalized.includes('grab')) {
      return {
        label: 'GrabFood Delivery',
        subtext: 'Online Delivery Dispatch',
        icon: <Bike size={18} color="#1A1617" />,
        progressBg: 'bg-stone-600',
      };
    }
    return {
      label: channelKey.replace(/_/g, ' '),
      subtext: 'Direct Counter Pickups',
      icon: <ShoppingBag size={18} color="#1A1617" />,
      progressBg: 'bg-stone-700',
    };
  };

  const totalChannelSales = channelEntries.reduce(
    (sum, [, data]) => sum + Number(data?.sales || 0),
    0
  );
  const channelPercentBase =
    totalChannelSales > 0
      ? totalChannelSales
      : Number(effectiveAnalytics?.netSales ?? grossSales ?? 0);

  return (
    <>
      {/* Visual Analytics Suite: Hourly Pacing & Payment Tender Mix */}
      <View className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-5">
        <View className="print-hidden">
          <HourlySalesVelocityChart
            data={effectiveAnalytics?.hourlySales || []}
            peakHourLabel={effectiveAnalytics?.peakHourLabel}
            totalSales={grossSales}
          />
        </View>

        <View className="print-avoid-break">
          <PaymentTenderMixBar
            data={
              effectiveAnalytics?.tenderBreakdown || {
                cash: 0,
                card: 0,
                digital: 0,
                delivery: 0,
                total: effectiveAnalytics?.totalTender ?? grossSales,
              }
            }
            bandDoorChargeShare={effectiveAnalytics?.financialBreakdown?.doorChargeBandShare ?? 0}
          />
        </View>
      </View>

      {/* Channel Breakdown Card (Flattened rows, zero nested cards) */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 mb-5 print-avoid-break">
        <View className="flex-row items-center justify-between pb-3.5 mb-2 border-b border-[#E2DED6] flex-wrap gap-2">
          <View className="flex-1 min-w-[200px]">
            <View className="flex-row items-center gap-2">
              <Layers size={18} color="#810021" />
              <Text className="text-lg font-bold text-[#1A1617]">Sales by Channel &amp; Route</Text>
            </View>
            <Text className="text-base text-[#706864] mt-0.5">
              Volume and revenue yield across operational channels
            </Text>
          </View>

          <Text className="text-base font-semibold text-[#706864] tabular-nums">
            {channelEntries.length} Channels
          </Text>
        </View>

        {/* Flat Channel Rows */}
        <View className="divide-y divide-[#E2DED6]">
          {channelEntries.map(([channel, data]) => {
            const meta = getChannelMeta(channel);
            const salesValue = Number(data.sales || 0);
            const percentOfTotal =
              channelPercentBase > 0 ? Math.round((salesValue / channelPercentBase) * 100) : 0;

            return (
              <View key={channel} className="py-3.5 justify-between">
                <View className="flex-col sm:flex-row sm:items-center justify-between gap-2">
                  {/* Left: Icon, Name, and Meta */}
                  <View className="flex-row items-center gap-3 min-w-0 w-full sm:flex-1">
                    {meta.icon}
                    <View className="min-w-0 w-full sm:flex-1">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <Text className="text-base font-bold text-[#1A1617]">{meta.label}</Text>
                        <Text className="text-base font-medium text-[#706864] tabular-nums">
                          · {data.count} {data.count === 1 ? 'order' : 'orders'}
                        </Text>
                      </View>
                      <Text className="text-base text-[#706864] mt-0.5">{meta.subtext}</Text>
                    </View>
                  </View>

                  {/* Right: Sales and Percentage */}
                  <View className="flex-row items-baseline sm:flex-col sm:items-end justify-between sm:justify-center shrink-0">
                    <Text className="text-base font-black text-[#1A1617] tracking-tight tabular-nums">
                      ₱
                      {salesValue.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </Text>
                    <Text className="text-base font-semibold text-[#706864] tabular-nums">
                      {percentOfTotal}% of sales
                    </Text>
                  </View>
                </View>

                {/* Progress Bar Container */}
                <View className="mt-2.5 w-full bg-[#EAE6DA] h-1.5 rounded-full overflow-hidden">
                  <View
                    className={`h-full rounded-full ${meta.progressBg}`}
                    style={{ width: `${Math.min(100, Math.max(percentOfTotal, 0))}%` }}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Financial Breakdown & Margin Cards */}
      {FEATURE_FLAGS.COSTING_ENABLED && (
        <View className="report-grid-3col grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4 print-avoid-break">
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <Text className="text-base font-bold text-[#706864]">
              {ACCOUNTING_LABELS.totalSalesVatIncShort}
            </Text>
            <Text className="text-xl sm:text-2xl font-black text-[#1A1617] mt-1 tabular-nums">
              ₱
              {(effectiveAnalytics?.netSales ?? grossSales).toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <View className="mt-2.5 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between">
              <Text className="text-base text-[#706864]">Settled Transactions</Text>
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                {orderCount} tabs
              </Text>
            </View>
          </View>

          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <Text className="text-base font-bold text-[#706864]">Cost of Goods Sold (COGS)</Text>
            <Text className="text-xl sm:text-2xl font-black text-[#1A1617] mt-1 tabular-nums">
              ₱
              {totalCogs.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <View className="mt-2.5 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between">
              <Text className="text-base text-[#706864]">Ingredients baseline</Text>
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                {cogsMargin}% of sales
              </Text>
            </View>
          </View>

          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <Text className="text-base font-bold text-[#706864]">Net Estimated Profit</Text>
            <Text className="text-xl sm:text-2xl font-black text-[#810021] mt-1 tabular-nums">
              ₱
              {estimatedNetProfit.toLocaleString('en-US', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </Text>
            <View className="mt-2.5 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between">
              <Text className="text-base text-[#706864]">Estimated Net Margin</Text>
              <Text className="text-base font-bold text-[#810021] tabular-nums">
                {profitMargin}% net
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Print Sign-off Trailer */}
      <View className="mt-8 pt-6 border-t border-stone-300 print-only print-avoid-break">
        <View className="report-grid-2col grid grid-cols-2 gap-8">
          <View className="border-t border-stone-400 pt-2">
            <Text className="text-xs font-bold">Manager On Duty Signature</Text>
            <Text className="text-xs text-stone-500 mt-0.5">
              {VENUE_BRAND.venueName} Back-Office
            </Text>
          </View>
          <View className="border-t border-stone-400 pt-2">
            <Text className="text-xs font-bold">Accounting &amp; Audit Acknowledgment</Text>
            <Text className="text-xs text-stone-500 mt-0.5">Fiscal Ledger Synchronization</Text>
          </View>
        </View>
      </View>
    </>
  );
};
