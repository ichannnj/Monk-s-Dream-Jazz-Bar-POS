import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar, Crown, Sparkles, TrendingUp, DollarSign, Receipt } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import type { DayOfWeekTrend } from '../../../domain/trends.types';

interface DayOfWeekTrendChartProps {
  data: DayOfWeekTrend[];
  bestDayName?: string;
  totalSales?: number;
}

export const DayOfWeekTrendChart: React.FC<DayOfWeekTrendChartProps> = ({
  data,
  bestDayName,
  totalSales = 0,
}) => {
  const [selectedDay, setSelectedDay] = useState<DayOfWeekTrend | null>(null);

  const maxSales = Math.max(...data.map((d) => d.totalSales), 100);
  const bestDay = data.find((d) => d.isBestDay || d.dayName === bestDayName) || data[0];

  // Weekday (Mon-Thu) vs Weekend (Fri-Sun) computation
  const weekdaySales = data
    .filter((d) => [1, 2, 3, 4].includes(d.dayIndex))
    .reduce((sum, d) => sum + d.totalSales, 0);
  const weekendSales = data
    .filter((d) => [5, 6, 0].includes(d.dayIndex))
    .reduce((sum, d) => sum + d.totalSales, 0);

  const weekdayPct = totalSales > 0 ? Math.round((weekdaySales / totalSales) * 100) : 0;
  const weekendPct = totalSales > 0 ? Math.round((weekendSales / totalSales) * 100) : 0;

  return (
    <View className="w-full min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <View className="flex-row items-center gap-3 flex-1 min-w-[200px]">
          <Calendar size={20} color="#810021" className="shrink-0" />
          <View className="flex-1 min-w-0">
            <Text className="text-lg font-extrabold text-[#1A1617] leading-snug">
              Day-of-Week Sales Velocity
            </Text>
            <Text className="text-base text-[#706864] mt-0.5">
              Revenue distribution and peak pacing from Monday through Sunday
            </Text>
          </View>
        </View>

        {/* Best Day Crown Pill */}
        {bestDay && bestDay.totalSales > 0 && (
          <View className="flex-row items-center gap-2 px-3 py-1.5 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] shrink-0">
            <Crown size={16} color="#810021" />
            <Text className="text-base font-bold text-[#810021] tabular-nums">
              Best Day: {bestDay.dayName} ({formatCurrency(bestDay.totalSales)})
            </Text>
          </View>
        )}
      </View>

      {/* Selected Day Insight Strip */}
      {selectedDay && (
        <View className="bg-[#F5F3EB] rounded-xl p-3.5 mb-4 border border-[#E2DED6] flex-row flex-wrap justify-between items-center gap-2">
          <View className="flex-row items-center gap-2.5 flex-wrap">
            {selectedDay.isBestDay ? (
              <Crown size={18} color="#810021" />
            ) : (
              <Calendar size={18} color="#706864" />
            )}
            <Text className="text-base font-bold text-[#1A1617]">
              {selectedDay.dayName} Breakdown:
            </Text>
            <Text className="text-base font-black text-[#810021] tabular-nums">
              {formatCurrency(selectedDay.totalSales)}
            </Text>
            <Text className="text-base font-semibold text-[#706864] tabular-nums">
              ({selectedDay.percentageOfWeeklyTotal}% of total)
            </Text>
          </View>

          <View className="flex-row items-center gap-3 flex-wrap">
            <Text className="text-base text-[#706864] font-medium tabular-nums">
              {selectedDay.orderCount} checks settled
            </Text>
            <Text className="text-base text-[#706864]">·</Text>
            <Text className="text-base text-[#706864] font-medium tabular-nums">
              Avg/Day: {formatCurrency(selectedDay.averageSales)}
            </Text>
          </View>
        </View>
      )}

      {/* Bar Chart Container */}
      <View className="h-48 w-full min-w-0 flex-row items-end justify-between pt-6 pb-2 border-b border-[#E2DED6] gap-2 sm:gap-3">
        {data.map((day) => {
          const heightPercent = maxSales > 0 ? Math.max((day.totalSales / maxSales) * 100, 5) : 5;
          const isSelected = selectedDay?.dayIndex === day.dayIndex;
          const isBest = day.isBestDay && day.totalSales > 0;

          return (
            <Pressable
              key={day.dayName}
              onPress={() => setSelectedDay(isSelected ? null : day)}
              className="flex-1 min-w-0 items-center h-full justify-end group cursor-pointer"
            >
              {/* Sales Value on top of bar */}
              <View className="mb-1.5 items-center">
                {isBest && (
                  <View className="mb-0.5">
                    <Crown size={14} color="#810021" />
                  </View>
                )}
                <Text
                  className={`text-base font-bold text-center leading-tight tabular-nums ${
                    isBest
                      ? 'text-[#810021]'
                      : isSelected
                        ? 'text-[#1A1617]'
                        : day.totalSales > 0
                          ? 'text-[#706864]'
                          : 'text-[#706864]/60'
                  }`}
                  numberOfLines={1}
                >
                  {day.totalSales > 0
                    ? `₱${(day.totalSales / 1000).toFixed(day.totalSales >= 10000 ? 0 : 1)}k`
                    : '₱0'}
                </Text>
              </View>

              {/* Bar Column */}
              <View
                style={{ height: `${heightPercent}%` }}
                className={`w-full rounded-t-lg transition-all ${
                  isSelected
                    ? 'bg-[#1A1617]'
                    : isBest
                      ? 'bg-[#810021]'
                      : day.totalSales > 0
                        ? 'bg-[#810021]/75 hover:bg-[#810021]'
                        : 'bg-[#E2DED6]'
                }`}
              />
            </Pressable>
          );
        })}
      </View>

      {/* X-Axis Labels */}
      <View className="w-full min-w-0 flex-row justify-between pt-2.5">
        {data.map((day) => {
          const isBest = day.isBestDay && day.totalSales > 0;
          const isSelected = selectedDay?.dayIndex === day.dayIndex;

          return (
            <View key={day.dayName} className="flex-1 items-center">
              <Text
                className={`text-base font-bold ${
                  isBest
                    ? 'text-[#810021] font-black'
                    : isSelected
                      ? 'text-[#1A1617]'
                      : 'text-[#706864]'
                }`}
              >
                {day.shortName}
              </Text>
              <Text className="text-base text-[#706864] mt-0.5 tabular-nums">{day.orderCount}</Text>
            </View>
          );
        })}
      </View>

      {/* Weekday vs Weekend Footnote Comparison */}
      <View className="mt-4 pt-3 border-t border-[#E2DED6] flex-row items-center justify-between flex-wrap gap-2">
        <View className="flex-row items-center gap-3 flex-wrap">
          <View className="flex-row items-center gap-1.5">
            <View className="w-2.5 h-2.5 rounded-full bg-[#706864]" />
            <Text className="text-base text-[#706864] tabular-nums">
              Weekdays (Mon–Thu):{' '}
              <Text className="font-bold text-[#1A1617]">{formatCurrency(weekdaySales)}</Text> (
              {weekdayPct}%)
            </Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View className="w-2.5 h-2.5 rounded-full bg-[#810021]" />
            <Text className="text-base text-[#706864] tabular-nums">
              Weekend Sets (Fri–Sun):{' '}
              <Text className="font-bold text-[#810021]">{formatCurrency(weekendSales)}</Text> (
              {weekendPct}%)
            </Text>
          </View>
        </View>

        <Text className="text-base text-[#706864]">Tap any day column for details</Text>
      </View>
    </View>
  );
};
