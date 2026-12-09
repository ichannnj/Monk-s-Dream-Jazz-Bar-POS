import React from 'react';
import { View, Text } from 'react-native';
import { formatCurrency } from '@monks/shared';

export interface CashlessKpiCardsRowProps {
  metrics: {
    totalCashless: number;
    count: number;
    gcashTotal: number;
    gcashCount: number;
    mayaTotal: number;
    mayaCount: number;
    qrphTotal: number;
    qrphCount: number;
    cardTotal: number;
    cardCount: number;
  };
}

export const CashlessKpiCardsRow: React.FC<CashlessKpiCardsRowProps> = ({ metrics }) => {
  return (
    <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
        <Text className="text-base font-bold text-[#706864]">Total Cashless</Text>
        <Text className="mt-1 text-xl font-black text-[#810021] tabular-nums">
          {formatCurrency(metrics.totalCashless)}
        </Text>
        <Text className="mt-0.5 text-base text-[#706864] tabular-nums">
          {metrics.count} payments
        </Text>
      </View>

      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
        <Text className="text-base font-bold text-[#706864]">GCash QR</Text>
        <Text className="mt-1 text-xl font-black text-[#1A1617] tabular-nums">
          {formatCurrency(metrics.gcashTotal)}
        </Text>
        <Text className="mt-0.5 text-base text-[#706864] tabular-nums">
          {metrics.gcashCount} checks
        </Text>
      </View>

      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
        <Text className="text-base font-bold text-[#706864]">Maya QR</Text>
        <Text className="mt-1 text-xl font-black text-[#1A1617] tabular-nums">
          {formatCurrency(metrics.mayaTotal)}
        </Text>
        <Text className="mt-0.5 text-base text-[#706864] tabular-nums">
          {metrics.mayaCount} checks
        </Text>
      </View>

      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
        <Text className="text-base font-bold text-[#706864]">QRPH &amp; Card</Text>
        <Text className="mt-1 text-xl font-black text-[#1A1617] tabular-nums">
          {formatCurrency(metrics.qrphTotal + metrics.cardTotal)}
        </Text>
        <Text className="mt-0.5 text-base text-[#706864] tabular-nums">
          {metrics.qrphCount + metrics.cardCount} checks
        </Text>
      </View>
    </View>
  );
};
