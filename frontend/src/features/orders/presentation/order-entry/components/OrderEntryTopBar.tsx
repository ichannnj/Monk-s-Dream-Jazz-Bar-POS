import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { X, ChevronLeft } from 'lucide-react-native';
import { useResponsive } from '@/features/shared';

export interface OrderEntryTopBarProps {
  title: string;
  isMobile: boolean;
  isMobileCartOpen: boolean;
  onBackToMenu: () => void;
  onClose: () => void;
}

export const OrderEntryTopBar: React.FC<OrderEntryTopBarProps> = ({
  title,
  isMobile,
  isMobileCartOpen,
  onBackToMenu,
  onClose,
}) => {
  const { isCompactHeight } = useResponsive();

  return (
    <View
      className={`flex-row items-center justify-between border-b border-ledger-border bg-ledger-card ${
        isCompactHeight ? 'px-3.5 py-2' : 'px-4 py-3'
      }`}
    >
      <View className="flex-row items-center flex-1 min-w-0 mr-3 gap-2.5">
        {isMobile && isMobileCartOpen ? (
          <Pressable
            onPress={onBackToMenu}
            className="min-h-[48px] px-3.5 rounded-xl bg-ledger-canvas border border-ledger-border flex-row items-center gap-1.5 active:scale-[0.985] active:opacity-85 shrink-0"
            accessibilityRole="button"
            accessibilityLabel="Back to menu catalog"
          >
            <ChevronLeft size={18} color="#1A1617" strokeWidth={2.2} />
            <Text className="text-base font-bold text-ledger-ink">Menu</Text>
          </Pressable>
        ) : null}

        <View className="min-h-[48px] px-3.5 py-2 rounded-xl bg-velvet-subtle border border-velvet/20 justify-center flex-shrink min-w-0">
          <Text className="text-base font-extrabold text-velvet" numberOfLines={1}>
            {title}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onClose}
        hitSlop={8}
        className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-ledger-canvas border border-ledger-border active:scale-[0.985] active:opacity-85 shrink-0"
        accessibilityRole="button"
        accessibilityLabel="Close order entry"
      >
        <X size={20} color="#1A1617" strokeWidth={2.2} />
      </Pressable>
    </View>
  );
};
