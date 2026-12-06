import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { HelpCircle, Receipt, CheckCircle2, Sparkles } from 'lucide-react-native';
import { ACCOUNTING_LABELS } from '@monks/shared';
import { FEATURE_FLAGS, AnimatedNumber } from '@/features/shared';
import type { SalesTaxAndScBreakdown } from '../../domain/admin.types';
import type { DoorChargeLedger } from '@/features/events/domain/event.types';
import { AccountingTerminologyModal } from './AccountingTerminologyModal';
import { DoorChargePanel } from './DoorChargePanel';

interface SalesReconciliationCardProps {
  breakdown?: SalesTaxAndScBreakdown | null;
  doorChargeLedger?: DoorChargeLedger | null;
  totalCogs?: number;
  estimatedNetProfit?: number;
  periodLabel?: string;
  isReadOnly?: boolean;
  onPayoutSettled?: () => void;
}

function fmtPhp(value: number): string {
  return `₱${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const SalesReconciliationCard: React.FC<SalesReconciliationCardProps> = ({
  breakdown,
  doorChargeLedger,
  totalCogs = 0,
  estimatedNetProfit = 0,
  periodLabel,
  isReadOnly = false,
  onPayoutSettled,
}) => {
  const [isGlossaryOpen, setIsGlossaryOpen] = useState(false);

  const b: SalesTaxAndScBreakdown = breakdown || {
    grossSales: 0,
    discountTotal: 0,
    discountSeniorPwd: 0,
    discountPromoCustom: 0,
    discountComp: 0,
    discountOther: 0,
    netSalesVatInc: 0,
    fnbNetSales: 0,
    corkageTotal: 0,
    tipTotal: 0,
    vatableSales: 0,
    vatAmount: 0,
    vatExemptSales: 0,
    netSalesExVat: 0,
    isVatEstimated: true,
    serviceChargeTotal: 0,
    cafeServiceCharge: 0,
    eventServiceCharge: 0,
    scAppliedOrderCount: 0,
    scWaivedOrderCount: 0,
    totalCollected: 0,
  };

  const totalChecksScEvaluated = b.scAppliedOrderCount + b.scWaivedOrderCount;
  const scCapturePercent =
    totalChecksScEvaluated > 0
      ? Math.round((b.scAppliedOrderCount / totalChecksScEvaluated) * 100)
      : 0;

  const legacyCorkage = b.legacyCorkageTotal ?? 0;
  const bandDcShare = b.doorChargeBandShare ?? 0;
  const reconciledCheckSum =
    b.netSalesExVat + b.vatAmount + legacyCorkage + b.serviceChargeTotal + bandDcShare;
  const isReconciled = Math.abs(reconciledCheckSum - b.totalCollected) < 0.05;

  const profitMarginPercent =
    b.netSalesVatInc > 0 ? Math.round((estimatedNetProfit / b.netSalesVatInc) * 100) : 0;

  const nonCompDiscountTotal =
    (b.discountSeniorPwd || 0) + (b.discountPromoCustom || 0) + (b.discountOther || 0);

  return (
    <View className="w-full min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-xs overflow-hidden print-avoid-break">
      {/* Header Row */}
      <View className="flex-row items-center justify-between flex-wrap gap-3 mb-4">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-[210px]">
          <View className="w-9 h-9 rounded-xl bg-[#EFECE6] border border-stone-200 items-center justify-center shrink-0">
            <Receipt size={17} color="#810021" />
          </View>
          <View className="flex-1 min-w-0">
            <Text className="text-base sm:text-lg font-bold text-[#1A1617]">
              {ACCOUNTING_LABELS.breakdownTitle}
            </Text>
            <View className="flex-row items-center flex-wrap gap-1.5 mt-0.5">
              <View className="px-2 py-0.5 rounded-full bg-[#EFECE6] border border-stone-200">
                <Text className="text-[11px] font-bold text-[#810021]">
                  {ACCOUNTING_LABELS.vatBadge12}
                </Text>
              </View>
              <Text className="text-xs text-[#706864]">
                {ACCOUNTING_LABELS.vatInclusiveMenu}
                {periodLabel ? ` · ${periodLabel}` : ''}
              </Text>
            </View>
          </View>
        </View>

        <Pressable
          onPress={() => setIsGlossaryOpen(true)}
          accessibilityLabel="Open accounting terminology guide"
          className="min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-200 bg-[#EFECE6] flex-row items-center gap-1.5 active:bg-stone-200 print-hidden shrink-0"
        >
          <HelpCircle size={15} color="#810021" />
          <Text className="text-xs font-bold text-[#1A1617]">Terms &amp; Formulas</Text>
        </Pressable>
      </View>

      {/* Master Equation Strip (Mobile-Wrap Safe) */}
      <View className="rounded-xl bg-[#EFECE6] border border-stone-200/90 p-3 sm:p-3.5 mb-5">
        <View className="flex-row items-center justify-between flex-wrap gap-2 mb-2">
          <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#810021]">
            Reconciliation Formula
          </Text>
          {isReconciled && (
            <View className="flex-row items-center gap-1">
              <CheckCircle2 size={13} color="#810021" />
              <Text className="text-[11px] font-bold text-[#1A1617]">Balanced to Centavo</Text>
            </View>
          )}
        </View>

        <View className="flex-row flex-wrap items-center gap-1.5 sm:gap-2">
          <View className="px-2.5 py-1.5 rounded-lg bg-[#810021]">
            <Text className="text-xs font-black text-white">
              {ACCOUNTING_LABELS.totalAmountDue} {fmtPhp(b.totalCollected)}
            </Text>
          </View>
          <Text className="text-xs font-black text-[#706864]">=</Text>
          <View className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
            <Text className="text-xs font-bold text-[#1A1617]">
              {ACCOUNTING_LABELS.netSalesNetOfVat} {fmtPhp(b.netSalesExVat)}
            </Text>
          </View>
          <Text className="text-xs font-black text-[#706864]">+</Text>
          <View className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
            <Text className="text-xs font-bold text-[#1A1617]">
              {ACCOUNTING_LABELS.vatLabel} {fmtPhp(b.vatAmount)}
            </Text>
          </View>
          <Text className="text-xs font-black text-[#706864]">+</Text>
          <View className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
            <Text className="text-xs font-bold text-[#810021]">
              SC {fmtPhp(b.serviceChargeTotal)}
            </Text>
          </View>
          {b.corkageTotal > 0 && (
            <>
              <Text className="text-xs font-black text-[#706864]">+</Text>
              <View className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                <Text className="text-xs font-bold text-[#1A1617]">
                  Corkage {fmtPhp(b.corkageTotal)}
                </Text>
              </View>
            </>
          )}
          {bandDcShare > 0 && (
            <>
              <Text className="text-xs font-black text-[#706864]">+</Text>
              <View className="px-2.5 py-1.5 rounded-lg bg-white border border-stone-200">
                <Text className="text-xs font-bold text-[#810021]">
                  Band DC {fmtPhp(bandDcShare)}
                </Text>
              </View>
            </>
          )}
        </View>
      </View>

      {/* Two-Column Responsive Waterfall + RA 11360 SC Pool */}
      <View className="flex-col lg:flex-row gap-4 sm:gap-5">
        {/* Left Column: Receipt-Mirrored Sales & Tax Summary */}
        <View className="flex-1 min-w-0 rounded-xl border border-stone-200/80 bg-[#F7F5F2] p-3.5 sm:p-4">
          <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021] mb-2.5">
            1. Receipt-Mirrored Sales Summary
          </Text>

          <View className="divide-y divide-stone-200/80">
            {/* Gross Sales (VAT-Inclusive) */}
            <View className="flex-row items-center justify-between py-2 gap-2">
              <View className="flex-1 min-w-0">
                <Text className="text-xs sm:text-sm font-semibold text-[#1A1617]">
                  {ACCOUNTING_LABELS.grossSalesVatInc}
                </Text>
                <Text className="text-[11px] text-[#706864]">
                  {ACCOUNTING_LABELS.grossSalesSubtitle}
                </Text>
              </View>
              <AnimatedNumber
                value={b.grossSales}
                prefix="₱"
                decimals={2}
                className="text-xs sm:text-sm font-bold text-[#1A1617] shrink-0"
              />
            </View>

            {/* Senior/PWD/Promo Discounts (each non-zero type on its own line) */}
            <View className="py-2">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs sm:text-sm font-semibold text-[#706864] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.lessDiscounts}
                </Text>
                <AnimatedNumber
                  value={nonCompDiscountTotal}
                  prefix={nonCompDiscountTotal > 0 ? '-₱' : '₱'}
                  decimals={2}
                  className="text-xs sm:text-sm font-bold text-[#810021] shrink-0"
                />
              </View>
              {nonCompDiscountTotal > 0 && (
                <View className="mt-1.5 pl-3 border-l-2 border-stone-300 space-y-1">
                  {b.discountSeniorPwd > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#706864]">
                        {ACCOUNTING_LABELS.lessSeniorPwdDiscount}
                      </Text>
                      <Text className="text-xs font-semibold text-[#1A1617]">
                        -{fmtPhp(b.discountSeniorPwd)}
                      </Text>
                    </View>
                  )}
                  {b.discountPromoCustom > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#706864]">
                        {ACCOUNTING_LABELS.lessPromoCustomDiscount}
                      </Text>
                      <Text className="text-xs font-semibold text-[#1A1617]">
                        -{fmtPhp(b.discountPromoCustom)}
                      </Text>
                    </View>
                  )}
                  {b.discountOther > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-[#706864]">
                        {ACCOUNTING_LABELS.lessOtherDiscount}
                      </Text>
                      <Text className="text-xs font-semibold text-[#1A1617]">
                        -{fmtPhp(b.discountOther)}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>

            {/* Complimentary (House Comps) */}
            <View className="flex-row items-center justify-between py-2 gap-2">
              <Text className="text-xs sm:text-sm font-semibold text-[#706864] flex-1 min-w-0">
                {ACCOUNTING_LABELS.lessHouseComps}
              </Text>
              <AnimatedNumber
                value={b.discountComp}
                prefix={b.discountComp > 0 ? '-₱' : '₱'}
                decimals={2}
                className="text-xs sm:text-sm font-bold text-[#810021] shrink-0"
              />
            </View>

            {/* Total Sales (VAT-Inclusive) */}
            <View className="flex-row items-center justify-between py-2.5 bg-white px-2.5 rounded-lg my-1 border border-stone-200/70 gap-2">
              <View className="flex-1 min-w-0">
                <Text className="text-xs sm:text-sm font-extrabold text-[#1A1617]">
                  {ACCOUNTING_LABELS.totalSalesVatInc}
                </Text>
                <Text className="text-[11px] text-[#706864]">
                  {ACCOUNTING_LABELS.totalSalesSubtitle}
                </Text>
              </View>
              <AnimatedNumber
                value={b.netSalesVatInc}
                prefix="₱"
                decimals={2}
                className="text-xs sm:text-sm font-black text-[#1A1617] shrink-0"
              />
            </View>

            {/* Less: VAT */}
            <View className="flex-row items-center justify-between py-2 gap-2">
              <Text className="text-xs sm:text-sm font-semibold text-[#706864] flex-1 min-w-0">
                {ACCOUNTING_LABELS.lessVat}
              </Text>
              <AnimatedNumber
                value={b.vatAmount}
                prefix={b.vatAmount > 0 ? '-₱' : '₱'}
                decimals={2}
                className="text-xs sm:text-sm font-bold text-[#1A1617] shrink-0"
              />
            </View>

            {/* Net Sales / VATable Sales (Net of VAT) */}
            <View className="py-2">
              <View className="flex-row items-center justify-between gap-2">
                <Text className="text-xs sm:text-sm font-extrabold text-[#1A1617] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.netSalesVatableNetOfVat}
                </Text>
                <AnimatedNumber
                  value={b.netSalesExVat}
                  prefix="₱"
                  decimals={2}
                  className="text-xs sm:text-sm font-black text-[#1A1617] shrink-0"
                />
              </View>
              {b.vatExemptSales > 0 && (
                <View className="mt-1.5 pl-3 border-l-2 border-stone-300 space-y-1">
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-[#706864]">
                      {ACCOUNTING_LABELS.birVatableSales}
                    </Text>
                    <Text className="text-xs font-semibold text-[#1A1617]">
                      {fmtPhp(b.vatableSales)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between">
                    <Text className="text-xs text-[#706864]">
                      {ACCOUNTING_LABELS.birVatExemptSales}
                    </Text>
                    <Text className="text-xs font-semibold text-[#1A1617]">
                      {fmtPhp(b.vatExemptSales)}
                    </Text>
                  </View>
                </View>
              )}
            </View>

            {/* Add: VAT (12%) */}
            <View className="flex-row items-center justify-between py-2 gap-2">
              <Text className="text-xs sm:text-sm font-semibold text-[#706864] flex-1 min-w-0">
                {ACCOUNTING_LABELS.addVat12}
              </Text>
              <Text className="text-xs sm:text-sm font-bold text-[#1A1617] shrink-0">
                {b.vatAmount > 0 ? `+${fmtPhp(b.vatAmount)}` : fmtPhp(0)}
              </Text>
            </View>

            {/* Add: Corkage Fees (Non-SC) */}
            {b.corkageTotal > 0 && (
              <View className="flex-row items-center justify-between py-2 gap-2">
                <View className="flex-1 min-w-0">
                  <Text className="text-xs sm:text-sm text-[#706864]">
                    {ACCOUNTING_LABELS.addCorkage}
                  </Text>
                  <Text className="text-[11px] text-[#706864]">
                    {ACCOUNTING_LABELS.corkageSubtitle}
                  </Text>
                </View>
                <Text className="text-xs sm:text-sm font-bold text-[#1A1617] shrink-0">
                  +{fmtPhp(b.corkageTotal)}
                </Text>
              </View>
            )}

            {/* Add: Service Charge (10%) */}
            <View className="flex-row items-center justify-between py-2 gap-2">
              <View className="flex-1 min-w-0">
                <Text className="text-xs sm:text-sm font-semibold text-[#706864]">
                  {ACCOUNTING_LABELS.addServiceCharge10}
                </Text>
                <Text className="text-[11px] text-[#706864]">
                  {ACCOUNTING_LABELS.serviceChargeSubtitle}
                </Text>
              </View>
              <Text className="text-xs sm:text-sm font-bold text-[#810021] shrink-0">
                +{fmtPhp(b.serviceChargeTotal)}
              </Text>
            </View>

            {/* Add: Band Door Charge Share (Pass-Through) */}
            {bandDcShare > 0 && (
              <View className="flex-row items-center justify-between py-2 gap-2">
                <View className="flex-1 min-w-0">
                  <Text className="text-xs sm:text-sm font-semibold text-[#706864]">
                    Add: {ACCOUNTING_LABELS.doorChargeBandShare}
                  </Text>
                  <Text className="text-[11px] text-[#706864]">
                    {ACCOUNTING_LABELS.doorChargeBandExcludedNote}
                  </Text>
                </View>
                <Text className="text-xs sm:text-sm font-bold text-[#810021] shrink-0">
                  +{fmtPhp(bandDcShare)}
                </Text>
              </View>
            )}

            {/* Total Amount Due */}
            <View className="flex-row items-center justify-between py-2.5 px-3 rounded-xl bg-[#810021] mt-1 gap-2">
              <View className="flex-1 min-w-0">
                <Text className="text-xs sm:text-sm font-black text-white">
                  {ACCOUNTING_LABELS.totalAmountDue}
                </Text>
                <Text className="text-[11px] text-white/80">
                  {ACCOUNTING_LABELS.totalAmountDueFormula}
                  {b.corkageTotal > 0 ? ' + Corkage' : ''}
                </Text>
              </View>
              <AnimatedNumber
                value={b.totalCollected}
                prefix="₱"
                decimals={2}
                className="text-sm sm:text-base font-black text-white shrink-0"
              />
            </View>

            {/* 4-Line BIR Tax Breakdown Box (Mirrors Receipt Footer) */}
            <View className="mt-2.5 rounded-xl bg-white border border-stone-200 p-3 space-y-1.5">
              <Text className="text-[11px] font-extrabold uppercase tracking-wider text-[#810021]">
                {ACCOUNTING_LABELS.birBreakdownHeader}
              </Text>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-xs text-[#706864]">{ACCOUNTING_LABELS.birVatableSales}</Text>
                <Text className="text-xs font-bold text-[#1A1617] shrink-0">
                  {fmtPhp(b.vatableSales)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-xs text-[#706864]">{ACCOUNTING_LABELS.birVatAmount}</Text>
                <Text className="text-xs font-bold text-[#1A1617] shrink-0">
                  {fmtPhp(b.vatAmount)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-xs text-[#706864]">
                  {ACCOUNTING_LABELS.birVatExemptSales}
                </Text>
                <Text className="text-xs font-bold text-[#1A1617] shrink-0">
                  {fmtPhp(b.vatExemptSales)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-xs text-[#706864]">
                  {ACCOUNTING_LABELS.birZeroRatedSales}
                </Text>
                <Text className="text-xs font-bold text-[#1A1617] shrink-0">{fmtPhp(0)}</Text>
              </View>
            </View>

            {b.tipTotal > 0 && (
              <View className="flex-row items-center justify-between pt-2 gap-2">
                <Text className="text-xs text-[#706864] flex-1">
                  Memo: Guest Tips (Excluded from Sales)
                </Text>
                <Text className="text-xs font-bold text-[#1A1617]">{fmtPhp(b.tipTotal)}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Right Column: Side-by-Side SC Pool & Door Charge Split + Margin Snapshot */}
        <View className="flex-1 min-w-0 space-y-4">
          <View className="flex-col sm:flex-row gap-3">
            <View className="flex-1 min-w-0 rounded-xl border border-stone-200/80 bg-[#F7F5F2] p-3.5 sm:p-4">
              <View className="flex-row items-center justify-between flex-wrap gap-2 mb-3">
                <View className="flex-row items-center gap-1.5">
                  <Sparkles size={14} color="#810021" />
                  <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021]">
                    2. Service Charge (RA 11360)
                  </Text>
                </View>
                <View className="px-2 py-0.5 rounded-full bg-white border border-stone-200">
                  <Text className="text-[11px] font-bold text-[#1A1617]">100% Staff Pool</Text>
                </View>
              </View>

              <View className="rounded-xl bg-white border border-stone-200 p-3.5">
                <Text className="text-xs font-semibold text-[#706864]">
                  Total Service Charge Collected
                </Text>
                <AnimatedNumber
                  value={b.serviceChargeTotal}
                  prefix="₱"
                  decimals={2}
                  className="mt-1 text-2xl font-black text-[#810021] tracking-tight"
                />
                <Text className="mt-1 text-xs text-[#706864]">
                  {b.scAppliedOrderCount} SC check{b.scAppliedOrderCount === 1 ? '' : 's'} ·{' '}
                  {b.scWaivedOrderCount} no-SC check{b.scWaivedOrderCount === 1 ? '' : 's'} (
                  {scCapturePercent}% capture)
                </Text>
              </View>
            </View>

            <DoorChargePanel
              doorChargeGross={b.doorChargeGross}
              doorChargeBandShare={b.doorChargeBandShare}
              doorChargeVenueShare={b.doorChargeVenueShare}
              doorChargeTickets={b.doorChargeTickets}
              doorChargeBandPaid={b.doorChargeBandPaid}
              doorChargeBandUnsettled={b.doorChargeBandUnsettled}
              pendingDoorChargeGross={b.pendingDoorChargeGross}
              pendingDoorChargeBandShare={b.pendingDoorChargeBandShare}
              pendingDoorChargeTickets={b.pendingDoorChargeTickets}
              ledger={doorChargeLedger}
              isReadOnly={isReadOnly}
              onPayoutSettled={onPayoutSettled}
            />
          </View>

          {/* Optional COGS & Net Profit Snapshot */}
          {FEATURE_FLAGS.COSTING_ENABLED && (
            <View className="rounded-xl border border-stone-200/80 bg-[#F7F5F2] p-3.5 sm:p-4">
              <Text className="text-xs font-extrabold uppercase tracking-wider text-[#1A1617] mb-2">
                3. Cost &amp; Margin Snapshot
              </Text>
              <View className="space-y-1.5">
                <View className="flex-row justify-between">
                  <Text className="text-xs text-[#706864]">
                    {ACCOUNTING_LABELS.totalSalesVatIncShort}
                  </Text>
                  <Text className="text-xs font-bold text-[#1A1617]">
                    {fmtPhp(b.netSalesVatInc)}
                  </Text>
                </View>
                <View className="flex-row justify-between">
                  <Text className="text-xs text-[#706864]">Cost of Goods Sold (COGS)</Text>
                  <Text className="text-xs font-bold text-[#1A1617]">-{fmtPhp(totalCogs)}</Text>
                </View>
                <View className="flex-row justify-between pt-1.5 border-t border-stone-200">
                  <Text className="text-xs font-extrabold text-[#1A1617]">
                    Est. Net Profit ({profitMarginPercent}%)
                  </Text>
                  <Text className="text-sm font-black text-[#810021]">
                    {fmtPhp(estimatedNetProfit)}
                  </Text>
                </View>
              </View>
            </View>
          )}
        </View>
      </View>

      <AccountingTerminologyModal
        visible={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
      />
    </View>
  );
};
