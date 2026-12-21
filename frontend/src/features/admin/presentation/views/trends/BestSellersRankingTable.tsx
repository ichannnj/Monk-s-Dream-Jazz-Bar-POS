import React, { useState, useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Flame, Crown, DollarSign, ShoppingBag, Layers } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { PosDropdown, type PosDropdownOption } from '@/features/shared';
import type { BestSellerTrendItem } from '../../../domain/trends.types';

type SortMetric = 'revenue' | 'quantity';
type LimitOption = 'top5' | 'top10' | 'top20' | 'all';

interface BestSellersRankingTableProps {
  items: BestSellerTrendItem[];
  availableCategories: string[];
  totalGrossSales?: number;
}

export const BestSellersRankingTable: React.FC<BestSellersRankingTableProps> = ({
  items,
  availableCategories,
}) => {
  const [metric, setMetric] = useState<SortMetric>('revenue');
  const [selectedCategory, setSelectedCategory] = useState<string>('All Categories');
  const [limit, setLimit] = useState<LimitOption>('top10');

  // Filter & Sort Items
  const processedItems = useMemo(() => {
    let result = [...items];

    // Filter by Category
    if (selectedCategory !== 'All Categories') {
      result = result.filter((item) => item.category === selectedCategory);
    }

    // Sort by selected metric
    if (metric === 'revenue') {
      result.sort((a, b) => b.salesAmount - a.salesAmount);
    } else {
      result.sort((a, b) => b.soldCount - a.soldCount);
    }

    // Apply Limit
    let limitNum = result.length;
    if (limit === 'top5') limitNum = 5;
    else if (limit === 'top10') limitNum = 10;
    else if (limit === 'top20') limitNum = 20;

    return result.slice(0, limitNum);
  }, [items, selectedCategory, metric, limit]);

  const maxMetricValue = useMemo(() => {
    if (processedItems.length === 0) return 1;
    return metric === 'revenue'
      ? processedItems[0].salesAmount || 1
      : processedItems[0].soldCount || 1;
  }, [processedItems, metric]);

  const limitOptions: PosDropdownOption<LimitOption>[] = [
    { value: 'top5', label: 'Top 5 Items' },
    { value: 'top10', label: 'Top 10 Items' },
    { value: 'top20', label: 'Top 20 Items' },
    { value: 'all', label: 'All Ranked Items' },
  ];

  const categoryOptions: PosDropdownOption<string>[] = availableCategories.map((cat) => ({
    value: cat,
    label: cat,
    icon: Layers,
  }));

  const getRankBadge = (rank: number) => {
    if (rank === 1) {
      return (
        <View className="w-8 h-8 rounded-full bg-[#F5F3EB] border border-[#810021] items-center justify-center shrink-0">
          <Crown size={16} color="#810021" />
        </View>
      );
    }
    return (
      <View className="w-8 h-8 rounded-full bg-[#F5F3EB] border border-[#E2DED6] items-center justify-center shrink-0">
        <Text className="text-base font-bold text-[#1A1617] tabular-nums">{rank}</Text>
      </View>
    );
  };

  return (
    <View className="w-full min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-[200px]">
          <Flame size={20} color="#810021" className="shrink-0" />
          <View className="flex-1 min-w-0">
            <Text className="text-lg font-bold text-[#1A1617] leading-snug">Best Sellers</Text>
            <Text className="text-base text-[#706864] mt-0.5">
              Ranked items by revenue and units sold
            </Text>
          </View>
        </View>

        {/* Dual Metric Toggle Pills (Clean 1px borders, no muddy track container) */}
        <View className="flex-row items-center gap-2 w-full sm:w-auto">
          <Pressable
            onPress={() => setMetric('revenue')}
            className={`flex-1 sm:flex-initial min-h-[48px] px-3.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
              metric === 'revenue'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/50'
            }`}
          >
            <DollarSign size={16} color={metric === 'revenue' ? '#F5F3EB' : '#706864'} />
            <Text
              className={`text-base font-bold ${
                metric === 'revenue' ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
              }`}
            >
              By Revenue (₱)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMetric('quantity')}
            className={`flex-1 sm:flex-initial min-h-[48px] px-3.5 rounded-xl border flex-row items-center justify-center gap-1.5 ${
              metric === 'quantity'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/50'
            }`}
          >
            <ShoppingBag size={16} color={metric === 'quantity' ? '#F5F3EB' : '#706864'} />
            <Text
              className={`text-base font-bold ${
                metric === 'quantity' ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
              }`}
            >
              By Units Sold
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Filter Row: Category & Limit Dropdowns */}
      <View className="flex-col sm:flex-row sm:items-center justify-between border-b border-[#E2DED6] pb-3.5 mb-2 gap-2.5 print-hidden">
        <PosDropdown
          options={categoryOptions}
          value={selectedCategory}
          onChange={setSelectedCategory}
          prefixLabel="Category:"
          sheetTitle="Filter Best Sellers by Category"
          className="w-full sm:flex-1 min-w-[180px]"
        />

        <PosDropdown
          options={limitOptions}
          value={limit}
          onChange={setLimit}
          prefixLabel="Display:"
          sheetTitle="Select Best Sellers Limit"
          className="w-full sm:w-52"
        />
      </View>

      {/* Flat Items List (No nested cards) */}
      {processedItems.length === 0 ? (
        <View className="py-10 items-center justify-center border border-dashed border-[#E2DED6] rounded-xl mt-2">
          <Text className="text-base text-[#706864] font-medium">
            No items recorded for "{selectedCategory}" in this timeframe.
          </Text>
        </View>
      ) : (
        <View className="divide-y divide-[#E2DED6]">
          {processedItems.map((item, idx) => {
            const rank = idx + 1;
            const currentVal = metric === 'revenue' ? item.salesAmount : item.soldCount;
            const progress =
              maxMetricValue > 0
                ? Math.min(100, Math.max(8, (currentVal / maxMetricValue) * 100))
                : 8;

            return (
              <View key={item.id} className="py-3.5">
                <View className="flex-row items-center justify-between gap-3 flex-wrap">
                  {/* Left: Rank, Item Name, Category, Price */}
                  <View className="flex-row items-center gap-3 flex-1 min-w-[200px]">
                    {getRankBadge(rank)}
                    <View className="flex-1 min-w-0">
                      <View className="flex-row items-center gap-2 flex-wrap">
                        <Text
                          className="text-base font-bold text-[#1A1617] no-truncate-print"
                          numberOfLines={1}
                        >
                          {item.name}
                        </Text>
                        <Text className="text-base font-medium text-[#706864]">
                          · {item.category}
                        </Text>
                      </View>
                      <Text className="text-base text-[#706864] mt-0.5 tabular-nums">
                        Unit: {formatCurrency(item.unitPrice)}
                      </Text>
                    </View>
                  </View>

                  {/* Right: Quantity & Gross Sales */}
                  <View className="flex-row items-center gap-4 sm:gap-6 shrink-0">
                    <View className="items-end">
                      <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                        {item.soldCount} {item.soldCount === 1 ? 'unit' : 'units'}
                      </Text>
                    </View>

                    <View className="items-end min-w-[100px]">
                      <Text className="text-base font-black text-[#1A1617] tabular-nums">
                        {formatCurrency(item.salesAmount)}
                      </Text>
                      <Text className="text-base font-bold text-[#810021] tabular-nums">
                        {item.revenueSharePercent}% share
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Progress Bar */}
                <View className="mt-2.5 h-1.5 w-full rounded-full bg-[#EAE6DA] overflow-hidden">
                  <View
                    style={{ width: `${progress}%` }}
                    className="h-full rounded-full bg-[#810021]"
                  />
                </View>
              </View>
            );
          })}
        </View>
      )}

      {/* Footer Info */}
      <View className="mt-2 pt-3 border-t border-[#E2DED6] flex-row items-center justify-between flex-wrap gap-2">
        <Text className="text-base text-[#706864] tabular-nums">
          Showing {processedItems.length} ranked item{processedItems.length === 1 ? '' : 's'} ·
          Sorted by {metric === 'revenue' ? 'Gross Revenue' : 'Units Sold'}
        </Text>
        <Text className="text-base text-[#706864]">Calculated from fulfilled order items</Text>
      </View>
    </View>
  );
};
