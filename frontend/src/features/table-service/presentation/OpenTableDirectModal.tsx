import React, { useState } from 'react';
import { View, Text, Pressable, TextInput, ActivityIndicator } from 'react-native';
import { Plus, Check } from 'lucide-react-native';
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

interface OpenTableDirectModalProps {
  visible: boolean;
  table: TableItem | null;
  onClose: () => void;
  onConfirmOpenTab: (
    tableId: string,
    guestName: string,
    guestCount: number,
    includeDoorCharge?: boolean,
    doorChargePax?: number,
    doorChargePrice?: number
  ) => void;
  isSplitTab?: boolean;
}

export const OpenTableDirectModal: React.FC<OpenTableDirectModalProps> = ({
  visible,
  table,
  onClose,
  onConfirmOpenTab,
  isSplitTab = false,
}) => {
  const [guestName, setGuestName] = useState('');
  const [guestCount, setGuestCount] = useState(2);
  const { isKeyboardOpen, dismissKeyboard } = useVirtualKeyboard();
  const todayEvent = useEventStore((s) => s.getTodayActiveEvent());
  const isLoadingEvents = useEventStore((s) => s.isLoading);
  const hasLoadedEvents = useEventStore((s) => s.hasLoadedOnce);
  const [includeDoorCharge, setIncludeDoorCharge] = useState(false);
  const [doorChargePax, setDoorChargePax] = useState<number>(2);
  const [doorChargePrice, setDoorChargePrice] = useState<string>('300');

  const isTableEmpty = !table || table.status === 'empty';
  const activeTabsCount = isTableEmpty
    ? 0
    : table?.tabs && table.tabs.length > 0
      ? table.tabs.filter((tab) => tab.status !== 'closed').length
      : table?.activeTabs?.length || 0;

  const effectiveIsSplit = !isTableEmpty && (isSplitTab || activeTabsCount > 0);

  const { execute: executeOpenTab, isLoading: isSubmitting } = useAsyncAction(async () => {
    if (!table) return;
    try {
      const finalName = guestName.trim() || `Guest ${activeTabsCount + 1}`;
      const numericPrice = parseFloat(doorChargePrice) || 0;
      onConfirmOpenTab(
        table.id,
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

  if (!table) return null;

  const handleClose = () => {
    if (isSubmitting) return;
    if (isKeyboardOpen) {
      dismissKeyboard();
    }
    onClose();
  };

  const footer = (
    <View className="flex-row gap-3">
      <Pressable
        onPress={handleClose}
        disabled={isSubmitting}
        className={`flex-1 min-h-[48px] rounded-xl border border-ledger-border bg-ledger-card items-center justify-center px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-40' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Cancel"
      >
        <Text className="text-pos-base font-bold text-ledger-ink">Cancel</Text>
      </Pressable>

      <Pressable
        onPress={() => executeOpenTab()}
        disabled={isSubmitting}
        className={`flex-[1.5] min-h-[48px] rounded-xl bg-velvet flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-70' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel={effectiveIsSplit ? 'Split Tab' : 'Open Tab'}
      >
        {isSubmitting ? (
          <ActivityIndicator size="small" color="#F5F3EB" />
        ) : (
          <Plus size={18} color="#F5F3EB" strokeWidth={2.4} />
        )}
        <Text className="text-pos-base font-extrabold text-ledger-surface">
          {isSubmitting ? 'Opening Tab…' : effectiveIsSplit ? 'Split Tab' : 'Open Tab'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={handleClose}
      title={
        effectiveIsSplit ? `Split Tab · Table ${table.code}` : `Open Tab · Table ${table.code}`
      }
      footer={footer}
      size="md"
      closeDisabled={isSubmitting}
    >
      <View className="gap-4">
        {effectiveIsSplit && table.tabs && table.tabs.length > 0 ? (
          <View className="flex-row flex-wrap items-center gap-2 p-3 rounded-xl bg-ledger-canvas border border-ledger-border">
            <Text className="text-pos-base font-extrabold text-ledger-muted">Open tabs:</Text>
            {table.tabs
              .filter((t) => t.status !== 'closed')
              .map((t) => (
                <View
                  key={t.id || t.tabIndex}
                  className="px-3 py-1.5 rounded-lg bg-ledger-surface border border-ledger-border"
                >
                  <Text className="text-pos-base font-bold text-ledger-ink">{t.guestName}</Text>
                </View>
              ))}
          </View>
        ) : null}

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
