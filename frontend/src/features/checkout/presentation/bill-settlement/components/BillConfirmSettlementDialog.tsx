import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { CheckCircle2, Printer } from 'lucide-react-native';
import { formatCurrency, buildDigitalPaymentChannel } from '@monks/shared';
import { ConfirmationModal } from '@/features/shared';
import { FullscreenQrModal } from '../../components/FullscreenQrModal';
import { QrPaymentChannel } from '../../../data/qrPaymentChannels.api';
import type { PaymentTender } from '../../../domain/splitTender.types';

interface BillConfirmSettlementDialogProps {
  isTakeout: boolean;
  takeoutOrder?: any;
  takeoutCollectAfterPay: boolean;
  onDeferTakeoutPayment?: () => void;
  onClose: () => void;
  handleOpenConfirm: () => void;
  isPaymentValid: boolean;
  isServiceChargeChosen?: boolean;
  grandTotal: number;
  isConfirmModalOpen: boolean;
  setIsConfirmModalOpen: (open: boolean) => void;
  isSubmitting?: boolean;
  handleFinalizePayment: () => void;
  tenderTabMode?: 'single' | 'split';
  splitTenders?: PaymentTender[];
  selectedMethod: string;
  selectedQrChannel: QrPaymentChannel | null;
  referenceNumber: string;
  table?: any;
  settlementMode: string;
  activeTab?: any;
  isFullscreenQrOpen: boolean;
  setIsFullscreenQrOpen: (open: boolean) => void;
  fullscreenQrTarget?: { channel: QrPaymentChannel; amount: number } | null;
  handlePrintBillStatement?: () => void;
  isPrintingBill?: boolean;
}

export const BillConfirmSettlementDialog: React.FC<BillConfirmSettlementDialogProps> = ({
  isTakeout,
  takeoutOrder,
  takeoutCollectAfterPay,
  onDeferTakeoutPayment,
  onClose,
  handleOpenConfirm,
  isPaymentValid,
  isServiceChargeChosen = true,
  grandTotal,
  isConfirmModalOpen,
  setIsConfirmModalOpen,
  isSubmitting = false,
  handleFinalizePayment,
  tenderTabMode = 'single',
  splitTenders = [],
  selectedMethod,
  selectedQrChannel,
  referenceNumber,
  table,
  settlementMode,
  activeTab,
  isFullscreenQrOpen,
  setIsFullscreenQrOpen,
  fullscreenQrTarget,
  handlePrintBillStatement,
  isPrintingBill = false,
}) => {
  const paymentSummaryText =
    tenderTabMode === 'split'
      ? `SPLIT-TENDER (${splitTenders.length} payment lines: ${splitTenders
          .map(
            (t) =>
              `${
                t.method === 'bank_transfer'
                  ? 'BANK TRANSFER (QR)'
                  : t.method.toUpperCase().replace('_', ' ')
              } ₱${t.amount}`
          )
          .join(', ')})`
      : selectedMethod === 'gcash' || selectedMethod === 'bank_transfer'
        ? `${buildDigitalPaymentChannel(selectedMethod, selectedQrChannel?.name)} (Ref: #${referenceNumber})`
        : selectedMethod === 'digital_wallet' && selectedQrChannel
          ? `${selectedQrChannel.name} (Ref: #${referenceNumber})`
          : selectedMethod.toUpperCase().replace('_', ' ');

  return (
    <>
      {/* Actions */}
      <View className="flex-row flex-wrap items-center gap-2.5 pt-3 border-t border-ledger-border mt-2">
        {isTakeout && onDeferTakeoutPayment && !takeoutCollectAfterPay ? (
          <Pressable
            onPress={() => {
              onDeferTakeoutPayment();
              onClose();
            }}
            className="min-h-touch px-4 py-3 rounded-xl bg-ledger-canvas border border-ledger-border-strong items-center justify-center active:scale-[0.985] active:opacity-90"
            accessibilityRole="button"
            accessibilityLabel="Defer takeout payment to pickup"
          >
            <Text className="text-pos-base font-extrabold text-ledger-ink">
              Pay on Pickup (DUE)
            </Text>
          </Pressable>
        ) : (
          <Pressable
            onPress={onClose}
            className="min-h-touch min-w-[96px] px-4 py-3 rounded-xl bg-ledger-canvas border border-ledger-border-strong items-center justify-center active:scale-[0.985] active:opacity-90"
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Text className="text-pos-base font-extrabold text-ledger-ink">Back</Text>
          </Pressable>
        )}

        {handlePrintBillStatement && (
          <Pressable
            onPress={handlePrintBillStatement}
            disabled={isPrintingBill}
            className={`min-h-touch px-4 py-3 rounded-xl bg-ledger-card border border-velvet flex-row items-center justify-center gap-2 active:scale-[0.985] active:opacity-90 ${
              isPrintingBill ? 'opacity-60' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel="Print pre-payment bill statement"
          >
            <Printer size={18} color="#810021" strokeWidth={2.4} />
            <Text className="text-pos-base font-extrabold text-velvet">
              {isPrintingBill ? 'Printing...' : 'Print Bill'}
            </Text>
          </Pressable>
        )}

        <Pressable
          onPress={handleOpenConfirm}
          disabled={!isPaymentValid && isServiceChargeChosen}
          className={`flex-1 min-w-[200px] min-h-touch px-4 py-3 rounded-xl flex-row items-center justify-center gap-2 active:scale-[0.985] active:opacity-90 ${
            !isPaymentValid || !isServiceChargeChosen ? 'bg-ledger-muted opacity-70' : 'bg-velvet'
          }`}
          accessibilityRole="button"
          accessibilityLabel={`Confirm payment of ${formatCurrency(grandTotal)}`}
        >
          <CheckCircle2 size={18} color="#F5F3EB" strokeWidth={2.4} />
          <Text className="text-pos-base font-extrabold text-ledger-surface tabular-nums">
            {!isServiceChargeChosen
              ? 'Select Service Charge First'
              : isTakeout && takeoutCollectAfterPay
                ? `Confirm & Hand Off · ${formatCurrency(grandTotal)}`
                : `Confirm & Settle · ${formatCurrency(grandTotal)}`}
          </Text>
        </Pressable>
      </View>

      <ConfirmationModal
        visible={isConfirmModalOpen}
        title={`Confirm Payment of ${formatCurrency(grandTotal)}?`}
        message={
          isTakeout
            ? `Takeout #${takeoutOrder?.ticketNumber} (${takeoutOrder?.customerName}) via ${paymentSummaryText}. ${
                takeoutCollectAfterPay
                  ? 'This will record payment, print the receipt, and mark the order as collected.'
                  : 'This will record payment, print the receipt, and keep the ticket active on KDS until collected.'
              }`
            : `${table?.code ? `Table ${table.code}` : 'Multi-Tab'} • ${
                settlementMode === 'single_tab'
                  ? activeTab?.guestName || `Tab #${activeTab?.tabIndex || 1}`
                  : 'Selected Tabs'
              } via ${paymentSummaryText}. This will finalize the selected tabs and send the receipt to the printer.`
        }
        confirmText={
          isTakeout && takeoutCollectAfterPay ? 'Pay & Complete Hand-off' : 'Complete Settlement'
        }
        cancelText="Back"
        variant="success"
        isLoading={isSubmitting}
        onConfirm={handleFinalizePayment}
        onCancel={() => setIsConfirmModalOpen(false)}
      />

      {/* Guest Fullscreen QR Scan Modal */}
      <FullscreenQrModal
        visible={isFullscreenQrOpen}
        channel={fullscreenQrTarget?.channel || selectedQrChannel}
        amount={fullscreenQrTarget?.amount ?? grandTotal}
        onClose={() => setIsFullscreenQrOpen(false)}
      />
    </>
  );
};
