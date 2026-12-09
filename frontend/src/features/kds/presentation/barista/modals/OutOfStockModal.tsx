import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, TextInput, ScrollView, Modal } from 'react-native';
import { X, Search, AlertTriangle, Check } from 'lucide-react-native';

export interface BarProductStock {
  id: string;
  name: string;
  category: string;
  is86: boolean;
  stockCount?: number;
  stationTarget?: 'bar' | 'kitchen';
}

export interface OutOfStockModalProps {
  visible: boolean;
  onClose: () => void;
  products: BarProductStock[];
  onToggleAvailability: (productId: string, isUnavailable: boolean, reason?: string) => void;
  stationTarget?: 'bar' | 'kitchen';
}

const KITCHEN_REASONS = [
  'Depleted / Zero Stock',
  '86 / Sold Out',
  'Missing Ingredient / Produce',
  'Equipment Breakdown (Oven/Grill)',
  'Prep Issue / Quality Hold',
];

const BAR_REASONS = [
  'Depleted / Zero Stock',
  'Keg Empty / Tap Closed',
  'Missing Garnish / Mixers',
  'Quality Hold / Batch Issue',
];

export const OutOfStockModal: React.FC<OutOfStockModalProps> = ({
  visible,
  onClose,
  products,
  onToggleAvailability,
  stationTarget = 'bar',
}) => {
  useBackOverlay(visible, onClose, { label: 'OutOfStockModal' });
  const [searchQuery, setSearchQuery] = useState('');
  const [stationFilter, setStationFilter] = useState<'all' | 'bar' | 'kitchen'>('all');
  const hasKitchenItems = products.some((p) => p.stationTarget === 'kitchen');
  const hasBarItems = products.some((p) => p.stationTarget !== 'kitchen');
  const showStationTabs = hasKitchenItems && hasBarItems;

  const reasons =
    stationFilter === 'kitchen' || stationTarget === 'kitchen' ? KITCHEN_REASONS : BAR_REASONS;
  const [selectedReason, setSelectedReason] = useState(reasons[0]);

  const searchPlaceholder = showStationTabs
    ? 'Search any drink, coffee, pasta, or dish...'
    : stationTarget === 'kitchen'
      ? 'Search kitchen dish, pasta, pizza, or ingredient...'
      : 'Search beverage, cocktail, or bar item...';

  const filtered = products.filter((p) => {
    const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (!showStationTabs || stationFilter === 'all') return true;
    return (p.stationTarget || 'bar') === stationFilter;
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/45 justify-center items-center p-4">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close availability modal"
        />
        <View className="w-full max-w-[560px] max-h-[90%] bg-[#F5F3EB] rounded-[20px] p-5 border border-[#E2DED6]">
          {/* Modal Header */}
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-1 pr-2">
              <Text className="text-xl font-extrabold text-[#1A1617]">Item Availability</Text>
              <Text className="text-base font-medium text-[#706864]">
                Declare items out of stock across all floor tablets & stations
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Search Box */}
          <View className="min-h-[48px] flex-row items-center gap-2.5 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl px-3.5 mb-3">
            <Search size={18} color="#706864" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={searchPlaceholder}
              placeholderTextColor="#706864"
              className="flex-1 text-base font-medium text-[#1A1617] py-2"
            />
          </View>

          {/* Station Filter Chips (when both Bar & Kitchen items are loaded) */}
          {showStationTabs ? (
            <View className="flex-row gap-2 mb-2.5">
              {(
                [
                  { key: 'all', label: 'All Stations' },
                  { key: 'bar', label: 'Cafe & Bar' },
                  { key: 'kitchen', label: 'Kitchen' },
                ] as const
              ).map((tab) => {
                const isSelected = stationFilter === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setStationFilter(tab.key)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl border justify-center active:opacity-85 ${
                      isSelected ? 'bg-[#810021] border-[#810021]' : 'bg-[#F5F3EB] border-[#E2DED6]'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          {/* Reason Pills */}
          <View className="mb-3">
            <Text className="text-base font-extrabold text-[#706864] mb-1.5">
              REASON FOR UNAVAILABILITY
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {reasons.map((r) => {
                const isSelected = selectedReason === r;
                return (
                  <Pressable
                    key={r}
                    onPress={() => setSelectedReason(r)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl border justify-center active:opacity-85 ${
                      isSelected ? 'bg-[#810021] border-[#810021]' : 'bg-[#F5F3EB] border-[#E2DED6]'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                    >
                      {r}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Product List */}
          <ScrollView className="max-h-[340px]" showsVerticalScrollIndicator={false}>
            {filtered.map((item) => (
              <View
                key={item.id}
                className="flex-row items-center justify-between gap-2.5 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl p-3 mb-2"
              >
                <View className="flex-1">
                  <Text className="text-base font-bold text-[#1A1617]">{item.name}</Text>
                  <Text className="text-base font-medium text-[#706864]">
                    {showStationTabs
                      ? `${item.stationTarget === 'kitchen' ? 'KITCHEN' : 'BAR'} · `
                      : ''}
                    {item.category.toUpperCase()} · In Stock: {item.stockCount ?? 12}
                  </Text>
                </View>

                {item.is86 ? (
                  <Pressable
                    onPress={() => onToggleAvailability(item.id, false)}
                    className="min-h-[48px] flex-row items-center gap-1.5 bg-emerald-50 border border-emerald-200 rounded-xl px-3.5 active:opacity-85 active:scale-[0.98]"
                  >
                    <Check size={16} color="#1F7A4C" />
                    <Text className="text-base font-extrabold text-[#1F7A4C]">Mark In Stock</Text>
                  </Pressable>
                ) : (
                  <Pressable
                    onPress={() => onToggleAvailability(item.id, true, selectedReason)}
                    className="min-h-[48px] flex-row items-center gap-1.5 bg-rose-50 border border-rose-200 rounded-xl px-3.5 active:opacity-85 active:scale-[0.98]"
                  >
                    <AlertTriangle size={16} color="#9F1239" />
                    <Text className="text-base font-extrabold text-[#9F1239]">
                      Mark Out of Stock
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

// Backward-compatible alias
export const EightySixModal = OutOfStockModal;
