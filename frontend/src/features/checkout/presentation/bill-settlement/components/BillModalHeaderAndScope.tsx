import React, { useCallback, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { X, Layers, Check, Plus, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import type { CustomerTab, TableItem } from '@/types/floor';
import { formatTableDisplayName } from '@/features/floor/domain/tableTabHelpers';
import { styles } from '../BillSettlementModal.styles';

interface BillModalHeaderAndScopeProps {
  isTakeout: boolean;
  takeoutOrder?: any;
  table?: TableItem | null;
  activeTab?: CustomerTab | null;
  allFloorTables?: TableItem[];
  selectedTabKeys: string[];
  selectedTabEntries: Array<{ table: TableItem; tab: CustomerTab }>;
  isCrossTablePickerOpen: boolean;
  onToggleCrossTablePicker: () => void;
  onToggleTabSelection: (tableId: string, tabIndex: number) => void;
  onToggleAllOnTable: (tableId: string) => void;
  grandTotal: number;
  onClose: () => void;
  isShortHeight?: boolean;
}

export const BillModalHeaderAndScope: React.FC<BillModalHeaderAndScopeProps> = ({
  isTakeout,
  takeoutOrder,
  table,
  activeTab,
  allFloorTables = [],
  selectedTabKeys,
  selectedTabEntries,
  isCrossTablePickerOpen,
  onToggleCrossTablePicker,
  onToggleTabSelection,
  onToggleAllOnTable,
  grandTotal,
  onClose,
  isShortHeight = false,
}) => {
  const tabScrollRef = useRef<ScrollView>(null);
  const [scrollX, setScrollX] = useState(0);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);

  const canScrollLeft = scrollX > 4;
  const canScrollRight = contentWidth - viewportWidth - scrollX > 4;

  const scrollTabsBy = useCallback(
    (delta: number) => {
      const maxScroll = Math.max(0, contentWidth - viewportWidth);
      const nextX = Math.max(0, Math.min(maxScroll, scrollX + delta));
      tabScrollRef.current?.scrollTo({ x: nextX, animated: true });
    },
    [contentWidth, viewportWidth, scrollX]
  );

  const openTabs = (table?.tabs || [])
    .filter((t) => t.status === 'open')
    .sort((a, b) => a.tabIndex - b.tabIndex);
  const tableGroupTotal = openTabs.reduce((sum, t) => sum + (t.totalAmount || 0), 0);
  const allCurrentTableSelected =
    Boolean(table) &&
    openTabs.length > 0 &&
    openTabs.every((t) => selectedTabKeys.includes(`${table!.id}:${t.tabIndex}`));

  const otherOccupiedTables = allFloorTables.filter(
    (t) => t.id !== table?.id && (t.tabs || []).some((tb) => tb.status === 'open')
  );
  const otherOpenTabsCount = otherOccupiedTables.reduce(
    (sum, t) => sum + (t.tabs || []).filter((tb) => tb.status === 'open').length,
    0
  );

  const uniqueSelectedTables = Array.from(
    new Set(selectedTabEntries.map((e) => formatTableDisplayName(e.table.code, e.table.area)))
  );
  const headerBadgeText = isTakeout
    ? `Takeout #${takeoutOrder?.ticketNumber || 'T-001'}`
    : uniqueSelectedTables.length > 1
      ? uniqueSelectedTables.join(' + ')
      : uniqueSelectedTables[0] ||
        (table ? formatTableDisplayName(table.code, table.area) : 'Multi-Tab');

  const headerTitleText = isTakeout
    ? takeoutOrder?.customerName || 'Walk-in'
    : selectedTabEntries.length > 1
      ? `${selectedTabEntries.length} Tabs · ${selectedTabEntries.map((e) => e.tab.guestName).join(', ')}`
      : selectedTabEntries[0]?.tab.guestName || activeTab?.guestName || 'Select Tabs';

  return (
    <>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View
            style={[
              styles.badge,
              { width: 'auto', paddingHorizontal: 12, height: 38, borderRadius: 12 },
            ]}
          >
            <Text style={{ fontSize: 13, fontWeight: '800', color: '#F7F5F2' }} numberOfLines={1}>
              {headerBadgeText}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.title} numberOfLines={1}>
              {headerTitleText}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onClose}
          style={styles.closeBtn}
          accessibilityRole="button"
          accessibilityLabel="Close billing modal"
        >
          <X size={20} color="#1A1617" />
        </Pressable>
      </View>

      {/* Multi-Select Tab & Cross-Table Scope Pills */}
      {!isTakeout && (openTabs.length > 1 || otherOpenTabsCount > 0 || !table) ? (
        <View className="mb-3">
          <View className="flex-row items-center gap-1.5">
            {canScrollLeft ? (
              <Pressable
                onPress={() => scrollTabsBy(-180)}
                className="min-w-[36px] min-h-[44px] px-1.5 rounded-xl bg-[#EFECE6] border border-stone-300 items-center justify-center active:bg-stone-200"
                accessibilityRole="button"
                accessibilityLabel="Scroll tabs left"
              >
                <ChevronLeft size={16} color="#1A1617" strokeWidth={2.5} />
              </Pressable>
            ) : null}

            <ScrollView
              ref={tabScrollRef}
              horizontal
              showsHorizontalScrollIndicator={true}
              scrollEventThrottle={16}
              onScroll={(e) => setScrollX(e.nativeEvent.contentOffset.x)}
              onLayout={(e) => setViewportWidth(e.nativeEvent.layout.width)}
              onContentSizeChange={(w) => setContentWidth(w)}
              className="flex-1 flex-grow-0"
              contentContainerStyle={{ gap: 8, paddingVertical: 4, paddingHorizontal: 2 }}
            >
              {table &&
                openTabs.map((tab) => {
                  const isSelected = selectedTabKeys.includes(`${table.id}:${tab.tabIndex}`);
                  return (
                    <Pressable
                      key={tab.id || tab.tabIndex}
                      onPress={() => onToggleTabSelection(table.id, tab.tabIndex)}
                      className={`flex-row items-center gap-1.5 px-3.5 py-2.5 rounded-xl border min-h-[44px] ${
                        isSelected
                          ? 'bg-[#810021] border-[#810021]'
                          : 'bg-[#EFECE6] border-stone-200 active:bg-stone-100'
                      }`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Toggle ${tab.guestName} tab for ${formatCurrency(tab.totalAmount)}`}
                    >
                      {isSelected ? <Check size={14} color="#F7F5F2" strokeWidth={2.8} /> : null}
                      <Text
                        className={`text-sm font-extrabold ${
                          isSelected ? 'text-white' : 'text-stone-900'
                        }`}
                      >
                        {tab.guestName}
                      </Text>
                      <Text
                        className={`text-xs font-bold ${isSelected ? 'text-white/85' : 'text-stone-500'}`}
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {formatCurrency(tab.totalAmount)}
                      </Text>
                    </Pressable>
                  );
                })}

              {table && openTabs.length > 1 ? (
                <Pressable
                  onPress={() => onToggleAllOnTable(table.id)}
                  className={`flex-row items-center gap-1.5 px-3.5 py-2.5 rounded-xl border min-h-[44px] ${
                    allCurrentTableSelected
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#EFECE6] border-stone-200 active:bg-stone-100'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: allCurrentTableSelected }}
                  accessibilityLabel={`Select all ${openTabs.length} tabs on table for ${formatCurrency(tableGroupTotal)}`}
                >
                  <Layers
                    size={14}
                    color={allCurrentTableSelected ? '#F7F5F2' : '#810021'}
                    strokeWidth={2.4}
                  />
                  <Text
                    className={`text-sm font-extrabold ${
                      allCurrentTableSelected ? 'text-white' : 'text-[#810021]'
                    }`}
                  >
                    All on Table ({openTabs.length})
                  </Text>
                </Pressable>
              ) : null}

              {otherOpenTabsCount > 0 ? (
                <Pressable
                  onPress={onToggleCrossTablePicker}
                  className={`flex-row items-center gap-1.5 px-3.5 py-2.5 rounded-xl border min-h-[44px] ${
                    isCrossTablePickerOpen
                      ? 'bg-[#1A1617] border-[#1A1617]'
                      : 'bg-[#EFECE6] border-stone-300 active:bg-stone-100'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isCrossTablePickerOpen }}
                  accessibilityLabel="Add or remove tabs from other tables"
                >
                  <Plus
                    size={14}
                    color={isCrossTablePickerOpen ? '#F7F5F2' : '#1A1617'}
                    strokeWidth={2.5}
                  />
                  <Text
                    className={`text-sm font-extrabold ${
                      isCrossTablePickerOpen ? 'text-white' : 'text-[#1A1617]'
                    }`}
                  >
                    Other Tables ({otherOpenTabsCount})
                  </Text>
                </Pressable>
              ) : null}
            </ScrollView>

            {canScrollRight ? (
              <Pressable
                onPress={() => scrollTabsBy(180)}
                className="min-w-[36px] min-h-[44px] px-1.5 rounded-xl bg-[#EFECE6] border border-stone-300 items-center justify-center active:bg-stone-200"
                accessibilityRole="button"
                accessibilityLabel="Scroll tabs right"
              >
                <ChevronRight size={16} color="#1A1617" strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </View>

          {isCrossTablePickerOpen && otherOccupiedTables.length > 0 ? (
            <View className="mt-2.5 p-3 rounded-2xl bg-[#EFECE6] border border-stone-300 max-h-[180px]">
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="gap-2">
                  {otherOccupiedTables.map((otherTbl) => {
                    const otherTabs = (otherTbl.tabs || [])
                      .filter((tb) => tb.status === 'open')
                      .sort((a, b) => a.tabIndex - b.tabIndex);
                    return (
                      <View key={otherTbl.id} className="gap-1.5">
                        <Text className="text-xs font-extrabold uppercase tracking-wider text-[#706864]">
                          {formatTableDisplayName(otherTbl.code, otherTbl.area)}
                        </Text>
                        <View className="flex-row flex-wrap gap-1.5">
                          {otherTabs.map((tb) => {
                            const isSelected = selectedTabKeys.includes(
                              `${otherTbl.id}:${tb.tabIndex}`
                            );
                            return (
                              <Pressable
                                key={tb.id || tb.tabIndex}
                                onPress={() => onToggleTabSelection(otherTbl.id, tb.tabIndex)}
                                className={`flex-row items-center gap-1.5 px-3 py-2 rounded-xl border min-h-[40px] ${
                                  isSelected
                                    ? 'bg-[#810021] border-[#810021]'
                                    : 'bg-white border-stone-200'
                                }`}
                                accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                              >
                                {isSelected ? (
                                  <Check size={13} color="#F7F5F2" strokeWidth={2.8} />
                                ) : null}
                                <Text
                                  className={`text-xs font-extrabold ${
                                    isSelected ? 'text-white' : 'text-[#1A1617]'
                                  }`}
                                >
                                  {tb.guestName}
                                </Text>
                                <Text
                                  className={`text-xs font-bold ${
                                    isSelected ? 'text-white/85' : 'text-stone-500'
                                  }`}
                                  style={{ fontVariant: ['tabular-nums'] }}
                                >
                                  {formatCurrency(tb.totalAmount)}
                                </Text>
                              </Pressable>
                            );
                          })}
                        </View>
                      </View>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Total Display Card */}
      {isShortHeight ? (
        <View style={styles.totalDisplayCardCompact}>
          <Text style={styles.totalCardLabelCompact}>Total Due</Text>
          <Text style={styles.totalCardAmountCompact}>{formatCurrency(grandTotal)}</Text>
        </View>
      ) : (
        <View style={styles.totalDisplayCard}>
          <View style={{ alignItems: 'center' }}>
            <Text style={styles.totalCardLabel}>Total Due</Text>
            <Text style={styles.totalCardAmount}>{formatCurrency(grandTotal)}</Text>
          </View>
        </View>
      )}
    </>
  );
};
