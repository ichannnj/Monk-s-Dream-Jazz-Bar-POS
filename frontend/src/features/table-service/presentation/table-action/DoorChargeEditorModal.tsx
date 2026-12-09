import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { Trash2, Check, Ticket } from 'lucide-react-native';
import { ResponsiveModal } from '@/features/shared';
import { toast } from '@/features/shared/toast/useToastStore';

interface DoorChargeEditorModalProps {
  visible: boolean;
  onClose: () => void;
  tabId: string;
  tableName: string;
  currentPax: number;
  currentPrice: number;
  onSave: (pax: number, price: number) => Promise<void>;
  onVoid: () => Promise<void>;
}

export const DoorChargeEditorModal: React.FC<DoorChargeEditorModalProps> = ({
  visible,
  onClose,
  tableName,
  currentPax,
  currentPrice,
  onSave,
  onVoid,
}) => {
  const [pax, setPax] = useState<number>(currentPax || 1);
  const [priceText, setPriceText] = useState<string>(String(currentPrice || 300));
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setPax(currentPax || 1);
      setPriceText(String(currentPrice || 300));
      setIsSubmitting(false);
    }
  }, [visible, currentPax, currentPrice]);

  if (!visible) return null;

  const numericPrice = parseFloat(priceText) || 0;
  const totalAmount = pax * numericPrice;

  const handleSave = async () => {
    if (pax <= 0) {
      toast.warning('Pax count must be at least 1.', { title: 'Invalid Pax' });
      return;
    }
    if (numericPrice < 0) {
      toast.warning('Price cannot be negative.', { title: 'Invalid Price' });
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave(pax, numericPrice);
      toast.success(`Door Charge updated to ${pax} pax @ ₱${numericPrice.toLocaleString()}`, {
        title: 'Door Charge Saved',
      });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to update Door Charge';
      toast.error(message, {
        title: 'Update Error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVoid = async () => {
    setIsSubmitting(true);
    try {
      await onVoid();
      toast.success('Door Charge removed from tab', {
        title: 'Door Charge Removed',
      });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to void Door Charge';
      toast.error(message, {
        title: 'Void Error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const footer = (
    <View className="flex-row gap-3">
      <Pressable
        onPress={handleVoid}
        disabled={isSubmitting}
        className={`flex-1 min-h-[48px] rounded-xl border border-status-error bg-status-error-subtle flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-50' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Remove door cover"
      >
        <Trash2 size={16} color="#9F1239" />
        <Text className="text-pos-base font-bold text-status-error">Remove</Text>
      </Pressable>

      <Pressable
        onPress={handleSave}
        disabled={isSubmitting}
        className={`flex-[1.5] min-h-[48px] rounded-xl bg-velvet flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-50' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Save door cover"
      >
        <Check size={18} color="#F5F3EB" strokeWidth={2.5} />
        <Text className="text-pos-base font-extrabold text-ledger-surface">
          {isSubmitting ? 'Saving...' : 'Save Cover'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Door Cover"
      subtitle={tableName}
      headerIcon={
        <View className="w-10 h-10 rounded-xl bg-velvet-subtle border border-ledger-border items-center justify-center">
          <Ticket size={18} color="#810021" />
        </View>
      }
      footer={footer}
      size="sm"
      closeDisabled={isSubmitting}
    >
      <View className="gap-4">
        {/* Pax Counter */}
        <View className="flex-row flex-wrap items-center justify-between gap-3">
          <Text className="text-pos-base font-bold text-ledger-ink">Pax</Text>
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => setPax((p) => Math.max(1, p - 1))}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-ledger-card border border-ledger-border-strong items-center justify-center active:scale-[0.97]"
              accessibilityRole="button"
              accessibilityLabel="Decrease pax"
            >
              <Text className="text-pos-lg font-bold text-ledger-ink">−</Text>
            </Pressable>
            <Text className="text-pos-lg font-extrabold text-ledger-ink min-w-[32px] text-center tabular-nums">
              {pax}
            </Text>
            <Pressable
              onPress={() => setPax((p) => p + 1)}
              className="min-w-[48px] min-h-[48px] rounded-xl bg-ledger-card border border-ledger-border-strong items-center justify-center active:scale-[0.97]"
              accessibilityRole="button"
              accessibilityLabel="Increase pax"
            >
              <Text className="text-pos-lg font-bold text-ledger-ink">+</Text>
            </Pressable>
          </View>
        </View>

        {/* Price Per Head */}
        <View className="flex-row flex-wrap items-center justify-between gap-3">
          <Text className="text-pos-base font-bold text-ledger-ink">Rate per Head</Text>
          <View className="flex-row items-center bg-ledger-card border border-ledger-border-strong rounded-xl px-3 min-h-[48px] min-w-[130px]">
            <Text className="text-pos-base font-bold text-ledger-muted mr-1.5">₱</Text>
            <TextInput
              className="flex-1 text-pos-base font-extrabold text-ledger-ink text-right tabular-nums min-h-[48px]"
              value={priceText}
              onChangeText={setPriceText}
              keyboardType="numeric"
              placeholder="300"
              placeholderTextColor="#8C857E"
            />
          </View>
        </View>

        {/* Summary calculation */}
        <View className="flex-row items-center justify-between bg-ledger-canvas border border-ledger-border p-3.5 rounded-xl">
          <Text className="text-pos-base font-bold text-ledger-muted">Total Cover</Text>
          <Text className="text-pos-md font-extrabold text-velvet tabular-nums">
            ₱{totalAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}
          </Text>
        </View>
      </View>
    </ResponsiveModal>
  );
};
