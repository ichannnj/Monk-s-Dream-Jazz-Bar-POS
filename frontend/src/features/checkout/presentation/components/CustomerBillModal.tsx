import React, { useMemo, useState } from 'react';
import { View, Text, Modal, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { X, Printer, CreditCard, QrCode } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { useBackOverlay, useDeviceSafeArea } from '@/features/shared';
import { aggregateReceiptItems } from '@/features/printer';
import { calculateTabBilling, roundPhp } from '../../utils/taxAndDiscountCalculator';
import type { QrPaymentChannel } from '../../data/qrPaymentChannels.api';

const MONKS_DREAM_LOGO = require('../../../../../assets/Monks Dream Logo files-02.png');

export interface CustomerBillModalProps {
  visible: boolean;
  onClose: () => void;
  tableName?: string;
  tabLabel?: string;
  serverName?: string;
  rawItems: any[];
  subtotal: number;
  vatableSales?: number;
  vatAmount?: number;
  vatExemptSales?: number;
  corkageAmount?: number;
  serviceCharge?: number;
  serviceChargeRate?: number;
  discountAmount?: number;
  discountLabel?: string;
  grandTotal: number;
  onPrintBill?: (previewWithServiceCharge?: boolean) => void;
  isPrintingBill?: boolean;
  onProceedToPay?: () => void;
  qrChannels?: QrPaymentChannel[];
}

export const CustomerBillModal: React.FC<CustomerBillModalProps> = ({
  visible,
  onClose,
  tableName = 'Floor',
  tabLabel = 'Guest Tab',
  serverName,
  rawItems,
  subtotal,
  vatableSales,
  vatAmount,
  vatExemptSales,
  corkageAmount = 0,
  serviceCharge = 0,
  serviceChargeRate = 10,
  discountAmount = 0,
  discountLabel,
  grandTotal,
  onPrintBill,
  isPrintingBill = false,
  onProceedToPay,
  qrChannels = [],
}) => {
  useBackOverlay(visible, onClose, { label: 'CustomerBillModal' });
  const { width, height } = useWindowDimensions();
  const insets = useDeviceSafeArea();
  const isLandscape = width > height && width >= 700;
  const isCompactHeight = height < 520;
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [previewWithSc, setPreviewWithSc] = useState<boolean>(true);

  const displayItems = useMemo(() => aggregateReceiptItems(rawItems), [rawItems]);

  const previewBilling = useMemo(() => {
    return calculateTabBilling(
      (rawItems || []).map((it, idx) => ({
        id: String(it.id || idx),
        productName: String(it.productName || it.name || 'Item'),
        unitPrice: Number(it.unitPrice ?? it.price ?? 0),
        quantity: Number(it.quantity ?? 1),
        stationTarget: (it.stationTarget as 'bar' | 'kitchen') || 'bar',
        categorySlug: it.categorySlug,
      })),
      {
        serviceChargeEnabled: previewWithSc,
        serviceChargeRate,
      }
    );
  }, [rawItems, previewWithSc, serviceChargeRate]);

  const effectiveServiceCharge = previewWithSc ? previewBilling.serviceCharge : serviceCharge;

  const effectiveGrandTotal = previewWithSc
    ? Math.max(0, roundPhp(subtotal - discountAmount + corkageAmount + effectiveServiceCharge))
    : grandTotal;

  const activeChannel = useMemo(() => {
    if (!qrChannels || qrChannels.length === 0) return null;
    return qrChannels.find((ch) => ch.id === selectedChannelId) || qrChannels[0];
  }, [qrChannels, selectedChannelId]);

  if (!visible) return null;

  const nowFormatted = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        className="flex-1 bg-black/60 justify-center items-center"
        style={{
          paddingTop: Math.max(isCompactHeight ? 8 : 16, insets.top + 4),
          paddingBottom: Math.max(isCompactHeight ? 8 : 16, insets.bottom + 4),
          paddingLeft: Math.max(isCompactHeight ? 8 : 16, insets.left + 4),
          paddingRight: Math.max(isCompactHeight ? 8 : 16, insets.right + 4),
        }}
      >
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Dismiss customer bill"
        />

        <View
          className={`w-full flex-1 bg-ledger-card rounded-3xl border border-ledger-border overflow-hidden ${
            isLandscape ? 'max-w-[860px]' : 'max-w-[560px]'
          } ${isCompactHeight ? 'max-h-[98%] p-3' : 'max-h-[94%] p-4 sm:p-5'}`}
        >
          {/* Top Navigation Bar */}
          <View className="flex-row items-center justify-between gap-3 pb-3 mb-3 border-b border-ledger-border">
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
              <View className="bg-velvet px-3 min-h-[40px] rounded-xl items-center justify-center shrink-0">
                <Text
                  className="text-pos-base font-extrabold text-ledger-surface"
                  numberOfLines={1}
                >
                  {tableName}
                </Text>
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-pos-lg font-extrabold text-ledger-ink" numberOfLines={1}>
                  {tabLabel}
                </Text>
                <Text className="text-pos-base font-medium text-ledger-muted" numberOfLines={1}>
                  Guest Bill Statement {serverName ? `• Server: ${serverName}` : ''}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              className="min-w-touch min-h-touch rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.98] active:opacity-90 shrink-0"
              accessibilityRole="button"
              accessibilityLabel="Close customer bill view"
            >
              <X size={20} color="#1A1617" />
            </Pressable>
          </View>

          {/* Main Body */}
          <View className={isLandscape ? 'flex-row gap-4 flex-1 min-h-0' : 'flex-1 min-h-0'}>
            {/* Left Column (Brand & Quick QR on landscape) */}
            {isLandscape ? (
              <View className="w-[240px] gap-3 shrink-0">
                <View className="bg-ledger-surface rounded-2xl border border-ledger-border p-3.5 items-center">
                  <Image
                    source={MONKS_DREAM_LOGO}
                    style={{ width: 96, height: 48, marginBottom: 6 }}
                    contentFit="contain"
                  />
                  <Text className="font-brand text-pos-lg font-extrabold text-ledger-ink tracking-wide">
                    MONK&apos;S DREAM
                  </Text>
                  <Text className="text-pos-base font-bold text-ledger-muted">
                    JAZZ BAR &amp; CAFE
                  </Text>
                  <View className="w-full h-px bg-ledger-border my-2.5" />
                  <Text className="text-pos-base font-semibold text-ledger-ink">
                    Table: {tableName}
                  </Text>
                  <Text className="text-pos-base font-semibold text-ledger-ink">
                    Tab: {tabLabel}
                  </Text>
                  <Text className="text-pos-base font-semibold text-ledger-muted tabular-nums">
                    Time: {nowFormatted}
                  </Text>
                </View>

                {/* Instant QR Scan Card for table-side customer payment */}
                {activeChannel && (
                  <View className="bg-ledger-surface rounded-2xl border border-ledger-border p-3.5 items-center">
                    <View className="flex-row items-center gap-1.5 mb-2">
                      <QrCode size={18} color="#810021" />
                      <Text className="text-pos-base font-extrabold text-velvet">Scan to Pay</Text>
                    </View>
                    <Image
                      source={{ uri: activeChannel.qr_image_url }}
                      style={{ width: 128, height: 128, borderRadius: 12, marginBottom: 8 }}
                      className="bg-ledger-card"
                      contentFit="contain"
                    />
                    <Text className="text-pos-base font-extrabold text-ledger-ink">
                      {activeChannel.name}
                    </Text>
                    <Text className="text-pos-base font-medium text-ledger-muted" numberOfLines={1}>
                      {activeChannel.account_name}
                    </Text>
                  </View>
                )}
              </View>
            ) : null}

            {/* Right Column: Itemized Order List & Financial Summary */}
            <ScrollView
              className="flex-1"
              contentContainerClassName="pb-4"
              showsVerticalScrollIndicator={false}
            >
              {/* Items List */}
              <View className="bg-ledger-surface rounded-2xl border border-ledger-border p-3.5 mb-3.5">
                {/* Desktop / Tablet Column Header (>= 640px) */}
                <View className="hidden sm:flex flex-row items-center pb-2 mb-2 border-b border-ledger-border gap-2">
                  <Text className="flex-[3] text-pos-base font-extrabold text-ledger-muted uppercase">
                    Item
                  </Text>
                  <Text className="flex-[0.8] text-pos-base font-extrabold text-ledger-muted uppercase text-center">
                    Qty
                  </Text>
                  <Text className="flex-[1.2] text-pos-base font-extrabold text-ledger-muted uppercase text-right">
                    Price
                  </Text>
                  <Text className="flex-[1.3] text-pos-base font-extrabold text-ledger-muted uppercase text-right">
                    Total
                  </Text>
                </View>

                {/* Narrow Phone Header (< 640px) */}
                <View className="flex sm:hidden flex-row justify-between items-center pb-2 mb-2 border-b border-ledger-border">
                  <Text className="text-pos-base font-extrabold text-ledger-muted uppercase">
                    Itemized Order
                  </Text>
                  <Text className="text-pos-base font-extrabold text-ledger-muted uppercase">
                    Total
                  </Text>
                </View>

                {displayItems.map((item, idx) => {
                  const parsedMods: Array<{ label: string; unitDelta: number }> = (
                    item.modifiers ?? []
                  ).map((mod: string) => {
                    const match = String(mod).match(
                      /^(.*?)\s*\(\+?(?:₱|P|PHP\s*)?([\d,]+(?:\.\d+)?)\)\s*$/i
                    );
                    if (!match) return { label: String(mod), unitDelta: 0 };
                    return {
                      label: match[1].trim(),
                      unitDelta: parseFloat(match[2].replace(/,/g, '')) || 0,
                    };
                  });
                  const qty = Number(item.quantity || 1);
                  const lineTotal = qty * Number(item.unitPrice || 0);
                  const modUnitSum = parsedMods.reduce((s, m) => s + m.unitDelta, 0);
                  const baseUnitPrice =
                    modUnitSum > 0 && Number(item.unitPrice || 0) >= modUnitSum
                      ? Number(item.unitPrice || 0) - modUnitSum
                      : Number(item.unitPrice || 0);

                  return (
                    <View
                      key={`${item.id}-${idx}`}
                      className="py-2.5 border-b border-ledger-border last:border-b-0"
                    >
                      {/* Narrow Phone Row (< 640px): Safe down to 320px */}
                      <View className="flex sm:hidden gap-1">
                        <View className="flex-row items-start justify-between gap-2">
                          <Text className="flex-1 min-w-0 text-pos-base font-bold text-ledger-ink">
                            {qty}× {item.productName}
                          </Text>
                          <Text className="text-pos-base font-extrabold text-ledger-ink tabular-nums shrink-0">
                            {formatCurrency(lineTotal)}
                          </Text>
                        </View>
                        <Text className="text-pos-base text-ledger-muted tabular-nums">
                          @ {formatCurrency(baseUnitPrice)} each
                        </Text>
                        {item.variantDescription ? (
                          <Text className="text-pos-base text-ledger-muted">
                            {item.variantDescription}
                          </Text>
                        ) : null}
                        {parsedMods.map((m, mIdx) => (
                          <Text key={mIdx} className="text-pos-base text-velvet font-semibold">
                            + {m.label}
                            {m.unitDelta > 0 ? ` (@${formatCurrency(m.unitDelta)})` : ''}
                          </Text>
                        ))}
                        {item.notes ? (
                          <Text className="text-pos-base text-ledger-muted">
                            Note: {item.notes}
                          </Text>
                        ) : null}
                      </View>

                      {/* Tablet / Desktop Flex Columns (>= 640px) */}
                      <View className="hidden sm:flex flex-row items-start gap-2">
                        <View className="flex-[3] min-w-0 pr-2">
                          <Text className="text-pos-base font-bold text-ledger-ink">
                            {item.productName}
                          </Text>
                          {item.variantDescription ? (
                            <Text className="text-pos-base text-ledger-muted">
                              {item.variantDescription}
                            </Text>
                          ) : null}
                          {parsedMods.map((m, mIdx) => (
                            <Text key={mIdx} className="text-pos-base text-velvet font-semibold">
                              + {m.label}
                              {m.unitDelta > 0 ? ` (@${formatCurrency(m.unitDelta)})` : ''}
                            </Text>
                          ))}
                          {item.notes ? (
                            <Text className="text-pos-base text-ledger-muted">
                              Note: {item.notes}
                            </Text>
                          ) : null}
                        </View>
                        <Text className="flex-[0.8] text-pos-base font-bold text-ledger-ink text-center tabular-nums">
                          {qty}×
                        </Text>
                        <Text className="flex-[1.2] text-pos-base font-semibold text-ledger-muted text-right tabular-nums">
                          {formatCurrency(baseUnitPrice)}
                        </Text>
                        <Text className="flex-[1.3] text-pos-base font-extrabold text-ledger-ink text-right tabular-nums">
                          {formatCurrency(lineTotal)}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </View>

              {/* Financial Calculation Breakdown */}
              <View className="bg-ledger-surface rounded-2xl border border-ledger-border p-3.5 gap-2">
                {/* Service Charge Preview Toggle for Guest Check */}
                <View className="flex-col sm:flex-row sm:items-center justify-between pb-2.5 mb-1 border-b border-ledger-border gap-2">
                  <Text className="text-pos-base font-bold text-ledger-ink">
                    Service Charge Preview
                  </Text>
                  <View className="flex-row gap-2">
                    <Pressable
                      onPress={() => setPreviewWithSc(false)}
                      className={`flex-1 sm:flex-none min-h-touch px-3.5 py-2 rounded-xl border items-center justify-center active:scale-[0.985] active:opacity-90 ${
                        !previewWithSc
                          ? 'bg-velvet border-velvet'
                          : 'bg-ledger-card border-ledger-border-strong'
                      }`}
                    >
                      <Text
                        className={`text-pos-base font-bold ${
                          !previewWithSc ? 'text-ledger-surface' : 'text-ledger-ink'
                        }`}
                      >
                        No SC (0%)
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setPreviewWithSc(true)}
                      className={`flex-1 sm:flex-none min-h-touch px-3.5 py-2 rounded-xl border items-center justify-center active:scale-[0.985] active:opacity-90 ${
                        previewWithSc
                          ? 'bg-velvet border-velvet'
                          : 'bg-ledger-card border-ledger-border-strong'
                      }`}
                    >
                      <Text
                        className={`text-pos-base font-bold ${
                          previewWithSc ? 'text-ledger-surface' : 'text-ledger-ink'
                        }`}
                      >
                        With SC ({serviceChargeRate}%)
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <View className="flex-row justify-between items-center gap-2">
                  <Text className="text-pos-base font-semibold text-ledger-muted">
                    Items Subtotal
                  </Text>
                  <Text className="text-pos-base font-bold text-ledger-ink tabular-nums">
                    {formatCurrency(subtotal)}
                  </Text>
                </View>

                {discountAmount > 0 && (
                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-pos-base font-semibold text-velvet">
                      {discountLabel || 'Applied Discount'}
                    </Text>
                    <Text className="text-pos-base font-bold text-velvet tabular-nums">
                      -{formatCurrency(discountAmount)}
                    </Text>
                  </View>
                )}

                {corkageAmount > 0 && (
                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-pos-base font-semibold text-ledger-muted">
                      Corkage Fee (20%)
                    </Text>
                    <Text className="text-pos-base font-bold text-ledger-ink tabular-nums">
                      +{formatCurrency(corkageAmount)}
                    </Text>
                  </View>
                )}

                <View className="flex-row justify-between items-center gap-2">
                  <Text className="text-pos-base font-semibold text-ledger-muted">
                    Service Charge ({previewWithSc ? `${serviceChargeRate}%` : 'None'})
                  </Text>
                  <Text className="text-pos-base font-bold text-ledger-ink tabular-nums">
                    {effectiveServiceCharge > 0
                      ? `+${formatCurrency(effectiveServiceCharge)}`
                      : formatCurrency(0)}
                  </Text>
                </View>

                <View className="bg-ledger-canvas rounded-xl border border-ledger-border p-3 my-1 gap-1.5">
                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-pos-base text-ledger-muted">(V) VATable Sales (12%)</Text>
                    <Text className="text-pos-base font-semibold text-ledger-ink tabular-nums">
                      {formatCurrency(vatableSales ?? 0)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between items-center gap-2">
                    <Text className="text-pos-base text-ledger-muted">12% VAT Amount</Text>
                    <Text className="text-pos-base font-semibold text-ledger-ink tabular-nums">
                      {formatCurrency(vatAmount ?? 0)}
                    </Text>
                  </View>
                  {(vatExemptSales ?? 0) > 0 && (
                    <View className="flex-row justify-between items-center gap-2">
                      <Text className="text-pos-base text-ledger-muted">(E) VAT-Exempt Sales</Text>
                      <Text className="text-pos-base font-semibold text-ledger-ink tabular-nums">
                        {formatCurrency(vatExemptSales ?? 0)}
                      </Text>
                    </View>
                  )}
                </View>

                {/* Grand Total Due */}
                <View className="flex-row justify-between items-center pt-2.5 mt-1 border-t border-ledger-border">
                  <Text className="text-pos-lg font-black text-ledger-ink">TOTAL DUE</Text>
                  <Text className="text-pos-2xl font-black text-velvet tabular-nums">
                    {formatCurrency(effectiveGrandTotal)}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>

          {/* Bottom Action Footer */}
          <View
            className={`flex-row flex-wrap items-center gap-2.5 border-t border-ledger-border mt-2 ${
              isCompactHeight ? 'pt-2' : 'pt-3'
            }`}
          >
            <Pressable
              onPress={onClose}
              className="min-h-touch min-w-[96px] px-4 py-3 rounded-xl bg-ledger-canvas border border-ledger-border-strong items-center justify-center active:scale-[0.985] active:opacity-90"
              accessibilityRole="button"
              accessibilityLabel="Back to table view"
            >
              <Text className="text-pos-base font-extrabold text-ledger-ink">Back</Text>
            </Pressable>

            {onPrintBill && (
              <Pressable
                onPress={() => onPrintBill(previewWithSc)}
                disabled={isPrintingBill}
                className={`min-h-touch px-4 py-3 rounded-xl bg-ledger-card border border-velvet flex-row items-center justify-center gap-2 active:scale-[0.985] active:opacity-90 ${
                  isPrintingBill ? 'opacity-60' : ''
                }`}
                accessibilityRole="button"
                accessibilityLabel="Print customer bill statement slip"
              >
                <Printer size={18} color="#810021" strokeWidth={2.2} />
                <Text className="text-pos-base font-extrabold text-velvet">
                  {isPrintingBill ? 'Printing...' : 'Print Slip'}
                </Text>
              </Pressable>
            )}

            {onProceedToPay && (
              <Pressable
                onPress={() => {
                  onClose();
                  onProceedToPay();
                }}
                className="flex-1 min-w-[200px] min-h-touch px-4 py-3 rounded-xl bg-velvet flex-row items-center justify-center gap-2 active:scale-[0.985] active:opacity-90"
                accessibilityRole="button"
                accessibilityLabel={`Proceed to settle payment for ${formatCurrency(effectiveGrandTotal)}`}
              >
                <CreditCard size={18} color="#F5F3EB" strokeWidth={2.4} />
                <Text className="text-pos-base font-extrabold text-ledger-surface tabular-nums">
                  Settle Tab · {formatCurrency(effectiveGrandTotal)}
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};
