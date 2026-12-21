import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { FileSpreadsheet, Plus, Building2, ClipboardCheck, Trash2 } from 'lucide-react-native';
import { FEATURE_FLAGS } from '@/features/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import { InventoryItemAdmin } from '../../../../data/admin.api';
import { exportInventoryValuationToExcel } from '../../../../utils/readingExcelExport';
import { InventoryTab } from './inventory.types';

interface InventoryHeaderAndTabsProps {
  activeTab: InventoryTab;
  setActiveTab: (tab: InventoryTab) => void;
  inventory: InventoryItemAdmin[];
  categoryFilter: string;
  toBuyCount: number;
  suppliersCount: number;
  onAddItem: () => void;
  onAddSupplier: () => void;
  onRunStocktake: () => void;
  onLogSpillage: () => void;
}

export const InventoryHeaderAndTabs: React.FC<InventoryHeaderAndTabsProps> = ({
  activeTab,
  setActiveTab,
  inventory,
  categoryFilter,
  toBuyCount,
  suppliersCount,
  onAddItem,
  onAddSupplier,
  onRunStocktake,
  onLogSpillage,
}) => {
  const tabs: Array<{ id: InventoryTab; label: string; count?: number }> = [
    { id: 'stock', label: 'Stock', count: inventory.length },
    { id: 'grocery', label: 'To Buy', count: toBuyCount },
    { id: 'suppliers', label: 'Suppliers', count: suppliersCount },
    { id: 'activity', label: 'Activity & Audits' },
  ];

  const handleExport = async () => {
    try {
      await exportInventoryValuationToExcel(inventory, categoryFilter);
      toast.success(
        FEATURE_FLAGS.COSTING_ENABLED
          ? 'Inventory valuation exported to Excel (.xlsx)'
          : 'Inventory stock exported to Excel (.xlsx)',
        {
          title: 'Excel Export Ready',
        }
      );
    } catch {
      toast.error('Failed to export inventory spreadsheet', { title: 'Export Error' });
    }
  };

  return (
    <View className="mb-5 gap-3">
      {/* Header Row */}
      <View className="flex-row items-center justify-between flex-wrap gap-3">
        <Text className="hidden md:block text-2xl font-extrabold tracking-tight text-[#1A1617]">
          Inventory
        </Text>

        <View className="flex-row items-center gap-2 flex-wrap w-full md:w-auto">
          <Pressable
            onPress={handleExport}
            className="flex-1 sm:flex-none min-h-[48px] flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-4 active:opacity-80"
            accessibilityRole="button"
            accessibilityLabel={
              FEATURE_FLAGS.COSTING_ENABLED
                ? 'Export inventory valuation to Excel'
                : 'Export inventory stock to Excel'
            }
          >
            <FileSpreadsheet size={18} color="#810021" />
            <Text className="ml-2 text-base font-bold text-[#1A1617]">Export</Text>
          </Pressable>

          {(activeTab === 'stock' || activeTab === 'grocery') && (
            <Pressable
              onPress={onAddItem}
              className="flex-1 sm:flex-none min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:opacity-85"
              accessibilityRole="button"
              accessibilityLabel="Add inventory item"
            >
              <Plus size={18} color="#F5F3EB" />
              <Text className="ml-1.5 text-base font-bold text-[#F5F3EB]">Add Item</Text>
            </Pressable>
          )}

          {activeTab === 'suppliers' && (
            <Pressable
              onPress={onAddSupplier}
              className="flex-1 sm:flex-none min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:opacity-85"
              accessibilityRole="button"
              accessibilityLabel="Add supplier"
            >
              <Building2 size={18} color="#F5F3EB" />
              <Text className="ml-1.5 text-base font-bold text-[#F5F3EB]">Add Supplier</Text>
            </Pressable>
          )}

          {activeTab === 'activity' && (
            <>
              <Pressable
                onPress={onLogSpillage}
                className="flex-1 sm:flex-none min-h-[48px] flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-4 active:opacity-80"
                accessibilityRole="button"
                accessibilityLabel="Log spillage or waste"
              >
                <Trash2 size={18} color="#810021" />
                <Text className="ml-1.5 text-base font-bold text-[#1A1617]">Log Waste</Text>
              </Pressable>

              <Pressable
                onPress={onRunStocktake}
                className="w-full sm:w-auto min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:opacity-85"
                accessibilityRole="button"
                accessibilityLabel="Start physical stocktake audit"
              >
                <ClipboardCheck size={18} color="#F5F3EB" />
                <Text className="ml-1.5 text-base font-bold text-[#F5F3EB]">Stocktake</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>

      {/* Scrollable Tab Pills (Directly on canvas, zero wrapper track box) */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row items-center gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                className={`min-h-[48px] flex-row items-center justify-center px-4 rounded-xl border ${
                  isActive
                    ? 'bg-[#810021] border-[#810021]'
                    : 'bg-[#F5F3EB] border-[#D8D2C5] active:opacity-85'
                }`}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
              >
                <Text
                  className={`text-base font-bold ${isActive ? 'text-[#F5F3EB]' : 'text-[#1A1617]'}`}
                >
                  {tab.label}
                </Text>
                {tab.count !== undefined && (
                  <Text
                    className={`ml-2 text-base font-bold tabular-nums ${
                      isActive ? 'text-[#F5F3EB]/85' : 'text-[#706864]'
                    }`}
                  >
                    ({tab.count})
                  </Text>
                )}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
};
