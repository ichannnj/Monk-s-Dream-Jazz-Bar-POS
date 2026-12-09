import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Search } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { FEATURE_FLAGS, PosDropdown, PosDropdownOption } from '@/features/shared';
import { AdminInput } from '../../../components';
import { InventoryCategoryAdmin, InventoryItemAdmin } from '../../../../data/admin.api';
import {
  DepartmentFilter,
  DEPARTMENT_FILTERS,
  StockStatusFilter,
  CATEGORY_FILTERS,
} from './inventory.types';

interface InventoryStockKpiAndFiltersProps {
  inventory: InventoryItemAdmin[];
  totalValuation: number;
  inParItemsCount: number;
  belowParItemsCount: number;
  depletedItemsCount: number;
  stockStatusFilter: StockStatusFilter;
  setStockStatusFilter: (val: StockStatusFilter) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  categoryFilter: string;
  setCategoryFilter: (val: string) => void;
  departmentFilter: DepartmentFilter;
  setDepartmentFilter: (val: DepartmentFilter) => void;
  categories: InventoryCategoryAdmin[];
  filteredCount: number;
}

export const InventoryStockKpiAndFilters: React.FC<InventoryStockKpiAndFiltersProps> = ({
  inventory,
  totalValuation,
  inParItemsCount,
  belowParItemsCount,
  depletedItemsCount,
  stockStatusFilter,
  setStockStatusFilter,
  searchQuery,
  setSearchQuery,
  categoryFilter,
  setCategoryFilter,
  departmentFilter,
  setDepartmentFilter,
  categories,
  filteredCount,
}) => {
  const scopedCategories =
    departmentFilter === 'ALL'
      ? categories
      : categories.filter((c) => c.department === departmentFilter);

  const categoryDropdownOptions: PosDropdownOption<string>[] =
    scopedCategories.length > 0
      ? [
          { value: 'ALL', label: 'All Categories' },
          ...scopedCategories.map((c) => ({ value: c.id, label: c.name })),
        ]
      : CATEGORY_FILTERS.map((f) => ({
          value: f.key,
          label: f.label,
        }));

  const statusPills: Array<{ key: StockStatusFilter; label: string; count: number }> = [
    { key: 'ALL', label: 'All', count: inventory.length },
    { key: 'IN_PAR', label: 'In Par', count: inParItemsCount },
    { key: 'BELOW_PAR', label: 'Low', count: belowParItemsCount },
    { key: 'DEPLETED', label: 'Out', count: depletedItemsCount },
  ];

  return (
    <View className="gap-4">
      {/* Quiet Ledger Summary Strip (2x2 mobile, 4-col desktop, single 1px border) */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] overflow-hidden">
        <View className="flex-row flex-wrap">
          {FEATURE_FLAGS.COSTING_ENABLED && (
            <View className="w-1/2 lg:w-1/4 p-4 border-b lg:border-b-0 border-r border-[#E2DED6]">
              <Text className="text-base font-semibold text-[#78716C]">Stock Value</Text>
              <Text className="text-xl font-extrabold text-[#1A1617] tabular-nums mt-1">
                {formatCurrency(totalValuation)}
              </Text>
            </View>
          )}

          <Pressable
            onPress={() => setStockStatusFilter(stockStatusFilter === 'IN_PAR' ? 'ALL' : 'IN_PAR')}
            className={`${FEATURE_FLAGS.COSTING_ENABLED ? 'w-1/2 lg:w-1/4 border-b lg:border-b-0 lg:border-r' : 'w-1/3 border-r'} p-4 border-[#E2DED6] ${
              stockStatusFilter === 'IN_PAR' ? 'bg-[#EAE6DA]' : 'bg-[#F5F3EB]'
            }`}
          >
            <Text className="text-base font-semibold text-[#78716C]">In Par</Text>
            <Text className="text-xl font-extrabold text-[#1A1617] tabular-nums mt-1">
              {inParItemsCount}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              setStockStatusFilter(stockStatusFilter === 'BELOW_PAR' ? 'ALL' : 'BELOW_PAR')
            }
            className={`${FEATURE_FLAGS.COSTING_ENABLED ? 'w-1/2 lg:w-1/4' : 'w-1/3'} p-4 border-r border-[#E2DED6] ${
              stockStatusFilter === 'BELOW_PAR' ? 'bg-[#EAE6DA]' : 'bg-[#F5F3EB]'
            }`}
          >
            <Text className="text-base font-semibold text-[#78716C]">Below Par</Text>
            <Text className="text-xl font-extrabold text-[#810021] tabular-nums mt-1">
              {belowParItemsCount}
            </Text>
          </Pressable>

          <Pressable
            onPress={() =>
              setStockStatusFilter(stockStatusFilter === 'DEPLETED' ? 'ALL' : 'DEPLETED')
            }
            className={`${FEATURE_FLAGS.COSTING_ENABLED ? 'w-1/2 lg:w-1/4' : 'w-1/3'} p-4 ${
              stockStatusFilter === 'DEPLETED' ? 'bg-[#EAE6DA]' : 'bg-[#F5F3EB]'
            }`}
          >
            <Text className="text-base font-semibold text-[#78716C]">Depleted</Text>
            <Text className="text-xl font-extrabold text-[#b32638] tabular-nums mt-1">
              {depletedItemsCount}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Search + Category + Status Filter Bar */}
      <View className="gap-2.5">
        <View className="flex-col md:flex-row md:items-center gap-2.5">
          <View className="w-full md:flex-1">
            <AdminInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search ingredients, SKUs, suppliers..."
              leftElement={<Search size={18} color="#78716C" />}
              clearable
            />
          </View>

          <View className="w-full md:w-60">
            <PosDropdown
              mode="select"
              options={categoryDropdownOptions}
              value={categoryFilter}
              onChange={setCategoryFilter}
            />
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row items-center gap-2">
            {DEPARTMENT_FILTERS.filter((d) => d.key !== 'SHARED').map((dept) => {
              const isActive = departmentFilter === dept.key;
              return (
                <Pressable
                  key={dept.key}
                  onPress={() => {
                    setDepartmentFilter(dept.key);
                    setCategoryFilter('ALL');
                  }}
                  className={`min-h-[48px] px-3.5 rounded-xl border flex-row items-center justify-center ${
                    isActive
                      ? 'bg-[#1A1617] border-[#1A1617]'
                      : 'bg-[#F5F3EB] border-[#E2DED6] active:bg-[#EAE6DA]'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${isActive ? 'text-white' : 'text-[#1A1617]'}`}
                  >
                    {dept.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View className="flex-row items-center justify-between flex-wrap gap-2">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-2">
              {statusPills.map((pill) => {
                const isActive = stockStatusFilter === pill.key;
                return (
                  <Pressable
                    key={pill.key}
                    onPress={() => setStockStatusFilter(pill.key)}
                    className={`min-h-[48px] px-4 rounded-xl border flex-row items-center justify-center ${
                      isActive
                        ? 'bg-[#810021] border-[#810021]'
                        : 'bg-[#F5F3EB] border-[#E2DED6] active:bg-[#EAE6DA]'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold tabular-nums ${
                        isActive ? 'text-white' : 'text-[#1A1617]'
                      }`}
                    >
                      {pill.label} ({pill.count})
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <Text className="text-base text-[#78716C] tabular-nums">
            Showing {filteredCount} of {inventory.length}
          </Text>
        </View>
      </View>
    </View>
  );
};
