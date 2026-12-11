import React, { useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { TableItem, CustomerTab, TakeoutOrder } from '@/types/floor';
import {
  formatCurrency,
  buildDigitalPaymentChannel,
  formatPaymentTenderLabel,
} from '@monks/shared';
import { DiscountType } from '../../../utils/taxAndDiscountCalculator';
import { QrPaymentChannel } from '../../../data/qrPaymentChannels.api';
import { aggregateReceiptItems, usePrinterStationStore } from '@/features/printer';
import type { PaymentTender } from '../../../domain/splitTender.types';
import type { ServiceChargeChoice } from './billSettlement.types';

const MONKS_DREAM_LOGO = require('../../../../../../assets/monks-dream-logo-lockup.png');

interface BillThermalReceiptMockupProps {
  isTakeout: boolean;
  settlementMode?: 'single_tab' | 'entire_table' | 'selected_tabs';
  takeoutOrder?: TakeoutOrder | null;
  activeTab?: CustomerTab | null;
  table?: TableItem | null;
  operatingMode?: string;
  currentUserDisplayName?: string;
  rawItems: any[];
  subtotal: number;
  billing: any;
  discountType: DiscountType;
  discountLabel?: string;
  serviceCharge: number;
  serviceChargeChoice?: ServiceChargeChoice;
  grandTotal: number;
  tenderTabMode?: 'single' | 'split';
  splitTenders?: PaymentTender[];
  selectedMethod: string;
  selectedQrChannel: QrPaymentChannel | null;
  isRefNumberValid: boolean;
  referenceNumber: string;
  numericTendered: number;
  changeDue: number;
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  seniorPwdId: string;
  seniorPwdName: string;
}

export const BillThermalReceiptMockup: React.FC<BillThermalReceiptMockupProps> = ({
  isTakeout,
  settlementMode = 'single_tab',
  takeoutOrder,
  activeTab,
  table,
  operatingMode,
  currentUserDisplayName,
  rawItems,
  subtotal,
  billing,
  discountType,
  discountLabel,
  serviceCharge,
  serviceChargeChoice,
  grandTotal,
  tenderTabMode = 'single',
  splitTenders = [],
  selectedMethod,
  selectedQrChannel,
  isRefNumberValid,
  referenceNumber,
  numericTendered,
  changeDue,
  vatableSales,
  vatAmount,
  vatExemptSales,
  seniorPwdId,
  seniorPwdName,
}) => {
  const displayItems = useMemo(() => aggregateReceiptItems(rawItems), [rawItems]);
  const { paperWidth, setPaperWidth } = usePrinterStationStore();
  const is58mm = paperWidth === '58mm' || paperWidth === '57mm';
  const is57mm = is58mm; // Alias for backward compatibility across slip layout computations

  const dividerDash = is58mm
    ? '--------------------------------'
    : '------------------------------------------------';
  const dividerEqual = is58mm
    ? '================================'
    : '================================================';

  return (
    <View className="w-full lg:w-[390px] items-center">
      {/* Paper Width Switcher */}
      <View className="flex-row flex-wrap items-center justify-center gap-2 mb-3 w-full">
        <Pressable
          onPress={() => setPaperWidth('58mm')}
          className={`min-h-touch px-3.5 py-2 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
            is58mm ? 'bg-velvet border-velvet' : 'bg-ledger-surface border-ledger-border'
          }`}
        >
          <Text
            className={`text-pos-base font-bold ${
              is58mm ? 'text-ledger-surface' : 'text-ledger-muted'
            }`}
          >
            58mm Compact (Default)
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setPaperWidth('80mm')}
          className={`min-h-touch px-3.5 py-2 rounded-xl border justify-center items-center active:scale-[0.985] active:opacity-90 ${
            !is58mm ? 'bg-velvet border-velvet' : 'bg-ledger-surface border-ledger-border'
          }`}
        >
          <Text
            className={`text-pos-base font-bold ${
              !is58mm ? 'text-ledger-surface' : 'text-ledger-muted'
            }`}
          >
            80mm Standard
          </Text>
        </Pressable>
      </View>

      <View
        className={`bg-white border border-ledger-border rounded-xl p-4 w-full ${
          is58mm ? 'max-w-[300px]' : 'max-w-[380px]'
        }`}
      >
        {/* Receipt Header with Combined Logo Lockup */}
        <View className="items-center mb-1.5">
          <Image
            source={MONKS_DREAM_LOGO}
            style={{ width: is57mm ? 165 : 200, height: is57mm ? 55 : 67, marginBottom: 4 }}
            contentFit="contain"
          />
          <Text className="font-mono text-[12px] font-bold text-ledger-ink tracking-wide">
            Jazz Cafe and Bar
          </Text>
          <Text className="font-mono text-[11px] text-ledger-muted">
            Craft Cocktails &amp; Fine Jazz
          </Text>
          <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
            Mobile: +63 917 833 3445
          </Text>
        </View>
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerDash}
        </Text>

        {/* Metadata */}
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] font-extrabold text-ledger-ink tabular-nums">
            {isTakeout
              ? `BILL #: ${takeoutOrder?.billNumber || takeoutOrder?.ticketNumber || 'PENDING'}`
              : `BILL #: ${activeTab?.billNumber || 'PENDING'}`}
          </Text>
        </View>

        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
            DATE:{' '}
            {new Date().toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
              year: 'numeric',
            })}
          </Text>
          <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
            TIME: {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>

        {is57mm ? (
          <>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-ink">
                {isTakeout
                  ? `TAKEOUT: #${takeoutOrder?.ticketNumber}`
                  : `TABLE: ${table?.code ? `Table ${table.code}` : 'Floor'}`}
              </Text>
            </View>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-ink">
                TAB:{' '}
                {isTakeout
                  ? takeoutOrder?.customerName || 'Walk-in'
                  : settlementMode === 'entire_table' || settlementMode === 'selected_tabs'
                    ? `Selected (${table?.tabs?.filter((t) => t.status === 'open').length || 1}+) Tabs`
                    : activeTab?.guestName || 'Table Guest'}
              </Text>
            </View>
          </>
        ) : (
          <View className="flex-row justify-between items-center gap-2">
            <Text className="font-mono text-[11px] text-ledger-ink">
              {isTakeout
                ? `TAKEOUT: #${takeoutOrder?.ticketNumber}`
                : `TABLE: ${table?.code ? `Table ${table.code}` : 'Floor'}`}
            </Text>
            <Text className="font-mono text-[11px] text-ledger-ink">
              TAB:{' '}
              {isTakeout
                ? takeoutOrder?.customerName || 'Walk-in'
                : settlementMode === 'entire_table' || settlementMode === 'selected_tabs'
                  ? `Selected (${table?.tabs?.filter((t) => t.status === 'open').length || 1}+) Tabs`
                  : activeTab?.guestName || 'Table Guest'}
            </Text>
          </View>
        )}

        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-ink">
            STAFF: {currentUserDisplayName || 'Cashier'}
          </Text>
          {!is57mm && (
            <Text className="font-mono text-[11px] text-ledger-ink">TERMINAL: TILL-1</Text>
          )}
        </View>

        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerEqual}
        </Text>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] font-extrabold text-ledger-ink">
            QTY DESCRIPTION
          </Text>
          <Text className="font-mono text-[11px] font-extrabold text-ledger-ink">AMOUNT (PHP)</Text>
        </View>
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerEqual}
        </Text>

        {/* Itemized Line Items (Aggregated across rounds) */}
        {displayItems.map((item, idx) => {
          const parsedMods: Array<{ label: string; unitDelta: number }> = (
            item.modifiers ?? []
          ).map((mod: string) => {
            const match = mod.match(/^(.*?)\s*\(\+?(?:₱|P|PHP\s*)?([\d,]+(?:\.\d+)?)\)\s*$/i);
            if (!match) return { label: mod, unitDelta: 0 };
            return {
              label: match[1].trim(),
              unitDelta: parseFloat(match[2].replace(/,/g, '')) || 0,
            };
          });
          const qty = Number(item.quantity || 1);
          const lineTotal = Number(item.unitPrice || 0) * qty;
          const modTotal = parsedMods.reduce(
            (sum: number, m: { label: string; unitDelta: number }) => sum + m.unitDelta * qty,
            0
          );
          const baseLineTotal =
            modTotal > 0 && lineTotal >= modTotal ? lineTotal - modTotal : lineTotal;
          const baseUnitPrice = qty > 0 ? baseLineTotal / qty : baseLineTotal;

          return (
            <View key={idx} className="mb-1.5">
              <Text className="font-mono text-[12px] font-bold text-ledger-ink max-w-full">
                {qty}x {item.productName}
              </Text>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
                  {'   '}
                  {qty} x @{formatCurrency(baseUnitPrice)}
                </Text>
                <Text className="font-mono text-[12px] font-bold text-ledger-ink tabular-nums">
                  {formatCurrency(baseLineTotal)}
                </Text>
              </View>
              {parsedMods.map((mod, mIdx) => (
                <View key={mIdx} className="flex-row justify-between items-center gap-2">
                  <Text className="font-mono text-[11px] text-velvet font-semibold flex-1">
                    {'   '}+ {mod.label}
                    {mod.unitDelta > 0 ? ` (@${formatCurrency(mod.unitDelta)})` : ''}
                  </Text>
                  {mod.unitDelta > 0 ? (
                    <Text className="font-mono text-[11px] text-velvet font-semibold tabular-nums">
                      +{formatCurrency(mod.unitDelta * qty)}
                    </Text>
                  ) : null}
                </View>
              ))}
              {item.notes ? (
                <Text className="font-mono text-[11px] text-ledger-muted">
                  {' '}
                  &gt;&gt; Note: {item.notes}
                </Text>
              ) : null}
            </View>
          );
        })}

        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerDash}
        </Text>

        {/* Financial Summary */}
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-ink">
            {is57mm ? 'ITEMS SUBTOTAL:' : 'ITEMS SUBTOTAL (Gross):'}
          </Text>
          <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
            {formatCurrency(subtotal)}
          </Text>
        </View>

        {billing.totalDiscountAmount > 0 ? (
          <>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-ink">
                LESS: {(discountLabel || 'DISCOUNT').toUpperCase()}:
              </Text>
              <Text className="font-mono text-[11px] text-status-error tabular-nums">
                -{formatCurrency(billing.totalDiscountAmount)}
              </Text>
            </View>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-ink">NET AFTER DISCOUNT:</Text>
              <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
                {formatCurrency(
                  billing.netAfterDiscount ?? Math.max(0, subtotal - billing.totalDiscountAmount)
                )}
              </Text>
            </View>
          </>
        ) : null}

        {billing.corkageAmount > 0 ? (
          <View className="flex-row justify-between items-center gap-2">
            <Text className="font-mono text-[11px] text-ledger-ink">CORKAGE FEE:</Text>
            <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
              {formatCurrency(billing.corkageAmount)}
            </Text>
          </View>
        ) : null}

        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-ink">
            {serviceCharge > 0
              ? `SERVICE CHARGE (${billing.serviceChargeRate || 10}%):`
              : serviceChargeChoice === null
                ? 'SERVICE CHARGE (SELECT):'
                : 'SERVICE CHARGE (NONE):'}
          </Text>
          <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
            {formatCurrency(serviceCharge)}
          </Text>
        </View>

        {/* 4-Line BIR VAT Breakdown (Always visible in settlement preview) */}
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerDash}
        </Text>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-muted">(V) VATable Sale:</Text>
          <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
            {formatCurrency(vatableSales)}
          </Text>
        </View>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-muted">12% VAT Amount:</Text>
          <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
            {formatCurrency(vatAmount)}
          </Text>
        </View>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-muted">(E) VAT-Exempt Sale:</Text>
          <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
            {formatCurrency(vatExemptSales)}
          </Text>
        </View>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-muted">(Z) Zero-Rated Sale:</Text>
          <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
            {formatCurrency(0)}
          </Text>
        </View>

        {/* Bold Grand Total */}
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerEqual}
        </Text>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-pos-base font-black text-ledger-ink">
            {is57mm ? 'TOTAL DUE:' : 'TOTAL AMOUNT DUE:'}
          </Text>
          <Text className="font-mono text-pos-base font-black text-velvet tabular-nums">
            {formatCurrency(grandTotal)}
          </Text>
        </View>
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerEqual}
        </Text>

        {/* Payment Details */}
        {tenderTabMode === 'split' ? (
          <>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-ink">PAYMENT METHOD:</Text>
              <Text className="font-mono text-[11px] font-extrabold text-velvet">
                SPLIT ({splitTenders.length})
              </Text>
            </View>
            {splitTenders.map((t, idx) => {
              const isDigital =
                t.method === 'gcash' ||
                t.method === 'bank_transfer' ||
                t.method === 'digital_wallet';
              const tenderLabel = isDigital
                ? formatPaymentTenderLabel({
                    paymentMethod: t.method,
                    paymentChannel:
                      t.method === 'gcash' || t.method === 'bank_transfer'
                        ? buildDigitalPaymentChannel(t.method, t.channel)
                        : t.channel,
                  })
                : t.method.toUpperCase();
              return (
                <View key={t.id || idx} className="flex-row justify-between items-center gap-2">
                  <Text className="font-mono text-[11px] text-ledger-muted flex-1">
                    • {tenderLabel}
                    {isDigital && t.referenceNumber ? ` (#${t.referenceNumber})` : ''}
                    {t.method === 'card' && t.last4Digits ? ` (*${t.last4Digits})` : ''}:
                  </Text>
                  <Text className="font-mono text-[11px] text-ledger-muted tabular-nums">
                    {formatCurrency(t.amount)}
                  </Text>
                </View>
              );
            })}
            {changeDue > 0 && (
              <View className="flex-row justify-between items-center gap-2">
                <Text className="font-mono text-[11px] text-ledger-ink">CASH CHANGE DUE:</Text>
                <Text className="font-mono text-[11px] font-extrabold text-status-ready tabular-nums">
                  {formatCurrency(changeDue)}
                </Text>
              </View>
            )}
          </>
        ) : (
          <>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-ink">PAYMENT METHOD:</Text>
              <Text className="font-mono text-[11px] font-extrabold text-ledger-ink">
                {selectedMethod === 'gcash' || selectedMethod === 'bank_transfer'
                  ? formatPaymentTenderLabel({
                      paymentMethod: selectedMethod,
                      paymentChannel: buildDigitalPaymentChannel(
                        selectedMethod,
                        selectedQrChannel?.name
                      ),
                    })
                  : selectedMethod === 'digital_wallet'
                    ? formatPaymentTenderLabel({
                        paymentMethod: selectedMethod,
                        paymentChannel: selectedQrChannel?.name,
                      })
                    : selectedMethod.toUpperCase()}
              </Text>
            </View>

            {selectedMethod === 'gcash' ||
            selectedMethod === 'bank_transfer' ||
            selectedMethod === 'digital_wallet' ? (
              <View className="flex-row justify-between items-center gap-2">
                <Text className="font-mono text-[11px] text-ledger-ink">REFERENCE NO:</Text>
                <Text
                  className={`font-mono text-[11px] tabular-nums ${
                    !isRefNumberValid ? 'text-status-error font-extrabold' : 'text-ledger-ink'
                  }`}
                >
                  {isRefNumberValid ? `#${referenceNumber}` : 'REQUIRED (4-DIGIT)'}
                </Text>
              </View>
            ) : null}

            {selectedMethod === 'cash' ? (
              <>
                <View className="flex-row justify-between items-center gap-2">
                  <Text className="font-mono text-[11px] text-ledger-ink">CASH TENDERED:</Text>
                  <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
                    {formatCurrency(numericTendered)}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center gap-2">
                  <Text className="font-mono text-[11px] text-ledger-ink">CHANGE DUE:</Text>
                  <Text className="font-mono text-[11px] font-extrabold text-status-ready tabular-nums">
                    {formatCurrency(changeDue)}
                  </Text>
                </View>
              </>
            ) : (
              <View className="flex-row justify-between items-center gap-2">
                <Text className="font-mono text-[11px] text-ledger-ink">AMOUNT PAID:</Text>
                <Text className="font-mono text-[11px] text-ledger-ink tabular-nums">
                  {formatCurrency(grandTotal)}
                </Text>
              </View>
            )}
          </>
        )}

        {discountType === 'SENIOR_CITIZEN' || discountType === 'PWD' ? (
          <>
            <Text
              className="font-mono text-[11px] text-ledger-subtle text-center my-1"
              numberOfLines={1}
            >
              {dividerDash}
            </Text>
            <Text className="font-mono text-[11px] font-bold text-ledger-ink mb-0.5">
              BENEFICIARY INFORMATION:
            </Text>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-muted"> TYPE / ID NO:</Text>
              <Text className="font-mono text-[11px] font-bold text-ledger-muted tabular-nums">
                {discountType === 'SENIOR_CITIZEN' ? 'OSCA' : 'PWD'} #{seniorPwdId || 'REQUIRED'}
              </Text>
            </View>
            <View className="flex-row justify-between items-center gap-2">
              <Text className="font-mono text-[11px] text-ledger-muted"> NAME:</Text>
              <Text className="font-mono text-[11px] font-bold text-ledger-muted">
                {(seniorPwdName || 'REQUIRED').toUpperCase()}
              </Text>
            </View>
            <View className="flex-row justify-between items-center gap-2 mt-1">
              <Text className="font-mono text-[11px] text-ledger-muted"> SIGNATURE:</Text>
              <Text className="font-mono text-[11px] text-ledger-muted">
                ______________________
              </Text>
            </View>
          </>
        ) : null}

        {/* Item Count & Cultural Notice */}
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerDash}
        </Text>
        <View className="flex-row justify-between items-center gap-2">
          <Text className="font-mono text-[11px] text-ledger-ink">Number of Items:</Text>
          <Text className="font-mono text-[11px] font-extrabold text-ledger-ink tabular-nums">
            {displayItems.reduce((sum, it) => sum + Math.max(0, Number(it.quantity || 1)), 0)}
          </Text>
        </View>
        <Text
          className="font-mono text-[11px] text-ledger-subtle text-center my-1"
          numberOfLines={1}
        >
          {dividerDash}
        </Text>
        <View className="items-center my-1">
          <Text className="font-mono text-[11px] font-extrabold text-ledger-ink tracking-wide">
            THIS IS NOT AN OFFICIAL RECEIPT
          </Text>
          <Text className="font-mono text-[11px] font-extrabold text-ledger-ink tracking-wide">
            YET
          </Text>
        </View>
      </View>
    </View>
  );
};
