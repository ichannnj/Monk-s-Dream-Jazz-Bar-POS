import React from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, ScrollView, Modal } from 'react-native';
import { X, CheckCircle2, RotateCcw } from 'lucide-react-native';
import { BarProductStock } from './OutOfStockModal';

export interface OutOfStockListModalProps {
  visible: boolean;
  onClose: () => void;
  outOfStockItems: BarProductStock[];
  onRestock: (productId: string) => void;
  onOpenAvailabilityManager: () => void;
}

export const OutOfStockListModal: React.FC<OutOfStockListModalProps> = ({
  visible,
  onClose,
  outOfStockItems,
  onRestock,
  onOpenAvailabilityManager,
}) => {
  useBackOverlay(visible, onClose, { label: 'OutOfStockListModal' });
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/45 justify-center items-center p-5">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close out of stock list"
        />
        <View className="w-full max-w-[520px] max-h-[85%] bg-[#F7F5F2] rounded-[20px] p-5 border border-[#E2DED6]">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-1 pr-2">
              <Text className="text-xl font-extrabold text-[#1A1617]">
                Out of Stock Items ({outOfStockItems.length})
              </Text>
              <Text className="text-base font-medium text-[#706864]">
                Items currently blocked from FOH waiter ordering and tickets
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#EFECE6] border border-[#E2DED6] items-center justify-center active:opacity-80"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* List */}
          <ScrollView className="max-h-[340px]" showsVerticalScrollIndicator={false}>
            {outOfStockItems.length === 0 ? (
              <View className="py-10 items-center justify-center gap-2">
                <CheckCircle2 size={36} color="#1F7A4C" />
                <Text className="text-lg font-extrabold text-[#1A1617]">
                  All Bar Items In Stock
                </Text>
                <Text className="text-base font-medium text-[#706864]">
                  No items are currently marked unavailable.
                </Text>
              </View>
            ) : (
              outOfStockItems.map((item) => (
                <View
                  key={item.id}
                  className="flex-row items-center justify-between gap-2.5 bg-[#FFFFFF] border border-[#E2DED6] rounded-xl p-3 mb-2"
                >
                  <View className="flex-1">
                    <Text className="text-base font-bold text-[#1A1617]">{item.name}</Text>
                    <View className="flex-row items-center gap-2 mt-1">
                      <View className="bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-md">
                        <Text className="text-base font-extrabold text-[#9F1239]">
                          OUT OF STOCK
                        </Text>
                      </View>
                      <Text className="text-base font-semibold text-[#706864]">
                        {item.category.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => onRestock(item.id)}
                    className="min-h-[48px] flex-row items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 active:opacity-85 active:scale-[0.98]"
                  >
                    <RotateCcw size={16} color="#1F7A4C" />
                    <Text className="text-base font-extrabold text-[#1F7A4C]">Mark In Stock</Text>
                  </Pressable>
                </View>
              ))
            )}
          </ScrollView>

          {/* Footer Action */}
          <View className="mt-3 pt-3 border-t border-[#E2DED6]">
            <Pressable
              onPress={() => {
                onClose();
                onOpenAvailabilityManager();
              }}
              className="min-h-[48px] bg-[#810021] rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98]"
            >
              <Text className="text-base font-extrabold text-[#F7F5F2]">
                + Mark Another Item Out of Stock
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

// Backward-compatible alias
export const EightySixListModal = OutOfStockListModal;
