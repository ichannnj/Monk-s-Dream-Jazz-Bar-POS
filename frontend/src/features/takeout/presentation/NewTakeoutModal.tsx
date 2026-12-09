import React, { useState } from 'react';
import { View, Text, Pressable, Switch } from 'react-native';
import { ShoppingBag, ArrowRight } from 'lucide-react-native';
import { ResponsiveModal, TouchTextInput, useVirtualKeyboard } from '@/features/shared';

interface NewTakeoutModalProps {
  visible: boolean;
  nextTicketNumber: string;
  onClose: () => void;
  onProceedToOrder: (customerName: string, isPrepaid: boolean, notes: string) => void;
}

export const NewTakeoutModal: React.FC<NewTakeoutModalProps> = ({
  visible,
  nextTicketNumber,
  onClose,
  onProceedToOrder,
}) => {
  const [customerName, setCustomerName] = useState('');
  const [isPrepaid, setIsPrepaid] = useState(true);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { isKeyboardOpen, dismissKeyboard } = useVirtualKeyboard();

  const handleClose = () => {
    if (isSubmitting) return;
    if (isKeyboardOpen) {
      dismissKeyboard();
    }
    onClose();
  };

  const handleProceed = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const finalName = customerName.trim() || 'Walk-In Guest';
      onProceedToOrder(finalName, isPrepaid, notes);
      setCustomerName('');
      setNotes('');
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const footer = (
    <View className="flex-row gap-3">
      <Pressable
        onPress={handleClose}
        disabled={isSubmitting}
        className={`flex-1 min-h-[48px] rounded-xl border border-ledger-border bg-ledger-card items-center justify-center px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-40' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Cancel takeout"
      >
        <Text className="text-pos-base font-bold text-ledger-ink">Cancel</Text>
      </Pressable>

      <Pressable
        onPress={handleProceed}
        disabled={isSubmitting}
        className={`flex-[1.5] min-h-[48px] rounded-xl bg-velvet flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-70' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Start takeout order"
      >
        <Text className="text-pos-base font-extrabold text-ledger-surface">
          {isSubmitting ? 'Starting…' : 'Start Order'}
        </Text>
        <ArrowRight size={18} color="#F7F5F2" strokeWidth={2.4} />
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={handleClose}
      title={`Takeout · #${nextTicketNumber}`}
      headerIcon={
        <View className="w-9 h-9 rounded-xl bg-velvet items-center justify-center">
          <ShoppingBag size={18} color="#F7F5F2" strokeWidth={2.4} />
        </View>
      }
      footer={footer}
      size="md"
      closeDisabled={isSubmitting}
    >
      <View className="gap-4">
        <TouchTextInput
          label="Customer Name:"
          placeholder="Customer Name (Optional)"
          value={customerName}
          onChangeText={setCustomerName}
          autoFocus
        />

        <TouchTextInput
          label="Notes:"
          placeholder="Packaging, utensils, etc..."
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={2}
        />

        <View className="min-h-[52px] flex-row items-center justify-between rounded-xl border border-ledger-border bg-ledger-card px-4 py-3">
          <Text className="text-pos-base font-bold text-ledger-ink">Prepaid at Counter</Text>
          <Switch
            value={isPrepaid}
            onValueChange={setIsPrepaid}
            trackColor={{ false: '#E2DED6', true: '#810021' }}
            thumbColor="#F7F5F2"
          />
        </View>
      </View>
    </ResponsiveModal>
  );
};
