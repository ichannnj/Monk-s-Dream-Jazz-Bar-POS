import React from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, ScrollView, Modal } from 'react-native';
import { X, Plus, Minus, AlertCircle } from 'lucide-react-native';
import { StockInventoryItem } from '../types';

interface AdjustStockModalProps {
  visible: boolean;
  onClose: () => void;
  inventory: StockInventoryItem[];
  onUpdateCount: (id: string, delta: number) => void;
}

export const AdjustStockModal: React.FC<AdjustStockModalProps> = ({
  visible,
  onClose,
  inventory,
  onUpdateCount,
}) => {
  useBackOverlay(visible, onClose, { label: 'AdjustStockModal' });
  const [stationFilter, setStationFilter] = React.useState<'all' | 'bar' | 'kitchen'>('all');
  const hasKitchen = inventory.some((i) => i.stationTarget === 'kitchen');
  const hasBar = inventory.some((i) => i.stationTarget !== 'kitchen');
  const showStationTabs = hasKitchen && hasBar;

  const filteredInventory = inventory.filter((item) => {
    if (!showStationTabs || stationFilter === 'all') return true;
    return (item.stationTarget || 'bar') === stationFilter;
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/45 justify-center items-center p-5">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close adjust stock modal"
        />
        <View className="w-full max-w-[540px] max-h-[85%] bg-[#F5F3EB] rounded-[20px] p-5 border border-[#E2DED6]">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-1 pr-2">
              <Text className="text-xl font-extrabold text-[#1A1617]">
                {showStationTabs ? 'Adjust Station Stock' : 'Adjust Bar Stock'}
              </Text>
              <Text className="text-base font-medium text-[#706864]">
                Live inventory on-hand & automatic depletion threshold safeguards
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Station Filter Chips */}
          {showStationTabs ? (
            <View className="flex-row gap-2 mb-3">
              {(
                [
                  { key: 'all', label: 'All Stations' },
                  { key: 'bar', label: 'Cafe & Bar' },
                  { key: 'kitchen', label: 'Kitchen' },
                ] as const
              ).map((tab) => {
                const active = stationFilter === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setStationFilter(tab.key)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl border justify-center active:opacity-85 ${
                      active ? 'bg-[#810021] border-[#810021]' : 'bg-[#EAE6DA] border-[#E2DED6]'
                    }`}
                  >
                    <Text
                      className={`text-base font-extrabold ${
                        active ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Items */}
          <ScrollView className="max-h-[340px]" showsVerticalScrollIndicator={false}>
            {filteredInventory.map((item) => {
              const isLow = item.inStockCount <= item.lowStockThreshold;
              const isZero = item.inStockCount <= 0;

              return (
                <View
                  key={item.id}
                  className="flex-row items-center justify-between gap-2.5 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl p-3 mb-2"
                >
                  <View className="flex-1">
                    <Text className="text-base font-bold text-[#1A1617]">{item.name}</Text>
                    <View className="flex-row items-center flex-wrap gap-2 mt-1">
                      <Text className="text-base font-medium text-[#706864]">{item.unit}</Text>
                      {isZero ? (
                        <View className="bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                          <Text className="text-base font-extrabold text-[#9F1239]">
                            DEPLETED (OUT OF STOCK)
                          </Text>
                        </View>
                      ) : isLow ? (
                        <View className="bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                          <Text className="text-base font-extrabold text-[#B86B12]">LOW STOCK</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  {/* Stepper */}
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => onUpdateCount(item.id, -1)}
                      className="min-h-[48px] min-w-[48px] rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80 active:scale-[0.98]"
                    >
                      <Minus size={18} color="#1A1617" />
                    </Pressable>

                    <Text className="min-w-[36px] text-center text-lg font-black text-[#1A1617] tabular-nums">
                      {item.inStockCount}
                    </Text>

                    <Pressable
                      onPress={() => onUpdateCount(item.id, 1)}
                      className="min-h-[48px] min-w-[48px] rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80 active:scale-[0.98]"
                    >
                      <Plus size={18} color="#1A1617" />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Footer */}
          <View className="mt-3 pt-3 border-t border-[#E2DED6] gap-3">
            <View className="flex-row items-center gap-2 bg-[#EAE6DA] rounded-xl px-3 py-2">
              <AlertCircle size={16} color="#706864" />
              <Text className="flex-1 text-base font-medium text-[#706864]">
                When stock reaches 0, the POS automatically marks the product as Out of Stock.
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] bg-[#810021] rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98]"
            >
              <Text className="text-base font-extrabold text-[#F5F3EB]">Save & Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
