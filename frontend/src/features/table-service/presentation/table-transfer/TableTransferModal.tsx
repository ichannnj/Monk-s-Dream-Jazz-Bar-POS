import React, { useState, useMemo } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Repeat, Coffee, Wine, ArrowRight } from 'lucide-react-native';
import { TableItem, TableArea } from '../../../../types/floor';
import { formatCurrency } from '@monks/shared';
import { ResponsiveModal } from '@/features/shared';
import { toast } from '../../../shared/toast/useToastStore';
import { sortTablesInOrder } from '@/features/floor/domain/tableTabHelpers';

interface TableTransferModalProps {
  visible: boolean;
  originTable: TableItem | null;
  allTables: TableItem[];
  onClose: () => void;
  onConfirmTransfer: (
    originId: string,
    targetId: string,
    mode: 'entire' | 'tab',
    tabIndex?: number,
    reason?: string
  ) => void;
}

export const TableTransferModal: React.FC<TableTransferModalProps> = ({
  visible,
  originTable,
  allTables,
  onClose,
  onConfirmTransfer,
}) => {
  const [mode, setMode] = useState<'entire' | 'tab'>('entire');
  const [selectedTabIndex, setSelectedTabIndex] = useState<number>(
    originTable?.tabs?.[0]?.tabIndex ?? originTable?.activeTabs?.[0] ?? 1
  );
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [targetAreaFilter, setTargetAreaFilter] = useState<TableArea | 'all'>('all');
  const [selectedReason, setSelectedReason] = useState<string>('Guest relocation');

  React.useEffect(() => {
    if (originTable?.tabs && originTable.tabs.length > 0) {
      setSelectedTabIndex(originTable.tabs[0].tabIndex);
    }
    setSelectedTargetId(null);
  }, [originTable, visible]);

  const availableTargets = useMemo(() => {
    if (!originTable) return [];
    const filtered = allTables.filter((t) => {
      if (t.id === originTable.id) return false;
      if (targetAreaFilter !== 'all' && t.area !== targetAreaFilter) return false;
      return true;
    });
    return sortTablesInOrder(filtered);
  }, [allTables, originTable, targetAreaFilter]);

  if (!originTable) return null;

  const presetReasons = ['Guest relocation', 'Bar seating', 'Joined friends', 'Stage seating'];
  const selectedTargetTable = allTables.find((t) => t.id === selectedTargetId);
  const originTabs = originTable.tabs || [];

  const handleConfirm = () => {
    if (!selectedTargetId) {
      toast.warning('Please select a destination table.', {
        title: 'Destination Required',
      });
      return;
    }

    try {
      onConfirmTransfer(
        originTable.id,
        selectedTargetId,
        mode,
        mode === 'tab' ? selectedTabIndex : undefined,
        selectedReason
      );
      toast.success(
        `Transferred ${mode === 'entire' ? 'Table ' + originTable.code : 'Tab #' + selectedTabIndex} to Table ${selectedTargetTable?.code}.`,
        { title: 'Transfer Completed' }
      );
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to complete table transfer.';
      toast.error(message, {
        title: 'Transfer Error',
      });
    }
  };

  const footer = (
    <View className="flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
      <View className="min-w-0">
        {selectedTargetTable ? (
          <Text className="text-pos-base font-medium text-ledger-muted" numberOfLines={1}>
            Target:{' '}
            <Text className="font-extrabold text-ledger-ink">Table {selectedTargetTable.code}</Text>
          </Text>
        ) : (
          <Text className="text-pos-base font-medium text-ledger-muted">
            Select destination table
          </Text>
        )}
      </View>

      <View className="flex-row gap-3">
        <Pressable
          onPress={onClose}
          className="flex-1 sm:flex-initial min-h-[48px] px-5 rounded-xl border border-ledger-border bg-ledger-card items-center justify-center active:scale-[0.985] active:opacity-90"
          accessibilityRole="button"
          accessibilityLabel="Cancel table transfer"
        >
          <Text className="text-pos-base font-bold text-ledger-ink">Cancel</Text>
        </Pressable>

        <Pressable
          onPress={handleConfirm}
          disabled={!selectedTargetId}
          className={`flex-[1.5] sm:flex-initial min-h-[48px] px-5 rounded-xl bg-velvet flex-row items-center justify-center gap-2 active:scale-[0.985] active:opacity-90 ${
            !selectedTargetId ? 'opacity-45' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel="Confirm table transfer"
        >
          <Text className="text-pos-base font-extrabold text-ledger-surface">Confirm Transfer</Text>
          <ArrowRight size={18} color="#F7F5F2" strokeWidth={2.4} />
        </Pressable>
      </View>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title={`Transfer · Table ${originTable.code}`}
      subtitle={originTable.area === 'bar' ? 'MUSIC LOUNGE' : 'CAFE AREA'}
      headerIcon={
        <View className="w-10 h-10 rounded-xl bg-velvet-subtle border border-ledger-border items-center justify-center">
          <Repeat size={18} color="#810021" />
        </View>
      }
      footer={footer}
      size="lg"
    >
      <View className="gap-5">
        {/* 1. Scope Selector */}
        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2">Scope:</Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => setMode('entire')}
              className={`flex-1 min-h-[48px] rounded-xl border px-3 py-2.5 items-center justify-center active:scale-[0.985] active:opacity-90 ${
                mode === 'entire'
                  ? 'bg-velvet border-velvet'
                  : 'bg-ledger-card border-ledger-border'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === 'entire' }}
            >
              <Text
                className={`text-pos-base font-bold text-center ${
                  mode === 'entire' ? 'text-ledger-surface' : 'text-ledger-ink'
                }`}
              >
                Entire Table ({originTabs.length || originTable.activeTabs.length} tabs)
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setMode('tab')}
              className={`flex-1 min-h-[48px] rounded-xl border px-3 py-2.5 items-center justify-center active:scale-[0.985] active:opacity-90 ${
                mode === 'tab' ? 'bg-velvet border-velvet' : 'bg-ledger-card border-ledger-border'
              }`}
              accessibilityRole="button"
              accessibilityState={{ selected: mode === 'tab' }}
            >
              <Text
                className={`text-pos-base font-bold text-center ${
                  mode === 'tab' ? 'text-ledger-surface' : 'text-ledger-ink'
                }`}
              >
                Single Tab
              </Text>
            </Pressable>
          </View>
        </View>

        {/* 2. Tab Picker */}
        {mode === 'tab' ? (
          <View>
            <Text className="text-pos-base font-bold text-ledger-ink mb-2">Tab to Relocate:</Text>
            {originTabs.length === 0 ? (
              <View className="p-3.5 rounded-xl bg-ledger-canvas border border-ledger-border">
                <Text className="text-pos-base font-semibold text-ledger-muted tabular-nums">
                  Tab #1 ({formatCurrency(originTable.totalAmount || 0)})
                </Text>
              </View>
            ) : (
              <View className="gap-2">
                {originTabs.map((tab) => {
                  const isSelected = selectedTabIndex === tab.tabIndex;
                  return (
                    <Pressable
                      key={tab.id}
                      onPress={() => setSelectedTabIndex(tab.tabIndex)}
                      className={`min-h-[56px] flex-row items-center justify-between gap-3 rounded-xl border px-3.5 py-3 active:scale-[0.99] active:opacity-90 ${
                        isSelected
                          ? 'bg-velvet-subtle border-velvet'
                          : 'bg-ledger-card border-ledger-border'
                      }`}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isSelected }}
                    >
                      <View className="flex-row items-center gap-3 flex-1 min-w-0">
                        <View
                          className={`w-6 h-6 rounded-full border-2 items-center justify-center ${
                            isSelected ? 'border-velvet' : 'border-ledger-border-strong'
                          }`}
                        >
                          {isSelected ? <View className="w-3 h-3 rounded-full bg-velvet" /> : null}
                        </View>
                        <View className="flex-1 min-w-0">
                          <Text
                            className="text-pos-base font-extrabold text-ledger-ink"
                            numberOfLines={1}
                          >
                            Tab #{tab.tabIndex}: {tab.guestName}
                          </Text>
                          <Text className="text-pos-base font-medium text-ledger-muted">
                            {tab.items.length} items
                          </Text>
                        </View>
                      </View>
                      <Text className="text-pos-base font-extrabold text-velvet tabular-nums">
                        {formatCurrency(tab.totalAmount)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>
        ) : null}

        {/* 3. Reason */}
        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2">Reason:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2 pb-1"
          >
            {presetReasons.map((reason) => {
              const isSelected = selectedReason === reason;
              return (
                <Pressable
                  key={reason}
                  onPress={() => setSelectedReason(reason)}
                  className={`min-h-[48px] px-4 rounded-xl border items-center justify-center active:scale-[0.985] active:opacity-90 ${
                    isSelected ? 'bg-velvet border-velvet' : 'bg-ledger-card border-ledger-border'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    className={`text-pos-base font-bold ${
                      isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                    }`}
                  >
                    {reason}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 4. Destination Table Picker */}
        <View>
          <View className="flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <Text className="text-pos-base font-bold text-ledger-ink">Destination:</Text>

            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setTargetAreaFilter('all')}
                className={`min-h-[48px] px-3.5 rounded-xl border items-center justify-center active:scale-[0.985] ${
                  targetAreaFilter === 'all'
                    ? 'bg-velvet border-velvet'
                    : 'bg-ledger-card border-ledger-border'
                }`}
              >
                <Text
                  className={`text-pos-base font-bold ${
                    targetAreaFilter === 'all' ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  All
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTargetAreaFilter('cafe')}
                className={`min-h-[48px] px-3.5 rounded-xl border flex-row items-center gap-1.5 justify-center active:scale-[0.985] ${
                  targetAreaFilter === 'cafe'
                    ? 'bg-velvet border-velvet'
                    : 'bg-ledger-card border-ledger-border'
                }`}
              >
                <Coffee size={16} color={targetAreaFilter === 'cafe' ? '#F7F5F2' : '#706864'} />
                <Text
                  className={`text-pos-base font-bold ${
                    targetAreaFilter === 'cafe' ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  Cafe
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setTargetAreaFilter('bar')}
                className={`min-h-[48px] px-3.5 rounded-xl border flex-row items-center gap-1.5 justify-center active:scale-[0.985] ${
                  targetAreaFilter === 'bar'
                    ? 'bg-velvet border-velvet'
                    : 'bg-ledger-card border-ledger-border'
                }`}
              >
                <Wine size={16} color={targetAreaFilter === 'bar' ? '#F7F5F2' : '#706864'} />
                <Text
                  className={`text-pos-base font-bold ${
                    targetAreaFilter === 'bar' ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  Bar
                </Text>
              </Pressable>
            </View>
          </View>

          <View className="flex-row flex-wrap gap-2.5">
            {availableTargets.map((target) => {
              const isSelected = selectedTargetId === target.id;
              const targetOpenTabs = (target.tabs || []).filter((t) => t.status !== 'closed');
              const targetActiveCount =
                targetOpenTabs.length > 0 ? targetOpenTabs.length : target.activeTabs.length;
              const isTargetEmpty = target.status === 'empty' || targetActiveCount === 0;
              const targetTabPreview =
                targetOpenTabs.length === 1
                  ? targetOpenTabs[0].guestName
                  : targetOpenTabs.length > 1
                    ? `${targetOpenTabs[0].guestName} +${targetOpenTabs.length - 1}`
                    : `${targetActiveCount} tabs`;

              return (
                <Pressable
                  key={target.id}
                  onPress={() => setSelectedTargetId(target.id)}
                  className={`min-h-[60px] min-w-[92px] flex-1 rounded-xl border px-3 py-2.5 items-center justify-center active:scale-[0.985] active:opacity-90 ${
                    isSelected
                      ? 'bg-velvet border-velvet'
                      : isTargetEmpty
                        ? 'bg-ledger-card border-ledger-border'
                        : 'bg-ledger-canvas border-ledger-border-strong'
                  }`}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                >
                  <Text
                    className={`text-pos-base font-extrabold ${
                      isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                    }`}
                  >
                    {target.code}
                  </Text>
                  <Text
                    className={`text-pos-base font-medium ${
                      isSelected ? 'text-ledger-surface/85' : 'text-ledger-muted'
                    }`}
                    numberOfLines={1}
                  >
                    {isTargetEmpty ? 'Available' : targetTabPreview}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </ResponsiveModal>
  );
};
