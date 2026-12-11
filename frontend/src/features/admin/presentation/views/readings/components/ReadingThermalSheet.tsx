import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ACCOUNTING_LABELS, VENUE_BRAND, formatCurrency } from '@monks/shared';
import type { ReadingData } from '../../../../data/readings.types';
import type { ThermalPaperWidth } from '@/features/printer/assets/logoRasterBytes';

interface ReadingThermalSheetProps {
  reading: ReadingData;
  title: string;
  drawerLabel: string;
  isYReading: boolean;
  paperWidth?: ThermalPaperWidth;
  onPaperWidthChange?: (width: ThermalPaperWidth) => void;
}

export const ReadingThermalSheet: React.FC<ReadingThermalSheetProps> = ({
  reading,
  title,
  drawerLabel,
  isYReading,
  paperWidth = '57mm',
  onPaperWidthChange,
}) => {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';

  return (
    <View className="w-full items-center">
      {onPaperWidthChange && (
        <View className="flex-row items-center gap-1.5 bg-stone-200/80 p-1 rounded-xl mb-3 print-hidden">
          {(['57mm', '80mm'] as const).map((w) => {
            const active = (w === '57mm' && is57mm) || (w === '80mm' && !is57mm);
            return (
              <Pressable
                key={w}
                onPress={() => onPaperWidthChange(w)}
                className={`px-3 py-1.5 rounded-lg min-h-[48px] min-w-[48px] items-center justify-center ${
                  active ? 'bg-white shadow-xs' : ''
                }`}
              >
                <Text
                  className={`text-xs font-bold ${active ? 'text-[#810021]' : 'text-stone-600'}`}
                >
                  {w} Roll
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <View
        nativeID="monks-reading-thermal-area"
        {...({ id: 'monks-reading-thermal-area' } as any)}
        className={`bg-white rounded-2xl border border-stone-300 shadow-md mx-auto w-full font-mono ${
          is57mm ? 'max-w-[270px] p-4' : 'max-w-sm p-6'
        }`}
      >
        <View className="items-center border-b border-dashed border-stone-400 pb-4 mb-4">
          <Text className="text-base font-black tracking-widest text-center">
            {VENUE_BRAND.venueNameUpper}
          </Text>
          <Text className="text-xs text-stone-600 text-center uppercase tracking-wider">
            POS TERMINAL FISCAL REPORT
          </Text>
          <Text className="text-base font-black mt-2 text-center">{title}</Text>
          <Text className="text-xs text-stone-500 mt-1">{drawerLabel}</Text>
          <Text className="text-xs text-stone-500">
            {new Date(reading.generated_at || reading.closed_at || Date.now()).toLocaleString()}
          </Text>
        </View>

        <View className="border-b border-dashed border-stone-400 pb-3 mb-3 space-y-1">
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">{ACCOUNTING_LABELS.thermal.grossSalesVatInc}</Text>
            <Text className="text-xs font-mono font-bold">
              {formatCurrency(reading.gross_sales)}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">{ACCOUNTING_LABELS.thermal.discountsAndComps}</Text>
            <Text className="text-xs font-mono font-bold">
              -{formatCurrency(reading.discount_total)}
            </Text>
          </View>
          <View className="flex-row justify-between border-t border-stone-200 pt-1">
            <Text className="text-xs font-mono font-bold">
              {ACCOUNTING_LABELS.thermal.totalSalesVatInc}
            </Text>
            <Text className="text-xs font-mono font-bold">{formatCurrency(reading.net_sales)}</Text>
          </View>
          {(reading.cafe_sales !== undefined || reading.event_sales !== undefined) && (
            <View className="border-t border-stone-200 pt-1 mt-1 space-y-0.5">
              <View className="flex-row justify-between">
                <Text className="text-[10px] font-mono text-stone-600">CAFE MODE SALES</Text>
                <Text className="text-[10px] font-mono font-bold">
                  {formatCurrency(reading.cafe_sales || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-[10px] font-mono text-stone-600">EVENT MODE SALES</Text>
                <Text className="text-[10px] font-mono font-bold">
                  {formatCurrency(reading.event_sales || 0)}
                </Text>
              </View>
            </View>
          )}
        </View>

        <View className="border-b border-dashed border-stone-400 pb-3 mb-3 space-y-1">
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">VATABLE SALES</Text>
            <Text className="text-xs font-mono">{formatCurrency(reading.vatable_sales)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">12% VAT</Text>
            <Text className="text-xs font-mono">{formatCurrency(reading.vat_amount)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">VAT-EXEMPT SALES</Text>
            <Text className="text-xs font-mono">
              {formatCurrency(reading.vat_exempt_sales || 0)}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">{ACCOUNTING_LABELS.thermal.serviceCharge10}</Text>
            <Text className="text-xs font-mono">{formatCurrency(reading.service_charge)}</Text>
          </View>
          {(reading.door_charge_gross ?? 0) > 0 && (
            <>
              <View className="flex-row justify-between">
                <Text className="text-xs font-mono">
                  {ACCOUNTING_LABELS.thermal.doorChargeBandShare}
                </Text>
                <Text className="text-xs font-mono">
                  {formatCurrency(reading.door_charge_band_share || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-xs font-mono">
                  {ACCOUNTING_LABELS.thermal.doorChargeVenueShare}
                </Text>
                <Text className="text-xs font-mono">
                  {formatCurrency(reading.door_charge_venue_share || 0)}
                </Text>
              </View>
            </>
          )}
        </View>

        <View className="border-b border-dashed border-stone-400 pb-3 mb-3 space-y-1">
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">CASH TENDER</Text>
            <Text className="text-xs font-mono font-bold">
              {formatCurrency(reading.tender_cash)}
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">CARD TENDER</Text>
            <Text className="text-xs font-mono font-bold">
              {formatCurrency(reading.tender_card)}
            </Text>
          </View>
          {(reading.tender_gcash || 0) > 0 || (reading.tender_bank_transfer || 0) > 0 ? (
            <>
              <View className="flex-row justify-between">
                <Text className="text-xs font-mono">GCASH</Text>
                <Text className="text-xs font-mono font-bold">
                  {formatCurrency(reading.tender_gcash || 0)}
                </Text>
              </View>
              <View className="flex-row justify-between">
                <Text className="text-xs font-mono">BANK TRANSFER (QR)</Text>
                <Text className="text-xs font-mono font-bold">
                  {formatCurrency(reading.tender_bank_transfer || 0)}
                </Text>
              </View>
              {(reading.tender_digital_other || 0) > 0 && (
                <View className="flex-row justify-between">
                  <Text className="text-xs font-mono">OTHER DIGITAL</Text>
                  <Text className="text-xs font-mono font-bold">
                    {formatCurrency(reading.tender_digital_other || 0)}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <View className="flex-row justify-between">
              <Text className="text-xs font-mono">DIGITAL WALLET</Text>
              <Text className="text-xs font-mono font-bold">
                {formatCurrency(reading.tender_digital)}
              </Text>
            </View>
          )}
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">ONLINE DELIVERY</Text>
            <Text className="text-xs font-mono font-bold">
              {formatCurrency(reading.tender_delivery || 0)}
            </Text>
          </View>
          <View className="flex-row justify-between border-t border-stone-200 pt-1">
            <Text className="text-xs font-mono font-bold">TOTAL TENDER</Text>
            <Text className="text-xs font-mono font-bold">
              {formatCurrency(reading.total_tender)}
            </Text>
          </View>
        </View>

        {((reading.department_breakdown && reading.department_breakdown.length > 0) ||
          (reading.void_count || 0) > 0) && (
          <View className="border-b border-dashed border-stone-400 pb-3 mb-3 space-y-1">
            <Text className="text-[10px] font-mono font-bold text-stone-600">
              CATEGORY &amp; VOID SUMMARY
            </Text>
            {reading.department_breakdown?.map((dept, idx) => (
              <View
                key={`${dept.station}-${dept.category}-${idx}`}
                className="flex-row justify-between"
              >
                <Text className="text-[10px] font-mono text-stone-700">
                  {dept.category} ({dept.item_count})
                </Text>
                <Text className="text-[10px] font-mono font-bold">
                  {formatCurrency(dept.gross_sales)}
                </Text>
              </View>
            ))}
            {(reading.void_count || 0) > 0 && (
              <View className="flex-row justify-between">
                <Text className="text-[10px] font-mono text-stone-700">
                  VOIDS ({reading.void_count})
                </Text>
                <Text className="text-[10px] font-mono font-bold">
                  {formatCurrency(reading.void_amount || 0)}
                </Text>
              </View>
            )}
          </View>
        )}

        <View className="pb-3 space-y-1">
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">OPENING FLOAT</Text>
            <Text className="text-xs font-mono">{formatCurrency(reading.opening_float || 0)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">(+) CASH SALES</Text>
            <Text className="text-xs font-mono">{formatCurrency(reading.tender_cash || 0)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">(+) CASH IN</Text>
            <Text className="text-xs font-mono">{formatCurrency(reading.cash_in || 0)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">(-) PETTY OUT</Text>
            <Text className="text-xs font-mono">-{formatCurrency(reading.cash_out || 0)}</Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-mono">(-) SAFE DROPS</Text>
            <Text className="text-xs font-mono">-{formatCurrency(reading.safe_drops || 0)}</Text>
          </View>
          <View className="flex-row justify-between border-t border-stone-200 pt-1">
            <Text className="text-xs font-mono">EXPECTED CASH</Text>
            <Text className="text-xs font-mono font-bold">
              {formatCurrency(reading.expected_cash)}
            </Text>
          </View>
          {reading.counted_cash !== undefined && (
            <>
              <View className="flex-row justify-between">
                <Text className="text-xs font-mono">COUNTED CASH</Text>
                <Text className="text-xs font-mono font-bold">
                  {formatCurrency(reading.counted_cash)}
                </Text>
              </View>
              <View className="flex-row justify-between border-t border-stone-300 pt-1">
                <Text className="text-xs font-mono font-bold">VARIANCE</Text>
                <Text className="text-xs font-mono font-bold">
                  {reading.variance && reading.variance > 0 ? '+' : ''}
                  {formatCurrency(reading.variance || 0)}
                </Text>
              </View>
            </>
          )}
        </View>

        {isYReading && (
          <View className="border-t border-dashed border-stone-400 pt-3 pb-2 space-y-2">
            <Text className="text-xs font-mono font-bold">STAFF HANDOVER</Text>
            <Text className="text-[10px] font-mono">
              OUT: {reading.outgoing_staff_name || reading.performed_by_name || 'Staff'}
            </Text>
            <Text className="text-[10px] font-mono">SIG: _____________________</Text>
            <Text className="text-[10px] font-mono">
              IN: {reading.incoming_staff_name || 'Incoming Staff'}
            </Text>
            <Text className="text-[10px] font-mono">SIG: _____________________</Text>
          </View>
        )}

        {Boolean(reading.notes?.trim()) && (
          <View className="border-t border-dashed border-stone-400 pt-2 pb-2">
            <Text className="text-[10px] font-mono text-stone-600">NOTE: {reading.notes}</Text>
          </View>
        )}

        <View className="items-center border-t border-dashed border-stone-400 pt-3 mt-2">
          <Text className="text-[10px] text-stone-500 uppercase tracking-widest text-center">
            *** END OF REPORT ***
          </Text>
        </View>
      </View>
    </View>
  );
};
