import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Receipt, Eye } from 'lucide-react-native';
import { ACCOUNTING_LABELS, formatCurrency } from '@monks/shared';
import {
  zRecordToReadingData,
  type ZReadingRecord,
  type ReadingData,
} from '../../../data/readings.api';

interface ZReadingsHistoryTableProps {
  history: ZReadingRecord[];
  onViewRecord: (readingData: ReadingData) => void;
}

export const ZReadingsHistoryTable: React.FC<ZReadingsHistoryTableProps> = ({
  history,
  onViewRecord,
}) => {
  if (history.length === 0) {
    return (
      <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-8 items-center justify-center my-4">
        <Receipt size={36} color="#706864" />
        <Text className="text-lg font-bold text-[#1A1617] mt-2">No Past Z-Readings Recorded</Text>
        <Text className="text-base text-[#706864] mt-1 text-center">
          When shifts are officially closed, permanent Z-Reading records will appear here for audit
          and reprint.
        </Text>
      </View>
    );
  }

  const handleSelectRecord = (rec: ZReadingRecord) => {
    onViewRecord(zRecordToReadingData(rec));
  };

  return (
    <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] overflow-hidden">
      <View className="px-4 sm:px-6 py-4 border-b border-[#E2DED6] flex-row flex-wrap items-center justify-between gap-2 bg-[#F5F3EB]">
        <View className="flex-1 min-w-[200px]">
          <Text className="text-lg font-extrabold text-[#1A1617]">Historical Shift Z-Readings</Text>
          <Text className="text-base text-[#706864] mt-0.5">
            Permanent archive of closed shifts, cash reconciliations, and tax summaries
          </Text>
        </View>
        <Text className="text-base font-bold text-[#706864] tabular-nums">
          {history.length} Saved Records
        </Text>
      </View>

      {/* Mobile (< 768px): Stacked Ledger Cards (Zero horizontal scroll) */}
      <View className="md:hidden divide-y divide-[#E2DED6]">
        {history.map((record) => {
          const dateStr = new Date(record.closed_at).toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          const timeStr = new Date(record.closed_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });
          const scopeLabel =
            record.drawer_target === 'bar'
              ? 'Bar Till'
              : record.drawer_target === 'main'
                ? 'Main Floor'
                : 'Consolidated';

          return (
            <View key={record.id} className="p-4 space-y-3">
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2">
                  <View className="w-2.5 h-2.5 rounded-full bg-[#810021]" />
                  <Text className="text-lg font-black text-[#1A1617] tabular-nums">
                    Z-{String(record.z_number).padStart(4, '0')}
                  </Text>
                  <Text className="text-base font-semibold text-[#706864]">· {scopeLabel}</Text>
                </View>
                <View
                  className={`px-3 py-1 rounded-lg border ${
                    record.variance === 0
                      ? 'bg-[#F5F3EB] border-[#E2DED6]'
                      : record.variance > 0
                        ? 'bg-[#F5F3EB] border-[#B86B12]/40'
                        : 'bg-[#F5F3EB] border-[#9F1239]/40'
                  }`}
                >
                  <Text
                    className={`text-base font-extrabold tabular-nums ${
                      record.variance === 0
                        ? 'text-[#1F7A4C]'
                        : record.variance > 0
                          ? 'text-[#B86B12]'
                          : 'text-[#9F1239]'
                    }`}
                  >
                    {record.variance === 0
                      ? 'Balanced'
                      : `${record.variance > 0 ? '+' : ''}${formatCurrency(record.variance)}`}
                  </Text>
                </View>
              </View>

              <View className="space-y-1">
                <Text className="text-base text-[#706864] tabular-nums">
                  {dateStr} · {timeStr}
                </Text>
                <Text className="text-base text-[#1A1617]">
                  Closed by: <Text className="font-bold">{record.performed_by_name}</Text>
                </Text>
                <Text className="text-base text-[#706864] tabular-nums">
                  Counted Cash:{' '}
                  <Text className="font-bold text-[#1A1617]">
                    {formatCurrency(record.counted_cash)}
                  </Text>
                </Text>
              </View>

              <View className="flex-row items-center justify-between pt-2 border-t border-[#E2DED6] gap-3">
                <View>
                  <Text className="text-base text-[#706864]">
                    {ACCOUNTING_LABELS.totalSalesVatIncShort}
                  </Text>
                  <Text className="text-lg font-black text-[#1A1617] tabular-nums">
                    {formatCurrency(record.net_sales)}
                  </Text>
                </View>

                <Pressable
                  onPress={() => handleSelectRecord(record)}
                  className="min-h-[48px] px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 flex-row items-center gap-2"
                >
                  <Eye size={18} color="#810021" />
                  <Text className="text-base font-bold text-[#1A1617]">Reprint</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>

      {/* Desktop (>= 768px): Responsive Ledger Table */}
      <View className="hidden md:block divide-y divide-[#E2DED6]">
        {/* Header Row */}
        <View className="flex-row items-center px-6 py-3 bg-[#F5F3EB] gap-3">
          <Text className="w-24 text-base font-bold text-[#706864]">Z-Number</Text>
          <Text className="flex-1 min-w-[140px] text-base font-bold text-[#706864]">
            Date &amp; Time
          </Text>
          <Text className="w-32 text-base font-bold text-[#706864]">Till Scope</Text>
          <Text className="flex-1 min-w-[120px] text-base font-bold text-[#706864]">Closed By</Text>
          <Text className="w-32 text-base font-bold text-[#706864] text-right">
            {ACCOUNTING_LABELS.totalSalesVatIncShort}
          </Text>
          <Text className="w-32 text-base font-bold text-[#706864] text-right">Counted Cash</Text>
          <Text className="w-32 text-base font-bold text-[#706864] text-center">Variance</Text>
          <Text className="w-28 text-base font-bold text-[#706864] text-right">Actions</Text>
        </View>

        {/* Data Rows */}
        {history.map((record) => {
          const dateStr = new Date(record.closed_at).toLocaleDateString([], {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
          const timeStr = new Date(record.closed_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          });

          const scopeLabel =
            record.drawer_target === 'bar'
              ? 'Bar Till'
              : record.drawer_target === 'main'
                ? 'Main Floor'
                : 'Consolidated';

          return (
            <View key={record.id} className="flex-row items-center px-6 py-3.5 gap-3">
              <View className="w-24 flex-row items-center gap-1.5">
                <View className="w-2 h-2 rounded-full bg-[#810021]" />
                <Text className="text-base font-black text-[#1A1617] tabular-nums">
                  Z-{String(record.z_number).padStart(4, '0')}
                </Text>
              </View>

              <View className="flex-1 min-w-[140px]">
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">{dateStr}</Text>
                <Text className="text-base text-[#706864] tabular-nums">{timeStr}</Text>
              </View>

              <View className="w-32">
                <Text className="text-base font-semibold text-[#1A1617]">{scopeLabel}</Text>
              </View>

              <View className="flex-1 min-w-[120px]">
                <Text className="text-base font-medium text-[#1A1617]" numberOfLines={1}>
                  {record.performed_by_name}
                </Text>
              </View>

              <View className="w-32 items-end">
                <Text className="text-base font-black text-[#1A1617] tabular-nums">
                  {formatCurrency(record.net_sales)}
                </Text>
                <Text className="text-base text-[#706864] tabular-nums">
                  Gross {formatCurrency(record.gross_sales)}
                </Text>
              </View>

              <View className="w-32 items-end">
                <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                  {formatCurrency(record.counted_cash)}
                </Text>
              </View>

              <View className="w-32 items-center">
                <View
                  className={`px-3 py-1 rounded-lg border ${
                    record.variance === 0
                      ? 'bg-[#F5F3EB] border-[#E2DED6]'
                      : record.variance > 0
                        ? 'bg-[#F5F3EB] border-[#B86B12]/40'
                        : 'bg-[#F5F3EB] border-[#9F1239]/40'
                  }`}
                >
                  <Text
                    className={`text-base font-extrabold tabular-nums ${
                      record.variance === 0
                        ? 'text-[#1F7A4C]'
                        : record.variance > 0
                          ? 'text-[#B86B12]'
                          : 'text-[#9F1239]'
                    }`}
                  >
                    {record.variance === 0
                      ? 'Balanced'
                      : `${record.variance > 0 ? '+' : ''}${formatCurrency(record.variance)}`}
                  </Text>
                </View>
              </View>

              <View className="w-28 items-end">
                <Pressable
                  onPress={() => handleSelectRecord(record)}
                  className="flex-row items-center gap-1.5 px-3 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 min-h-[48px]"
                >
                  <Eye size={16} color="#810021" />
                  <Text className="text-base font-bold text-[#1A1617]">Reprint</Text>
                </Pressable>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};
