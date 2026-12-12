import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Printer, CheckCircle2, ShieldCheck } from 'lucide-react-native';
import {
  ACCOUNTING_LABELS,
  VENUE_BRAND,
  formatCurrency,
  formatPaymentTenderLabel,
} from '@monks/shared';
import { computeRowVatSegregation } from '@/features/admin/data/api/financialSummary.api';
import type { SettledCheckItem } from '../../domain/check.types';

export interface CheckReceiptInspectorProps {
  selectedCheck: SettledCheckItem;
  isReprinting: boolean;
  reprintSuccess: boolean;
  onBrowserPrint: () => void;
  onReprintThermal: () => void;
  showInternalAuditBreakdown?: boolean;
  isReadOnly?: boolean;
}

export const CheckReceiptInspector: React.FC<CheckReceiptInspectorProps> = ({
  selectedCheck,
  isReprinting,
  reprintSuccess,
  onBrowserPrint,
  onReprintThermal,
  showInternalAuditBreakdown = false,
  isReadOnly = false,
}) => {
  const netSalesVatInc = Math.max(0, selectedCheck.total - selectedCheck.serviceCharge);
  const fnbNet = Math.max(0, netSalesVatInc - selectedCheck.corkageFee);
  const receiptVat = computeRowVatSegregation({
    fnbNet,
    discountAmount: selectedCheck.discountAmount,
    discountType: selectedCheck.discountType,
    paymentMethod: selectedCheck.paymentMethod,
    storedVatableSales: selectedCheck.auditVatableSales ?? selectedCheck.vatableSales,
    storedVatAmount: selectedCheck.auditVatAmount ?? selectedCheck.vatAmount,
    storedVatExemptSales: selectedCheck.auditVatExemptSales ?? selectedCheck.vatExemptSales,
  });
  const auditVat = showInternalAuditBreakdown ? receiptVat : null;
  const auditNetExVat = auditVat ? auditVat.vatableSales + auditVat.vatExemptSales : 0;
  const auditGross = Math.max(0, netSalesVatInc + selectedCheck.discountAmount);
  const auditReconciled = auditVat
    ? Math.abs(
        auditNetExVat +
          auditVat.vatAmount +
          selectedCheck.corkageFee +
          selectedCheck.serviceCharge -
          selectedCheck.total
      ) < 0.05
    : false;
  return (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      <View
        {...({ id: 'monks-check-receipt-printable' } as any)}
        className="rounded-2xl border border-[#E2DED6] bg-white p-4 sm:p-6 max-w-2xl mx-auto w-full"
      >
        {/* Top Bar with Single Primary Reprint Action */}
        <View className="flex-col sm:flex-row sm:flex-wrap items-start sm:items-center justify-between pb-4 border-b border-[#E2DED6] gap-3 print-hidden">
          <View className="sm:flex-1 min-w-0 w-full sm:w-auto">
            <View className="flex-row items-center gap-2 flex-wrap">
              <Text className="text-xl sm:text-2xl font-black text-[#1A1617] tracking-tight">
                Receipt {selectedCheck.checkNumber}
              </Text>
              {selectedCheck.billNumber ? (
                <View className="bg-[#F7F5F2] border border-[#E2DED6] px-2.5 py-0.5 rounded-full">
                  <Text className="text-base font-bold text-[#706864] uppercase">
                    {selectedCheck.billNumber}
                  </Text>
                </View>
              ) : null}
              <View className="bg-[#F7F5F2] border border-[#E2DED6] px-2.5 py-0.5 rounded-full">
                <Text className="text-base font-bold text-[#1A1617] uppercase">SETTLED</Text>
              </View>
              {selectedCheck.orderType === 'dine_in' &&
              selectedCheck.groupTabIds &&
              selectedCheck.groupTabIds.length > 0 ? (
                <View className="bg-[#F7F5F2] border border-[#810021]/30 px-2.5 py-0.5 rounded-full">
                  <Text className="text-base font-extrabold text-[#810021] uppercase">
                    TABLE GROUP PAY
                  </Text>
                </View>
              ) : selectedCheck.orderType === 'dine_in' &&
                selectedCheck.total === 0 &&
                selectedCheck.subtotal > 0 &&
                selectedCheck.paymentMethod !== 'COMP' ? (
                <View className="bg-[#F7F5F2] border border-[#E2DED6] px-2.5 py-0.5 rounded-full">
                  <Text className="text-base font-bold text-[#706864] uppercase">
                    PAID W/ TABLE
                  </Text>
                </View>
              ) : null}
            </View>
            <Text className="text-base text-[#706864] mt-1 tabular-nums">
              {new Date(selectedCheck.settledAt).toLocaleDateString()} · {selectedCheck.timestamp}
            </Text>
          </View>

          <View className="flex-row items-center gap-2 shrink-0 w-full sm:w-auto flex-wrap">
            {isReadOnly ? (
              <Pressable
                onPress={onBrowserPrint}
                className="flex-1 sm:flex-initial min-h-[48px] px-5 rounded-xl bg-[#810021] active:opacity-90 flex-row items-center justify-center gap-2"
                accessibilityRole="button"
                accessibilityLabel="Print or save check receipt as PDF"
              >
                <Printer size={18} color="#F7F5F2" />
                <Text className="text-base font-bold text-white">Print / Save PDF</Text>
              </Pressable>
            ) : (
              <>
                <Pressable
                  onPress={onBrowserPrint}
                  className="flex-1 sm:flex-initial min-h-[48px] px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 flex-row items-center justify-center gap-2"
                  accessibilityRole="button"
                  accessibilityLabel="Print or save check receipt as PDF"
                >
                  <Printer size={18} color="#1A1617" />
                  <Text className="text-base font-bold text-[#1A1617]">Print PDF</Text>
                </Pressable>
                <Pressable
                  onPress={onReprintThermal}
                  disabled={isReprinting}
                  className="flex-1 sm:flex-initial min-h-[48px] px-5 rounded-xl bg-[#810021] active:opacity-90 flex-row items-center justify-center gap-2"
                  accessibilityRole="button"
                  accessibilityLabel="Reprint thermal receipt"
                >
                  <Printer size={18} color="#F7F5F2" />
                  <Text className="text-base font-bold text-white">
                    {isReprinting ? 'Printing...' : 'Reprint Receipt'}
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </View>

        {/* Print-only Official Header */}
        <View className="print-only text-center pb-4 mb-4 border-b border-dashed border-stone-400">
          <Text className="text-xl font-bold text-center">{VENUE_BRAND.venueNameUpper}</Text>
          <Text className="text-xs text-center text-stone-500">
            Craft Cocktails &amp; Fine Jazz
          </Text>
          <Text className="text-xs text-center text-stone-500">
            Mobile: +63 917 833 3445 | @monksdreamjazz
          </Text>
          <Text className="text-xs text-center mt-1">
            Receipt: {selectedCheck.checkNumber} · Date:{' '}
            {new Date(selectedCheck.settledAt).toLocaleString()}
          </Text>
        </View>

        {reprintSuccess && (
          <View className="mt-4 p-3.5 bg-[#F7F5F2] border border-[#E2DED6] rounded-xl flex-row items-center gap-2 print-hidden">
            <CheckCircle2 size={18} color="#1F7A4C" />
            <Text className="text-base font-bold text-[#1F7A4C] flex-1">
              Signal sent! Receipt enqueued to POS Thermal Printer queue.
            </Text>
          </View>
        )}

        {/* Metadata Grid (Single-column on narrow widths, 2-column on sm+) */}
        <View className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5 p-4 rounded-2xl bg-[#F7F5F2] border border-[#E2DED6]">
          <View>
            <Text className="text-base font-semibold text-[#706864]">Guest / Customer</Text>
            <Text className="text-base font-bold text-[#1A1617] mt-0.5">
              {selectedCheck.guestName}
            </Text>
          </View>
          <View>
            <Text className="text-base font-semibold text-[#706864]">Destination</Text>
            <Text className="text-base font-bold text-[#1A1617] mt-0.5">
              {selectedCheck.tableOrRef}
            </Text>
          </View>
          <View>
            <Text className="text-base font-semibold text-[#706864]">Cashier in Charge</Text>
            <Text className="text-base font-bold text-[#1A1617] mt-0.5">
              {selectedCheck.cashierName}
            </Text>
          </View>
          <View>
            <Text className="text-base font-semibold text-[#706864]">Tender Captured</Text>
            {selectedCheck.tenders && selectedCheck.tenders.length > 0 ? (
              <View className="mt-1 flex-col gap-1">
                <Text className="text-base font-black text-[#810021]">SPLIT PAYMENT</Text>
                {selectedCheck.tenders.map((t, idx) => {
                  const m = (t.method || '').toLowerCase();
                  let label = m.toUpperCase();
                  if (m === 'cash') label = 'Cash';
                  else if (
                    m === 'gcash' ||
                    m === 'bank_transfer' ||
                    m === 'digital_wallet' ||
                    m === 'wallet'
                  ) {
                    const chLabel = formatPaymentTenderLabel({
                      paymentMethod: m,
                      paymentChannel: t.channel,
                      uppercase: false,
                    });
                    label = `${chLabel}${t.referenceNumber ? ` (#${t.referenceNumber})` : ''}`;
                  } else if (m === 'card') {
                    label = t.last4Digits ? `Card (**** ${t.last4Digits})` : 'Card';
                  } else if (m === 'comp') {
                    label = t.reason ? `Comp (${t.reason})` : 'Comp';
                  }
                  return (
                    <Text
                      key={t.id || idx}
                      className="text-base font-semibold text-[#1A1617] tabular-nums"
                    >
                      • {label}: {formatCurrency(t.amount)}
                    </Text>
                  );
                })}
              </View>
            ) : (
              <Text className="text-base font-bold text-[#810021] mt-0.5 tabular-nums">
                {formatPaymentTenderLabel({
                  paymentMethod: selectedCheck.paymentMethod,
                  paymentChannel: selectedCheck.paymentChannel,
                })}
                {selectedCheck.referenceNumber ? ` · REF #${selectedCheck.referenceNumber}` : ''}
              </Text>
            )}
          </View>
        </View>

        {/* Items Table */}
        <View className="mb-6">
          <Text className="text-base font-extrabold text-[#1A1617] mb-3 uppercase tracking-wider">
            Ordered Items &amp; Servings ({selectedCheck.itemsCount})
          </Text>
          {selectedCheck.items.length === 0 ? (
            <View className="py-4 border-y border-[#E2DED6] flex-row justify-between items-center">
              <Text className="text-base font-medium text-[#1A1617]">Settled Customer Bill</Text>
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                {formatCurrency(selectedCheck.subtotal)}
              </Text>
            </View>
          ) : (
            <View className="divide-y divide-[#E2DED6] border-y border-[#E2DED6]">
              {selectedCheck.items.map((it, idx) => (
                <View
                  key={it.id || idx}
                  className="py-3 flex-row items-center justify-between gap-2"
                >
                  <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
                    <View className="w-8 h-8 rounded-lg bg-[#F7F5F2] border border-[#E2DED6] items-center justify-center shrink-0">
                      <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                        {it.quantity}x
                      </Text>
                    </View>
                    <View className="flex-1 min-w-0">
                      <Text className="text-base font-bold text-[#1A1617]">{it.name}</Text>
                      <Text className="text-base font-medium text-[#706864] tabular-nums">
                        {it.quantity} × @{formatCurrency(it.unitPrice)}
                      </Text>
                      {it.modifiers && it.modifiers.length > 0 && (
                        <Text className="text-base text-[#810021] font-semibold">
                          + {it.modifiers.join(', ')}
                        </Text>
                      )}
                      {it.notes && (
                        <Text className="text-base text-[#706864] italic">{it.notes}</Text>
                      )}
                    </View>
                  </View>
                  <Text className="text-base font-black text-[#1A1617] tabular-nums shrink-0">
                    {formatCurrency(it.subtotal)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Financial Breakdown */}
        <View className="space-y-2.5 pt-4 border-t-2 border-stone-900">
          <View className="flex-row justify-between items-center">
            <Text className="text-base font-semibold text-stone-600">Items Subtotal</Text>
            <Text className="text-base font-bold text-stone-900">
              {formatCurrency(selectedCheck.subtotal)}
            </Text>
          </View>

          {selectedCheck.discountAmount > 0 && (
            <>
              <View className="flex-row justify-between items-center">
                <Text className="text-base font-semibold text-rose-600">
                  {selectedCheck.discountType === 'SENIOR_CITIZEN'
                    ? 'Senior Citizen Discount'
                    : selectedCheck.discountType === 'PWD'
                      ? 'PWD Discount'
                      : selectedCheck.discountType === 'COMP'
                        ? 'House Comp (100%)'
                        : 'Discounts & Promos'}
                </Text>
                <Text className="text-base font-bold text-rose-600">
                  -{formatCurrency(selectedCheck.discountAmount)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center">
                <Text className="text-base font-semibold text-stone-600">Net After Discount</Text>
                <Text className="text-base font-bold text-stone-900">
                  {formatCurrency(
                    Math.max(0, selectedCheck.subtotal - selectedCheck.discountAmount)
                  )}
                </Text>
              </View>
            </>
          )}

          {selectedCheck.corkageFee > 0 && (
            <View className="flex-row justify-between items-center">
              <Text className="text-base font-semibold text-stone-600">Corkage Fee</Text>
              <Text className="text-base font-bold text-stone-900">
                {formatCurrency(selectedCheck.corkageFee)}
              </Text>
            </View>
          )}

          <View className="flex-row justify-between items-center">
            <Text className="text-base font-semibold text-stone-600">
              Service Charge {selectedCheck.serviceCharge > 0 ? '' : '(None)'}
            </Text>
            <Text className="text-base font-bold text-stone-900">
              {formatCurrency(selectedCheck.serviceCharge)}
            </Text>
          </View>

          <View className="pt-2 mt-1 border-t border-dashed border-[#E2DED6] space-y-1">
            <View className="flex-row justify-between items-center">
              <Text className="text-base font-medium text-[#706864]">(V) VATable Sales</Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {formatCurrency(receiptVat.vatableSales)}
              </Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-base font-medium text-[#706864]">12% VAT Amount</Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {formatCurrency(receiptVat.vatAmount)}
              </Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-base font-medium text-[#706864]">(E) VAT-Exempt Sales</Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {formatCurrency(receiptVat.vatExemptSales)}
              </Text>
            </View>
            <View className="flex-row justify-between items-center">
              <Text className="text-base font-medium text-[#706864]">(Z) Zero-Rated Sales</Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {formatCurrency(0)}
              </Text>
            </View>
          </View>

          {Boolean(selectedCheck.seniorPwdId) && (
            <View className="flex-row flex-wrap justify-between items-center py-2 px-3 bg-[#F7F5F2] rounded-lg border border-[#E2DED6] gap-2">
              <Text className="text-base font-semibold text-[#1A1617]">
                ID: {selectedCheck.seniorPwdId}
              </Text>
              <Text className="text-base font-bold text-[#810021]">
                {selectedCheck.seniorPwdName || 'Cardholder'}
              </Text>
            </View>
          )}

          <View className="flex-row justify-between items-center pt-3 border-t border-[#E2DED6]">
            <Text className="text-xl font-black text-[#1A1617]">Grand Total Settled</Text>
            <Text className="text-2xl font-black text-[#810021] tabular-nums">
              {formatCurrency(selectedCheck.total)}
            </Text>
          </View>
        </View>

        {/* Internal-Only Accounting Audit Breakdown (Never Shown in Printed / Thermal Receipts) */}
        {showInternalAuditBreakdown && auditVat && (
          <View className="mt-6 rounded-2xl border border-[#E2DED6] bg-[#F7F5F2] p-4 sm:p-5 print-hidden">
            <View className="flex-row items-center justify-between flex-wrap gap-2 pb-3 mb-3 border-b border-[#E2DED6]">
              <View className="flex-row items-center gap-2 shrink-0">
                <ShieldCheck size={18} color="#810021" />
                <Text className="text-base font-extrabold uppercase tracking-wider text-[#810021]">
                  Internal Accounting Breakdown
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 flex-wrap">
                <View className="px-2.5 py-0.5 rounded-full bg-white border border-[#E2DED6]">
                  <Text className="text-base font-bold text-[#1A1617]">
                    {ACCOUNTING_LABELS.vatBadge12}
                  </Text>
                </View>
                {auditReconciled && (
                  <View className="px-2.5 py-0.5 rounded-full bg-[#810021]">
                    <Text className="text-base font-bold text-white">Balanced</Text>
                  </View>
                )}
              </View>
            </View>

            <View className="space-y-1.5">
              <View className="flex-row justify-between gap-2">
                <Text className="text-base text-[#706864] flex-1">
                  {ACCOUNTING_LABELS.grossSalesVatInc}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                  {formatCurrency(auditGross)}
                </Text>
              </View>
              <View className="flex-row justify-between gap-2">
                <Text className="text-base text-[#706864] flex-1">
                  {selectedCheck.discountType === 'COMP' || selectedCheck.paymentMethod === 'comp'
                    ? ACCOUNTING_LABELS.lessHouseComps
                    : `Less: Discount (${selectedCheck.discountType || 'NONE'})`}
                </Text>
                <Text className="text-base font-bold text-[#810021] tabular-nums">
                  -{formatCurrency(selectedCheck.discountAmount)}
                </Text>
              </View>
              <View className="flex-row justify-between gap-2 pt-1.5 border-t border-[#E2DED6]">
                <Text className="text-base font-bold text-[#1A1617] flex-1">
                  {ACCOUNTING_LABELS.totalSalesVatInc}
                </Text>
                <Text className="text-base font-black text-[#1A1617] tabular-nums">
                  {formatCurrency(netSalesVatInc)}
                </Text>
              </View>
              <View className="flex-row justify-between gap-2">
                <Text className="text-base text-[#706864] flex-1">{ACCOUNTING_LABELS.lessVat}</Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                  {auditVat.vatAmount > 0
                    ? `-${formatCurrency(auditVat.vatAmount)}`
                    : formatCurrency(0)}
                </Text>
              </View>
              <View className="flex-row justify-between gap-2">
                <Text className="text-base font-bold text-[#1A1617] flex-1">
                  {ACCOUNTING_LABELS.netSalesVatableNetOfVat}
                </Text>
                <Text className="text-base font-black text-[#1A1617] tabular-nums">
                  {formatCurrency(auditNetExVat)}
                </Text>
              </View>
              {auditVat.vatExemptSales > 0 && (
                <>
                  <View className="flex-row justify-between gap-2 pl-3">
                    <Text className="text-base text-[#706864] flex-1">
                      {ACCOUNTING_LABELS.birVatableSales}
                    </Text>
                    <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                      {formatCurrency(auditVat.vatableSales)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between gap-2 pl-3">
                    <Text className="text-base text-[#706864] flex-1">
                      {ACCOUNTING_LABELS.birVatExemptSales}
                    </Text>
                    <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                      {formatCurrency(auditVat.vatExemptSales)}
                    </Text>
                  </View>
                </>
              )}
              <View className="flex-row justify-between gap-2">
                <Text className="text-base text-[#706864] flex-1">
                  {ACCOUNTING_LABELS.addVat12}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                  +{formatCurrency(auditVat.vatAmount)}
                </Text>
              </View>
              {selectedCheck.corkageFee > 0 && (
                <View className="flex-row justify-between gap-2">
                  <Text className="text-base text-[#706864] flex-1">
                    {ACCOUNTING_LABELS.addCorkage}
                  </Text>
                  <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                    +{formatCurrency(selectedCheck.corkageFee)}
                  </Text>
                </View>
              )}
              <View className="flex-row justify-between gap-2">
                <Text className="text-base text-[#706864] flex-1">
                  {selectedCheck.serviceCharge > 0
                    ? ACCOUNTING_LABELS.addServiceCharge10
                    : 'Service Charge (None)'}
                </Text>
                <Text className="text-base font-bold text-[#810021] tabular-nums">
                  +{formatCurrency(selectedCheck.serviceCharge)}
                </Text>
              </View>
              <View className="flex-row justify-between gap-2 pt-2 mt-1 border-t border-[#E2DED6]">
                <Text className="text-base font-black text-[#1A1617] flex-1">
                  {ACCOUNTING_LABELS.totalAmountDue}
                </Text>
                <Text className="text-base font-black text-[#810021] tabular-nums">
                  {formatCurrency(selectedCheck.total)}
                </Text>
              </View>
            </View>
            <Text className="mt-2.5 text-base text-[#706864]">
              Internal verification view only — omitted from customer &amp; printed receipts.
            </Text>
          </View>
        )}

        {/* Print Footer */}
        <View className="print-only text-center pt-6 mt-6 border-t border-dashed border-stone-400">
          <Text className="text-xs font-bold text-stone-800 tracking-wider">
            "WRITING ABOUT MUSIC IS LIKE DANCING ABOUT ARCHITECTURE"
          </Text>
          <Text className="text-xs text-stone-500 italic mt-0.5">— THELONIOUS MONK —</Text>
          <Text className="text-xs font-bold text-stone-900 tracking-widest mt-3">
            *** THIS IS NOT AN OFFICIAL RECEIPT YET ***
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};
