import React, { useState, useEffect } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { X, AlertTriangle, Check, ShieldAlert } from 'lucide-react-native';
import { BarTicket, BarItemLine } from '../../barista/types';
import { toast } from '@/features/shared/toast/useToastStore';
import { posApi } from '@/features/shared/infrastructure/api';
import { useAuthStore } from '@/features/auth';
import { ManagerOverridePinSection } from '@/features/auth/presentation/components/ManagerOverridePinSection';

interface KdsVoidModalProps {
  visible: boolean;
  ticket: BarTicket | null;
  item: BarItemLine | null;
  onClose: () => void;
  onConfirmVoid: (reason: string, overrideToken?: string) => Promise<void>;
}

const PRESET_REASONS = [
  'Spill / Waste',
  'Out of Stock / 86',
  'Customer Walked Away',
  'Order Mistake',
  'Customer Changed Mind',
];

export const KdsVoidModal: React.FC<KdsVoidModalProps> = ({
  visible,
  ticket,
  item,
  onClose,
  onConfirmVoid,
}) => {
  useBackOverlay(visible, onClose, { label: 'KdsVoidModal' });
  const currentUser = useAuthStore((s) => s.currentUser);
  const [selectedReason, setSelectedReason] = useState('Spill / Waste');
  const [customReason, setCustomReason] = useState('');
  const [selectedManagerId, setSelectedManagerId] = useState('');
  const [managerPin, setManagerPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isPostPrep = item
    ? item.status === 'preparing' || item.status === 'ready'
    : Boolean(
        ticket &&
        (ticket.stage === 'preparing' ||
          ticket.stage === 'ready' ||
          ticket.items.some((it) => it.status === 'preparing' || it.status === 'ready'))
      );

  useEffect(() => {
    if (visible && isPostPrep) {
      setPinError('');
      setManagerPin('');
    }
  }, [visible, isPostPrep]);

  if (!visible || (!ticket && !item)) return null;

  const targetTitle = item
    ? `Void Item: ${item.productName}`
    : `Cancel Entire Ticket: ${ticket?.orderNumber}`;

  const handleConfirm = async () => {
    const finalReason = customReason.trim() || selectedReason;
    if (!finalReason) {
      toast.warning('Please select or specify a cancellation reason');
      return;
    }

    setPinError('');
    setIsSubmitting(true);
    try {
      let overrideToken: string | undefined;
      if (isPostPrep) {
        if (!selectedManagerId) {
          setPinError('Please select an approving Admin.');
          return;
        }
        if (managerPin.trim().length !== 4) {
          setPinError('4-digit Manager Override PIN is required.');
          return;
        }
        const pinResult = await posApi.verifyManagerPin(managerPin, {
          managerId: selectedManagerId,
          staffUserId: currentUser?.id,
          targetAction: 'post_prep_void',
        });
        if (!pinResult.success) {
          const msg = pinResult.error || 'Invalid Manager PIN. Action denied.';
          setPinError(msg);
          toast.error(msg, { title: 'Supervisor PIN Required' });
          return;
        }
        overrideToken = pinResult.overrideToken;
      }

      await onConfirmVoid(finalReason, overrideToken);
      setManagerPin('');
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to void item from station');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/65 justify-center items-center p-4">
        <Pressable className="absolute inset-0" onPress={onClose} />
        <View className="w-full max-w-[480px] bg-[#F5F3EB] rounded-[20px] p-5 border border-[#E2DED6]">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-row items-center gap-2.5 flex-1">
              <View className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 justify-center items-center">
                <AlertTriangle size={18} color="#9F1239" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-extrabold text-[#1A1617]">{targetTitle}</Text>
                <Text className="text-base font-semibold text-[#706864] mt-0.5">
                  {ticket?.tableOrSource} · Round {ticket?.roundNumber || 1}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#EAE6DA] border border-[#E2DED6] justify-center items-center active:opacity-80"
            >
              <X size={18} color="#706864" />
            </Pressable>
          </View>

          {/* Warning Banner */}
          <View className="flex-row items-center gap-2 bg-rose-50 border border-rose-200 rounded-xl p-3 mb-3.5">
            <ShieldAlert size={18} color="#9F1239" />
            <Text className="flex-1 text-base font-semibold text-[#9F1239]">
              {isPostPrep
                ? 'Item was in preparation/ready. Ingredients will be auto-logged as waste spoilage.'
                : 'Item is pending. Stock will be restored to inventory.'}
            </Text>
          </View>

          {/* Reason Presets */}
          <View className="mb-3.5">
            <Text className="text-base font-extrabold text-[#1A1617] mb-2">
              Select Preset Reason
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {PRESET_REASONS.map((reason) => {
                const isSelected = selectedReason === reason;
                return (
                  <Pressable
                    key={reason}
                    onPress={() => setSelectedReason(reason)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl border justify-center active:opacity-85 ${
                      isSelected ? 'bg-[#810021] border-[#810021]' : 'bg-[#F5F3EB] border-[#E2DED6]'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                    >
                      {reason}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Custom Reason Notes */}
          <View className="mb-3.5">
            <Text className="text-base font-extrabold text-[#1A1617] mb-2">
              Additional Notes / Reason
            </Text>
            <TextInput
              value={customReason}
              onChangeText={setCustomReason}
              placeholder="e.g. Glass cracked, dropped drink, customer left counter..."
              placeholderTextColor="#706864"
              className="min-h-[48px] bg-[#F5F3EB] border border-[#E2DED6] rounded-xl px-3.5 py-2.5 text-base font-medium text-[#1A1617]"
            />
          </View>

          {/* Manager Override PIN (Required for Post-Prep Voids) */}
          {isPostPrep ? (
            <ManagerOverridePinSection
              active={visible && isPostPrep}
              selectedManagerId={selectedManagerId}
              onSelectManagerId={setSelectedManagerId}
              managerPin={managerPin}
              onChangeManagerPin={setManagerPin}
              pinError={pinError}
              onClearPinError={() => setPinError('')}
            />
          ) : null}

          {/* Footer Action Buttons */}
          <View className="flex-row gap-2.5 mt-2">
            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              className="min-h-[48px] px-5 rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-85"
            >
              <Text className="text-base font-extrabold text-[#1A1617]">Back</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={isSubmitting}
              className={`flex-1 min-h-[48px] px-5 rounded-xl bg-[#9F1239] flex-row items-center justify-center gap-2 active:opacity-85 ${
                isSubmitting ? 'opacity-70' : ''
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#F5F3EB" />
              ) : (
                <Check size={16} color="#F5F3EB" />
              )}
              <Text className="text-base font-extrabold text-[#F5F3EB]">
                {isSubmitting ? 'Cancelling...' : 'Confirm Void'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
