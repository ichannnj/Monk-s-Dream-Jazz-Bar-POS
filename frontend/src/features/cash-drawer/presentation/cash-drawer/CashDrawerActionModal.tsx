import React from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, TextInput } from 'react-native';
import { X } from 'lucide-react-native';
import { useVirtualKeyboard } from '../../../shared';
import { PosActionButton } from '@/features/shared/ui/PosActionButton';
import { useAsyncAction } from '@/features/shared/hooks/useAsyncAction';

export type CashActionType = 'cash_in' | 'cash_out' | 'drop';

interface CashDrawerActionModalProps {
  visible: boolean;
  actionType: CashActionType | null;
  amount: string;
  reason: string;
  onAmountChange: (val: string) => void;
  onReasonChange: (val: string) => void;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

export const CashDrawerActionModal: React.FC<CashDrawerActionModalProps> = ({
  visible,
  actionType,
  amount,
  reason,
  onAmountChange,
  onReasonChange,
  onClose,
  onConfirm,
}) => {
  const { isKeyboardOpen, keyboardHeight, viewportHeight, dismissKeyboard } = useVirtualKeyboard();
  const { execute: executeConfirm, isLoading: isRecording } = useAsyncAction(async () => {
    await onConfirm();
  });

  useBackOverlay(visible && Boolean(actionType), () => handleClose(), {
    label: 'CashDrawerActionModal',
  });

  if (!actionType) return null;

  const title =
    actionType === 'cash_in'
      ? 'Add Cash In (Restock Change)'
      : actionType === 'cash_out'
        ? 'Log Petty Cash Out (Paid-Out)'
        : 'Log Safe Cash Drop';

  const handleClose = () => {
    if (isRecording) return;
    if (isKeyboardOpen) {
      dismissKeyboard();
    }
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View
        className="flex-1 bg-black/75 items-center p-4"
        style={{
          justifyContent: isKeyboardOpen ? 'flex-start' : 'center',
          paddingTop: isKeyboardOpen ? 16 : undefined,
          paddingBottom: isKeyboardOpen ? Math.min(keyboardHeight, 320) + 16 : undefined,
        }}
      >
        <Pressable
          className="absolute inset-0"
          onPress={handleClose}
          disabled={isRecording}
          accessibilityLabel="Close modal"
        />
        <View
          className="bg-[#F5F3EB] rounded-3xl w-full max-w-lg p-6 border border-[#E2DED6]"
          style={{
            maxHeight: isKeyboardOpen ? Math.max(260, viewportHeight - 24) : undefined,
          }}
        >
          {/* Header */}
          <View className="flex-row items-center justify-between pb-4 border-b border-[#E2DED6]">
            <Text className="text-base font-extrabold text-[#1A1617]">{title}</Text>
            <Pressable
              onPress={handleClose}
              disabled={isRecording}
              className={`min-h-[48px] min-w-[48px] rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center ${
                isRecording ? 'opacity-40' : 'active:opacity-80'
              }`}
              accessibilityRole="button"
              accessibilityLabel="Close dialog"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Form */}
          <View className="my-4 gap-4">
            <View>
              <Text className="text-base font-bold text-[#706864] uppercase tracking-wider">
                Amount (₱):
              </Text>
              <TextInput
                className="min-h-[48px] bg-[#F5F3EB] border border-[#E2DED6] rounded-xl px-4 py-3 text-base font-extrabold text-[#1A1617] mt-1.5"
                keyboardType="numeric"
                placeholder="0.00"
                placeholderTextColor="#8C857E"
                value={amount}
                onChangeText={onAmountChange}
                editable={!isRecording}
                autoFocus
              />
            </View>

            <View>
              <Text className="text-base font-bold text-[#706864] uppercase tracking-wider">
                Reason / Expense Description:
              </Text>
              <View className="relative justify-center mt-1.5">
                <TextInput
                  className={`min-h-[48px] bg-[#F5F3EB] border border-[#E2DED6] rounded-xl px-4 py-3 text-base text-[#1A1617] ${
                    reason.length > 0 ? 'pr-14' : ''
                  }`}
                  placeholder="e.g. Ice bag from store, ₱100 change restock..."
                  placeholderTextColor="#8C857E"
                  value={reason}
                  onChangeText={onReasonChange}
                  editable={!isRecording}
                />
                {reason.length > 0 && !isRecording && (
                  <Pressable
                    onPress={() => onReasonChange('')}
                    className="absolute right-0 min-h-[48px] min-w-[48px] items-center justify-center rounded-xl active:opacity-70"
                    accessibilityRole="button"
                    accessibilityLabel="Clear reason"
                  >
                    <X size={18} color="#706864" />
                  </Pressable>
                )}
              </View>
            </View>
          </View>

          {/* Actions */}
          <View className="flex-row gap-3 pt-2">
            <Pressable
              onPress={handleClose}
              disabled={isRecording}
              className={`flex-1 py-3.5 rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center min-h-[48px] ${
                isRecording ? 'opacity-40' : 'active:opacity-80'
              }`}
            >
              <Text className="text-base font-bold text-[#1A1617]">Cancel</Text>
            </Pressable>
            <View className="flex-1">
              <PosActionButton
                label="Record Transaction"
                loadingLabel="Recording…"
                variant="primary"
                fullWidth
                loading={isRecording}
                onPress={() => executeConfirm()}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};
