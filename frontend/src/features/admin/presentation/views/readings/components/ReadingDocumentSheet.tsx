import React from 'react';
import { View, Text } from 'react-native';
import { ACCOUNTING_LABELS, VENUE_BRAND, formatCurrency } from '@monks/shared';
import type { ReadingData } from '../../../../data/readings.types';

interface ReadingDocumentSheetProps {
  reading: ReadingData;
  title: string;
  drawerLabel: string;
  isYReading: boolean;
}

export const ReadingDocumentSheet: React.FC<ReadingDocumentSheetProps> = ({
  reading,
  title,
  drawerLabel,
  isYReading,
}) => {
  return (
    <View
      nativeID="monks-reading-print-area"
      {...({ id: 'monks-reading-print-area' } as any)}
      className="bg-white rounded-2xl border border-stone-200 p-3 sm:p-5 shadow-xs max-w-4xl mx-auto w-full"
    >
      {/* Brand Header */}
      <View className="items-center pb-2.5 border-b-2 border-stone-800 mb-3 print-avoid-break">
        <Text className="text-[11px] font-bold tracking-widest text-[#810021] uppercase">
          {VENUE_BRAND.venueNameUpper}
        </Text>
        <Text className="text-xl sm:text-2xl font-black text-stone-900 mt-0.5">{title}</Text>
        <Text className="text-xs sm:text-sm font-medium text-stone-500 mt-0.5">
          Official POS Terminal Audit &amp; Fiscal Balancing Slip
        </Text>

        <View className="flex-row items-center gap-2.5 mt-1.5 flex-wrap justify-center">
          <Text className="text-xs sm:text-sm text-stone-700 font-bold">Scope: {drawerLabel}</Text>
          <Text className="text-xs text-stone-400">•</Text>
          <Text className="text-xs sm:text-sm text-stone-700 font-bold">
            Staff: {reading.outgoing_staff_name || reading.performed_by_name || 'Shift Cashier'}
          </Text>
          <Text className="text-xs text-stone-400">•</Text>
          <Text className="text-xs sm:text-sm text-stone-500 font-medium">
            Period:{' '}
            {new Date(reading.opened_at).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            })}{' '}
            -{' '}
            {new Date(reading.generated_at || reading.closed_at || Date.now()).toLocaleTimeString(
              [],
              { hour: '2-digit', minute: '2-digit' }
            )}
          </Text>
        </View>
      </View>

      {/* 2-Column Responsive / Print Grid */}
      <View className="report-grid-2col flex-col md:flex-row gap-3 mb-3">
        {/* Column 1: Sales, Operating Mode, Tax */}
        <View className="w-full md:flex-1 space-y-3">
          {/* Section 1: Financial Summary */}
          <View className="print-avoid-break bg-stone-50/60 p-3 rounded-xl border border-stone-200">
            <Text className="text-xs sm:text-sm font-extrabold uppercase tracking-wider text-[#810021] mb-1.5">
              1. Sales &amp; Revenue
            </Text>
            <View className="divide-y divide-stone-200">
              <View className="flex-row justify-between py-1">
                <Text className="text-sm text-stone-600">{ACCOUNTING_LABELS.grossSalesVatInc}</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.gross_sales)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">
                  {ACCOUNTING_LABELS.discountsAndComps}
                </Text>
                <Text className="text-sm font-bold text-amber-700">
                  -{formatCurrency(reading.discount_total)}
                </Text>
              </View>
              {(reading.discount_senior_pwd ||
                reading.discount_promo_custom ||
                reading.discount_comp ||
                reading.discount_other) && (
                <View className="pl-3 py-1 space-y-0.5 bg-stone-50">
                  {(reading.discount_senior_pwd || 0) > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-stone-500">Senior / PWD (20% + VAT)</Text>
                      <Text className="text-xs font-semibold text-stone-700">
                        -{formatCurrency(reading.discount_senior_pwd || 0)}
                      </Text>
                    </View>
                  )}
                  {(reading.discount_promo_custom || 0) > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-stone-500">Promo / Custom</Text>
                      <Text className="text-xs font-semibold text-stone-700">
                        -{formatCurrency(reading.discount_promo_custom || 0)}
                      </Text>
                    </View>
                  )}
                  {(reading.discount_comp || 0) > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-stone-500">House Comps</Text>
                      <Text className="text-xs font-semibold text-stone-700">
                        -{formatCurrency(reading.discount_comp || 0)}
                      </Text>
                    </View>
                  )}
                  {(reading.discount_other || 0) > 0 && (
                    <View className="flex-row justify-between">
                      <Text className="text-xs text-stone-500">Other Discounts</Text>
                      <Text className="text-xs font-semibold text-stone-700">
                        -{formatCurrency(reading.discount_other || 0)}
                      </Text>
                    </View>
                  )}
                </View>
              )}
              <View className="flex-row justify-between py-2 bg-stone-100 px-2 rounded-lg mt-1">
                <Text className="text-sm font-black text-stone-900">
                  {ACCOUNTING_LABELS.totalSalesVatInc}
                </Text>
                <Text className="text-base font-black text-[#810021]">
                  {formatCurrency(reading.net_sales)}
                </Text>
              </View>
            </View>

            {/* Operating Mode Split */}
            {(reading.cafe_sales !== undefined || reading.event_sales !== undefined) && (
              <View className="mt-2.5 pt-2 border-t border-dashed border-stone-300">
                <Text className="text-[11px] font-bold text-stone-500 uppercase tracking-wider mb-1.5">
                  Operating Mode Revenue Split
                </Text>
                {(() => {
                  const cSales = reading.cafe_sales || 0;
                  const eSales = reading.event_sales || 0;
                  const mTot = Math.max(0.01, cSales + eSales);
                  const cPct = cSales + eSales > 0 ? Math.round((cSales / mTot) * 100) : 100;
                  const ePct = cSales + eSales > 0 ? Math.max(0, 100 - cPct) : 0;
                  return (
                    <View className="h-2 w-full rounded-full overflow-hidden flex-row bg-stone-200 mb-2">
                      <View style={{ width: `${cPct}%` }} className="bg-stone-700 h-full" />
                      {ePct > 0 && (
                        <View style={{ width: `${ePct}%` }} className="bg-[#810021] h-full" />
                      )}
                    </View>
                  );
                })()}
                <View className="space-y-1">
                  <View className="flex-row justify-between py-1">
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2 h-2 rounded-full bg-stone-700" />
                      <Text className="text-xs text-stone-700 font-semibold">Cafe Mode</Text>
                      {reading.cafe_tx_count !== undefined && (
                        <Text className="text-[11px] text-stone-400">
                          ({reading.cafe_tx_count})
                        </Text>
                      )}
                    </View>
                    <Text className="text-xs font-bold text-stone-900">
                      {formatCurrency(reading.cafe_sales || 0)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1">
                    <View className="flex-row items-center gap-1.5">
                      <View className="w-2 h-2 rounded-full bg-[#810021]" />
                      <Text className="text-xs text-stone-700 font-semibold">Event Mode</Text>
                      {reading.event_tx_count !== undefined && (
                        <Text className="text-[11px] text-stone-400">
                          ({reading.event_tx_count})
                        </Text>
                      )}
                    </View>
                    <Text className="text-xs font-bold text-stone-900">
                      {formatCurrency(reading.event_sales || 0)}
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Section 2: Service Charge & Collections (VAT commented out pre-BIR) */}
          <View className="print-avoid-break bg-stone-50/60 p-3.5 rounded-xl border border-stone-200">
            <Text className="text-sm font-extrabold uppercase tracking-wider text-[#810021] mb-2">
              2. Service Charge &amp; Collections
            </Text>
            <View className="divide-y divide-stone-200">
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">VATable Sales</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.vatable_sales)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">12% VAT</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.vat_amount)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">VAT-Exempt Sales</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.vat_exempt_sales || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">{ACCOUNTING_LABELS.serviceCharge10}</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.service_charge)}
                </Text>
              </View>
              {(reading.door_charge_gross ?? 0) > 0 && (
                <>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-sm text-stone-600">
                      {ACCOUNTING_LABELS.doorChargeBandShare}
                    </Text>
                    <Text className="text-sm font-bold text-[#810021]">
                      {formatCurrency(reading.door_charge_band_share || 0)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-sm text-stone-600">
                      {ACCOUNTING_LABELS.doorChargeVenueShare}
                    </Text>
                    <Text className="text-sm font-bold text-stone-900">
                      {formatCurrency(reading.door_charge_venue_share || 0)}
                    </Text>
                  </View>
                </>
              )}
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">{ACCOUNTING_LABELS.totalAmountDue}</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(
                    Math.max(
                      0,
                      Number(reading.total_tender || 0) -
                        Number(reading.door_charge_band_share || 0)
                    )
                  )}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Column 2: Tender Breakdown & Cash Drawer */}
        <View className="flex-1 space-y-4">
          {/* Section 3: Tender Breakdown */}
          <View className="print-avoid-break bg-stone-50/60 p-3.5 rounded-xl border border-stone-200">
            <Text className="text-sm font-extrabold uppercase tracking-wider text-[#810021] mb-2">
              3. Payment Tender Breakdown
            </Text>
            <View className="divide-y divide-stone-200">
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Cash Payments</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.tender_cash)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Credit / Debit Card</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.tender_card)}
                </Text>
              </View>
              {(reading.tender_gcash || 0) > 0 || (reading.tender_bank_transfer || 0) > 0 ? (
                <>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-sm text-stone-600">GCash</Text>
                    <Text className="text-sm font-bold text-stone-900">
                      {formatCurrency(reading.tender_gcash || 0)}
                    </Text>
                  </View>
                  <View className="flex-row justify-between py-1.5">
                    <Text className="text-sm text-stone-600">Bank Transfer (QR)</Text>
                    <Text className="text-sm font-bold text-stone-900">
                      {formatCurrency(reading.tender_bank_transfer || 0)}
                    </Text>
                  </View>
                  {(reading.tender_digital_other || 0) > 0 && (
                    <View className="flex-row justify-between py-1.5">
                      <Text className="text-sm text-stone-600">Legacy / Other Digital</Text>
                      <Text className="text-sm font-bold text-stone-900">
                        {formatCurrency(reading.tender_digital_other || 0)}
                      </Text>
                    </View>
                  )}
                </>
              ) : (
                <View className="flex-row justify-between py-1.5">
                  <Text className="text-sm text-stone-600">Digital Wallet (Legacy)</Text>
                  <Text className="text-sm font-bold text-stone-900">
                    {formatCurrency(reading.tender_digital)}
                  </Text>
                </View>
              )}
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Grab / Foodpanda</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.tender_delivery)}
                </Text>
              </View>
              <View className="flex-row justify-between py-2 bg-stone-100 px-2 rounded-lg mt-1">
                <Text className="text-sm font-black text-stone-900">Total Tender</Text>
                <Text className="text-base font-black text-stone-900">
                  {formatCurrency(reading.total_tender)}
                </Text>
              </View>
            </View>
          </View>

          {/* Section 4: Cash Drawer Audit */}
          <View className="print-avoid-break bg-stone-50/60 p-3.5 rounded-xl border border-stone-200">
            <Text className="text-sm font-extrabold uppercase tracking-wider text-[#810021] mb-2">
              4. Cash Drawer Reconciliation
            </Text>
            <View className="divide-y divide-stone-200">
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Starting Float</Text>
                <Text className="text-sm font-bold text-stone-900">
                  {formatCurrency(reading.opening_float)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Cash Sales Intake (+)</Text>
                <Text className="text-sm font-bold text-emerald-700">
                  +{formatCurrency(reading.tender_cash)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Cash In (+)</Text>
                <Text className="text-sm font-bold text-emerald-700">
                  +{formatCurrency(reading.cash_in || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Petty Out (-)</Text>
                <Text className="text-sm font-bold text-stone-700">
                  -{formatCurrency(reading.cash_out || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between py-1.5">
                <Text className="text-sm text-stone-600">Safe Drops (-)</Text>
                <Text className="text-sm font-bold text-stone-700">
                  -{formatCurrency(reading.safe_drops || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between py-2 bg-stone-100 px-2 rounded-lg mt-1">
                <Text className="text-sm font-black text-stone-900">Expected Cash</Text>
                <Text className="text-base font-black text-stone-900">
                  {formatCurrency(reading.expected_cash)}
                </Text>
              </View>

              {reading.counted_cash !== undefined && (
                <View className="mt-2 pt-2 border-t border-stone-300">
                  <View className="flex-row justify-between py-1">
                    <Text className="text-sm font-bold text-stone-800">Physical Counted Cash</Text>
                    <Text className="text-sm font-black text-stone-900">
                      {formatCurrency(reading.counted_cash)}
                    </Text>
                  </View>
                  <View
                    className={`flex-row justify-between py-1.5 px-2.5 rounded-lg mt-1 ${
                      reading.variance === 0
                        ? 'bg-emerald-50'
                        : reading.variance && reading.variance > 0
                          ? 'bg-amber-50'
                          : 'bg-red-50'
                    }`}
                  >
                    <Text
                      className={`text-xs font-black ${
                        reading.variance === 0
                          ? 'text-emerald-800'
                          : reading.variance && reading.variance > 0
                            ? 'text-amber-800'
                            : 'text-red-800'
                      }`}
                    >
                      {reading.variance === 0
                        ? 'Balanced'
                        : reading.variance && reading.variance > 0
                          ? 'Surplus (Over)'
                          : 'Discrepancy (Short)'}
                    </Text>
                    <Text
                      className={`text-xs font-black ${
                        reading.variance === 0
                          ? 'text-emerald-800'
                          : reading.variance && reading.variance > 0
                            ? 'text-amber-800'
                            : 'text-red-800'
                      }`}
                    >
                      {reading.variance && reading.variance > 0 ? '+' : ''}
                      {formatCurrency(reading.variance || 0)}
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </View>
        </View>
      </View>

      {/* Category Sales Table, Voids Summary, Cash Movements & Shift Notes */}
      {((reading.department_breakdown && reading.department_breakdown.length > 0) ||
        (reading.void_count || 0) > 0 ||
        (reading.cash_movements && reading.cash_movements.length > 0) ||
        Boolean(reading.notes?.trim())) && (
        <View className="space-y-3 mb-4">
          {reading.department_breakdown && reading.department_breakdown.length > 0 && (
            <View className="bg-stone-50/60 rounded-xl p-3 border border-stone-200">
              <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021] mb-2">
                5. Category Sales Breakdown
              </Text>
              <View className="flex-row border-b border-stone-300 pb-1 mb-1">
                <Text className="flex-[2] text-xs font-bold text-stone-500">Category</Text>
                <Text className="flex-1 text-xs font-bold text-stone-500">Station</Text>
                <Text className="w-12 text-xs font-bold text-stone-500 text-right">Qty</Text>
                <Text className="flex-1 text-xs font-bold text-stone-500 text-right">
                  Gross Sales
                </Text>
              </View>
              <View className="divide-y divide-stone-200/70">
                {reading.department_breakdown.map((dept, idx) => (
                  <View
                    key={`${dept.station}-${dept.category}-${idx}`}
                    className="flex-row items-center py-1 print-avoid-break"
                  >
                    <Text className="flex-[2] text-xs font-semibold text-stone-800 no-truncate-print">
                      {dept.category}
                    </Text>
                    <Text className="flex-1 text-xs text-stone-600">{dept.station}</Text>
                    <Text className="w-12 text-xs text-right text-stone-700">
                      {dept.item_count}
                    </Text>
                    <Text className="flex-1 text-xs text-right font-bold text-stone-900">
                      {formatCurrency(dept.gross_sales)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {((reading.void_count || 0) > 0 ||
            (reading.cash_movements && reading.cash_movements.length > 0)) && (
            <View className="report-grid-2col flex-col sm:flex-row gap-3 print-avoid-break">
              {(reading.void_count || 0) > 0 && (
                <View className="w-full sm:flex-1 bg-stone-50/60 rounded-xl p-3 border border-stone-200">
                  <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021] mb-1">
                    Voided Items Summary
                  </Text>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-xs text-stone-600">Cancelled / Voided Count</Text>
                    <Text className="text-xs font-bold text-stone-900">{reading.void_count}</Text>
                  </View>
                  <View className="flex-row justify-between py-1">
                    <Text className="text-xs text-stone-600">Total Voided Value</Text>
                    <Text className="text-xs font-bold text-[#810021]">
                      {formatCurrency(reading.void_amount || 0)}
                    </Text>
                  </View>
                </View>
              )}

              {reading.cash_movements && reading.cash_movements.length > 0 && (
                <View className="w-full sm:flex-1 bg-stone-50/60 rounded-xl p-3 border border-stone-200">
                  <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021] mb-1">
                    Itemized Drawer Movements ({reading.cash_movements.length})
                  </Text>
                  <View className="divide-y divide-stone-200">
                    {reading.cash_movements.map((mv) => (
                      <View key={mv.id} className="flex-row justify-between py-1 gap-2">
                        <Text className="text-xs text-stone-700 flex-1 no-truncate-print">
                          {mv.action_type}: {mv.reason || 'Drawer adjustment'}
                        </Text>
                        <Text className="text-xs font-bold text-stone-900">
                          {formatCurrency(mv.amount)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}

          {Boolean(reading.notes?.trim()) && (
            <View className="bg-stone-50 rounded-xl p-3 border border-stone-200 print-avoid-break">
              <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021] mb-1">
                Shift Notes
              </Text>
              <Text className="text-xs text-stone-700 no-truncate-print">{reading.notes}</Text>
            </View>
          )}
        </View>
      )}

      {/* Audit Reference Trailer */}
      <View className="bg-stone-50 rounded-xl p-3 border border-stone-200 flex-row justify-between items-center mb-4 print-avoid-break">
        <View>
          <Text className="text-xs font-bold text-stone-600">
            Invoice Reference Range:{' '}
            <Text className="text-stone-900 font-semibold">
              {reading.first_receipt_no || 'N/A'} - {reading.last_receipt_no || 'N/A'}
            </Text>
          </Text>
        </View>
        <View className="items-end">
          <Text className="text-xs font-bold text-stone-600">
            Total Settled Transactions:{' '}
            <Text className="text-stone-900 font-black">{reading.transaction_count} tabs</Text>
          </Text>
        </View>
      </View>

      {/* Handover Signatures */}
      <View className="p-4 rounded-xl border border-stone-200 bg-stone-50/70 print-avoid-break">
        <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021] mb-2.5">
          {isYReading ? 'Staff Handover Acknowledgment' : 'Fiscal Closeout Acknowledgment'}
        </Text>
        <View className="report-grid-2col flex-col sm:flex-row gap-3">
          <View className="w-full sm:flex-1 p-2.5 bg-white rounded-lg border border-stone-200">
            <Text className="text-xs font-semibold text-stone-500">
              {isYReading ? 'Handed Over By (Outgoing Cashier):' : 'Prepared By (Cashier):'}
            </Text>
            <Text className="text-sm font-bold text-stone-900 mt-0.5">
              {reading.outgoing_staff_name || reading.performed_by_name || 'Shift Cashier'}
            </Text>
            <View className="mt-5 pt-1 border-t border-stone-300">
              <Text className="text-[11px] text-stone-400">
                Signature: __________________________
              </Text>
            </View>
          </View>
          <View className="w-full sm:flex-1 p-2.5 bg-white rounded-lg border border-stone-200">
            <Text className="text-xs font-semibold text-stone-500">
              {isYReading ? 'Received By (Incoming Cashier):' : 'Verified By (Duty Manager):'}
            </Text>
            <Text className="text-sm font-bold text-stone-900 mt-0.5">
              {reading.incoming_staff_name || 'Duty Manager'}
            </Text>
            <View className="mt-5 pt-1 border-t border-stone-300">
              <Text className="text-[11px] text-stone-400">
                Signature: __________________________
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};
