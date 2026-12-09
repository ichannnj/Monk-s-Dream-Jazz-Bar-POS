import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, ActivityIndicator } from 'react-native';
import { RotateCcw, X, ShieldAlert, Check } from 'lucide-react-native';
import { adminApi } from '../../../data/admin.api';
import { toast } from '@/features/shared/toast/useToastStore';

interface ResetStationBaselineModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const ResetStationBaselineModal: React.FC<ResetStationBaselineModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  useBackOverlay(visible, () => handleClose(), { label: 'ResetStationBaselineModal' });
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleKeyPress = (num: string) => {
    if (pin.length < 4) {
      const newPin = pin + num;
      setPin(newPin);
      setError(null);
    }
  };

  const handleBackspace = () => {
    setPin((prev) => prev.slice(0, -1));
    setError(null);
  };

  const handleClear = () => {
    setPin('');
    setError(null);
  };

  const handleConfirmReset = async () => {
    if (pin.length !== 4) {
      setError('Please enter the 4-digit Manager PIN.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await adminApi.resetStationMetrics(pin);
      if (!res.success) {
        setError(res.error || 'Invalid Manager PIN. Authorization denied.');
        setIsSubmitting(false);
        return;
      }

      toast.success('Station shift baseline reset. Metrics are now calculating fresh.', {
        title: 'Shift Baseline Reset',
      });
      setPin('');
      setIsSubmitting(false);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err?.message || 'Failed to reset station baseline.');
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setPin('');
    setError(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View className="flex-1 items-center justify-center bg-black/60 p-4">
        <Pressable className="absolute inset-0" onPress={handleClose} />
        <View className="w-full max-w-md rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-6">
          {/* Header */}
          <View className="flex-row items-center justify-between border-b border-[#E2DED6] pb-4">
            <View className="flex-row items-center gap-3 flex-1 min-w-0">
              <View className="h-12 w-12 items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6]">
                <RotateCcw size={20} color="#810021" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-lg font-bold text-[#1A1617]">Reset Shift Baseline</Text>
                <Text className="text-base text-[#706864]">Manager Authorization Required</Text>
              </View>
            </View>
            <Pressable
              onPress={handleClose}
              className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85"
              accessibilityLabel="Close reset modal"
            >
              <X size={20} color="#1A1617" />
            </Pressable>
          </View>

          {/* Body Notice */}
          <View className="mt-4 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5">
            <View className="flex-row items-start gap-2.5">
              <ShieldAlert size={18} color="#810021" />
              <View className="flex-1">
                <Text className="text-base font-semibold text-[#1A1617]">
                  Non-Destructive Shift Reset
                </Text>
                <Text className="mt-0.5 text-base text-[#706864] leading-relaxed">
                  Resets average turnaround timers and completed order counts to start fresh from
                  this moment for the active shift. All order history and sales data remain
                  preserved.
                </Text>
              </View>
            </View>
          </View>

          {/* PIN Display */}
          <View className="my-5 items-center">
            <Text className="mb-2 text-base font-medium text-[#706864]">
              Enter 4-Digit Manager Override PIN
            </Text>
            <View className="flex-row items-center gap-3">
              {[0, 1, 2, 3].map((idx) => {
                const filled = pin.length > idx;
                return (
                  <View
                    key={idx}
                    className={`h-12 w-12 items-center justify-center rounded-xl border-2 ${
                      filled ? 'border-[#810021] bg-[#F5F3EB]' : 'border-[#E2DED6] bg-[#F5F3EB]'
                    }`}
                  >
                    {filled ? (
                      <View className="h-3 w-3 rounded-full bg-[#810021]" />
                    ) : (
                      <View className="h-2 w-2 rounded-full bg-[#E2DED6]" />
                    )}
                  </View>
                );
              })}
            </View>
            {error && (
              <Text className="mt-2 text-base font-semibold text-[#9F1239] text-center">
                {error}
              </Text>
            )}
          </View>

          {/* Numeric Keypad */}
          <View className="gap-2">
            {[
              ['1', '2', '3'],
              ['4', '5', '6'],
              ['7', '8', '9'],
            ].map((row, rIdx) => (
              <View key={rIdx} className="flex-row gap-2">
                {row.map((num) => (
                  <Pressable
                    key={num}
                    onPress={() => handleKeyPress(num)}
                    className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-85"
                  >
                    <Text
                      className="text-lg font-bold text-[#1A1617]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {num}
                    </Text>
                  </Pressable>
                ))}
              </View>
            ))}
            <View className="flex-row gap-2">
              <Pressable
                onPress={handleClear}
                className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-85"
              >
                <Text className="text-base font-semibold text-[#706864]">Clear</Text>
              </Pressable>
              <Pressable
                onPress={() => handleKeyPress('0')}
                className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-85"
              >
                <Text
                  className="text-lg font-bold text-[#1A1617]"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  0
                </Text>
              </Pressable>
              <Pressable
                onPress={handleBackspace}
                className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-85"
                accessibilityLabel="Backspace"
              >
                <Text className="text-base font-semibold text-[#706864]">⌫</Text>
              </Pressable>
            </View>
          </View>

          {/* Actions */}
          <View className="mt-5 flex-row items-center gap-3">
            <Pressable
              onPress={handleClose}
              disabled={isSubmitting}
              className="min-h-[48px] flex-1 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-85"
            >
              <Text className="text-base font-semibold text-[#1A1617]">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirmReset}
              disabled={isSubmitting || pin.length !== 4}
              className={`min-h-[48px] flex-1 flex-row items-center justify-center rounded-xl ${
                pin.length === 4 && !isSubmitting
                  ? 'bg-[#810021] active:opacity-90'
                  : 'bg-[#706864] opacity-50'
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#F5F3EB" />
              ) : (
                <>
                  <Check size={16} color="#F5F3EB" />
                  <Text className="ml-1.5 text-base font-bold text-white">Confirm Reset</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
