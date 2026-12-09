import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, TextInput } from 'react-native';
import { X, CheckCircle2, TrendingUp, TrendingDown } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';

interface CashDrawerAuditModalProps {
  visible: boolean;
  expectedBalance: number;
  countedCash: string;
  onCountedCashChange: (val: string) => void;
  onClose: () => void;
  onPrintZReport: (numericCounted: number, variance: number) => void;
}

export const CashDrawerAuditModal: React.FC<CashDrawerAuditModalProps> = ({
  visible,
  expectedBalance,
  countedCash,
  onCountedCashChange,
  onClose,
  onPrintZReport,
}) => {
  const [auditDone, setAuditDone] = useState(false);

  const numericCounted = parseFloat(countedCash) || 0;
  const variance = numericCounted - expectedBalance;

  const handleClose = () => {
    setAuditDone(false);
    onClose();
  };

  const handlePrint = () => {
    onPrintZReport(numericCounted, variance);
    setAuditDone(false);
    onClose();
  };

  useBackOverlay(visible, handleClose, { label: 'CashDrawerAuditModal' });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View className="flex-1 bg-black/75 justify-center items-center p-4">
        <Pressable
          className="absolute inset-0"
          onPress={handleClose}
          accessibilityLabel="Close modal"
        />
        <View className="bg-[#F5F3EB] rounded-3xl w-full max-w-lg p-6 border border-[#E2DED6]">
          {/* Header */}
          <View className="flex-row items-center justify-between pb-4 border-b border-[#E2DED6]">
            <Text className="text-base font-extrabold text-[#1A1617]">End-of-Shift Cash Audit</Text>
            <Pressable
              onPress={handleClose}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80"
              accessibilityRole="button"
              accessibilityLabel="Close dialog"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Calculated System Balance */}
          <View className="bg-[#F5F3EB] border border-[#E2DED6] rounded-2xl p-4 my-3 items-center">
            <Text className="text-base text-[#706864] font-bold uppercase tracking-wider">
              Calculated System Cash Expected:
            </Text>
            <Text className="text-pos-2xl font-black text-[#1A1617] tabular-nums mt-1">
              {formatCurrency(expectedBalance)}
            </Text>
          </View>

          {/* Counted Physical Cash Input */}
          <View className="my-2">
            <Text className="text-base text-[#706864] font-bold uppercase tracking-wider">
              Actual Physical Cash Counted in Drawer (₱):
            </Text>
            <TextInput
              className="min-h-[48px] bg-[#F5F3EB] border border-[#E2DED6] rounded-xl px-4 py-3 text-base font-extrabold text-[#1A1617] mt-1.5"
              keyboardType="numeric"
              placeholder="Count physical bills & coins..."
              placeholderTextColor="#8C857E"
              value={countedCash}
              onChangeText={(val) => {
                onCountedCashChange(val);
                setAuditDone(true);
              }}
              autoFocus
            />
          </View>

          {/* Discrepancy Variance Box */}
          {auditDone && countedCash.length > 0 ? (
            <View
              className={`p-3 rounded-xl border mt-2 items-center ${
                variance === 0
                  ? 'bg-[#EBF5F0] border-[#1F7A4C]/30'
                  : variance > 0
                    ? 'bg-[#FAF3E8] border-[#B86B12]/30'
                    : 'bg-[#FBEBED] border-[#9F1239]/30'
              }`}
            >
              <View className="flex-row items-center gap-1.5">
                {variance === 0 ? (
                  <CheckCircle2 size={18} color="#1F7A4C" />
                ) : variance > 0 ? (
                  <TrendingUp size={18} color="#B86B12" />
                ) : (
                  <TrendingDown size={18} color="#9F1239" />
                )}
                <Text
                  className={`text-base font-black ${
                    variance === 0
                      ? 'text-[#1F7A4C]'
                      : variance > 0
                        ? 'text-[#B86B12]'
                        : 'text-[#9F1239]'
                  }`}
                >
                  {variance === 0
                    ? 'PERFECT BALANCE'
                    : variance > 0
                      ? 'OVER (SURPLUS)'
                      : 'SHORT (DISCREPANCY)'}
                </Text>
              </View>
              <Text
                className={`text-pos-xl font-black tabular-nums mt-0.5 ${
                  variance === 0
                    ? 'text-[#1F7A4C]'
                    : variance > 0
                      ? 'text-[#B86B12]'
                      : 'text-[#9F1239]'
                }`}
              >
                {variance > 0 ? '+' : ''}
                {formatCurrency(variance)}
              </Text>
            </View>
          ) : null}

          {/* Action Buttons */}
          <View className="flex-row gap-3 pt-4">
            <Pressable
              onPress={handleClose}
              className="flex-1 py-3.5 rounded-xl bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80 min-h-[48px]"
            >
              <Text className="text-base font-bold text-[#1A1617]">Close</Text>
            </Pressable>
            <Pressable
              onPress={handlePrint}
              className="flex-1 py-3.5 rounded-xl bg-[#810021] items-center justify-center active:opacity-90 min-h-[48px]"
            >
              <Text className="text-base font-extrabold text-[#F5F3EB]">Print Shift Z-Report</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
