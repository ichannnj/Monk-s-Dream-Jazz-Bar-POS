import React from 'react';
import { View, Text } from 'react-native';
import { formatCurrency } from '@monks/shared';
import type { ReadingData } from '../../../../data/readings.types';

interface ReadingVisualBreakdownRowProps {
  reading: ReadingData | null;
}

export const ReadingVisualBreakdownRow: React.FC<ReadingVisualBreakdownRowProps> = ({
  reading,
}) => {
  if (!reading) return null;

  const totalTender = Math.max(
    0.01,
    (reading.tender_cash || 0) +
      (reading.tender_card || 0) +
      (reading.tender_digital || 0) +
      (reading.tender_delivery || 0)
  );
  const cashPct = Math.round(((reading.tender_cash || 0) / totalTender) * 100);
  const cardPct = Math.round(((reading.tender_card || 0) / totalTender) * 100);
  const digitalPct = Math.round(((reading.tender_digital || 0) / totalTender) * 100);
  const deliveryPct = Math.max(0, 100 - cashPct - cardPct - digitalPct);

  const cafeSales = reading.cafe_sales || 0;
  const eventSales = reading.event_sales || 0;
  const modeTotal = Math.max(0.01, cafeSales + eventSales);
  const cafePct = cafeSales + eventSales > 0 ? Math.round((cafeSales / modeTotal) * 100) : 100;
  const eventPct = cafeSales + eventSales > 0 ? Math.max(0, 100 - cafePct) : 0;

  const topCategories = (reading.department_breakdown || []).slice(0, 4);
  const maxCatSales = Math.max(1, ...topCategories.map((c) => c.gross_sales || 0));

  return (
    <View className="mb-8 space-y-4">
      <View className="flex-col lg:flex-row gap-4">
        {/* Payment Tender Mix Stacked Bar */}
        <View className="w-full lg:flex-1 bg-[#F5F3EB] rounded-2xl p-5 border border-stone-200/80 shadow-xs">
          <View className="flex-row items-center justify-between mb-3">
            <Text className="text-base font-extrabold uppercase tracking-wider text-stone-800">
              Payment Tender Mix
            </Text>
            <Text className="text-base font-bold text-stone-500">
              {formatCurrency(reading.total_tender || 0)}
            </Text>
          </View>

          <View className="h-3.5 w-full rounded-full overflow-hidden flex-row bg-stone-100 mb-3">
            {(reading.tender_cash || 0) > 0 && (
              <View style={{ width: `${cashPct}%` }} className="bg-[#1A1617] h-full" />
            )}
            {(reading.tender_card || 0) > 0 && (
              <View style={{ width: `${cardPct}%` }} className="bg-[#810021] h-full" />
            )}
            {(reading.tender_digital || 0) > 0 && (
              <View style={{ width: `${digitalPct}%` }} className="bg-amber-600 h-full" />
            )}
            {(reading.tender_delivery || 0) > 0 && (
              <View style={{ width: `${deliveryPct}%` }} className="bg-stone-400 h-full" />
            )}
          </View>

          <View className="flex-row flex-wrap gap-x-4 gap-y-1.5">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-[#1A1617]" />
              <Text className="text-base font-semibold text-stone-700">
                Cash {formatCurrency(reading.tender_cash || 0)} ({cashPct}%)
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-[#810021]" />
              <Text className="text-base font-semibold text-stone-700">
                Card {formatCurrency(reading.tender_card || 0)} ({cardPct}%)
              </Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <View className="w-2.5 h-2.5 rounded-full bg-amber-600" />
              <Text className="text-base font-semibold text-stone-700">
                {(reading.tender_gcash || 0) > 0 || (reading.tender_bank_transfer || 0) > 0
                  ? `GCash ${formatCurrency(reading.tender_gcash || 0)} · Bank QR ${formatCurrency(reading.tender_bank_transfer || 0)}`
                  : `QR ${formatCurrency(reading.tender_digital || 0)} (${digitalPct}%)`}
              </Text>
            </View>
            {(reading.tender_delivery || 0) > 0 && (
              <View className="flex-row items-center gap-1.5">
                <View className="w-2.5 h-2.5 rounded-full bg-stone-400" />
                <Text className="text-base font-semibold text-stone-700">
                  Delivery {formatCurrency(reading.tender_delivery || 0)} ({deliveryPct}%)
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Cafe vs Event Mode Split + Corkage / SC / Voids Strip */}
        <View className="w-full lg:flex-1 bg-[#F5F3EB] rounded-2xl p-5 border border-stone-200/80 shadow-xs justify-between">
          <View>
            <View className="flex-row items-center justify-between mb-3">
              <Text className="text-base font-extrabold uppercase tracking-wider text-stone-800">
                Cafe vs. Event Mode
              </Text>
              <Text className="text-base font-bold text-stone-500">
                {(reading.cafe_tx_count || 0) + (reading.event_tx_count || 0)} tabs
              </Text>
            </View>

            <View className="h-3.5 w-full rounded-full overflow-hidden flex-row bg-stone-100 mb-3">
              <View style={{ width: `${cafePct}%` }} className="bg-stone-700 h-full" />
              {eventPct > 0 && (
                <View style={{ width: `${eventPct}%` }} className="bg-[#810021] h-full" />
              )}
            </View>

            <View className="flex-row justify-between mb-4">
              <Text className="text-base font-semibold text-stone-700">
                Cafe: {formatCurrency(cafeSales)} ({cafePct}%)
              </Text>
              <Text className="text-base font-semibold text-[#810021]">
                Event: {formatCurrency(eventSales)} ({eventPct}%)
              </Text>
            </View>
          </View>

          <View className="flex-row items-center justify-between pt-3 border-t border-stone-200 gap-2">
            <View>
              <Text className="text-base font-bold uppercase text-stone-500">Service Chg</Text>
              <Text className="text-base font-black text-stone-900">
                {formatCurrency(reading.service_charge || 0)}
              </Text>
            </View>
            <View>
              <Text className="text-base font-bold uppercase text-stone-500">Corkage</Text>
              <Text className="text-base font-black text-stone-900">
                {formatCurrency(reading.corkage_total || 0)}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-base font-bold uppercase text-stone-500">
                Voids ({reading.void_count || 0})
              </Text>
              <Text className="text-base font-black text-[#810021]">
                {formatCurrency(reading.void_amount || 0)}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Top Category Sales Bars */}
      {topCategories.length > 0 && (
        <View className="bg-[#F5F3EB] rounded-2xl p-5 border border-stone-200/80 shadow-xs">
          <Text className="text-base font-extrabold uppercase tracking-wider text-stone-800 mb-3">
            Top Category Sales
          </Text>
          <View className="space-y-2.5">
            {topCategories.map((cat) => {
              const barWidth = Math.max(
                4,
                Math.round(((cat.gross_sales || 0) / maxCatSales) * 100)
              );
              return (
                <View key={`${cat.station}-${cat.category}`}>
                  <View className="flex-row justify-between items-center mb-1">
                    <Text className="text-base font-bold text-stone-800">
                      {cat.category}{' '}
                      <Text className="text-stone-400 font-medium">
                        ({cat.station} • {cat.item_count} items)
                      </Text>
                    </Text>
                    <Text className="text-base font-black text-stone-900">
                      {formatCurrency(cat.gross_sales || 0)}
                    </Text>
                  </View>
                  <View className="h-2 w-full rounded-full bg-stone-100 overflow-hidden">
                    <View
                      style={{ width: `${barWidth}%` }}
                      className="h-full bg-[#810021] rounded-full"
                    />
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
};
