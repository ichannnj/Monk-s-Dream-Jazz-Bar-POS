import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ArrowRightLeft, Receipt } from 'lucide-react-native';
import { ACCOUNTING_LABELS, formatCurrency } from '@monks/shared';
import {
  yRecordToReadingData,
  type YReadingRecord,
  type ReadingData,
} from '../../../../data/readings.api';

interface YReadingsHistoryTableProps {
  history: YReadingRecord[];
  onViewRecord: (record: ReadingData) => void;
}

export const YReadingsHistoryTable: React.FC<YReadingsHistoryTableProps> = ({
  history,
  onViewRecord,
}) => {
  return (
    <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] overflow-hidden">
      <View className="px-4 sm:px-6 py-4 border-b border-[#E2DED6] flex-row flex-wrap items-center justify-between gap-2 bg-[#F5F3EB]">
        <View className="flex-1 min-w-[200px]">
          <Text className="text-lg font-extrabold text-[#1A1617]">Shift Handover Y-Reports</Text>
          <Text className="text-base text-[#706864] mt-0.5">
            Audited cashier shift handovers and rotation drawer reconciliations
          </Text>
        </View>
        <Text className="text-base font-bold text-[#706864] tabular-nums">
          {history.length} Handovers
        </Text>
      </View>

      {history.length === 0 ? (
        <View className="p-8 items-center justify-center">
          <ArrowRightLeft size={36} color="#706864" />
          <Text className="text-lg font-bold text-[#1A1617] mt-2">No Shift Handovers Found</Text>
          <Text className="text-base text-[#706864] mt-1 text-center">
            No shift handover records match the search or till filter.
          </Text>
        </View>
      ) : (
        <>
          {/* Mobile (< 768px): Stacked Ledger Cards (Zero horizontal scroll) */}
          <View className="md:hidden divide-y divide-[#E2DED6]">
            {history.map((rec) => {
              const dateStr = new Date(rec.closed_at).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              });
              const timeStr = new Date(rec.closed_at).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              });
              const tillLabel =
                rec.drawer_target === 'bar'
                  ? 'Bar Till'
                  : rec.drawer_target === 'main'
                    ? 'Main Till'
                    : 'Consolidated';

              return (
                <View key={rec.id} className="p-4 space-y-3">
                  <View className="flex-row items-center justify-between gap-2">
                    <View className="flex-row items-center gap-2">
                      <View className="w-2.5 h-2.5 rounded-full bg-[#810021]" />
                      <Text className="text-lg font-black text-[#1A1617] tabular-nums">
                        Y-{String(rec.y_number).padStart(4, '0')}
                      </Text>
                      <Text className="text-base font-semibold text-[#706864]">· {tillLabel}</Text>
                    </View>
                    <View
                      className={`px-3 py-1 rounded-lg border ${
                        rec.variance === 0
                          ? 'bg-[#F5F3EB] border-[#E2DED6]'
                          : rec.variance > 0
                            ? 'bg-[#F5F3EB] border-[#B86B12]/40'
                            : 'bg-[#F5F3EB] border-[#9F1239]/40'
                      }`}
                    >
                      <Text
                        className={`text-base font-extrabold tabular-nums ${
                          rec.variance === 0
                            ? 'text-[#1F7A4C]'
                            : rec.variance > 0
                              ? 'text-[#B86B12]'
                              : 'text-[#9F1239]'
                        }`}
                      >
                        {rec.variance === 0
                          ? 'Balanced'
                          : `${rec.variance > 0 ? '+' : ''}${formatCurrency(rec.variance)}`}
                      </Text>
                    </View>
                  </View>

                  <View className="space-y-1">
                    <Text className="text-base text-[#706864] tabular-nums">
                      {dateStr} · {timeStr}
                    </Text>
                    <Text className="text-base text-[#1A1617]">
                      Out: <Text className="font-bold">{rec.outgoing_staff_name}</Text> → In:{' '}
                      <Text className="font-bold">{rec.incoming_staff_name}</Text>
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between pt-2 border-t border-[#E2DED6] gap-3">
                    <View>
                      <Text className="text-base text-[#706864]">
                        {ACCOUNTING_LABELS.totalSalesVatIncShort}
                      </Text>
                      <Text className="text-lg font-black text-[#1A1617] tabular-nums">
                        {formatCurrency(rec.net_sales)}
                      </Text>
                    </View>

                    <Pressable
                      onPress={() => onViewRecord(yRecordToReadingData(rec))}
                      className="min-h-[48px] px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 flex-row items-center gap-2"
                    >
                      <Receipt size={18} color="#810021" />
                      <Text className="text-base font-bold text-[#1A1617]">Reprint</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Desktop (>= 768px): Responsive Ledger Table */}
          <View className="hidden md:block divide-y divide-[#E2DED6]">
            <View className="flex-row items-center px-6 py-3 bg-[#F5F3EB] gap-3">
              <Text className="w-24 text-base font-bold text-[#706864]">Y-Number</Text>
              <Text className="flex-1 min-w-[140px] text-base font-bold text-[#706864]">
                Date &amp; Time
              </Text>
              <Text className="w-28 text-base font-bold text-[#706864]">Till</Text>
              <Text className="flex-1 min-w-[140px] text-base font-bold text-[#706864]">
                Handover
              </Text>
              <Text className="w-32 text-base font-bold text-[#706864] text-right">
                {ACCOUNTING_LABELS.totalSalesVatIncShort}
              </Text>
              <Text className="w-32 text-base font-bold text-[#706864] text-center">Variance</Text>
              <Text className="w-28 text-base font-bold text-[#706864] text-right">Actions</Text>
            </View>

            {history.map((rec) => (
              <View key={rec.id} className="flex-row items-center px-6 py-3.5 gap-3">
                <View className="w-24 flex-row items-center gap-1.5">
                  <View className="w-2 h-2 rounded-full bg-[#810021]" />
                  <Text className="text-base font-black text-[#1A1617] tabular-nums">
                    Y-{String(rec.y_number).padStart(4, '0')}
                  </Text>
                </View>
                <View className="flex-1 min-w-[140px]">
                  <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                    {new Date(rec.closed_at).toLocaleDateString([], {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </Text>
                  <Text className="text-base text-[#706864] tabular-nums">
                    {new Date(rec.closed_at).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </Text>
                </View>
                <View className="w-28">
                  <Text className="text-base font-semibold text-[#1A1617]">
                    {rec.drawer_target === 'bar'
                      ? 'Bar Till'
                      : rec.drawer_target === 'main'
                        ? 'Main Till'
                        : 'Consolidated'}
                  </Text>
                </View>
                <View className="flex-1 min-w-[140px]">
                  <Text className="text-base font-medium text-[#1A1617]" numberOfLines={1}>
                    {rec.outgoing_staff_name}
                  </Text>
                  <Text className="text-base text-[#706864]" numberOfLines={1}>
                    → {rec.incoming_staff_name}
                  </Text>
                </View>
                <View className="w-32 items-end">
                  <Text className="text-base font-black text-[#1A1617] tabular-nums">
                    {formatCurrency(rec.net_sales)}
                  </Text>
                </View>
                <View className="w-32 items-center">
                  <View
                    className={`px-3 py-1 rounded-lg border ${
                      rec.variance === 0
                        ? 'bg-[#F5F3EB] border-[#E2DED6]'
                        : rec.variance > 0
                          ? 'bg-[#F5F3EB] border-[#B86B12]/40'
                          : 'bg-[#F5F3EB] border-[#9F1239]/40'
                    }`}
                  >
                    <Text
                      className={`text-base font-extrabold tabular-nums ${
                        rec.variance === 0
                          ? 'text-[#1F7A4C]'
                          : rec.variance > 0
                            ? 'text-[#B86B12]'
                            : 'text-[#9F1239]'
                      }`}
                    >
                      {rec.variance === 0
                        ? 'Balanced'
                        : `${rec.variance > 0 ? '+' : ''}${formatCurrency(rec.variance)}`}
                    </Text>
                  </View>
                </View>
                <View className="w-28 items-end">
                  <Pressable
                    onPress={() => onViewRecord(yRecordToReadingData(rec))}
                    className="flex-row items-center gap-1.5 px-3 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 min-h-[48px]"
                  >
                    <Receipt size={16} color="#810021" />
                    <Text className="text-base font-bold text-[#1A1617]">Reprint</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
};
