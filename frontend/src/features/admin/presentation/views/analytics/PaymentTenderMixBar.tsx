import React from 'react';
import { View, Text } from 'react-native';
import { PieChart } from 'lucide-react-native';
import { ACCOUNTING_LABELS, formatCurrency } from '@monks/shared';
import { AnimatedNumber, AnimatedProgressBar } from '@/features/shared';

interface TenderBreakdownData {
  cash: number;
  card: number;
  digital: number;
  delivery: number;
  total?: number;
}

interface PaymentTenderMixBarProps {
  data: TenderBreakdownData;
}

export const PaymentTenderMixBar: React.FC<PaymentTenderMixBarProps> = ({ data }) => {
  const total = data.total || data.cash + data.card + data.digital + data.delivery;

  const cashPct = total > 0 ? (data.cash / total) * 100 : 0;
  const cardPct = total > 0 ? (data.card / total) * 100 : 0;
  const digitalPct = total > 0 ? (data.digital / total) * 100 : 0;
  const deliveryPct = total > 0 ? (data.delivery / total) * 100 : 0;

  return (
    <View className="flex-1 min-w-0 rounded-2xl border border-stone-200/80 bg-white p-4 sm:p-6 shadow-xs overflow-hidden">
      {/* Header (Minimal, No Subtitles) */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <View className="flex-row items-center gap-2.5">
          <View className="w-8 h-8 rounded-lg bg-[#EFECE6] border border-stone-200 items-center justify-center">
            <PieChart size={16} color="#810021" />
          </View>
          <Text className="text-lg font-bold text-stone-900">Payment Tender Mix</Text>
        </View>

        <View className="rounded-xl bg-[#EFECE6] border border-stone-200 px-3 py-1 shrink-0">
          <Text className="text-xs text-stone-500 font-medium">Total</Text>
          <AnimatedNumber
            value={total}
            prefix="₱"
            decimals={2}
            className="text-sm font-black text-stone-900"
          />
        </View>
      </View>

      {/* Segmented Progress Bar (3-Color Scheme: Burgundy #810021, Charcoal, Muted Stone) */}
      <View className="h-2.5 w-full bg-stone-100 rounded-full overflow-hidden flex-row mb-4">
        {cashPct > 0 && (
          <AnimatedProgressBar
            percent={cashPct}
            className="h-full bg-stone-800"
            accessibilityLabel={`Cash: ${cashPct.toFixed(1)}%`}
          />
        )}
        {digitalPct > 0 && (
          <AnimatedProgressBar
            percent={digitalPct}
            className="h-full bg-[#810021]"
            accessibilityLabel={`Digital: ${digitalPct.toFixed(1)}%`}
          />
        )}
        {cardPct > 0 && (
          <AnimatedProgressBar
            percent={cardPct}
            className="h-full bg-stone-500"
            accessibilityLabel={`Card: ${cardPct.toFixed(1)}%`}
          />
        )}
        {deliveryPct > 0 && (
          <AnimatedProgressBar
            percent={deliveryPct}
            className="h-full bg-stone-400"
            accessibilityLabel={`Delivery: ${deliveryPct.toFixed(1)}%`}
          />
        )}
        {total === 0 && <View className="h-full w-full bg-stone-200" />}
      </View>

      {/* Metric Cards Grid: 2 columns on mobile/tablet/desktop */}
      <View className="grid grid-cols-2 gap-2.5">
        {/* Cash */}
        <View className="p-3 rounded-xl border border-stone-200/80 bg-[#EFECE6]">
          <View className="flex-row items-center justify-between mb-0.5">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2 h-2 rounded-full bg-stone-800" />
              <Text className="text-xs font-bold text-stone-700">Cash</Text>
            </View>
            <Text className="text-xs font-bold text-stone-800">{cashPct.toFixed(1)}%</Text>
          </View>
          <Text className="text-base font-black text-stone-900">{formatCurrency(data.cash)}</Text>
        </View>

        {/* Digital */}
        <View className="p-3 rounded-xl border border-stone-200/80 bg-[#EFECE6]">
          <View className="flex-row items-center justify-between mb-0.5">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2 h-2 rounded-full bg-[#810021]" />
              <Text className="text-xs font-bold text-stone-700">Digital / QR</Text>
            </View>
            <Text className="text-xs font-bold text-[#810021]">{digitalPct.toFixed(1)}%</Text>
          </View>
          <Text className="text-base font-black text-stone-900">
            {formatCurrency(data.digital)}
          </Text>
        </View>

        {/* Card */}
        <View className="p-3 rounded-xl border border-stone-200/80 bg-[#EFECE6]">
          <View className="flex-row items-center justify-between mb-0.5">
            <View className="flex-row items-center gap-1.5">
              <View className="w-2 h-2 rounded-full bg-stone-500" />
              <Text className="text-xs font-bold text-stone-700">Card</Text>
            </View>
            <Text className="text-xs font-bold text-stone-700">{cardPct.toFixed(1)}%</Text>
          </View>
          <Text className="text-base font-black text-stone-900">{formatCurrency(data.card)}</Text>
        </View>

        {/* Delivery */}
        {deliveryPct > 0 ? (
          <View className="p-3 rounded-xl border border-stone-200/80 bg-[#EFECE6]">
            <View className="flex-row items-center justify-between mb-0.5">
              <View className="flex-row items-center gap-1.5">
                <View className="w-2 h-2 rounded-full bg-stone-400" />
                <Text className="text-xs font-bold text-stone-700">Delivery</Text>
              </View>
              <Text className="text-xs font-bold text-stone-600">{deliveryPct.toFixed(1)}%</Text>
            </View>
            <Text className="text-base font-black text-stone-900">
              {formatCurrency(data.delivery)}
            </Text>
          </View>
        ) : (
          <View className="p-3 rounded-xl border border-stone-200/60 bg-[#EFECE6]/60 opacity-60">
            <View className="flex-row items-center justify-between mb-0.5">
              <View className="flex-row items-center gap-1.5">
                <View className="w-2 h-2 rounded-full bg-stone-400" />
                <Text className="text-xs font-bold text-stone-500">Delivery</Text>
              </View>
              <Text className="text-xs font-bold text-stone-400">0.0%</Text>
            </View>
            <Text className="text-base font-black text-stone-600">{formatCurrency(0)}</Text>
          </View>
        )}
      </View>

      <Text className="mt-3 text-[11px] text-stone-400">
        {ACCOUNTING_LABELS.tenderTotalsIncludeScNote}
      </Text>
    </View>
  );
};
