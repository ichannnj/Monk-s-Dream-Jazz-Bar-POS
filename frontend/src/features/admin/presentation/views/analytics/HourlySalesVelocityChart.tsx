import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Clock } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { AnimatedNumber, AnimatedProgressBar, AnimatedFadeTransition } from '@/features/shared';

export interface HourlyPoint {
  hour: string;
  sales: number;
  orderCount?: number;
}

interface HourlySalesVelocityChartProps {
  data: HourlyPoint[];
  peakHourLabel?: string;
  totalSales?: number;
}

export const HourlySalesVelocityChart: React.FC<HourlySalesVelocityChartProps> = ({ data }) => {
  const [selectedHour, setSelectedHour] = useState<HourlyPoint | null>(null);

  const hoursList =
    data && data.length > 0
      ? data
      : Array.from({ length: 16 }, (_, i) => {
          const h = (i + 8).toString().padStart(2, '0') + ':00';
          return { hour: h, sales: 0, orderCount: 0 };
        });

  const maxSales = Math.max(...hoursList.map((d) => d.sales), 100);
  const peakPoint = hoursList.reduce(
    (max, pt) => (pt.sales > max.sales ? pt : max),
    hoursList[0] || { hour: '20:00', sales: 0 }
  );

  return (
    <View className="w-full min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <Text className="text-pos-lg font-bold text-[#1A1617]">Hourly Sales Velocity</Text>

        {/* Fixed-Height Peak / Selected Hour Pill */}
        <View className="min-h-[48px] justify-center shrink-0">
          <AnimatedFadeTransition
            transitionKey={selectedHour ? selectedHour.hour : 'peak'}
            duration={180}
          >
            {selectedHour ? (
              <Pressable
                onPress={() => setSelectedHour(null)}
                accessibilityRole="button"
                accessibilityLabel="Clear selected hour"
                className="min-h-[48px] flex-row items-center gap-2 px-4 py-2 rounded-full bg-[#810021] shrink-0 active:opacity-85"
              >
                <Clock size={16} color="#F5F3EB" />
                <Text className="text-base font-bold text-white tabular-nums">
                  {selectedHour.hour}:{' '}
                  <AnimatedNumber
                    value={selectedHour.sales}
                    prefix="₱"
                    decimals={2}
                    durationMs={250}
                    className="text-base font-bold text-white tabular-nums"
                  />
                  {selectedHour.orderCount !== undefined
                    ? ` · ${selectedHour.orderCount} checks`
                    : ''}
                </Text>
              </Pressable>
            ) : peakPoint.sales > 0 ? (
              <View className="min-h-[48px] flex-row items-center px-4 py-2 rounded-full bg-[#F5F3EB] border border-[#E2DED6] shrink-0">
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                  Peak {peakPoint.hour} · {formatCurrency(peakPoint.sales)}
                </Text>
              </View>
            ) : null}
          </AnimatedFadeTransition>
        </View>
      </View>

      {/* Chart Bars */}
      <View className="h-44 w-full min-w-0 flex-row items-end justify-between pt-4 pb-2 border-b border-[#E2DED6] gap-1 sm:gap-1.5">
        {hoursList.map((pt) => {
          const heightPercent = Math.max((pt.sales / maxSales) * 100, 4);
          const isPeak = pt.hour === peakPoint.hour && pt.sales > 0;
          const isSelected = selectedHour?.hour === pt.hour;

          return (
            <Pressable
              key={pt.hour}
              onPress={() => setSelectedHour(isSelected ? null : pt)}
              accessibilityRole="button"
              accessibilityLabel={`${pt.hour} sales ${formatCurrency(pt.sales)}`}
              className="flex-1 min-w-0 min-h-[48px] items-center h-full justify-end active:opacity-85"
            >
              <AnimatedProgressBar
                axis="height"
                percent={heightPercent}
                className={`w-full rounded-t-sm ${
                  isSelected
                    ? 'bg-[#1A1617]'
                    : isPeak
                      ? 'bg-[#810021]'
                      : pt.sales > 0
                        ? 'bg-[#810021]/70'
                        : 'bg-[#EAE6DA]'
                }`}
              />
            </Pressable>
          );
        })}
      </View>

      {/* X-Axis Hour Labels (>= 16px, tabular-nums) */}
      <View className="w-full min-w-0 flex-row justify-between pt-2.5">
        {hoursList.map((pt, index) => {
          const shouldShowLabel = index % 3 === 0 || index === hoursList.length - 1;
          const shortAxisLabel = pt.hour.includes(':') ? `${pt.hour.slice(0, 2)}h` : pt.hour;
          return shouldShowLabel ? (
            <Text key={pt.hour} className="text-base font-medium text-[#706864] tabular-nums">
              {shortAxisLabel}
            </Text>
          ) : null;
        })}
      </View>
    </View>
  );
};
