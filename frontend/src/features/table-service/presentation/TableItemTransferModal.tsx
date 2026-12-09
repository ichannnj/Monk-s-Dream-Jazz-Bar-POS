import React, { useState, useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { ArrowRightLeft, Plus, Check, Minus, Wine, ChefHat } from 'lucide-react-native';
import { ResponsiveModal, TouchTextInput } from '@/features/shared';
import { TableItem, OrderLineItem } from '@/types/floor';
import { formatCurrency } from '@monks/shared';
import { useOrderStore } from '@/features/orders';
import { toast } from '@/features/shared/toast/useToastStore';

interface TableItemTransferModalProps {
  visible: boolean;
  table: TableItem | null;
  sourceTabIndex: number;
  onClose: () => void;
  onTransferSuccess?: () => void;
}

export const TableItemTransferModal: React.FC<TableItemTransferModalProps> = ({
  visible,
  table,
  sourceTabIndex,
  onClose,
  onTransferSuccess,
}) => {
  const { transferOrderItemsToTab } = useOrderStore();

  const sourceTab = useMemo(
    () => table?.tabs?.find((t) => t.tabIndex === sourceTabIndex),
    [table, sourceTabIndex]
  );

  const availableTargetTabs = useMemo(
    () => (table?.tabs || []).filter((t) => t.tabIndex !== sourceTabIndex),
    [table, sourceTabIndex]
  );

  const [selectedQuantities, setSelectedQuantities] = useState<Record<string, number>>({});
  const [targetDestination, setTargetDestination] = useState<number | 'new'>(
    availableTargetTabs.length > 0 ? availableTargetTabs[0].tabIndex : 'new'
  );
  const [newTabCustomName, setNewTabCustomName] = useState<string>('Senior Citizen Tab');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const wasVisibleRef = React.useRef(false);

  React.useEffect(() => {
    const justOpened = visible && !wasVisibleRef.current;
    wasVisibleRef.current = visible;
    if (justOpened) {
      setSelectedQuantities({});
      setTargetDestination(
        availableTargetTabs.length > 0 ? availableTargetTabs[0].tabIndex : 'new'
      );
      setNewTabCustomName('Senior Citizen Tab');
      setIsSubmitting(false);
    }
  }, [visible, availableTargetTabs]);

  if (!visible || !table || !sourceTab) return null;

  const activeItems = (sourceTab.items || []).filter((i) => i.status !== 'cancelled');
  const totalSelectedItemsCount = Object.values(selectedQuantities).reduce(
    (acc, qty) => acc + (qty || 0),
    0
  );

  const handleToggleSelectAll = (item: OrderLineItem) => {
    const current = selectedQuantities[item.id] || 0;
    setSelectedQuantities((prev) => ({
      ...prev,
      [item.id]: current > 0 ? 0 : item.quantity,
    }));
  };

  const handleAdjustQuantity = (item: OrderLineItem, delta: number) => {
    const current = selectedQuantities[item.id] || 0;
    const next = Math.max(0, Math.min(item.quantity, current + delta));
    setSelectedQuantities((prev) => ({
      ...prev,
      [item.id]: next,
    }));
  };

  const handleConfirmTransfer = async () => {
    if (totalSelectedItemsCount === 0) {
      toast.warning('Please select at least one item to move.');
      return;
    }

    const itemTransfers = Object.entries(selectedQuantities)
      .filter(([, qty]) => qty > 0)
      .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));

    setIsSubmitting(true);
    try {
      await transferOrderItemsToTab(
        table.id,
        sourceTabIndex,
        targetDestination,
        itemTransfers,
        targetDestination === 'new' ? newTabCustomName : undefined
      );

      const destLabel =
        targetDestination === 'new' ? newTabCustomName : `Tab #${targetDestination}`;

      toast.success(
        `Moved ${totalSelectedItemsCount} item(s) from Tab #${sourceTabIndex} to ${destLabel}.`,
        { title: 'Items Transferred' }
      );

      onTransferSuccess?.();
      onClose();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Failed to transfer items. Please try again.';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const footer = (
    <View className="flex-row items-center gap-3">
      <Pressable
        onPress={onClose}
        disabled={isSubmitting}
        className={`min-h-[48px] px-5 rounded-xl bg-ledger-card border border-ledger-border items-center justify-center active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-40' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Cancel move items"
      >
        <Text className="text-pos-base font-bold text-ledger-ink">Cancel</Text>
      </Pressable>

      <Pressable
        onPress={handleConfirmTransfer}
        disabled={totalSelectedItemsCount === 0 || isSubmitting}
        className={`flex-1 min-h-[48px] px-5 rounded-xl flex-row items-center justify-center gap-2 active:scale-[0.985] active:opacity-90 ${
          totalSelectedItemsCount === 0 || isSubmitting
            ? 'bg-ledger-border-strong opacity-60'
            : 'bg-velvet'
        }`}
        accessibilityRole="button"
        accessibilityLabel="Confirm move items"
      >
        <ArrowRightLeft size={18} color="#F7F5F2" strokeWidth={2.3} />
        <Text className="text-pos-base font-extrabold text-ledger-surface">
          {isSubmitting
            ? 'Moving...'
            : totalSelectedItemsCount > 0
              ? `Move ${totalSelectedItemsCount} Item(s)`
              : 'Select Items to Move'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title="Move Items"
      subtitle={`Table ${table.code} · Tab #${sourceTabIndex} (${sourceTab.guestName})`}
      headerIcon={
        <View className="w-10 h-10 rounded-xl bg-velvet items-center justify-center">
          <ArrowRightLeft size={18} color="#F7F5F2" strokeWidth={2.5} />
        </View>
      }
      footer={footer}
      size="lg"
      closeDisabled={isSubmitting}
    >
      <View className="gap-4">
        {/* 1. Destination Tab Section */}
        <View className="bg-ledger-canvas border border-ledger-border rounded-2xl p-3.5 gap-3">
          <Text className="text-pos-base font-bold text-ledger-ink">Move to Tab:</Text>

          <View className="flex-row flex-wrap gap-2">
            {availableTargetTabs.map((tb) => {
              const isSelected = targetDestination === tb.tabIndex;
              return (
                <Pressable
                  key={tb.tabIndex}
                  onPress={() => setTargetDestination(tb.tabIndex)}
                  className={`min-h-[48px] py-2 px-3.5 rounded-xl border flex-row items-center gap-2 active:scale-[0.985] active:opacity-90 ${
                    isSelected ? 'bg-velvet border-velvet' : 'bg-ledger-card border-ledger-border'
                  }`}
                >
                  <Text
                    className={`text-pos-base font-bold ${
                      isSelected ? 'text-ledger-surface' : 'text-ledger-ink'
                    }`}
                  >
                    Tab #{tb.tabIndex}: {tb.guestName}
                  </Text>
                  {isSelected ? <Check size={16} color="#F7F5F2" strokeWidth={3} /> : null}
                </Pressable>
              );
            })}

            <Pressable
              onPress={() => setTargetDestination('new')}
              className={`min-h-[48px] py-2 px-3.5 rounded-xl border flex-row items-center gap-2 active:scale-[0.985] active:opacity-90 ${
                targetDestination === 'new'
                  ? 'bg-velvet border-velvet'
                  : 'bg-ledger-card border-dashed border-velvet'
              }`}
            >
              <Plus
                size={16}
                color={targetDestination === 'new' ? '#F7F5F2' : '#810021'}
                strokeWidth={2.5}
              />
              <Text
                className={`text-pos-base font-bold ${
                  targetDestination === 'new' ? 'text-ledger-surface' : 'text-velvet'
                }`}
              >
                New Tab
              </Text>
              {targetDestination === 'new' ? (
                <Check size={16} color="#F7F5F2" strokeWidth={3} />
              ) : null}
            </Pressable>
          </View>

          {targetDestination === 'new' ? (
            <View className="bg-ledger-card rounded-xl p-3 border border-ledger-border gap-2.5">
              <TouchTextInput
                label="New Tab Name:"
                value={newTabCustomName}
                onChangeText={setNewTabCustomName}
                placeholder="e.g. Senior Citizen Tab"
              />

              <View className="flex-row flex-wrap gap-2">
                {['Senior Tab', 'PWD Tab', 'Bar Tab', 'Separate Check'].map((preset) => (
                  <Pressable
                    key={preset}
                    onPress={() => setNewTabCustomName(preset)}
                    className="min-h-[48px] px-3.5 rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.985]"
                  >
                    <Text className="text-pos-base font-bold text-ledger-ink">{preset}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null}
        </View>

        {/* 2. Items List */}
        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2 tabular-nums">
            Select Items ({activeItems.length})
          </Text>

          {activeItems.length === 0 ? (
            <View className="p-8 items-center justify-center bg-ledger-card border border-ledger-border rounded-2xl">
              <Text className="text-pos-base text-ledger-muted font-medium">
                No active items on this tab.
              </Text>
            </View>
          ) : (
            <View className="gap-2.5">
              {activeItems.map((item) => {
                const selectedQty = selectedQuantities[item.id] || 0;
                const isSelected = selectedQty > 0;

                return (
                  <View
                    key={item.id}
                    className={`p-3 rounded-2xl border ${
                      isSelected
                        ? 'bg-velvet-subtle border-velvet'
                        : 'bg-ledger-card border-ledger-border'
                    }`}
                  >
                    <View className="flex-row flex-wrap justify-between items-center gap-3">
                      <Pressable
                        onPress={() => handleToggleSelectAll(item)}
                        className="flex-1 min-w-[180px] min-h-[48px] flex-row items-center gap-3"
                      >
                        <View
                          className={`w-6 h-6 rounded-lg border-2 items-center justify-center ${
                            isSelected
                              ? 'bg-velvet border-velvet'
                              : 'border-ledger-border-strong bg-ledger-card'
                          }`}
                        >
                          {isSelected ? <Check size={14} color="#F7F5F2" strokeWidth={3} /> : null}
                        </View>

                        <View className="flex-1 min-w-0">
                          <View className="flex-row items-center gap-1.5">
                            {item.stationTarget === 'bar' ? (
                              <Wine size={16} color="#810021" />
                            ) : (
                              <ChefHat size={16} color="#1A1617" />
                            )}
                            <Text
                              className="text-pos-base font-bold text-ledger-ink flex-1"
                              numberOfLines={1}
                            >
                              {item.productName}
                            </Text>
                          </View>
                          <Text className="text-pos-base text-ledger-muted font-medium tabular-nums">
                            {formatCurrency(item.unitPrice)} each · Qty: {item.quantity}
                          </Text>
                        </View>
                      </Pressable>

                      <View className="flex-row items-center gap-1.5 bg-ledger-canvas rounded-xl p-1 border border-ledger-border">
                        <Pressable
                          onPress={() => handleAdjustQuantity(item, -1)}
                          disabled={selectedQty === 0}
                          className={`min-w-[48px] min-h-[48px] rounded-lg items-center justify-center ${
                            selectedQty === 0
                              ? 'opacity-30'
                              : 'bg-ledger-card border border-ledger-border active:scale-[0.97]'
                          }`}
                          accessibilityRole="button"
                          accessibilityLabel={`Decrease ${item.productName} quantity`}
                        >
                          <Minus size={16} color="#1A1617" strokeWidth={2.5} />
                        </Pressable>

                        <Text className="text-pos-base font-extrabold text-ledger-ink min-w-[28px] text-center tabular-nums">
                          {selectedQty}
                        </Text>

                        <Pressable
                          onPress={() => handleAdjustQuantity(item, 1)}
                          disabled={selectedQty >= item.quantity}
                          className={`min-w-[48px] min-h-[48px] rounded-lg items-center justify-center ${
                            selectedQty >= item.quantity
                              ? 'opacity-30'
                              : 'bg-ledger-card border border-ledger-border active:scale-[0.97]'
                          }`}
                          accessibilityRole="button"
                          accessibilityLabel={`Increase ${item.productName} quantity`}
                        >
                          <Plus size={16} color="#1A1617" strokeWidth={2.5} />
                        </Pressable>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
      </View>
    </ResponsiveModal>
  );
};
