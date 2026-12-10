import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, ActivityIndicator } from 'react-native';
import { Check, Plus } from 'lucide-react-native';
import { TableItem } from '../../../types/floor';
import { toast } from '../../shared/toast/useToastStore';
import {
  ResponsiveModal,
  TouchTextInput,
  useVirtualKeyboard,
  useAsyncAction,
} from '@/features/shared';
import { useEventStore } from '@/features/events';
import { useVenueStore } from '@/features/shared/stores/useVenueStore';
import { sortTablesInOrder } from '@/features/floor/domain/tableTabHelpers';

interface OpenTableTabModalProps {
  visible: boolean;
  tables: TableItem[];
  preselectedTable?: TableItem | null;
  onClose: () => void;
  onConfirmOpenTab: (
    tableId: string,
    guestName: string,
    guestCount: number,
    includeDoorCharge?: boolean,
    doorChargePax?: number,
    doorChargePrice?: number
  ) => void;
}

export const OpenTableTabModal: React.FC<OpenTableTabModalProps> = ({
  visible,
  tables,
  onClose,
  onConfirmOpenTab,
}) => {
  const [selectedTableId, setSelectedTableId] = useState<string>('');
  const [guestName, setGuestName] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const { isKeyboardOpen, dismissKeyboard } = useVirtualKeyboard();
  const todayEvent = useEventStore((s) => s.getTodayActiveEvent());
  const isLoadingEvents = useEventStore((s) => s.isLoading);
  const hasLoadedEvents = useEventStore((s) => s.hasLoadedOnce);
  const [includeDoorCharge, setIncludeDoorCharge] = useState(false);
  const [doorChargePax, setDoorChargePax] = useState<number>(2);
  const [doorChargePrice, setDoorChargePrice] = useState<string>('300');

  const currentTable = tables.find((t) => t.id === selectedTableId);
  const isCurrentEmpty = !currentTable || currentTable.status === 'empty';
  const activeTabsCount = isCurrentEmpty
    ? 0
    : currentTable?.tabs && currentTable.tabs.length > 0
      ? currentTable.tabs.filter((tab) => tab.status !== 'closed').length
      : currentTable?.activeTabs.length || 0;
  const isSplitTab = !isCurrentEmpty && activeTabsCount > 0;

  const { execute: executeOpenTab, isLoading: isSubmitting } = useAsyncAction(async () => {
    if (!selectedTableId) {
      toast.warning('Please select an available table before opening a tab.', {
        title: 'Table Required',
      });
      return;
    }

    try {
      const finalName = guestName.trim() || `Guest ${activeTabsCount + 1}`;
      const numericPrice = parseFloat(doorChargePrice) || 0;
      onConfirmOpenTab(
        selectedTableId,
        finalName,
        guestCount,
        includeDoorCharge,
        doorChargePax,
        numericPrice
      );
      setGuestName('');
      setGuestCount(2);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to open table tab.';
      toast.error(message, {
        title: 'Table Error',
      });
    }
  });

  const operatingMode = useVenueStore((s) => s.operatingMode);
  const loadEvents = useEventStore((s) => s.loadEvents);
  const showDoorCharge =
    (Boolean(todayEvent?.has_door_charge) && (todayEvent?.door_charge_amount || 0) > 0) ||
    operatingMode === 'EVENT';

  React.useEffect(() => {
    if (visible && !hasLoadedEvents && !isLoadingEvents) {
      void loadEvents();
    }
  }, [visible, hasLoadedEvents, isLoadingEvents, loadEvents]);

  React.useEffect(() => {
    if (visible) {
      setSelectedTableId('');
      setGuestName('');
      setGuestCount(2);
      setDoorChargePax(2);
      const defaultPrice = todayEvent?.has_door_charge
        ? (todayEvent.door_charge_amount ?? 300)
        : operatingMode === 'EVENT'
          ? 300
          : 0;
      setDoorChargePrice(String(defaultPrice));
      setIncludeDoorCharge(showDoorCharge);
    }
  }, [visible, todayEvent, operatingMode, showDoorCharge]);

  React.useEffect(() => {
    setDoorChargePax(guestCount);
  }, [guestCount]);

  const handleClose = () => {
    if (isSubmitting) return;
    if (isKeyboardOpen) {
      dismissKeyboard();
    }
    onClose();
  };

  const title = currentTable
    ? isSplitTab
      ? `Split Tab · ${currentTable.code}`
      : `Open Tab · ${currentTable.code}`
    : 'Open Table Tab';

  const footer = (
    <View className="flex-row gap-3">
      <Pressable
        onPress={handleClose}
        disabled={isSubmitting}
        className={`flex-1 min-h-[48px] rounded-xl border border-ledger-border bg-ledger-card items-center justify-center px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-40' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Cancel open tab"
      >
        <Text className="text-pos-base font-bold text-ledger-ink">Cancel</Text>
      </Pressable>

      <Pressable
        onPress={() => executeOpenTab()}
        disabled={!selectedTableId || isSubmitting}
        className={`flex-[1.5] min-h-[48px] rounded-xl bg-velvet flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] active:opacity-90 ${
          !selectedTableId || isSubmitting ? 'opacity-50' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel={isSplitTab ? 'Split Tab' : 'Open Tab'}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color="#F5F3EB" />
        ) : (
          <Plus size={18} color="#F5F3EB" strokeWidth={2.4} />
        )}
        <Text className="text-pos-base font-extrabold text-ledger-surface">
          {isSubmitting ? 'Opening Tab…' : isSplitTab ? 'Split Tab' : 'Open Tab'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={handleClose}
      title={title}
      footer={footer}
      size="md"
      closeDisabled={isSubmitting}
    >
      <View className="gap-4">
        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2">Table:</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="flex-row gap-2.5 pb-1"
          >
            {sortTablesInOrder(tables).map((t) => {
              const isSelected = selectedTableId === t.id;
              const openTabs = (t.tabs || []).filter((tab) => tab.status !== 'closed');
              const activeCount = openTabs.length > 0 ? openTabs.length : t.activeTabs.length;
              const isEmpty = t.status === 'empty' || activeCount === 0;
              const tabPreview =
                openTabs.length === 1
                  ? openTabs[0].guestName
                  : openTabs.length > 1
                    ? `${openTabs[0].guestName} +${openTabs.length - 1}`
                    : `${activeCount} ${activeCount === 1 ? 'tab' : 'tabs'}`;

              return (
                <Pressable
                  key={t.id}
                  onPress={() => setSelectedTableId(t.id)}
                  className={`min-h-[56px] min-w-[88px] rounded-xl border px-3.5 py-2.5 items-center justify-center active:scale-[0.985] active:opacity-90 ${
                    isSelected
                      ? 'bg-velvet border-velvet'
                      : isEmpty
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
                    {t.code}
                  </Text>
                  <Text
                    className={`text-pos-base font-semibold ${
                      isSelected ? 'text-ledger-surface/85' : 'text-ledger-muted'
                    }`}
                    numberOfLines={1}
                  >
                    {isEmpty ? 'Available' : tabPreview}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <TouchTextInput
          label="Guest Name:"
          placeholder="Guest Name (Optional)"
          value={guestName}
          onChangeText={setGuestName}
          autoFocus
        />

        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2">Guests:</Text>
          <View className="flex-row flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 8].map((num) => {
              const active = guestCount === num;
              return (
                <Pressable
                  key={num}
                  onPress={() => setGuestCount(num)}
                  className={`min-h-[48px] min-w-[48px] flex-1 rounded-xl border items-center justify-center px-2 active:scale-[0.985] active:opacity-90 ${
                    active ? 'bg-velvet border-velvet' : 'bg-ledger-card border-ledger-border'
                  }`}
                  accessibilityRole="button"
                  accessibilityLabel={`${num} guests`}
                  accessibilityState={{ selected: active }}
                >
                  <Text
                    className={`text-pos-base font-extrabold tabular-nums ${
                      active ? 'text-ledger-surface' : 'text-ledger-ink'
                    }`}
                  >
                    {num}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {isLoadingEvents && !hasLoadedEvents ? (
          <View className="flex-row items-center gap-2.5 p-3 rounded-xl bg-ledger-canvas border border-ledger-border">
            <ActivityIndicator size="small" color="#810021" />
            <Text className="text-pos-base font-semibold text-ledger-muted flex-1">
              Loading tonight&apos;s event cover charge…
            </Text>
          </View>
        ) : showDoorCharge ? (
          <View className="gap-2">
            <Pressable
              onPress={() => setIncludeDoorCharge(!includeDoorCharge)}
              className={`min-h-[52px] flex-row items-center gap-3 rounded-xl border px-3.5 py-3 active:scale-[0.99] active:opacity-90 ${
                includeDoorCharge
                  ? 'bg-velvet-subtle border-velvet'
                  : 'bg-ledger-card border-ledger-border'
              }`}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: includeDoorCharge }}
            >
              <View
                className={`w-6 h-6 rounded-lg border-2 items-center justify-center ${
                  includeDoorCharge
                    ? 'bg-velvet border-velvet'
                    : 'bg-ledger-card border-ledger-border-strong'
                }`}
              >
                {includeDoorCharge ? <Check size={14} color="#F5F3EB" strokeWidth={3} /> : null}
              </View>
              <Text className="text-pos-base font-bold text-ledger-ink flex-1 tabular-nums">
                Door Cover: ₱{(parseFloat(doorChargePrice) || 0).toLocaleString()} × {doorChargePax}{' '}
                = ₱{((parseFloat(doorChargePrice) || 0) * doorChargePax).toLocaleString()}
              </Text>
            </Pressable>

            {includeDoorCharge ? (
              <View className="flex-row flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 bg-ledger-canvas rounded-xl border border-ledger-border">
                <View className="flex-row items-center gap-2">
                  <Text className="text-pos-base font-bold text-ledger-ink">Pax:</Text>
                  <Pressable
                    onPress={() => setDoorChargePax((p) => Math.max(1, p - 1))}
                    className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-card border border-ledger-border-strong items-center justify-center active:scale-[0.98]"
                    accessibilityRole="button"
                    accessibilityLabel="Decrease door cover pax"
                  >
                    <Text className="text-pos-md font-extrabold text-ledger-ink">-</Text>
                  </Pressable>
                  <Text className="text-pos-base font-extrabold text-velvet min-w-[28px] text-center tabular-nums">
                    {doorChargePax}
                  </Text>
                  <Pressable
                    onPress={() => setDoorChargePax((p) => p + 1)}
                    className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-card border border-ledger-border-strong items-center justify-center active:scale-[0.98]"
                    accessibilityRole="button"
                    accessibilityLabel="Increase door cover pax"
                  >
                    <Text className="text-pos-md font-extrabold text-ledger-ink">+</Text>
                  </Pressable>
                </View>

                <View className="flex-row items-center gap-2">
                  <Text className="text-pos-base font-bold text-ledger-ink">₱ / head:</Text>
                  <TextInput
                    className="w-24 min-h-[48px] bg-ledger-card rounded-xl border border-ledger-border-strong text-center text-pos-base font-bold text-ledger-ink px-2 tabular-nums"
                    value={doorChargePrice}
                    onChangeText={setDoorChargePrice}
                    keyboardType="numeric"
                  />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    </ResponsiveModal>
  );
};
