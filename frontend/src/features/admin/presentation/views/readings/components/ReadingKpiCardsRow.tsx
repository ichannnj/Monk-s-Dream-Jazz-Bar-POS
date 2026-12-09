import React from 'react';
import { View, Text } from 'react-native';
import { ArrowUpRight, Coins } from 'lucide-react-native';
import { ACCOUNTING_LABELS, formatCurrency } from '@monks/shared';
import type { ReadingData } from '../../../../data/readings.api';

interface ReadingKpiCardsRowProps {
  activeReading: ReadingData | null;
}

export const ReadingKpiCardsRow: React.FC<ReadingKpiCardsRowProps> = ({ activeReading }) => {
  return (
    <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Gross Sales */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-base font-bold text-[#706864]">
            {ACCOUNTING_LABELS.grossSalesVatInc}
          </Text>
          <ArrowUpRight size={18} color="#810021" />
        </View>
        <Text className="text-2xl sm:text-3xl font-black text-[#1A1617] tabular-nums">
          {formatCurrency(activeReading?.gross_sales || 0)}
        </Text>
        <Text className="text-base text-[#706864] mt-1 tabular-nums">
          {activeReading?.transaction_count || 0} Settled Tabs
        </Text>
      </View>

      {/* Total Sales (VAT-Inc) */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5">
        <Text className="text-base font-bold text-[#706864] mb-1">
          {ACCOUNTING_LABELS.totalSalesVatIncShort}
        </Text>
        <Text className="text-2xl sm:text-3xl font-black text-[#810021] tabular-nums">
          {formatCurrency(activeReading?.net_sales || 0)}
        </Text>
        <Text className="text-base text-[#706864] mt-1 tabular-nums">
          After {formatCurrency(activeReading?.discount_total || 0)} discounts
        </Text>
      </View>

      {/* Expected Cash in Drawer */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5">
        <View className="flex-row justify-between items-center mb-1">
          <Text className="text-base font-bold text-[#706864]">Expected Cash in Till</Text>
          <Coins size={18} color="#1A1617" />
        </View>
        <Text className="text-2xl sm:text-3xl font-black text-[#1A1617] tabular-nums">
          {formatCurrency(activeReading?.expected_cash || 0)}
        </Text>
        <Text className="text-base text-[#706864] mt-1 tabular-nums">
          Float: {formatCurrency(activeReading?.opening_float || 0)} · Cash:{' '}
          {formatCurrency(activeReading?.tender_cash || 0)}
        </Text>
      </View>

      {/* Non-Cash Tenders */}
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5">
        <Text className="text-base font-bold text-[#706864] mb-1">Card &amp; Digital Tenders</Text>
        <Text className="text-2xl sm:text-3xl font-black text-[#1A1617] tabular-nums">
          {formatCurrency((activeReading?.tender_card || 0) + (activeReading?.tender_digital || 0))}
        </Text>
        <Text className="text-base text-[#706864] mt-1 tabular-nums">
          Card: {formatCurrency(activeReading?.tender_card || 0)} · Digital:{' '}
          {formatCurrency(activeReading?.tender_digital || 0)}
        </Text>
      </View>
    </View>
  );
};
