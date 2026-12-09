import React, { useCallback, useRef, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { X, Layers, Check, Plus, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import type { CustomerTab, TableItem } from '@/types/floor';
import { formatTableDisplayName } from '@/features/floor/domain/tableTabHelpers';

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
      <View className="flex-row items-center justify-between gap-3 mb-3">
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <View className="bg-velvet px-3 min-h-[40px] rounded-xl items-center justify-center shrink-0">
            <Text className="text-pos-base font-extrabold text-ledger-surface" numberOfLines={1}>
              {headerBadgeText}
            </Text>
          </View>
          <View className="flex-1 min-w-0">
            <Text className="text-pos-lg font-extrabold text-ledger-ink" numberOfLines={1}>
              {headerTitleText}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onClose}
          className="min-w-touch min-h-touch rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.98] active:opacity-90"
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
                className="min-w-touch min-h-touch px-2 rounded-xl bg-ledger-canvas border border-ledger-border-strong items-center justify-center active:scale-[0.98] active:opacity-90"
                accessibilityRole="button"
                accessibilityLabel="Scroll tabs left"
              >
                <ChevronLeft size={18} color="#1A1617" strokeWidth={2.5} />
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
              className="flex-1 min-w-0"
              contentContainerClassName="gap-2 py-1 px-0.5"
            >
              {table &&
                openTabs.map((tab) => {
                  const isSelected = selectedTabKeys.includes(`${table.id}:${tab.tabIndex}`);
                  return (
                    <Pressable
                      key={tab.id || tab.tabIndex}
                      onPress={() => onToggleTabSelection(table.id, tab.tabIndex)}
                      className={`flex-row items-center gap-2 px-3.5 py-2.5 rounded-xl border min-h-touch active:scale-[0.985] active:opacity-90 ${
                        isSelected
                          ? 'bg-velvet border-velvet'
                          : 'bg-ledger-canvas border-ledger-border'
                      }`}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Toggle ${tab.guestName} tab for ${formatCurrency(tab.totalAmount)}`}
                    >
                      {isSelected ? <Check size={16} color="#F7F5F2" strokeWidth={2.8} /> : null}
                      <Text
                        className={`text-pos-base font-extrabold ${
                          isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                        }`}
                      >
                        {tab.guestName}
                      </Text>
                      <Text
                        className={`text-pos-base font-bold tabular-nums ${
                          isSelected ? 'text-ledger-surface/90' : 'text-ledger-muted'
                        }`}
                      >
                        {formatCurrency(tab.totalAmount)}
                      </Text>
                    </Pressable>
                  );
                })}

              {table && openTabs.length > 1 ? (
                <Pressable
                  onPress={() => onToggleAllOnTable(table.id)}
                  className={`flex-row items-center gap-2 px-3.5 py-2.5 rounded-xl border min-h-touch active:scale-[0.985] active:opacity-90 ${
                    allCurrentTableSelected
                      ? 'bg-velvet border-velvet'
                      : 'bg-ledger-canvas border-ledger-border'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: allCurrentTableSelected }}
                  accessibilityLabel={`Select all ${openTabs.length} tabs on table for ${formatCurrency(tableGroupTotal)}`}
                >
                  <Layers
                    size={16}
                    color={allCurrentTableSelected ? '#F7F5F2' : '#810021'}
                    strokeWidth={2.4}
                  />
                  <Text
                    className={`text-pos-base font-extrabold ${
                      allCurrentTableSelected ? 'text-ledger-surface' : 'text-velvet'
                    }`}
                  >
                    All on Table ({openTabs.length})
                  </Text>
                </Pressable>
              ) : null}

              {otherOpenTabsCount > 0 ? (
                <Pressable
                  onPress={onToggleCrossTablePicker}
                  className={`flex-row items-center gap-2 px-3.5 py-2.5 rounded-xl border min-h-touch active:scale-[0.985] active:opacity-90 ${
                    isCrossTablePickerOpen
                      ? 'bg-ledger-ink border-ledger-ink'
                      : 'bg-ledger-canvas border-ledger-border-strong'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: isCrossTablePickerOpen }}
                  accessibilityLabel="Add or remove tabs from other tables"
                >
                  <Plus
                    size={16}
                    color={isCrossTablePickerOpen ? '#F7F5F2' : '#1A1617'}
                    strokeWidth={2.5}
                  />
                  <Text
                    className={`text-pos-base font-extrabold ${
                      isCrossTablePickerOpen ? 'text-ledger-surface' : 'text-ledger-ink'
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
                className="min-w-touch min-h-touch px-2 rounded-xl bg-ledger-canvas border border-ledger-border-strong items-center justify-center active:scale-[0.98] active:opacity-90"
                accessibilityRole="button"
                accessibilityLabel="Scroll tabs right"
              >
                <ChevronRight size={18} color="#1A1617" strokeWidth={2.5} />
              </Pressable>
            ) : null}
          </View>

          {isCrossTablePickerOpen && otherOccupiedTables.length > 0 ? (
            <View className="mt-2.5 p-3 rounded-2xl bg-ledger-canvas border border-ledger-border-strong max-h-[200px]">
              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="gap-2.5">
                  {otherOccupiedTables.map((otherTbl) => {
                    const otherTabs = (otherTbl.tabs || [])
                      .filter((tb) => tb.status === 'open')
                      .sort((a, b) => a.tabIndex - b.tabIndex);
                    return (
                      <View key={otherTbl.id} className="gap-1.5">
                        <Text className="text-pos-base font-extrabold uppercase tracking-wider text-ledger-muted">
                          {formatTableDisplayName(otherTbl.code, otherTbl.area)}
                        </Text>
                        <View className="flex-row flex-wrap gap-2">
                          {otherTabs.map((tb) => {
                            const isSelected = selectedTabKeys.includes(
                              `${otherTbl.id}:${tb.tabIndex}`
                            );
                            return (
                              <Pressable
                                key={tb.id || tb.tabIndex}
                                onPress={() => onToggleTabSelection(otherTbl.id, tb.tabIndex)}
                                className={`flex-row items-center gap-2 px-3 py-2 rounded-xl border min-h-touch active:scale-[0.985] active:opacity-90 ${
                                  isSelected
                                    ? 'bg-velvet border-velvet'
                                    : 'bg-ledger-card border-ledger-border'
                                }`}
                                accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                              >
                                {isSelected ? (
                                  <Check size={15} color="#F7F5F2" strokeWidth={2.8} />
                                ) : null}
                                <Text
                                  className={`text-pos-base font-extrabold ${
                                    isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                                  }`}
                                >
                                  {tb.guestName}
                                </Text>
                                <Text
                                  className={`text-pos-base font-bold tabular-nums ${
                                    isSelected ? 'text-ledger-surface/90' : 'text-ledger-muted'
                                  }`}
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
        <View className="flex-row items-center justify-between bg-ledger-canvas border border-ledger-border rounded-2xl px-4 py-2.5 mb-3">
          <Text className="text-pos-base font-extrabold uppercase tracking-wider text-ledger-muted">
            Total Due
          </Text>
          <Text className="text-pos-xl font-black text-velvet tabular-nums">
            {formatCurrency(grandTotal)}
          </Text>
        </View>
      ) : (
        <View className="bg-ledger-canvas border border-ledger-border rounded-2xl py-3.5 px-4 mb-3.5 items-center">
          <Text className="text-pos-base font-extrabold uppercase tracking-wider text-ledger-muted">
            Total Due
          </Text>
          <Text className="text-pos-3xl font-black text-velvet tabular-nums mt-0.5">
            {formatCurrency(grandTotal)}
          </Text>
        </View>
      )}
    </>
  );
};
