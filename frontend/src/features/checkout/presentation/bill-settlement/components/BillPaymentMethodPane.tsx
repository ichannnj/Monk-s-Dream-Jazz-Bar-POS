import React from 'react';
import { View, Text, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import {
  Banknote,
  CreditCard,
  QrCode,
  Building2,
  Gift,
  Maximize2,
  AlertCircle,
  AlertTriangle,
  ShieldCheck,
  Printer,
  CheckCircle2,
} from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { PosDropdown, PosDropdownOption } from '@/features/shared';
import { QrPaymentChannel } from '../../../data/qrPaymentChannels.api';
import { SplitTenderBuilder } from './SplitTenderBuilder';
import type {
  PaymentTender,
  SplitTenderBalance,
  SplitTenderValidationResult,
} from '../../../domain/splitTender.types';

interface BillPaymentMethodPaneProps {
  tenderTabMode: 'single' | 'split';
  setTenderTabMode: (mode: 'single' | 'split') => void;
  selectedMethod: 'cash' | 'card' | 'gcash' | 'bank_transfer' | 'comp';
  setSelectedMethod: (method: 'cash' | 'card' | 'gcash' | 'bank_transfer' | 'comp') => void;
  splitTenders: PaymentTender[];
  splitBalance: SplitTenderBalance;
  splitValidation: SplitTenderValidationResult;
  onAddTender: (tender: PaymentTender) => void;
  onUpdateTender: (id: string, updated: Partial<PaymentTender>) => void;
  onRemoveTender: (id: string) => void;
  onFillRemaining: (id: string) => void;
  quickCashOptions: number[];
  numericTendered: number;
  tenderedCash: string;
  setTenderedCash: (val: string) => void;
  grandTotal: number;
  isPaymentValid: boolean;
  changeDue: number;
  isLoadingQrChannels: boolean;
  qrChannels: QrPaymentChannel[];
  allQrChannels?: QrPaymentChannel[];
  selectedQrChannel: QrPaymentChannel | null;
  setSelectedQrChannel: (channel: QrPaymentChannel | null) => void;
  setIsFullscreenQrOpen: (open: boolean) => void;
  onOpenFullscreenQr?: (channel: QrPaymentChannel, amount: number) => void;
  referenceNumber: string;
  setReferenceNumber: (val: string) => void;
  isRefNumberValid: boolean;
  shouldPrintReceipt: boolean;
  setShouldPrintReceipt: (val: boolean) => void;
}

export const BillPaymentMethodPane: React.FC<BillPaymentMethodPaneProps> = ({
  tenderTabMode,
  setTenderTabMode,
  selectedMethod,
  setSelectedMethod,
  splitTenders,
  splitBalance,
  splitValidation,
  onAddTender,
  onUpdateTender,
  onRemoveTender,
  onFillRemaining,
  quickCashOptions,
  numericTendered,
  tenderedCash,
  setTenderedCash,
  grandTotal,
  isPaymentValid,
  changeDue,
  isLoadingQrChannels,
  qrChannels,
  allQrChannels,
  selectedQrChannel,
  setSelectedQrChannel,
  setIsFullscreenQrOpen,
  onOpenFullscreenQr,
  referenceNumber,
  setReferenceNumber,
  isRefNumberValid,
  shouldPrintReceipt,
  setShouldPrintReceipt,
}) => {
  const paymentMethodOptions: PosDropdownOption<
    'cash' | 'card' | 'gcash' | 'bank_transfer' | 'comp'
  >[] = [
    {
      value: 'cash',
      label: 'Cash Tender',
      icon: Banknote,
    },
    {
      value: 'card',
      label: 'Card Terminal',
      icon: CreditCard,
    },
    {
      value: 'gcash',
      label: 'GCash',
      icon: QrCode,
    },
    {
      value: 'bank_transfer',
      label: 'Bank Transfer (QR)',
      icon: Building2,
    },
    {
      value: 'comp',
      label: 'House Comp',
      icon: Gift,
    },
  ];

  return (
    <>
      {/* Tender Mode Segmented Switch: Single Tender vs Split-Tender */}
      <View className="flex-row bg-ledger-canvas rounded-xl p-1 mb-3 border border-ledger-border gap-1">
        <Pressable
          onPress={() => setTenderTabMode('single')}
          className={`flex-1 min-h-touch justify-center items-center rounded-lg px-2 active:scale-[0.985] active:opacity-90 ${
            tenderTabMode === 'single' ? 'bg-velvet' : 'bg-transparent'
          }`}
        >
          <Text
            className={`text-pos-base font-extrabold text-center ${
              tenderTabMode === 'single' ? 'text-ledger-surface' : 'text-ledger-muted'
            }`}
          >
            Single Payment
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setTenderTabMode('split');
            if (splitTenders.length === 0) {
              const id = `tnd-${Date.now()}-1`;
              if (selectedMethod === 'cash') {
                onAddTender({
                  id,
                  method: 'cash',
                  amount: grandTotal,
                  tendered: Math.max(numericTendered || 0, grandTotal),
                });
              } else if (selectedMethod === 'gcash' || selectedMethod === 'bank_transfer') {
                onAddTender({
                  id,
                  method: selectedMethod,
                  amount: grandTotal,
                  channel: selectedQrChannel?.name,
                  referenceNumber: referenceNumber || '',
                });
              } else if (selectedMethod === 'card') {
                onAddTender({
                  id,
                  method: 'card',
                  amount: grandTotal,
                  last4Digits: '',
                });
              } else {
                onAddTender({
                  id,
                  method: 'comp',
                  amount: grandTotal,
                  reason: 'House Comp',
                });
              }
            }
          }}
          className={`flex-1 min-h-touch justify-center items-center rounded-lg px-2 active:scale-[0.985] active:opacity-90 ${
            tenderTabMode === 'split' ? 'bg-velvet' : 'bg-transparent'
          }`}
        >
          <Text
            className={`text-pos-base font-extrabold text-center ${
              tenderTabMode === 'split' ? 'text-ledger-surface' : 'text-ledger-muted'
            }`}
          >
            Split Payment
          </Text>
        </Pressable>
      </View>

      {/* Render Tender Content Based on Mode */}
      {tenderTabMode === 'split' ? (
        <SplitTenderBuilder
          tenders={splitTenders}
          grandTotal={grandTotal}
          balance={splitBalance}
          validation={splitValidation}
          qrChannels={allQrChannels || qrChannels}
          onAddTender={onAddTender}
          onUpdateTender={onUpdateTender}
          onRemoveTender={onRemoveTender}
          onFillRemaining={onFillRemaining}
          onOpenFullscreenQr={onOpenFullscreenQr}
        />
      ) : (
        <>
          {/* Payment Method Dropdown */}
          <View className="mb-4">
            <PosDropdown
              options={paymentMethodOptions}
              value={selectedMethod}
              onChange={setSelectedMethod}
              prefixLabel="Tender:"
              sheetTitle="Select Payment Method"
              className="w-full"
            />
          </View>

          {/* Cash Denominations Pad if Cash Selected */}
          {selectedMethod === 'cash' ? (
            <View className="bg-ledger-surface rounded-2xl p-3.5 border border-ledger-border mb-3.5">
              <Text className="text-pos-base font-bold text-ledger-ink mb-2">
                Quick Cash Denominations:
              </Text>
              <View className="flex-row flex-wrap gap-2 mb-3">
                {quickCashOptions.map((opt, i) => {
                  const isActive = numericTendered === opt;
                  return (
                    <Pressable
                      key={i}
                      onPress={() => setTenderedCash(opt.toString())}
                      className={`min-h-touch min-w-touch px-3.5 py-2.5 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
                        isActive
                          ? 'bg-velvet border-velvet'
                          : 'bg-ledger-card border-ledger-border-strong'
                      }`}
                    >
                      <Text
                        className={`text-pos-base font-extrabold tabular-nums ${
                          isActive ? 'text-ledger-surface' : 'text-ledger-ink'
                        }`}
                      >
                        {formatCurrency(opt)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View className="flex-row items-center bg-ledger-card border border-ledger-border-strong rounded-xl px-3.5 min-h-touch mb-2.5">
                <Text className="text-pos-base font-bold text-ledger-muted mr-2">Tendered: ₱</Text>
                <TextInput
                  className="flex-1 text-pos-lg font-extrabold text-ledger-ink py-2 tabular-nums"
                  keyboardType="numeric"
                  placeholder={grandTotal.toFixed(2)}
                  placeholderTextColor="#706864"
                  value={tenderedCash}
                  onChangeText={setTenderedCash}
                />
              </View>

              {/* Cash Validation Warning */}
              {!isPaymentValid ? (
                <View className="flex-row items-center gap-2 py-1.5 mb-2.5">
                  <AlertTriangle size={18} color="#9F1239" />
                  <Text className="text-pos-base font-bold text-status-error flex-1 tabular-nums">
                    {numericTendered === 0
                      ? `Cash tendered required (min. ${formatCurrency(grandTotal)})`
                      : `Tendered amount is less than total due (${formatCurrency(grandTotal)})`}
                  </Text>
                </View>
              ) : null}

              {/* Change Due Banner */}
              <View className="flex-row items-center justify-between bg-ledger-canvas border border-ledger-border rounded-xl px-3.5 py-3">
                <Text className="text-pos-base font-bold text-ledger-ink">
                  Change Due to Guest:
                </Text>
                <Text className="text-pos-xl font-black text-velvet tabular-nums">
                  {formatCurrency(changeDue)}
                </Text>
              </View>
            </View>
          ) : null}

          {/* GCash / Bank Transfer (QR) Section */}
          {selectedMethod === 'gcash' || selectedMethod === 'bank_transfer' ? (
            <View className="bg-ledger-surface rounded-2xl p-3.5 border border-ledger-border mb-3.5 gap-3">
              {isLoadingQrChannels ? (
                <View className="py-3 items-center">
                  <ActivityIndicator size="small" color="#810021" />
                </View>
              ) : qrChannels.length > 0 ? (
                <>
                  <Text className="text-pos-base font-bold text-ledger-ink">
                    {selectedMethod === 'gcash'
                      ? 'GCash QR Channel:'
                      : 'Select Bank / QRPH Channel:'}
                  </Text>
                  <View className="flex-row flex-wrap gap-2">
                    {qrChannels.map((ch) => {
                      const isSelected =
                        selectedQrChannel?.id === ch.id ||
                        (!selectedQrChannel && ch === qrChannels[0]);
                      return (
                        <Pressable
                          key={ch.id}
                          onPress={() => setSelectedQrChannel(ch)}
                          className={`min-h-touch min-w-touch px-3.5 py-2.5 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
                            isSelected
                              ? 'bg-velvet border-velvet'
                              : 'bg-ledger-card border-ledger-border-strong'
                          }`}
                        >
                          <Text
                            className={`text-pos-base font-extrabold ${
                              isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                            }`}
                          >
                            {ch.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  {selectedQrChannel ? (
                    <View className="flex-row items-center gap-3 bg-ledger-card border border-ledger-border rounded-xl p-3">
                      <View className="w-20 h-20 rounded-xl bg-ledger-surface border border-ledger-border p-1 items-center justify-center shrink-0">
                        <Image
                          source={{ uri: selectedQrChannel.qr_image_url }}
                          style={{ width: '100%', height: '100%' }}
                          contentFit="contain"
                        />
                      </View>
                      <View className="flex-1 min-w-0 gap-1">
                        <Text className="text-pos-base font-extrabold text-ledger-ink">
                          {selectedQrChannel.name}
                        </Text>
                        <Text
                          className="text-pos-base font-semibold text-ledger-muted"
                          numberOfLines={1}
                        >
                          {selectedQrChannel.account_name}
                        </Text>
                        <Text className="text-pos-base font-bold text-velvet tabular-nums">
                          {selectedQrChannel.account_number}
                        </Text>
                        <Pressable
                          onPress={() => setIsFullscreenQrOpen(true)}
                          className="min-h-touch mt-1 px-3 py-2 rounded-xl bg-ledger-canvas border border-velvet flex-row items-center justify-center gap-2 self-start active:scale-[0.985] active:opacity-90"
                          accessibilityRole="button"
                          accessibilityLabel="Show QR full screen for customer to scan"
                        >
                          <Maximize2 size={16} color="#810021" />
                          <Text className="text-pos-base font-extrabold text-velvet">
                            Show QR (Full Screen)
                          </Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : null}
                </>
              ) : (
                <View className="p-3 bg-ledger-canvas rounded-xl border border-ledger-border">
                  <Text className="text-pos-base text-ledger-muted font-semibold">
                    No {selectedMethod === 'gcash' ? 'GCash' : 'Bank Transfer / QRPH'} QR image
                    uploaded in Admin Settings. You can still confirm payment with the 4-digit
                    Reference #.
                  </Text>
                </View>
              )}

              {/* 4-Digit Reference Number Input */}
              <View className="bg-ledger-card rounded-xl p-3 border border-ledger-border gap-2">
                <View className="flex-row flex-wrap items-center justify-between gap-2">
                  <Text className="text-pos-base font-bold text-ledger-ink">
                    Reference Number (Last 4 Digits)
                  </Text>
                  <View className="bg-velvet px-2.5 py-0.5 rounded-full">
                    <Text className="text-pos-base font-extrabold text-ledger-surface">
                      REQUIRED
                    </Text>
                  </View>
                </View>

                <View className="flex-row items-center bg-ledger-surface border border-ledger-border-strong rounded-xl px-3.5 min-h-touch">
                  <Text className="text-pos-base font-extrabold text-velvet mr-2">REF #</Text>
                  <TextInput
                    className="flex-1 text-pos-lg font-extrabold text-ledger-ink py-2 tabular-nums"
                    keyboardType="numeric"
                    maxLength={4}
                    placeholder="8921"
                    placeholderTextColor="#706864"
                    value={referenceNumber}
                    onChangeText={(val) =>
                      setReferenceNumber(val.replace(/[^0-9]/g, '').slice(0, 4))
                    }
                  />
                </View>

                {referenceNumber.length > 0 && !isRefNumberValid ? (
                  <View className="flex-row items-center gap-2 bg-status-error-subtle border border-status-error rounded-xl px-3 py-2">
                    <AlertCircle size={18} color="#9F1239" />
                    <Text className="text-pos-base font-bold text-status-error flex-1 tabular-nums">
                      Enter exactly 4 numeric digits ({referenceNumber.length}/4)
                    </Text>
                  </View>
                ) : isRefNumberValid ? (
                  <View className="flex-row items-center gap-2 bg-status-ready-subtle border border-status-ready rounded-xl px-3 py-2">
                    <ShieldCheck size={18} color="#1F7A4C" />
                    <Text className="text-pos-base font-bold text-status-ready flex-1 tabular-nums">
                      Verified Reference: #{referenceNumber}
                    </Text>
                  </View>
                ) : (
                  <Text className="text-pos-base text-ledger-muted">
                    Input the last 4 digits shown on the customer&apos;s payment confirmation slip.
                  </Text>
                )}
              </View>
            </View>
          ) : null}
        </>
      )}

      {/* Print Receipt Toggle */}
      <Pressable
        onPress={() => setShouldPrintReceipt(!shouldPrintReceipt)}
        className="min-h-touch flex-row items-center gap-2.5 bg-ledger-surface border border-ledger-border rounded-xl px-3.5 py-2.5 mb-3 active:scale-[0.99] active:opacity-90"
      >
        <View
          className={`w-6 h-6 rounded-md border items-center justify-center ${
            shouldPrintReceipt
              ? 'bg-velvet border-velvet'
              : 'bg-ledger-card border-ledger-border-strong'
          }`}
        >
          {shouldPrintReceipt ? <CheckCircle2 size={16} color="#F5F3EB" /> : null}
        </View>
        <Printer size={18} color="#706864" />
        <Text className="text-pos-base font-bold text-ledger-ink">Print Receipt (ESC/POS)</Text>
      </Pressable>
    </>
  );
};
