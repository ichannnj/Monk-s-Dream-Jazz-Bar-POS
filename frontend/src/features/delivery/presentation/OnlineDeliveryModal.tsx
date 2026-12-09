import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Bike, ArrowRight } from 'lucide-react-native';
import { ResponsiveModal, TouchTextInput, useVirtualKeyboard } from '@/features/shared';

interface OnlineDeliveryModalProps {
  visible: boolean;
  onClose: () => void;
  onProceedToOrder: (
    platform: 'grabfood' | 'foodpanda',
    platformRef: string,
    riderName: string,
    customerName: string
  ) => void;
}

export const OnlineDeliveryModal: React.FC<OnlineDeliveryModalProps> = ({
  visible,
  onClose,
  onProceedToOrder,
}) => {
  const [platform, setPlatform] = useState<'grabfood' | 'foodpanda'>('grabfood');
  const [platformRef, setPlatformRef] = useState('');
  const [riderName, setRiderName] = useState('');
  const [customerName, setCustomerName] = useState('');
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
      const finalRef =
        platformRef.trim() ||
        `${platform === 'grabfood' ? 'GF' : 'FP'}-${Math.floor(1000 + Math.random() * 9000)}`;
      const finalRider = riderName.trim() || 'Rider Assigned';
      const finalCust = customerName.trim() || 'Online Customer';

      onProceedToOrder(platform, finalRef, finalRider, finalCust);
      setPlatformRef('');
      setRiderName('');
      setCustomerName('');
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
        accessibilityLabel="Cancel delivery intake"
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
        accessibilityLabel="Start delivery order"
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
      title="Delivery Intake"
      headerIcon={
        <View className="w-9 h-9 rounded-xl bg-velvet items-center justify-center">
          <Bike size={18} color="#F7F5F2" strokeWidth={2.4} />
        </View>
      }
      footer={footer}
      size="md"
      closeDisabled={isSubmitting}
    >
      <View className="gap-4">
        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2">Platform:</Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setPlatform('grabfood')}
              className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center px-3 active:scale-[0.985] active:opacity-90 ${
                platform === 'grabfood'
                  ? 'bg-velvet border-velvet'
                  : 'bg-ledger-card border-ledger-border'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: platform === 'grabfood' }}
            >
              <Text
                className={`text-pos-base font-extrabold ${
                  platform === 'grabfood' ? 'text-ledger-surface' : 'text-ledger-ink'
                }`}
              >
                GrabFood
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setPlatform('foodpanda')}
              className={`flex-1 min-h-[48px] rounded-xl border items-center justify-center px-3 active:scale-[0.985] active:opacity-90 ${
                platform === 'foodpanda'
                  ? 'bg-velvet border-velvet'
                  : 'bg-ledger-card border-ledger-border'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: platform === 'foodpanda' }}
            >
              <Text
                className={`text-pos-base font-extrabold ${
                  platform === 'foodpanda' ? 'text-ledger-surface' : 'text-ledger-ink'
                }`}
              >
                Foodpanda
              </Text>
            </Pressable>
          </View>
        </View>

        <TouchTextInput
          label="Order #:"
          placeholder={platform === 'grabfood' ? 'GF-0000' : 'FP-0000'}
          value={platformRef}
          onChangeText={setPlatformRef}
          autoCapitalize="characters"
          autoFocus
        />

        <View className="flex-col sm:flex-row gap-3">
          <TouchTextInput
            containerClassName="w-full sm:flex-1"
            label="Rider Name:"
            placeholder="Rider Name (Optional)"
            value={riderName}
            onChangeText={setRiderName}
          />

          <TouchTextInput
            containerClassName="w-full sm:flex-1"
            label="Customer Name:"
            placeholder="Customer Name (Optional)"
            value={customerName}
            onChangeText={setCustomerName}
          />
        </View>
      </View>
    </ResponsiveModal>
  );
};
