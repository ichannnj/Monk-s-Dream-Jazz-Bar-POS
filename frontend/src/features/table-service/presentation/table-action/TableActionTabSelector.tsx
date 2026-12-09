import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Plus } from 'lucide-react-native';
import { CustomerTab } from '../../../../types/floor';
import { formatCurrency } from '@monks/shared';
import { deriveTabStatus, TAB_STATUS_DOT_COLORS } from '@/features/floor/domain/tableTabHelpers';

interface TableActionTabSelectorProps {
  tabs: CustomerTab[];
  selectedTabIndex: number;
  onSelectTab: (tabIndex: number) => void;
  onAddSplitTab?: () => void;
}

export const TableActionTabSelector: React.FC<TableActionTabSelectorProps> = ({
  tabs,
  selectedTabIndex,
  onSelectTab,
  onAddSplitTab,
}) => {
  if (!tabs || tabs.length === 0) return null;

  return (
    <View className="mb-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerClassName="flex-row gap-2 py-0.5"
      >
        {tabs.map((tab) => {
          const isSelected = tab.tabIndex === selectedTabIndex;
          const tabStatus = deriveTabStatus(tab);
          const dotColor = TAB_STATUS_DOT_COLORS[tabStatus];

          return (
            <Pressable
              key={tab.id || tab.tabIndex}
              onPress={() => onSelectTab(tab.tabIndex)}
              className={`flex-row items-center gap-2 px-3.5 py-2.5 rounded-2xl border min-h-[48px] active:scale-[0.985] active:opacity-90 ${
                isSelected ? 'bg-velvet border-velvet' : 'bg-ledger-canvas border-ledger-border'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={`Tab ${tab.tabIndex}: ${tab.guestName}, ${formatCurrency(tab.totalAmount)}`}
            >
              <View
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: isSelected ? '#F7F5F2' : dotColor }}
              />
              <Text
                className={`text-pos-base font-extrabold ${
                  isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                }`}
                numberOfLines={1}
              >
                {tab.guestName}
              </Text>
              <Text
                className={`text-pos-base font-bold tabular-nums ${
                  isSelected ? 'text-ledger-surface/85' : 'text-ledger-muted'
                }`}
              >
                {formatCurrency(tab.totalAmount)}
              </Text>
            </Pressable>
          );
        })}

        {onAddSplitTab ? (
          <Pressable
            onPress={onAddSplitTab}
            className="flex-row items-center gap-1.5 px-3.5 py-2.5 rounded-2xl border border-dashed border-ledger-border-strong bg-ledger-card active:scale-[0.985] min-h-[48px]"
            accessibilityRole="button"
            accessibilityLabel="Add new split tab"
          >
            <Plus size={16} color="#810021" strokeWidth={2.5} />
            <Text className="text-pos-base font-extrabold text-velvet">Split</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </View>
  );
};
