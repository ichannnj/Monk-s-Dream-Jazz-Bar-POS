import React, { useRef, useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { HelpCircle, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react-native';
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
  const [isExpanded, setIsExpanded] = useState(false);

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
  const itemizedCorkage =
    b.itemizedCorkageTotal ??
    Math.max(0, Number(((b.corkageTotal ?? 0) - legacyCorkage).toFixed(2)));
  const venueDcShare = b.doorChargeVenueShare ?? 0;
  const reconciledCheckSum =
    b.netSalesExVat + b.vatAmount + legacyCorkage + b.serviceChargeTotal + venueDcShare;
  const isReconciled = Math.abs(reconciledCheckSum - b.totalCollected) < 0.05;

  const profitMarginPercent =
    b.netSalesVatInc > 0 ? Math.round((estimatedNetProfit / b.netSalesVatInc) * 100) : 0;

  const nonCompDiscountTotal =
    (b.discountSeniorPwd || 0) + (b.discountPromoCustom || 0) + (b.discountOther || 0);

  const cardRef = useRef<View>(null);

  const handleToggleExpanded = () => {
    setIsExpanded((prev) => !prev);
    requestAnimationFrame(() => {
      const node = cardRef.current as unknown as {
        scrollIntoView?: (opts?: ScrollIntoViewOptions) => void;
      } | null;
      node?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    });
  };

  const actionButtons = (
    <>
      <Pressable
        onPress={() => setIsGlossaryOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Open accounting terminology and formulas guide"
        className="flex-1 min-w-[170px] sm:flex-initial min-h-[48px] px-4 py-2 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] flex-row items-center justify-center gap-2 active:opacity-85"
      >
        <HelpCircle size={18} color="#810021" />
        <Text className="text-base font-bold text-[#1A1617]">Terms &amp; Formulas</Text>
      </Pressable>

      <Pressable
        onPress={handleToggleExpanded}
        accessibilityRole="button"
        accessibilityLabel={isExpanded ? 'Collapse sales breakdown' : 'Expand sales breakdown'}
        className="flex-1 min-w-[170px] sm:flex-initial min-h-[48px] px-4 py-2 rounded-xl bg-[#810021] flex-row items-center justify-center gap-2 active:opacity-85"
      >
        <Text className="text-base font-bold text-[#F5F3EB]">
          {isExpanded ? 'Hide Details' : 'View Breakdown'}
        </Text>
        {isExpanded ? (
          <ChevronUp size={18} color="#F5F3EB" />
        ) : (
          <ChevronDown size={18} color="#F5F3EB" />
        )}
      </Pressable>
    </>
  );

  return (
    <View
      ref={cardRef}
      className="w-full min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden print-avoid-break"
    >
      {/* Header Row */}
      <View className="flex-row items-center justify-between flex-wrap gap-3 pb-4 border-b border-[#E2DED6]">
        <View className="flex-1 min-w-[220px]">
          <View className="flex-row items-center flex-wrap gap-2.5">
            <Text className="text-pos-lg sm:text-pos-xl font-bold text-[#1A1617]">
              {ACCOUNTING_LABELS.breakdownTitle}
            </Text>
            {isReconciled && (
              <View className="flex-row items-center gap-1.5 rounded-full bg-[#F5F3EB] border border-[#E2DED6] px-3 py-0.5">
                <CheckCircle2 size={15} color="#1F7A4C" />
                <Text className="text-base font-semibold text-[#1A1617]">Reconciled</Text>
              </View>
            )}
          </View>
          <Text className="text-base text-[#706864] mt-1">
            {ACCOUNTING_LABELS.vatBadge12} · {ACCOUNTING_LABELS.vatInclusiveMenu}
            {periodLabel ? ` · ${periodLabel}` : ''}
          </Text>
        </View>
        <View className="hidden sm:flex flex-row items-center gap-2 print-hidden">
          {actionButtons}
        </View>
      </View>

      {/* Compact Summary Strip (always visible when collapsed) */}
      {!isExpanded && (
        <View className="flex-row flex-wrap gap-3 pt-4">
          <View className="w-full sm:w-[48%] lg:flex-1 min-w-[150px] rounded-xl border border-[#E2DED6] bg-[#EAE6DA]/50 px-4 py-3">
            <Text className="text-base text-[#706864]" numberOfLines={1}>
              Gross Sales
            </Text>
            <Text className="text-pos-lg font-bold text-[#1A1617] tabular-nums mt-0.5">
              {fmtPhp(b.grossSales)}
            </Text>
          </View>
          <View className="w-full sm:w-[48%] lg:flex-1 min-w-[150px] rounded-xl border border-[#E2DED6] bg-[#EAE6DA]/50 px-4 py-3">
            <Text className="text-base text-[#706864]" numberOfLines={1}>
              Total Sales (VAT-Inc)
            </Text>
            <Text className="text-pos-lg font-bold text-[#1A1617] tabular-nums mt-0.5">
              {fmtPhp(b.netSalesVatInc)}
            </Text>
          </View>
          <View className="w-full sm:w-[48%] lg:flex-1 min-w-[150px] rounded-xl border border-[#E2DED6] bg-[#EAE6DA]/50 px-4 py-3">
            <Text className="text-base text-[#706864]" numberOfLines={1}>
              Net Sales (Net of VAT)
            </Text>
            <Text className="text-pos-lg font-bold text-[#1A1617] tabular-nums mt-0.5">
              {fmtPhp(b.netSalesExVat)}
            </Text>
          </View>
          <View className="w-full sm:w-[48%] lg:flex-1 min-w-[150px] rounded-xl border border-[#E2DED6] bg-[#EAE6DA]/50 px-4 py-3">
            <Text className="text-base text-[#706864]" numberOfLines={1}>
              Service Charge
            </Text>
            <Text className="text-pos-lg font-bold text-[#1A1617] tabular-nums mt-0.5">
              {fmtPhp(b.serviceChargeTotal)}
            </Text>
          </View>
          <View className="w-full sm:w-[48%] lg:flex-1 min-w-[150px] rounded-xl border border-[#E2DED6] bg-[#EAE6DA]/50 px-4 py-3">
            <Text className="text-base text-[#706864]" numberOfLines={1}>
              Venue Door Charge
            </Text>
            <Text className="text-pos-lg font-bold text-[#1A1617] tabular-nums mt-0.5">
              {fmtPhp(venueDcShare)}
            </Text>
          </View>
          <View className="w-full lg:flex-1 min-w-[170px] rounded-xl bg-[#810021] px-4 py-3">
            <Text className="text-base text-[#F5F3EB]/85" numberOfLines={1}>
              {ACCOUNTING_LABELS.totalAmountDue}
            </Text>
            <AnimatedNumber
              value={b.totalCollected}
              prefix="₱"
              decimals={2}
              className="text-pos-lg font-bold text-[#F5F3EB] tabular-nums mt-0.5"
            />
          </View>
        </View>
      )}

      {/* Two-Column Flat Hairline Ledger */}
      {isExpanded && (
        <View className="flex-col lg:flex-row gap-6 pt-5">
          {/* Left Column: Receipt-Mirrored Sales & Tax Waterfall */}
          <View className="lg:flex-1 min-w-0">
            <Text className="text-base font-bold uppercase tracking-wide text-[#810021] mb-2">
              Receipt-Mirrored Sales Summary
            </Text>

            <View className="divide-y divide-[#E2DED6]">
              {/* Gross Sales */}
              <View className="flex-row items-center justify-between py-2.5 gap-3">
                <Text className="text-base font-semibold text-[#1A1617] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.grossSalesVatInc}
                </Text>
                <AnimatedNumber
                  value={b.grossSales}
                  prefix="₱"
                  decimals={2}
                  className="text-base font-bold text-[#1A1617] tabular-nums shrink-0"
                />
              </View>

              {/* Senior/PWD/Promo Discounts */}
              <View className="py-2.5">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-base text-[#706864] flex-1 min-w-0">
                    {ACCOUNTING_LABELS.lessDiscounts}
                  </Text>
                  <AnimatedNumber
                    value={nonCompDiscountTotal}
                    prefix={nonCompDiscountTotal > 0 ? '-₱' : '₱'}
                    decimals={2}
                    className="text-base font-bold text-[#810021] tabular-nums shrink-0"
                  />
                </View>
                {[b.discountSeniorPwd, b.discountPromoCustom, b.discountOther].filter((v) => v > 0)
                  .length > 1 && (
                  <View className="mt-2 pl-3 border-l-2 border-[#E2DED6] space-y-1">
                    {b.discountSeniorPwd > 0 && (
                      <View className="flex-row justify-between gap-2">
                        <Text className="text-base text-[#706864]">
                          {ACCOUNTING_LABELS.lessSeniorPwdDiscount}
                        </Text>
                        <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                          -{fmtPhp(b.discountSeniorPwd)}
                        </Text>
                      </View>
                    )}
                    {b.discountPromoCustom > 0 && (
                      <View className="flex-row justify-between gap-2">
                        <Text className="text-base text-[#706864]">
                          {ACCOUNTING_LABELS.lessPromoCustomDiscount}
                        </Text>
                        <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                          -{fmtPhp(b.discountPromoCustom)}
                        </Text>
                      </View>
                    )}
                    {b.discountOther > 0 && (
                      <View className="flex-row justify-between gap-2">
                        <Text className="text-base text-[#706864]">
                          {ACCOUNTING_LABELS.lessOtherDiscount}
                        </Text>
                        <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                          -{fmtPhp(b.discountOther)}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>

              {/* House Comps */}
              <View className="flex-row items-center justify-between py-2.5 gap-3">
                <Text className="text-base text-[#706864] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.lessHouseComps}
                </Text>
                <AnimatedNumber
                  value={b.discountComp}
                  prefix={b.discountComp > 0 ? '-₱' : '₱'}
                  decimals={2}
                  className="text-base font-bold text-[#810021] tabular-nums shrink-0"
                />
              </View>

              {/* Total Sales (VAT-Inclusive) */}
              <View className="flex-row items-center justify-between py-3 gap-3 bg-[#F5F3EB] px-3">
                <Text className="text-base font-bold text-[#1A1617] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.totalSalesVatInc}
                </Text>
                <AnimatedNumber
                  value={b.netSalesVatInc}
                  prefix="₱"
                  decimals={2}
                  className="text-base font-bold text-[#1A1617] tabular-nums shrink-0"
                />
              </View>

              {/* Less VAT */}
              <View className="flex-row items-center justify-between py-2.5 gap-3">
                <Text className="text-base text-[#706864] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.lessVat}
                </Text>
                <AnimatedNumber
                  value={b.vatAmount}
                  prefix={b.vatAmount > 0 ? '-₱' : '₱'}
                  decimals={2}
                  className="text-base font-bold text-[#1A1617] tabular-nums shrink-0"
                />
              </View>

              {/* Net Sales (Ex-VAT) */}
              <View className="py-2.5">
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="text-base font-bold text-[#1A1617] flex-1 min-w-0">
                    {ACCOUNTING_LABELS.netSalesVatableNetOfVat}
                  </Text>
                  <AnimatedNumber
                    value={b.netSalesExVat}
                    prefix="₱"
                    decimals={2}
                    className="text-base font-bold text-[#1A1617] tabular-nums shrink-0"
                  />
                </View>
              </View>

              {/* Add VAT (12%) */}
              <View className="flex-row items-center justify-between py-2.5 gap-3">
                <Text className="text-base text-[#706864] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.addVat12}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                  {b.vatAmount > 0 ? `+${fmtPhp(b.vatAmount)}` : fmtPhp(0)}
                </Text>
              </View>

              {/* Add Corkage (Legacy Non-VAT/Non-SC only; Itemized Corkage is already inside VATable Sales) */}
              {legacyCorkage > 0 && (
                <View className="flex-row items-center justify-between py-2.5 gap-3">
                  <Text className="text-base text-[#706864] flex-1 min-w-0">
                    {ACCOUNTING_LABELS.addCorkage}
                  </Text>
                  <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                    +{fmtPhp(legacyCorkage)}
                  </Text>
                </View>
              )}

              {/* Add Service Charge (10%) */}
              <View className="flex-row items-center justify-between py-2.5 gap-3">
                <Text className="text-base font-semibold text-[#706864] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.addServiceCharge10}
                </Text>
                <Text className="text-base font-bold text-[#810021] tabular-nums shrink-0">
                  +{fmtPhp(b.serviceChargeTotal)}
                </Text>
              </View>

              {/* Add Venue Door Charge Share */}
              {venueDcShare > 0 && (
                <View className="flex-row items-center justify-between py-2.5 gap-3">
                  <Text className="text-base font-semibold text-[#706864] flex-1 min-w-0">
                    {ACCOUNTING_LABELS.addVenueDoorChargeShare}
                  </Text>
                  <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                    +{fmtPhp(venueDcShare)}
                  </Text>
                </View>
              )}

              {/* Total Amount Due */}
              <View className="flex-row items-center justify-between py-3.5 px-3 bg-[#810021] rounded-lg gap-3">
                <Text className="text-pos-md font-bold text-[#F5F3EB] flex-1 min-w-0">
                  {ACCOUNTING_LABELS.totalAmountDue}
                </Text>
                <AnimatedNumber
                  value={b.totalCollected}
                  prefix="₱"
                  decimals={2}
                  className="text-pos-lg font-bold text-[#F5F3EB] tabular-nums shrink-0"
                />
              </View>
            </View>

            {/* BIR Tax Breakdown (Flat Hairline Footer) */}
            <View className="mt-4 pt-4 border-t border-[#E2DED6] space-y-1.5">
              <Text className="text-base font-bold uppercase tracking-wide text-[#810021] mb-1">
                {ACCOUNTING_LABELS.birBreakdownHeader}
              </Text>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-base text-[#706864]">
                  {ACCOUNTING_LABELS.birVatableSales}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                  {fmtPhp(b.vatableSales)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-base text-[#706864]">{ACCOUNTING_LABELS.birVatAmount}</Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                  {fmtPhp(b.vatAmount)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-base text-[#706864]">
                  {ACCOUNTING_LABELS.birVatExemptSales}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                  {fmtPhp(b.vatExemptSales)}
                </Text>
              </View>
              <View className="flex-row justify-between items-center gap-2">
                <Text className="text-base text-[#706864]">
                  {ACCOUNTING_LABELS.birZeroRatedSales}
                </Text>
                <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                  {fmtPhp(0)}
                </Text>
              </View>
              {itemizedCorkage > 0 && (
                <View className="flex-row items-center justify-between pt-2 border-t border-[#E2DED6] gap-2">
                  <Text className="text-base text-[#706864] flex-1">
                    Memo: Itemized Corkage (Included in VATable Sales)
                  </Text>
                  <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
                    {fmtPhp(itemizedCorkage)}
                  </Text>
                </View>
              )}
              {b.tipTotal > 0 && (
                <View className="flex-row items-center justify-between pt-2 border-t border-[#E2DED6] gap-2">
                  <Text className="text-base text-[#706864] flex-1">
                    Memo: Guest Tips (Excluded from Sales)
                  </Text>
                  <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                    {fmtPhp(b.tipTotal)}
                  </Text>
                </View>
              )}
            </View>
          </View>

          {/* Right Column: Service Charge Pool + Door Charge + Canonical COGS/Margin */}
          <View className="lg:flex-1 min-w-0 lg:border-l lg:border-[#E2DED6] lg:pl-6 space-y-5">
            {/* Service Charge (RA 11360) */}
            <View className="space-y-2">
              <View className="flex-row items-center justify-between flex-wrap gap-2">
                <Text className="text-base font-bold uppercase tracking-wide text-[#810021]">
                  Service Charge (RA 11360)
                </Text>
                <View className="px-3 py-1 rounded-full bg-[#F5F3EB] border border-[#E2DED6]">
                  <Text className="text-base font-bold text-[#1A1617]">100% Staff Pool</Text>
                </View>
              </View>

              <AnimatedNumber
                value={b.serviceChargeTotal}
                prefix="₱"
                decimals={2}
                className="text-pos-2xl font-bold text-[#810021] tracking-tight tabular-nums"
              />
              <Text className="text-base text-[#706864] tabular-nums">
                {b.scAppliedOrderCount} SC check{b.scAppliedOrderCount === 1 ? '' : 's'} ·{' '}
                {b.scWaivedOrderCount} no-SC ({scCapturePercent}% capture)
              </Text>
              <Text className="text-base text-[#706864] tabular-nums">
                Cafe {fmtPhp(b.cafeServiceCharge)} · Event {fmtPhp(b.eventServiceCharge)}
              </Text>
            </View>

            {/* Door Charge Split & Payouts */}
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

            {/* Canonical COGS & Estimated Net Profit Snapshot */}
            {FEATURE_FLAGS.COSTING_ENABLED && (
              <View className="pt-5 border-t border-[#E2DED6] space-y-2">
                <Text className="text-base font-bold uppercase tracking-wide text-[#1A1617]">
                  Cost &amp; Margin Snapshot
                </Text>
                <View className="divide-y divide-[#E2DED6]">
                  <View className="flex-row justify-between py-2 gap-2">
                    <Text className="text-base text-[#706864]">
                      {ACCOUNTING_LABELS.totalSalesVatIncShort}
                    </Text>
                    <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                      {fmtPhp(b.netSalesVatInc)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-2 gap-2">
                    <Text className="text-base text-[#706864]">Cost of Goods Sold (COGS)</Text>
                    <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                      -{fmtPhp(totalCogs)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-2.5 gap-2">
                    <Text className="text-base font-bold text-[#1A1617]">
                      Est. Net Profit ({profitMarginPercent}%)
                    </Text>
                    <Text className="text-pos-lg font-bold text-[#810021] tabular-nums">
                      {fmtPhp(estimatedNetProfit)}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>
        </View>
      )}

      <View className="flex sm:hidden flex-row flex-wrap items-center gap-2 pt-4 mt-4 border-t border-[#E2DED6] print-hidden">
        {actionButtons}
      </View>

      <AccountingTerminologyModal
        visible={isGlossaryOpen}
        onClose={() => setIsGlossaryOpen(false)}
      />
    </View>
  );
};
