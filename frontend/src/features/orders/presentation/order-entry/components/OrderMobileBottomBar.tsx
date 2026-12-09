import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ShoppingBag } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';

export interface OrderMobileBottomBarProps {
  totalCartQty: number;
  grandTotal: number;
  onOpenCart: () => void;
  onOpenConfirm: () => void;
}

export const OrderMobileBottomBar: React.FC<OrderMobileBottomBarProps> = ({
  totalCartQty,
  grandTotal,
  onOpenCart,
  onOpenConfirm,
}) => {
  return (
    <View className="bg-ledger-surface border-t border-ledger-border px-4 py-3 flex-row items-center justify-between gap-3">
      <Pressable
        onPress={onOpenCart}
        className="flex-1 min-h-[48px] rounded-xl bg-ledger-ink px-4 py-2.5 flex-row items-center justify-between active:scale-[0.985] active:opacity-90"
        accessibilityRole="button"
        accessibilityLabel="Open order basket"
      >
        <View className="flex-row items-center gap-2 min-w-0">
          <ShoppingBag size={18} color="#F7F5F2" strokeWidth={2.2} />
          <Text className="text-base font-bold text-ledger-surface tabular-nums" numberOfLines={1}>
            Basket ({totalCartQty})
          </Text>
        </View>
        <Text className="text-base font-extrabold text-ledger-surface tabular-nums ml-2">
          {formatCurrency(grandTotal)}
        </Text>
      </Pressable>

      {totalCartQty > 0 ? (
        <Pressable
          onPress={onOpenConfirm}
          className="min-h-[48px] rounded-xl bg-velvet active:bg-velvet-strong px-5 items-center justify-center active:scale-[0.985]"
          accessibilityRole="button"
          accessibilityLabel="Send Order"
        >
          <Text className="text-base font-extrabold text-ledger-surface">Send</Text>
        </Pressable>
      ) : null}
    </View>
  );
};
