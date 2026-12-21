import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { TrendingUp, Crown, Calendar, BarChart2, Layers } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import type { TimelineDataPoint } from '../../../domain/trends.types';

type GranularityMode = 'day' | 'week' | 'month';

interface MultiGranularitySalesChartProps {
  dailyData: TimelineDataPoint[];
  weeklyData: TimelineDataPoint[];
  monthlyData: TimelineDataPoint[];
  bestDate?: { formattedDate: string; sales: number } | null;
  bestWeek?: { weekLabel: string; sales: number } | null;
  bestMonth?: { monthLabel: string; sales: number } | null;
}

export const MultiGranularitySalesChart: React.FC<MultiGranularitySalesChartProps> = ({
  dailyData,
  weeklyData,
  monthlyData,
  bestDate,
  bestWeek,
  bestMonth,
}) => {
  const [mode, setMode] = useState<GranularityMode>('day');
  const [selectedPoint, setSelectedPoint] = useState<TimelineDataPoint | null>(null);

  // Select active dataset based on mode
  const activeData = mode === 'day' ? dailyData : mode === 'week' ? weeklyData : monthlyData;

  const maxSales = Math.max(...activeData.map((d) => d.sales), 100);
  const peakPoint = activeData.find((d) => d.isPeak) || activeData[0];

  const getPeakAccoladeLabel = () => {
    if (mode === 'day') {
      return bestDate && bestDate.sales > 0
        ? `Best Date: ${bestDate.formattedDate} (${formatCurrency(bestDate.sales)})`
        : peakPoint && peakPoint.sales > 0
          ? `Best Date: ${peakPoint.label} (${formatCurrency(peakPoint.sales)})`
          : null;
    }
    if (mode === 'week') {
      return bestWeek && bestWeek.sales > 0
        ? `Best Week: ${bestWeek.weekLabel} (${formatCurrency(bestWeek.sales)})`
        : peakPoint && peakPoint.sales > 0
          ? `Best Week: ${peakPoint.label} (${formatCurrency(peakPoint.sales)})`
          : null;
    }
    return bestMonth && bestMonth.sales > 0
      ? `Best Month: ${bestMonth.monthLabel} (${formatCurrency(bestMonth.sales)})`
      : peakPoint && peakPoint.sales > 0
        ? `Best Month: ${peakPoint.label} (${formatCurrency(peakPoint.sales)})`
        : null;
  };

  const peakBadgeText = getPeakAccoladeLabel();

  return (
    <View className="w-full min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden">
      {/* Header & Granularity Toggle */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <View className="flex-row items-center gap-3 flex-1 min-w-[200px]">
          <TrendingUp size={20} color="#810021" className="shrink-0" />
          <View className="flex-1 min-w-0">
            <Text className="text-lg font-extrabold text-[#1A1617] leading-snug">
              Timeline Sales Velocity &amp; Peak Period
            </Text>
            <Text className="text-base text-[#706864] mt-0.5">
              Compare sales across Days in Month, Weekly intervals, or Monthly trends
            </Text>
          </View>
        </View>

        {/* Granularity Switcher Pills (Clean 1px borders, no muddy track container) */}
        <View className="flex-row items-center gap-2 w-full sm:w-auto">
          <Pressable
            onPress={() => {
              setMode('day');
              setSelectedPoint(null);
            }}
            className={`flex-1 sm:flex-initial min-h-[48px] px-3.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
              mode === 'day'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/50'
            }`}
          >
            <Calendar size={16} color={mode === 'day' ? '#F5F3EB' : '#706864'} />
            <Text
              className={`text-base font-bold ${
                mode === 'day' ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
              }`}
            >
              Daily
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setMode('week');
              setSelectedPoint(null);
            }}
            className={`flex-1 sm:flex-initial min-h-[48px] px-3.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
              mode === 'week'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/50'
            }`}
          >
            <BarChart2 size={16} color={mode === 'week' ? '#F5F3EB' : '#706864'} />
            <Text
              className={`text-base font-bold ${
                mode === 'week' ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
              }`}
            >
              Weekly
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setMode('month');
              setSelectedPoint(null);
            }}
            className={`flex-1 sm:flex-initial min-h-[48px] px-3.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
              mode === 'month'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/50'
            }`}
          >
            <Layers size={16} color={mode === 'month' ? '#F5F3EB' : '#706864'} />
            <Text
              className={`text-base font-bold ${
                mode === 'month' ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
              }`}
            >
              Monthly
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Peak Badge Banner */}
      {peakBadgeText && (
        <View className="mb-4 flex-row flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[#F5F3EB] border border-[#E2DED6]">
          <View className="flex-row items-center gap-2">
            <Crown size={18} color="#810021" />
            <Text className="text-base font-bold text-[#810021] tabular-nums">{peakBadgeText}</Text>
          </View>
          <Text className="text-base text-[#706864] font-medium">
            {mode === 'day'
              ? 'Peak Day in Selected Timeframe'
              : mode === 'week'
                ? 'Highest Earning Week'
                : 'Highest Earning Month'}
          </Text>
        </View>
      )}

      {/* Selected Point Insight Banner */}
      {selectedPoint && (
        <View className="bg-[#F5F3EB] rounded-xl p-3.5 mb-4 border border-[#E2DED6] flex-row flex-wrap justify-between items-center gap-2">
          <View className="flex-row items-center gap-2.5">
            {selectedPoint.isPeak ? (
              <Crown size={18} color="#810021" />
            ) : (
              <TrendingUp size={18} color="#1A1617" />
            )}
            <Text className="text-base font-bold text-[#1A1617]">{selectedPoint.label}:</Text>
            <Text className="text-base font-black text-[#810021] tabular-nums">
              {formatCurrency(selectedPoint.sales)}
            </Text>
          </View>

          <View className="flex-row items-center gap-3 flex-wrap">
            <Text className="text-base text-[#706864] font-medium tabular-nums">
              {selectedPoint.orderCount} orders
            </Text>
            <Text className="text-base text-[#706864]">·</Text>
            <Text className="text-base text-[#706864] font-medium tabular-nums">
              Avg Ticket: {formatCurrency(selectedPoint.averageTicket)}
            </Text>
          </View>
        </View>
      )}

      {/* Bar Chart Area (Scrollable if many data points) */}
      {activeData.length === 0 ? (
        <View className="py-12 items-center justify-center border border-dashed border-[#E2DED6] rounded-xl">
          <Text className="text-base text-[#706864] font-medium">
            No sales recorded for the selected timeline period.
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="w-full">
          <View
            className="h-48 pt-6 pb-2 border-b border-[#E2DED6] flex-row items-end gap-1.5 sm:gap-2"
            style={{ minWidth: activeData.length > 14 ? activeData.length * 44 : '100%' }}
          >
            {activeData.map((pt) => {
              const heightPercent = maxSales > 0 ? Math.max((pt.sales / maxSales) * 100, 4) : 4;
              const isSelected = selectedPoint?.key === pt.key;
              const isPeak = pt.isPeak && pt.sales > 0;

              return (
                <Pressable
                  key={pt.key}
                  onPress={() => setSelectedPoint(isSelected ? null : pt)}
                  className="flex-1 min-w-[36px] max-w-[72px] items-center h-full justify-end group cursor-pointer"
                >
                  {/* Top value */}
                  <View className="mb-1 items-center">
                    {isPeak && <Crown size={14} color="#810021" className="mb-0.5" />}
                    <Text
                      className={`text-base font-bold text-center leading-tight tabular-nums ${
                        isPeak
                          ? 'text-[#810021]'
                          : isSelected
                            ? 'text-[#1A1617]'
                            : pt.sales > 0
                              ? 'text-[#706864]'
                              : 'text-[#706864]/50'
                      }`}
                      numberOfLines={1}
                    >
                      {pt.sales > 0
                        ? `₱${(pt.sales / 1000).toFixed(pt.sales >= 10000 ? 0 : 1)}k`
                        : ''}
                    </Text>
                  </View>

                  {/* Bar */}
                  <View
                    style={{ height: `${heightPercent}%` }}
                    className={`w-full rounded-t-md transition-all ${
                      isSelected
                        ? 'bg-[#1A1617]'
                        : isPeak
                          ? 'bg-[#810021]'
                          : pt.sales > 0
                            ? 'bg-[#810021]/75 hover:bg-[#810021]'
                            : 'bg-[#E2DED6]'
                    }`}
                  />
                </Pressable>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* X-Axis Labels (Scrollable matching) */}
      {activeData.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="w-full">
          <View
            className="flex-row justify-between pt-2"
            style={{ minWidth: activeData.length > 14 ? activeData.length * 44 : '100%' }}
          >
            {activeData.map((pt, idx) => {
              const isPeak = pt.isPeak && pt.sales > 0;
              const isSelected = selectedPoint?.key === pt.key;
              // Show label if not too crowded or if peak
              const shouldShow =
                activeData.length <= 14 || idx % Math.ceil(activeData.length / 12) === 0 || isPeak;

              return (
                <View key={pt.key} className="flex-1 min-w-[36px] max-w-[72px] items-center">
                  <Text
                    className={`text-base font-bold ${
                      isPeak
                        ? 'text-[#810021] font-black'
                        : isSelected
                          ? 'text-[#1A1617]'
                          : 'text-[#706864]'
                    }`}
                    numberOfLines={1}
                  >
                    {shouldShow ? pt.shortLabel : ''}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}

      {/* Footer Helper */}
      <View className="mt-3 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between flex-wrap gap-2">
        <Text className="text-base text-[#706864] tabular-nums">
          Showing {activeData.length}{' '}
          {mode === 'day' ? 'days' : mode === 'week' ? 'weeks' : 'months'} · Total revenue:{' '}
          <Text className="font-bold text-[#1A1617]">
            {formatCurrency(activeData.reduce((sum, d) => sum + d.sales, 0))}
          </Text>
        </Text>
        <Text className="text-base text-[#706864]">
          Tap any bar for sales &amp; average ticket details
        </Text>
      </View>
    </View>
  );
};
