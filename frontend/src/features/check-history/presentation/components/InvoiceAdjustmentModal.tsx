import React, { useState, useEffect } from 'react';
import { View, Text, Modal, Pressable, TextInput, ScrollView } from 'react-native';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { PosActionButton } from '@/features/shared';
import type { SettledCheckItem } from '../../domain/check.types';

interface InvoiceAdjustmentModalProps {
  visible: boolean;
  check: SettledCheckItem | null;
  onClose: () => void;
  onSubmit: (params: {
    adjustmentType: 'VOID' | 'REFUND' | 'MANUAL_ATP_REPLACEMENT';
    amount: number;
    reason: string;
    managerPin: string;
    manualAtpInvoiceNo?: string;
    cashRefundDrawer?: 'main' | 'bar' | null;
  }) => Promise<void>;
}

export const InvoiceAdjustmentModal: React.FC<InvoiceAdjustmentModalProps> = ({
  visible,
  check,
  onClose,
  onSubmit,
}) => {
  const [adjustmentType, setAdjustmentType] = useState<
    'VOID' | 'REFUND' | 'MANUAL_ATP_REPLACEMENT'
  >('VOID');
  const [amountStr, setAmountStr] = useState('');
  const [reason, setReason] = useState('');
  const [manualAtpNo, setManualAtpNo] = useState('');
  const [drawer, setDrawer] = useState<'none' | 'main' | 'bar'>('none');
  const [managerPin, setManagerPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (visible && check) {
      setAdjustmentType('VOID');
      setAmountStr(check.total.toFixed(2));
      setReason('');
      setManualAtpNo('');
      setDrawer('none');
      setManagerPin('');
      setErrorMsg(null);
      setIsSubmitting(false);
    }
  }, [visible, check]);

  if (!check) return null;

  const parsedAmount = parseFloat(amountStr) || 0;
  const canSubmit =
    parsedAmount > 0 &&
    parsedAmount <= check.total &&
    reason.trim().length > 0 &&
    /^\d{4}$/.test(managerPin.trim()) &&
    (adjustmentType !== 'MANUAL_ATP_REPLACEMENT' || manualAtpNo.trim().length > 0) &&
    !isSubmitting;

  const handleConfirm = async () => {
    if (!canSubmit) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      await onSubmit({
        adjustmentType,
        amount: parsedAmount,
        reason: reason.trim(),
        managerPin: managerPin.trim(),
        manualAtpInvoiceNo:
          adjustmentType === 'MANUAL_ATP_REPLACEMENT' ? manualAtpNo.trim() : undefined,
        cashRefundDrawer: drawer === 'none' ? null : drawer,
      });
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Adjustment failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 items-center justify-center p-4">
        <View className="w-full max-w-lg rounded-2xl bg-[#F7F5F2] border border-stone-300 p-5 shadow-xl max-h-[92%]">
          <View className="flex-row items-center justify-between border-b border-stone-200 pb-3 mb-4">
            <View className="flex-row items-center gap-2">
              <ShieldAlert size={20} color="#810021" />
              <Text className="text-lg font-extrabold text-[#1A1617]">
                Void / Refund / Manual ATP
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              disabled={isSubmitting}
              className="h-10 w-10 items-center justify-center rounded-full bg-stone-200"
            >
              <X size={18} color="#1A1617" />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View className="rounded-xl bg-[#EFECE6] p-3 mb-4 border border-stone-200">
              <Text className="text-xs font-bold text-[#706864]">ORIGINAL DOCUMENT</Text>
              <Text className="text-base font-extrabold text-[#1A1617] mt-0.5">
                {check.checkNumber} · {formatCurrency(check.total)}
              </Text>
              <Text className="text-xs text-[#706864] mt-0.5">
                Immutable BIR record: issues a linked ADJ slip without altering original payment.
              </Text>
            </View>

            <Text className="text-xs font-bold text-[#706864] mb-1.5">ADJUSTMENT TYPE</Text>
            <View className="flex-row flex-wrap gap-2 mb-4">
              {(
                [
                  { id: 'VOID', label: 'Void Invoice' },
                  { id: 'REFUND', label: 'Cash/Partial Refund' },
                  { id: 'MANUAL_ATP_REPLACEMENT', label: 'Manual ATP Replace' },
                ] as const
              ).map((opt) => {
                const active = adjustmentType === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    onPress={() => setAdjustmentType(opt.id)}
                    className={`min-h-[44px] px-3.5 py-2 rounded-xl border ${
                      active ? 'bg-[#810021] border-[#810021]' : 'bg-white border-stone-300'
                    } justify-center`}
                  >
                    <Text
                      className={`text-xs font-bold ${active ? 'text-white' : 'text-[#1A1617]'}`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {adjustmentType === 'MANUAL_ATP_REPLACEMENT' && (
              <View className="mb-3">
                <Text className="text-xs font-bold text-[#706864] mb-1">
                  Manual ATP Invoice # *
                </Text>
                <TextInput
                  value={manualAtpNo}
                  onChangeText={setManualAtpNo}
                  placeholder="e.g. ATP-SI-000123"
                  className="min-h-[48px] bg-white border border-stone-300 rounded-xl px-3 text-[16px] text-[#1A1617]"
                />
              </View>
            )}

            <View className="mb-3">
              <Text className="text-xs font-bold text-[#706864] mb-1">
                Adjustment Amount (Max {formatCurrency(check.total)}) *
              </Text>
              <TextInput
                value={amountStr}
                onChangeText={setAmountStr}
                keyboardType="decimal-pad"
                className="min-h-[48px] bg-white border border-stone-300 rounded-xl px-3 text-[16px] font-bold text-[#1A1617]"
              />
            </View>

            {adjustmentType !== 'MANUAL_ATP_REPLACEMENT' && (
              <View className="mb-3">
                <Text className="text-xs font-bold text-[#706864] mb-1.5">
                  Deduct Refund from Cash Drawer?
                </Text>
                <View className="flex-row gap-2">
                  {(['none', 'main', 'bar'] as const).map((d) => (
                    <Pressable
                      key={d}
                      onPress={() => setDrawer(d)}
                      className={`flex-1 min-h-[44px] rounded-xl border items-center justify-center ${
                        drawer === d ? 'bg-[#1A1617] border-[#1A1617]' : 'bg-white border-stone-300'
                      }`}
                    >
                      <Text
                        className={`text-xs font-bold uppercase ${
                          drawer === d ? 'text-white' : 'text-[#1A1617]'
                        }`}
                      >
                        {d === 'none' ? 'No Drawer' : `${d} Till`}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            <View className="mb-3">
              <Text className="text-xs font-bold text-[#706864] mb-1">Reason *</Text>
              <TextInput
                value={reason}
                onChangeText={setReason}
                placeholder="e.g. Wrong tender / Guest requested manual VAT SI"
                className="min-h-[48px] bg-white border border-stone-300 rounded-xl px-3 text-[16px] text-[#1A1617]"
              />
            </View>

            <View className="mb-4">
              <Text className="text-xs font-bold text-[#706864] mb-1">
                Manager Override PIN (4 digits) *
              </Text>
              <TextInput
                value={managerPin}
                onChangeText={(t) => setManagerPin(t.replace(/\D/g, '').slice(0, 4))}
                secureTextEntry
                keyboardType="number-pad"
                placeholder="••••"
                maxLength={4}
                className="min-h-[48px] bg-white border border-stone-300 rounded-xl px-3 text-[16px] font-bold tracking-widest text-[#1A1617]"
              />
            </View>

            {errorMsg && (
              <View className="mb-3 rounded-xl bg-red-50 border border-red-200 p-3 flex-row items-center gap-2">
                <AlertTriangle size={16} color="#B91C1C" />
                <Text className="text-xs font-semibold text-red-700 flex-1">{errorMsg}</Text>
              </View>
            )}

            <View className="flex-row gap-3 pt-2">
              <PosActionButton
                label="Cancel"
                variant="secondary"
                onPress={onClose}
                disabled={isSubmitting}
                className="flex-1"
              />
              <PosActionButton
                label="Issue Adjustment"
                loadingLabel="Issuing…"
                variant="destructive"
                onPress={handleConfirm}
                loading={isSubmitting}
                disabled={!canSubmit}
                className="flex-1"
              />
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
