import React from 'react';
import { View, Text } from 'react-native';
import { AnimatedNumber, AnimatedProgressBar } from '@/features/shared';

export interface DepartmentShare {
  name: string;
  category: 'coffee' | 'cocktails' | 'wine_beer' | 'kitchen';
  sales: number;
  itemCount: number;
}

interface DepartmentSalesBreakdownProps {
  departments: DepartmentShare[];
  totalSales?: number;
}

export const DepartmentSalesBreakdown: React.FC<DepartmentSalesBreakdownProps> = ({
  departments,
  totalSales,
}) => {
  const calculatedTotal = totalSales || departments.reduce((acc, d) => acc + d.sales, 0);

  const getColors = (cat: DepartmentShare['category']) => {
    switch (cat) {
      case 'cocktails':
      case 'wine_beer':
        return { bar: 'bg-[#810021]', text: 'text-[#810021]' };
      default:
        return { bar: 'bg-[#1A1617]', text: 'text-[#706864]' };
    }
  };

  return (
    <View className="flex-1 min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <Text className="text-pos-lg font-bold text-[#1A1617]">Department Mix</Text>
        <Text className="text-base font-semibold text-[#706864] tabular-nums">
          {departments.length} active
        </Text>
      </View>

      {departments.length === 0 ? (
        <View className="py-6 items-center">
          <Text className="text-base text-[#706864]">No department sales recorded.</Text>
        </View>
      ) : (
        <View className="divide-y divide-[#E2DED6]">
          {departments.map((dept) => {
            const pct = calculatedTotal > 0 ? (dept.sales / calculatedTotal) * 100 : 0;
            const styling = getColors(dept.category);

            return (
              <View key={dept.name} className="py-3 first:pt-0 last:pb-0">
                <View className="flex-row items-center justify-between mb-2 flex-wrap gap-2">
                  <View className="flex-1 min-w-[120px]">
                    <Text className="text-base font-bold text-[#1A1617]">{dept.name}</Text>
                    <Text className="text-base text-[#706864] tabular-nums">
                      {dept.itemCount} item{dept.itemCount === 1 ? '' : 's'}
                    </Text>
                  </View>

                  <View className="items-end shrink-0">
                    <AnimatedNumber
                      value={dept.sales}
                      prefix="₱"
                      decimals={2}
                      className="text-base font-bold text-[#1A1617] tabular-nums"
                    />
                    <AnimatedNumber
                      value={pct}
                      decimals={1}
                      suffix="%"
                      className={`text-base font-bold tabular-nums ${styling.text}`}
                    />
                  </View>
                </View>

                <View className="h-1.5 w-full bg-[#EAE6DA] rounded-full overflow-hidden">
                  <AnimatedProgressBar
                    percent={pct}
                    className={`h-full ${styling.bar} rounded-full`}
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};
