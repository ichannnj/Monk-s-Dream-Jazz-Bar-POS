import React from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { Image } from 'expo-image';
import {
  Plus,
  Trash2,
  Banknote,
  CreditCard,
  QrCode,
  Building2,
  Gift,
  Sparkles,
  Maximize2,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react-native';
import { formatCurrency, filterQrChannelsForTender } from '@monks/shared';
import type { PaymentTender } from '../../../domain/splitTender.types';
import type {
  SplitTenderBalance,
  SplitTenderValidationResult,
} from '../../../domain/splitTender.types';
import type { QrPaymentChannel } from '../../../data/qrPaymentChannels.api';

interface SplitTenderBuilderProps {
  tenders: PaymentTender[];
  grandTotal: number;
  balance: SplitTenderBalance;
  validation: SplitTenderValidationResult;
  qrChannels: QrPaymentChannel[];
  onAddTender: (tender: PaymentTender) => void;
  onUpdateTender: (id: string, updated: Partial<PaymentTender>) => void;
  onRemoveTender: (id: string) => void;
  onFillRemaining: (id: string) => void;
  onOpenFullscreenQr?: (channel: QrPaymentChannel, amount: number) => void;
}

export const SplitTenderBuilder: React.FC<SplitTenderBuilderProps> = ({
  tenders,
  grandTotal,
  balance,
  validation,
  qrChannels,
  onAddTender,
  onUpdateTender,
  onRemoveTender,
  onFillRemaining,
  onOpenFullscreenQr,
}) => {
  const addTenderWithMethod = (method: 'cash' | 'card' | 'gcash' | 'bank_transfer' | 'comp') => {
    const id = `tnd-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const remaining = Math.max(0, balance.remainingBalance);

    if (method === 'cash') {
      onAddTender({
        id,
        method: 'cash',
        amount: remaining,
        tendered: remaining,
      });
    } else if (method === 'gcash' || method === 'bank_transfer') {
      const matching = filterQrChannelsForTender(qrChannels, method);
      onAddTender({
        id,
        method,
        channel: matching[0]?.name,
        referenceNumber: '',
        amount: remaining,
      });
    } else if (method === 'card') {
      onAddTender({
        id,
        method: 'card',
        last4Digits: '',
        amount: remaining,
      });
    } else {
      onAddTender({
        id,
        method: 'comp',
        reason: 'VIP / House Privilege',
        amount: remaining,
      });
    }
  };

  const progressPct = Math.min(
    100,
    grandTotal > 0 ? (balance.allocatedAmount / grandTotal) * 100 : 0
  );

  return (
    <View className="mb-4">
      {/* Allocation Progress Card */}
      <View
        className={`bg-ledger-canvas rounded-2xl p-3.5 mb-3.5 border ${
          balance.isFullyAllocated
            ? 'border-status-ready'
            : balance.isOverAllocated
              ? 'border-status-error'
              : 'border-ledger-border'
        }`}
      >
        <View className="flex-row flex-wrap justify-between items-center gap-2 mb-2">
          <Text className="text-pos-base font-bold text-ledger-muted tabular-nums">
            Allocated: {formatCurrency(balance.allocatedAmount)} / {formatCurrency(grandTotal)}
          </Text>
          <View
            className={`py-1 px-2.5 rounded-lg ${
              balance.isFullyAllocated
                ? 'bg-status-ready-subtle'
                : balance.isOverAllocated
                  ? 'bg-status-error-subtle'
                  : 'bg-status-prep-subtle'
            }`}
          >
            <Text
              className={`text-pos-base font-extrabold tabular-nums ${
                balance.isFullyAllocated
                  ? 'text-status-ready'
                  : balance.isOverAllocated
                    ? 'text-status-error'
                    : 'text-status-prep'
              }`}
            >
              {balance.isFullyAllocated
                ? 'Balanced'
                : balance.isOverAllocated
                  ? `Over: ${formatCurrency(balance.allocatedAmount - grandTotal)}`
                  : `Remaining: ${formatCurrency(balance.remainingBalance)}`}
            </Text>
          </View>
        </View>

        {/* Progress bar */}
        <View className="h-2 rounded-full bg-ledger-border overflow-hidden">
          <View
            className={`h-full ${
              balance.isFullyAllocated
                ? 'bg-status-ready'
                : balance.isOverAllocated
                  ? 'bg-status-error'
                  : 'bg-velvet'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </View>

        {balance.totalCashChange > 0 && (
          <View className="mt-2.5 flex-row justify-between items-center">
            <Text className="text-pos-base font-bold text-status-ready">Cash Change Due:</Text>
            <Text className="text-pos-base font-extrabold text-status-ready tabular-nums">
              {formatCurrency(balance.totalCashChange)}
            </Text>
          </View>
        )}
      </View>

      {/* Tender List */}
      {tenders.map((tender, index) => {
        const isCash = tender.method === 'cash';
        const isWallet =
          tender.method === 'gcash' ||
          tender.method === 'bank_transfer' ||
          tender.method === 'digital_wallet';
        const isBankTransfer = tender.method === 'bank_transfer';
        const isCard = tender.method === 'card';
        const isComp = tender.method === 'comp';
        const matchingChannels =
          tender.method === 'gcash' || tender.method === 'bank_transfer'
            ? filterQrChannelsForTender(qrChannels, tender.method)
            : qrChannels;

        return (
          <View
            key={tender.id}
            className="bg-ledger-surface rounded-2xl p-3 mb-3 border border-ledger-border"
          >
            {/* Header: Title & Remove */}
            <View className="flex-row justify-between items-center mb-2">
              <View className="flex-row items-center gap-2 flex-1 min-w-0">
                {isCash ? (
                  <Banknote size={18} color="#810021" />
                ) : isBankTransfer ? (
                  <Building2 size={18} color="#810021" />
                ) : isWallet ? (
                  <QrCode size={18} color="#810021" />
                ) : isCard ? (
                  <CreditCard size={18} color="#1A1617" />
                ) : (
                  <Gift size={18} color="#810021" />
                )}
                <Text className="text-pos-base font-extrabold text-ledger-ink" numberOfLines={1}>
                  Tender #{index + 1}:{' '}
                  {isBankTransfer
                    ? 'BANK TRANSFER (QR)'
                    : tender.method.toUpperCase().replace('_', ' ')}
                </Text>
              </View>

              <Pressable
                onPress={() => onRemoveTender(tender.id)}
                className="min-w-touch min-h-touch items-center justify-center rounded-xl active:scale-[0.98] active:opacity-80"
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Remove tender"
              >
                <Trash2 size={18} color="#9F1239" />
              </Pressable>
            </View>

            {/* Amount & Fill Button */}
            <View className="flex-row items-center gap-2 mb-2">
              <View className="flex-1 flex-row items-center bg-ledger-card rounded-xl px-3 border border-ledger-border-strong min-h-touch">
                <Text className="text-pos-base font-bold text-ledger-muted mr-1.5">Amount: ₱</Text>
                <TextInput
                  className="flex-1 text-pos-base font-extrabold text-ledger-ink py-2 tabular-nums"
                  keyboardType="numeric"
                  value={tender.amount > 0 ? tender.amount.toString() : ''}
                  placeholder="0.00"
                  placeholderTextColor="#706864"
                  onChangeText={(val) => {
                    const numeric = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
                    onUpdateTender(tender.id, { amount: numeric });
                  }}
                />
              </View>

              <Pressable
                onPress={() => onFillRemaining(tender.id)}
                className="flex-row items-center gap-1.5 bg-ledger-canvas px-3 py-2.5 rounded-xl border border-velvet min-h-touch active:scale-[0.985] active:opacity-90"
                accessibilityRole="button"
                accessibilityLabel="Fill remaining balance for this tender"
              >
                <Sparkles size={16} color="#810021" />
                <Text className="text-pos-base font-extrabold text-velvet">Fill Rem.</Text>
              </Pressable>
            </View>

            {/* Method-specific inputs */}
            {isCash && (
              <View className="flex-row items-center bg-ledger-card rounded-xl px-3 border border-ledger-border-strong min-h-touch">
                <Text className="text-pos-base font-bold text-ledger-muted mr-1.5">
                  Cash Tendered: ₱
                </Text>
                <TextInput
                  className="flex-1 text-pos-base font-extrabold text-ledger-ink py-2 tabular-nums"
                  keyboardType="numeric"
                  value={
                    tender.tendered !== undefined && tender.tendered > 0
                      ? tender.tendered.toString()
                      : ''
                  }
                  placeholder={tender.amount.toString()}
                  placeholderTextColor="#706864"
                  onChangeText={(val) => {
                    const numeric = parseFloat(val.replace(/[^0-9.]/g, '')) || 0;
                    onUpdateTender(tender.id, { tendered: numeric });
                  }}
                />
              </View>
            )}

            {isWallet && (
              <View className="gap-2">
                {/* Channel Pill Selector */}
                {matchingChannels.length > 0 && (
                  <View className="flex-row gap-2 flex-wrap">
                    {matchingChannels.map((ch) => {
                      const isSel = (tender.channel || matchingChannels[0]?.name) === ch.name;
                      return (
                        <Pressable
                          key={ch.id}
                          onPress={() => onUpdateTender(tender.id, { channel: ch.name })}
                          className={`min-h-touch min-w-touch px-3.5 py-2 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
                            isSel
                              ? 'bg-velvet border-velvet'
                              : 'bg-ledger-card border-ledger-border-strong'
                          }`}
                        >
                          <Text
                            className={`text-pos-base font-bold ${
                              isSel ? 'text-ledger-surface' : 'text-ledger-ink'
                            }`}
                          >
                            {ch.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {/* QR Code Action Card & Account Preview */}
                {(() => {
                  const currentChannel =
                    matchingChannels.find((ch) => ch.name === tender.channel) ||
                    matchingChannels[0];
                  if (!currentChannel) return null;
                  return (
                    <View className="flex-row flex-wrap items-center justify-between bg-ledger-canvas rounded-xl p-2.5 border border-ledger-border gap-2">
                      <View className="flex-row items-center gap-2.5 flex-1 min-w-[160px]">
                        {currentChannel.qr_image_url ? (
                          <Image
                            source={{ uri: currentChannel.qr_image_url }}
                            style={{ width: 44, height: 44, borderRadius: 8 }}
                            className="bg-ledger-card"
                            contentFit="contain"
                          />
                        ) : (
                          <QrCode size={24} color="#810021" />
                        )}
                        <View className="flex-1 min-w-0">
                          <Text
                            className="text-pos-base font-extrabold text-ledger-ink"
                            numberOfLines={1}
                          >
                            {currentChannel.name} • {currentChannel.account_name}
                          </Text>
                          <Text
                            className="text-pos-base font-semibold text-ledger-muted tabular-nums"
                            numberOfLines={1}
                          >
                            {currentChannel.account_number}
                          </Text>
                        </View>
                      </View>

                      {onOpenFullscreenQr && (
                        <Pressable
                          onPress={() => onOpenFullscreenQr(currentChannel, tender.amount)}
                          className="flex-row items-center gap-1.5 bg-ledger-card px-3 py-2 rounded-xl border border-velvet min-h-touch active:scale-[0.985] active:opacity-90"
                          accessibilityRole="button"
                          accessibilityLabel={`Show ${currentChannel.name} QR code for ${formatCurrency(tender.amount)}`}
                        >
                          <Maximize2 size={16} color="#810021" />
                          <Text className="text-pos-base font-extrabold text-velvet">Show QR</Text>
                        </Pressable>
                      )}
                    </View>
                  );
                })()}

                {/* 4-Digit Ref Input */}
                <View
                  className={`flex-row items-center bg-ledger-card rounded-xl px-3 border min-h-touch ${
                    /^\d{4}$/.test(tender.referenceNumber || '')
                      ? 'border-status-ready'
                      : 'border-ledger-border-strong'
                  }`}
                >
                  <Text className="text-pos-base font-extrabold text-velvet mr-1.5">
                    REF # (4 DIGITS):
                  </Text>
                  <TextInput
                    className="flex-1 text-pos-base font-extrabold text-ledger-ink py-2 tabular-nums"
                    keyboardType="numeric"
                    maxLength={4}
                    value={tender.referenceNumber || ''}
                    placeholder="e.g. 8921"
                    placeholderTextColor="#706864"
                    onChangeText={(val) => {
                      const sanitized = val.replace(/[^0-9]/g, '').slice(0, 4);
                      onUpdateTender(tender.id, { referenceNumber: sanitized });
                    }}
                  />
                  {/^\d{4}$/.test(tender.referenceNumber || '') && (
                    <View className="flex-row items-center gap-1">
                      <CheckCircle2 size={16} color="#1F7A4C" />
                      <Text className="text-pos-base font-extrabold text-status-ready">OK</Text>
                    </View>
                  )}
                </View>
              </View>
            )}

            {isCard && (
              <View className="flex-row items-center bg-ledger-card rounded-xl px-3 border border-ledger-border-strong min-h-touch">
                <Text className="text-pos-base font-bold text-ledger-muted mr-1.5">
                  Card Last 4 (Opt.):
                </Text>
                <TextInput
                  className="flex-1 text-pos-base font-extrabold text-ledger-ink py-2 tabular-nums"
                  keyboardType="numeric"
                  maxLength={4}
                  value={tender.last4Digits || ''}
                  placeholder="e.g. 4022"
                  placeholderTextColor="#706864"
                  onChangeText={(val) => {
                    const sanitized = val.replace(/[^0-9]/g, '').slice(0, 4);
                    onUpdateTender(tender.id, { last4Digits: sanitized });
                  }}
                />
              </View>
            )}

            {isComp && (
              <View className="flex-row items-center bg-ledger-card rounded-xl px-3 border border-ledger-border-strong min-h-touch">
                <Text className="text-pos-base font-bold text-ledger-muted mr-1.5">Reason:</Text>
                <TextInput
                  className="flex-1 text-pos-base font-semibold text-ledger-ink py-2"
                  value={tender.reason || ''}
                  placeholder="VIP, Management, or House"
                  placeholderTextColor="#706864"
                  onChangeText={(val) => {
                    onUpdateTender(tender.id, { reason: val });
                  }}
                />
              </View>
            )}
          </View>
        );
      })}

      {/* Add Tender Buttons */}
      <View className="mt-1">
        <Text className="text-pos-base font-bold text-ledger-muted mb-2">
          + Add Payment Tender:
        </Text>
        <View className="flex-row gap-2 flex-wrap">
          <Pressable
            onPress={() => addTenderWithMethod('cash')}
            className="flex-row items-center gap-1.5 bg-ledger-card px-3.5 py-2.5 rounded-xl border border-ledger-border-strong min-h-touch active:scale-[0.985] active:opacity-90"
          >
            <Banknote size={16} color="#810021" />
            <Text className="text-pos-base font-extrabold text-ledger-ink">+ Cash</Text>
          </Pressable>

          <Pressable
            onPress={() => addTenderWithMethod('gcash')}
            className="flex-row items-center gap-1.5 bg-ledger-card px-3.5 py-2.5 rounded-xl border border-ledger-border-strong min-h-touch active:scale-[0.985] active:opacity-90"
          >
            <QrCode size={16} color="#810021" />
            <Text className="text-pos-base font-extrabold text-ledger-ink">+ GCash</Text>
          </Pressable>

          <Pressable
            onPress={() => addTenderWithMethod('bank_transfer')}
            className="flex-row items-center gap-1.5 bg-ledger-card px-3.5 py-2.5 rounded-xl border border-ledger-border-strong min-h-touch active:scale-[0.985] active:opacity-90"
          >
            <Building2 size={16} color="#810021" />
            <Text className="text-pos-base font-extrabold text-ledger-ink">
              + Bank Transfer (QR)
            </Text>
          </Pressable>

          <Pressable
            onPress={() => addTenderWithMethod('card')}
            className="flex-row items-center gap-1.5 bg-ledger-card px-3.5 py-2.5 rounded-xl border border-ledger-border-strong min-h-touch active:scale-[0.985] active:opacity-90"
          >
            <CreditCard size={16} color="#1A1617" />
            <Text className="text-pos-base font-extrabold text-ledger-ink">+ Card</Text>
          </Pressable>

          <Pressable
            onPress={() => addTenderWithMethod('comp')}
            className="flex-row items-center gap-1.5 bg-ledger-card px-3.5 py-2.5 rounded-xl border border-ledger-border-strong min-h-touch active:scale-[0.985] active:opacity-90"
          >
            <Gift size={16} color="#810021" />
            <Text className="text-pos-base font-extrabold text-ledger-ink">+ Comp</Text>
          </Pressable>
        </View>
      </View>

      {/* Validation Errors banner */}
      {!validation.isValid && validation.errors.length > 0 && (
        <View className="mt-3 p-3 bg-status-error-subtle rounded-xl border border-status-error flex-row items-center gap-2">
          <AlertTriangle size={18} color="#9F1239" />
          <Text className="text-pos-base font-bold text-status-error flex-1">
            {validation.errors[0]}
          </Text>
        </View>
      )}
    </View>
  );
};
