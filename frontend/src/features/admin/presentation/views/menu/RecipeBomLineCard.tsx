import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, Modal } from 'react-native';
import { ChevronDown, Trash2, Check } from 'lucide-react-native';
import { FEATURE_FLAGS } from '@/features/shared';
import { AdminNumberInput } from '../../components/AdminNumberInput';
import type { InventoryItemAdmin } from '../../../data/admin.api';
import { getValidRecipeUnitsForItem } from '../inventory/utils/uomConversion';

export interface TempBomLine {
  id?: string;
  inventoryItemId: string;
  amount: string;
  unit: string;
  conversionFactor: string;
}

interface RecipeBomLineCardProps {
  line: TempBomLine;
  index: number;
  inventoryItems: InventoryItemAdmin[];
  onOpenPicker: (index: number) => void;
  onRemove: (index: number) => void;
  onChange: (index: number, field: keyof TempBomLine, value: string) => void;
}

export const RecipeBomLineCard: React.FC<RecipeBomLineCardProps> = ({
  line,
  index,
  inventoryItems,
  onOpenPicker,
  onRemove,
  onChange,
}) => {
  const [unitPickerOpen, setUnitPickerOpen] = useState(false);
  useBackOverlay(unitPickerOpen, () => setUnitPickerOpen(false), { label: 'UnitPicker' });
  const currentItem = inventoryItems.find((inv) => inv.id === line.inventoryItemId);
  const lineCost = currentItem
    ? (parseFloat(line.amount) || 0) *
      (parseFloat(line.conversionFactor) || 1) *
      Number(currentItem.unit_cost || 0)
    : 0;

  const unitOptions = getValidRecipeUnitsForItem(currentItem);
  const rawCost = Number(currentItem?.unit_cost || 0);
  const formattedUnitCost = rawCost > 0 && rawCost < 1 ? rawCost.toFixed(4) : rawCost.toFixed(2);

  return (
    <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 space-y-3">
      {/* Header Row: Ingredient Selector & Remove */}
      <View className="flex-row items-center justify-between">
        <Pressable
          onPress={() => onOpenPicker(index)}
          className="min-h-[48px] flex-1 mr-3 flex-row items-center justify-between rounded-xl border border-stone-300 bg-stone-50 px-4 active:bg-stone-100"
        >
          <View className="flex-row items-center space-x-2">
            <Text className="text-base font-bold text-stone-900">
              {currentItem ? currentItem.name : 'Select Raw Ingredient...'}
            </Text>
            {FEATURE_FLAGS.COSTING_ENABLED && currentItem && (
              <Text className="text-base text-stone-500 ml-2">
                • ₱{formattedUnitCost} / {currentItem.unit}
              </Text>
            )}
          </View>
          <ChevronDown size={18} color="#78716c" />
        </Pressable>

        <Pressable
          onPress={() => onRemove(index)}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-rose-50 border border-rose-200 active:bg-rose-100"
        >
          <Trash2 size={18} color="#e11d48" />
        </Pressable>
      </View>

      {/* Inputs Row: Quantity, Unit, Line Cost */}
      <View className="flex-row items-center space-x-4">
        <View className="flex-1">
          <AdminNumberInput
            label="Amount per Order"
            mode="decimal"
            value={line.amount}
            onChangeText={(v) => onChange(index, 'amount', v)}
            placeholder="e.g. 1"
          />
        </View>

        <View className="w-36">
          <Text className="text-base font-bold uppercase tracking-wider text-[#706864] mb-1.5">
            Unit
          </Text>
          <Pressable
            onPress={() => setUnitPickerOpen(true)}
            className="min-h-[48px] flex-row items-center justify-between rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 active:bg-stone-50"
          >
            <Text className="text-base font-semibold text-stone-900">{line.unit || 'pcs'}</Text>
            <ChevronDown size={16} color="#78716c" />
          </Pressable>
        </View>

        <Modal
          visible={unitPickerOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setUnitPickerOpen(false)}
        >
          <View className="flex-1 items-center justify-center bg-black/50 p-6">
            <Pressable className="absolute inset-0" onPress={() => setUnitPickerOpen(false)} />
            <View className="w-full max-w-xs rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 z-10 space-y-2">
              <Text className="text-base font-bold text-[#1A1617] mb-1">Select Unit</Text>
              {unitOptions.map((u) => {
                const active = u === line.unit;
                return (
                  <Pressable
                    key={u}
                    onPress={() => {
                      onChange(index, 'unit', u);
                      setUnitPickerOpen(false);
                    }}
                    className={`min-h-[48px] flex-row items-center justify-between rounded-xl px-4 border ${
                      active ? 'bg-[#810021]/10 border-[#810021]' : 'bg-[#F5F3EB] border-[#E2DED6]'
                    }`}
                  >
                    <Text
                      className={`text-base font-semibold ${
                        active ? 'text-[#810021]' : 'text-stone-800'
                      }`}
                    >
                      {u}
                    </Text>
                    {active && <Check size={16} color="#810021" />}
                  </Pressable>
                );
              })}
            </View>
          </View>
        </Modal>

        {FEATURE_FLAGS.COSTING_ENABLED && (
          <View className="w-36 items-end justify-center pt-5">
            <Text className="text-base text-[#706864]">Portion Cost</Text>
            <Text className="text-base font-bold text-[#1A1617]">₱{lineCost.toFixed(2)}</Text>
          </View>
        )}
      </View>
    </View>
  );
};
