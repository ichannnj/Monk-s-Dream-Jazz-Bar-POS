import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, Modal, TextInput, ActivityIndicator, Platform } from 'react-native';
import { X, CheckCircle2, Banknote, Smartphone, AlertCircle } from 'lucide-react-native';
import type { ArtistPayoutMethod } from '../../domain/event.types';
import { useEventStore } from '../../application/useEventStore';
import { useAuthStore } from '@/features/auth/application/useAuthStore';
import { toast } from '@/features/shared/toast/useToastStore';

export interface SettleBandPayoutModalProps {
  isOpen: boolean;
  eventId: string | null;
  eventTitle: string;
  performerName?: string | null;
  paidTickets: number;
  paidGross: number;
  artistShare: number;
  pendingTickets?: number;
  pendingGross?: number;
  onClose: () => void;
  onSettled?: () => void;
}

const PAYOUT_SOURCES: {
  id: ArtistPayoutMethod;
  label: string;
  subtitle: string;
  isCash: boolean;
}[] = [
  {
    id: 'EXTERNAL',
    label: 'External / GCash / Bank Transfer',
    subtitle: 'Records payout without deducting POS cash drawers',
    isCash: false,
  },
  {
    id: 'CASH_MAIN',
    label: 'Cash — Main Drawer',
    subtitle: 'Auto-logs a Cash Out on Main Drawer for till reconciliation',
    isCash: true,
  },
  {
    id: 'CASH_BAR',
    label: 'Cash — Bar Drawer',
    subtitle: 'Auto-logs a Cash Out on Bar Drawer for till reconciliation',
    isCash: true,
  },
];

export const SettleBandPayoutModal: React.FC<SettleBandPayoutModalProps> = ({
  isOpen,
  eventId,
  eventTitle,
  performerName,
  paidTickets,
  paidGross,
  artistShare,
  pendingTickets = 0,
  pendingGross = 0,
  onClose,
  onSettled,
}) => {
  const [payoutSource, setPayoutSource] = useState<ArtistPayoutMethod>('EXTERNAL');
  const [payoutNotes, setPayoutNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const settleArtistPayout = useEventStore((s) => s.settleArtistPayout);
  const currentUser = useAuthStore((s) => s.currentUser);

  useEffect(() => {
    if (isOpen) {
      setPayoutSource('EXTERNAL');
      setPayoutNotes('');
      setIsSubmitting(false);
    }
  }, [isOpen, eventId]);

  if (!isOpen || !eventId) return null;

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const staffId = currentUser?.id || '11111111-1111-1111-1111-111111111111';
      await settleArtistPayout(eventId, staffId, payoutNotes.trim() || undefined, payoutSource);
      onSettled?.();
      onClose();
    } catch {
      toast.error('Failed to settle band payout');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      onRequestClose={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <View className="flex-1 items-center justify-center bg-black/60 p-4">
        <Pressable
          className="absolute inset-0"
          onPress={() => {
            if (!isSubmitting) onClose();
          }}
          disabled={isSubmitting}
        />
        <View
          className="w-full max-w-md rounded-2xl bg-[#F5F3EB] p-5 border border-stone-200 shadow-2xl space-y-4 z-10"
          style={Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as any) : undefined}
        >
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-extrabold text-[#1A1617]">Settle Band Door Charge</Text>
            <Pressable
              onPress={() => {
                if (!isSubmitting) onClose();
              }}
              disabled={isSubmitting}
              className={`h-9 w-9 items-center justify-center rounded-full ${
                isSubmitting ? 'opacity-40' : 'hover:bg-stone-100 active:bg-stone-200'
              }`}
            >
              <X size={18} color="#706864" />
            </Pressable>
          </View>

          <View className="p-3.5 rounded-xl bg-[#EAE6DA] border border-stone-200 space-y-1.5">
            <Text className="text-base text-[#706864]">
              Band / Event:{' '}
              <Text className="font-bold text-[#1A1617]">{performerName || eventTitle}</Text>
            </Text>
            <Text className="text-base text-[#706864]">
              Paid Tickets:{' '}
              <Text className="font-bold text-[#1A1617]">
                {paidTickets} (Gross ₱
                {Number(paidGross || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                )
              </Text>
            </Text>
            <View className="pt-1.5 border-t border-stone-300/80 flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#1A1617]">Payout Due to Band:</Text>
              <Text className="text-lg font-black text-[#810021]">
                ₱
                {Number(artistShare || 0).toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </Text>
            </View>
          </View>

          {pendingTickets > 0 && (
            <View className="flex-row items-start gap-2 p-3 rounded-xl bg-[#F5F3EB] border border-stone-200">
              <AlertCircle size={15} color="#810021" className="mt-0.5 shrink-0" />
              <Text className="text-base text-[#706864] flex-1">
                Note:{' '}
                <Text className="font-bold text-[#1A1617]">{pendingTickets} open ticket(s)</Text> (₱
                {Number(pendingGross || 0).toLocaleString()}) are still unpaid on floor tables.
              </Text>
            </View>
          )}

          {/* Payout Source Selector */}
          <View className="space-y-1.5">
            <Text className="text-base font-bold uppercase tracking-wider text-[#706864]">
              Payout Source
            </Text>
            <View className="space-y-2">
              {PAYOUT_SOURCES.map((src) => {
                const selected = payoutSource === src.id;
                return (
                  <Pressable
                    key={src.id}
                    onPress={() => setPayoutSource(src.id)}
                    disabled={isSubmitting}
                    className={`min-h-[48px] flex-row items-center gap-3 p-3 rounded-xl border ${
                      selected
                        ? 'border-[#810021] bg-[#810021]/5'
                        : 'border-stone-200 bg-[#F5F3EB] active:bg-stone-50'
                    }`}
                  >
                    <View
                      className={`h-8 w-8 rounded-lg items-center justify-center ${
                        selected ? 'bg-[#810021]' : 'bg-[#EAE6DA]'
                      }`}
                    >
                      {src.isCash ? (
                        <Banknote size={16} color={selected ? '#F5F3EB' : '#1A1617'} />
                      ) : (
                        <Smartphone size={16} color={selected ? '#F5F3EB' : '#1A1617'} />
                      )}
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text
                        className={`text-base font-bold ${
                          selected ? 'text-[#810021]' : 'text-[#1A1617]'
                        }`}
                      >
                        {src.label}
                      </Text>
                      <Text className="text-[11px] text-[#706864]">{src.subtitle}</Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Notes */}
          <View className="space-y-1">
            <Text className="text-base font-bold uppercase tracking-wider text-[#706864]">
              Settlement Notes / Reference
            </Text>
            <TextInput
              value={payoutNotes}
              onChangeText={setPayoutNotes}
              placeholder="e.g. Paid backstage after Set 2, GCash ref #..."
              placeholderTextColor="#706864"
              multiline
              numberOfLines={2}
              style={{ fontSize: 16 }}
              className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] p-3 text-base text-[#1A1617] focus:border-[#810021]"
            />
          </View>

          <View className="flex-row items-center justify-end gap-2 pt-2 border-t border-stone-100">
            <Pressable
              onPress={() => {
                if (!isSubmitting) onClose();
              }}
              disabled={isSubmitting}
              className={`min-h-[48px] px-4 py-2 rounded-xl border border-stone-300 bg-[#F5F3EB] items-center justify-center ${
                isSubmitting ? 'opacity-40' : 'active:bg-stone-100'
              }`}
            >
              <Text className="text-base font-semibold text-[#1A1617]">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={isSubmitting}
              className={`min-h-[48px] px-5 py-2 rounded-xl bg-[#810021] flex-row items-center justify-center gap-2 ${
                isSubmitting ? 'opacity-70' : 'active:bg-[#66001a]'
              }`}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#F5F3EB" />
              ) : (
                <CheckCircle2 size={16} color="#F5F3EB" />
              )}
              <Text className="text-base font-bold text-white">
                {isSubmitting ? 'Recording...' : 'Confirm Paid'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
