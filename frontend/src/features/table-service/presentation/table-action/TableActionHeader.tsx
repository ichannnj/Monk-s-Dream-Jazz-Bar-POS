import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { X } from 'lucide-react-native';
import { TableItem } from '../../../../types/floor';
import { formatCurrency } from '@monks/shared';
import {
  formatFloorAreaLabel,
  formatTableDisplayName,
  getOpenTabs,
} from '@/features/floor/domain/tableTabHelpers';

interface TableActionHeaderProps {
  table: TableItem;
  onClose: () => void;
}

export const TableActionHeader: React.FC<TableActionHeaderProps> = ({ table, onClose }) => {
  const displayName = formatTableDisplayName(table.code, table.area);
  const openTabs = getOpenTabs(table);
  const tabCount = openTabs.length;
  const tableTotal =
    table.totalAmount ?? openTabs.reduce((sum, t) => sum + (t.totalAmount || 0), 0);

  return (
    <View className="flex-row justify-between items-center pb-3 mb-3 border-b border-ledger-border">
      <View className="flex-row items-center gap-3 flex-1 min-w-0 pr-2">
        <View className="px-3.5 min-h-[48px] rounded-2xl bg-velvet items-center justify-center">
          <Text className="text-ledger-surface text-pos-md font-black">{displayName}</Text>
        </View>
        <View className="flex-1 min-w-0">
          <View className="flex-row items-center gap-2 flex-wrap">
            {tabCount > 1 ? (
              <View className="px-2.5 py-1 rounded-lg bg-velvet-subtle border border-ledger-border">
                <Text className="text-pos-base font-extrabold text-velvet tabular-nums">
                  {tabCount} Tabs · {formatCurrency(tableTotal)}
                </Text>
              </View>
            ) : (
              <Text className="text-pos-base font-extrabold text-ledger-ink" numberOfLines={1}>
                {openTabs[0]?.guestName || 'Active Tab'}
              </Text>
            )}
          </View>
          <Text className="text-pos-base text-ledger-muted font-semibold mt-0.5" numberOfLines={1}>
            {formatFloorAreaLabel(table.area)}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={onClose}
        className="min-w-[48px] min-h-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.98]"
        accessibilityRole="button"
        accessibilityLabel="Close modal"
      >
        <X size={20} color="#1A1617" />
      </Pressable>
    </View>
  );
};
