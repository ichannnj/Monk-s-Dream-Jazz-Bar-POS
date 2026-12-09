import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import {
  PlusCircle,
  Repeat,
  CreditCard,
  UtensilsCrossed,
  Trash2,
  ArrowRightLeft,
  Receipt,
} from 'lucide-react-native';
import { TableItem, OrderLineItem } from '@/types/floor';
import { formatCurrency } from '@monks/shared';
import { useAuthStore } from '@/features/auth';
import { useOrderStore } from '@/features/orders';
import { toast } from '@/features/shared/toast/useToastStore';
import { ConfirmationModal, ResponsiveModal, useVenueStore } from '@/features/shared';
import { CustomerBillModal } from '@/features/checkout';
import { printerApi, usePrinterStationStore } from '@/features/printer';
import {
  calculateTabBilling,
  PricingLineItem,
} from '@/features/checkout/utils/taxAndDiscountCalculator';
import { TableActionHeader } from './table-action/TableActionHeader';
import { TableActionTabSelector } from './table-action/TableActionTabSelector';
import { TableActionRoundList, RoundGroup } from './table-action/TableActionRoundList';
import { TableActionVoidModal } from './table-action/TableActionVoidModal';
import { TableItemTransferModal } from './TableItemTransferModal';
import { DoorChargeEditorModal } from './table-action/DoorChargeEditorModal';
import { useEventStore } from '@/features/events';

interface TableActionModalProps {
  visible: boolean;
  table: TableItem | null;
  initialTabIndex?: number;
  onClose: () => void;
  onTransferTable: (table: TableItem) => void;
  onOpenOrderEntry: (table: TableItem, tabIndex: number, roundNumber?: number) => void;
  onOpenNewTab: (table: TableItem) => void;
  onCheckout: (table: TableItem, tabIndex: number, multiTab?: boolean) => void;
}

export const TableActionModal: React.FC<TableActionModalProps> = ({
  visible,
  table,
  initialTabIndex,
  onClose,
  onTransferTable,
  onOpenOrderEntry,
  onOpenNewTab,
  onCheckout,
}) => {
  const { currentUser } = useAuthStore();
  const {
    voidOrderItem,
    closeEmptyTab,
    upsertTabDoorCharge,
    updateOrderItemStatus,
    markRoundServed,
  } = useOrderStore();
  const todayEvent = useEventStore((s) => s.getTodayActiveEvent());

  const { operatingMode, serviceChargeRate } = useVenueStore();

  const [selectedTabIndex, setSelectedTabIndex] = useState<number>(table?.activeTabs?.[0] || 1);
  const [itemToVoid, setItemToVoid] = useState<OrderLineItem | null>(null);
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const [isConfirmCloseEmptyOpen, setIsConfirmCloseEmptyOpen] = useState(false);
  const [isItemTransferModalOpen, setIsItemTransferModalOpen] = useState(false);
  const [isDoorChargeEditorOpen, setIsDoorChargeEditorOpen] = useState(false);
  const [isCustomerBillOpen, setIsCustomerBillOpen] = useState(false);
  const [isPrintingBill, setIsPrintingBill] = useState(false);

  useEffect(() => {
    if (table) {
      if (
        initialTabIndex !== undefined &&
        table.tabs?.some((t) => t.tabIndex === initialTabIndex)
      ) {
        setSelectedTabIndex(initialTabIndex);
        return;
      }
      const firstTab = table.tabs?.[0]?.tabIndex ?? table.activeTabs?.[0] ?? 1;
      setSelectedTabIndex((prev) => {
        const stillExists = table.tabs?.some((t) => t.tabIndex === prev);
        return stillExists ? prev : firstTab;
      });
    }
  }, [table, initialTabIndex, visible]);

  const currentTab = table
    ? (table.tabs || []).find((t) => t.tabIndex === selectedTabIndex)
    : undefined;
  const tabTotal = currentTab?.totalAmount ?? (table?.totalAmount || 0);

  const rounds: RoundGroup[] = useMemo(() => {
    if (!currentTab || !currentTab.items || currentTab.items.length === 0) {
      return [];
    }
    const map = new Map<number, OrderLineItem[]>();
    currentTab.items.forEach((item) => {
      const r = item.roundNumber || 1;
      if (!map.has(r)) {
        map.set(r, []);
      }
      map.get(r)!.push(item);
    });

    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([roundNum, items]) => {
        const activeItems = items.filter((i) => i.status !== 'cancelled');
        const allCancelled = items.length > 0 && activeItems.length === 0;
        const allReady = activeItems.length > 0 && activeItems.every((i) => i.status === 'ready');
        const allServed = activeItems.length > 0 && activeItems.every((i) => i.status === 'served');
        const hasReady = activeItems.some((i) => i.status === 'ready');
        const hasPrep = activeItems.some((i) => i.status === 'preparing');

        let statusText = 'NEW';
        let statusBg = '#EFECE6';
        let statusColor = '#1A1617';

        if (allCancelled) {
          statusText = 'VOIDED';
          statusBg = '#EFECE6';
          statusColor = '#706864';
        } else if (allServed) {
          statusText = 'SERVED';
          statusBg = '#EFECE6';
          statusColor = '#706864';
        } else if (allReady) {
          statusText = 'READY';
          statusBg = '#810021';
          statusColor = '#F7F5F2';
        } else if (hasReady) {
          statusText = 'PARTIAL READY';
          statusBg = '#EBF5F0';
          statusColor = '#1F7A4C';
        } else if (hasPrep) {
          statusText = 'PREPARING';
          statusBg = '#F5EBEF';
          statusColor = '#810021';
        }

        const roundTotal = items
          .filter((i) => i.status !== 'cancelled')
          .reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

        return {
          roundNum,
          items,
          statusText,
          statusBg,
          statusColor,
          roundTotal,
        };
      });
  }, [currentTab]);

  const activeTabItems = useMemo(() => {
    return (currentTab?.items || []).filter((i) => i.status !== 'cancelled');
  }, [currentTab?.items]);

  const pricingItems = useMemo<PricingLineItem[]>(() => {
    return activeTabItems.map((item) => ({
      id: item.id,
      productName: item.productName || 'Item',
      unitPrice: item.unitPrice ?? 0,
      quantity: item.quantity || 1,
      stationTarget: (item.stationTarget as 'bar' | 'kitchen') || 'bar',
      notes: item.notes,
      categorySlug: item.categorySlug,
    }));
  }, [activeTabItems]);

  const billing = useMemo(() => {
    return calculateTabBilling(pricingItems, {
      operatingMode: currentTab?.operatingMode || operatingMode || 'CAFE',
      orderType: 'DINE_IN',
      serviceChargeEnabled: false,
      serviceChargeRate,
      corkageAmount: currentTab?.hasCorkageFee ? currentTab.corkageAmount || 0 : 0,
    });
  }, [
    pricingItems,
    currentTab?.operatingMode,
    currentTab?.hasCorkageFee,
    currentTab?.corkageAmount,
    operatingMode,
    serviceChargeRate,
  ]);

  if (!table) return null;

  const maxRound =
    currentTab && currentTab.items.length > 0
      ? Math.max(...currentTab.items.map((i) => i.roundNumber || 1))
      : 0;
  const nextRound = maxRound + 1;

  const handleOpenVoidModal = (item: OrderLineItem) => {
    setItemToVoid(item);
    setIsVoidModalOpen(true);
  };

  const handleConfirmVoid = async (reason: string, overrideToken?: string) => {
    if (!itemToVoid || !table) return;

    const isPostPrep = itemToVoid.status === 'preparing' || itemToVoid.status === 'ready';
    const staffId = currentUser?.id || useAuthStore.getState().currentUser?.id || '';
    const voided = await voidOrderItem(
      itemToVoid.id,
      staffId,
      reason,
      table.id,
      selectedTabIndex,
      overrideToken
    );
    if (voided === false) {
      toast.error('Failed to void item in database. Please verify connection and retry.');
      return;
    }

    toast.success(
      `${itemToVoid.productName} voided (${isPostPrep ? 'Waste Logged' : 'Stock Restored'})`,
      {
        title: 'Item Cancelled',
      }
    );

    setIsVoidModalOpen(false);
    setItemToVoid(null);
  };

  const handleExecuteCloseEmptyTab = () => {
    try {
      closeEmptyTab(table.id, selectedTabIndex);
      toast.info(`Tab #${selectedTabIndex} closed and released.`, {
        title: 'Empty Tab Closed',
      });
      setIsConfirmCloseEmptyOpen(false);
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to close empty tab.';
      toast.error(message, {
        title: 'Tab Error',
      });
    }
  };

  const hasZeroItems = activeTabItems.length === 0;

  const currentDoorChargeItem = currentTab?.items.find(
    (i) =>
      i.status !== 'cancelled' &&
      (i.categorySlug === 'door_charge' ||
        i.productId === 'd1000001-0000-0000-0000-000000000001' ||
        i.productName?.toLowerCase().includes('door charge'))
  );

  const handleSaveDoorCharge = async (pax: number, price: number) => {
    await upsertTabDoorCharge(table.id, selectedTabIndex, pax, price, todayEvent?.id || undefined);
  };

  const handleVoidDoorCharge = async () => {
    await upsertTabDoorCharge(table.id, selectedTabIndex, 0, 0, todayEvent?.id || undefined);
  };

  const handlePrintCustomerBill = async (previewWithServiceCharge = true) => {
    if (isPrintingBill || !currentTab) return;
    try {
      setIsPrintingBill(true);
      const previewBilling = calculateTabBilling(pricingItems, {
        operatingMode: currentTab.operatingMode || operatingMode || 'CAFE',
        orderType: 'DINE_IN',
        serviceChargeEnabled: previewWithServiceCharge,
        serviceChargeRate,
        corkageAmount: currentTab.hasCorkageFee ? currentTab.corkageAmount || 0 : 0,
      });
      const resolvedBillNumber =
        currentTab.billNumber ||
        (await (await import('../data/tabs.api')).getOrAssignTabBillNumber(currentTab.id)) ||
        `BILL-${currentTab.id.slice(0, 8).toUpperCase()}`;
      const billData = {
        isBillStatement: true,
        receiptNumber: resolvedBillNumber,
        billNumber: resolvedBillNumber,
        tabId: currentTab.id,
        operatingMode: currentTab.operatingMode || operatingMode || 'CAFE',
        timestamp: new Date().toISOString(),
        tableNumber: table.code,
        tableLabel: table.code.toLowerCase().startsWith('table')
          ? table.code
          : `Table ${table.code}`,
        tabName: currentTab.guestName || `Tab #${selectedTabIndex}`,
        customerName: currentTab.guestName || `Tab #${selectedTabIndex}`,
        serverName: currentUser?.displayName || 'Floor Staff',
        waiterName: currentUser?.displayName || 'Floor Staff',
        items: activeTabItems,
        subtotal: previewBilling.grossSubtotal,
        corkageFee: previewBilling.corkageAmount,
        corkageAmount: previewBilling.corkageAmount,
        discountAmount: previewBilling.totalDiscountAmount,
        netAfterDiscount: previewBilling.netAfterDiscount,
        serviceCharge: previewBilling.serviceCharge,
        serviceChargeRate: previewBilling.serviceChargeRate,
        total: previewBilling.totalAmountDue,
        amount: previewBilling.totalAmountDue,
        vatableSales: previewBilling.vatableSales,
        vatAmount: previewBilling.vatAmount,
        vatExemptSales: previewBilling.vatExemptSales,
        zeroRatedSales: previewBilling.zeroRatedSales,
        showVatOnReceipt: true,
      };
      await printerApi.enqueueBillStatement(billData);
      usePrinterStationStore.getState().drainPendingJobsQueue();
      toast.success('Bill statement sent to printer', { title: 'Bill Printed' });
    } catch (err: unknown) {
      console.error('[TableActionModal] Failed to print bill:', err);
      toast.error('Failed to print bill statement', { title: 'Print Error' });
    } finally {
      setIsPrintingBill(false);
    }
  };

  return (
    <>
      <ResponsiveModal
        visible={visible}
        onClose={onClose}
        size="lg"
        phonePresentation="fullscreen"
        scrollable={false}
        contentClassName="flex-1 p-4 sm:p-5"
      >
        <TableActionHeader table={table} onClose={onClose} />

        {table.tabs && table.tabs.length > 0 ? (
          <TableActionTabSelector
            tabs={table.tabs}
            selectedTabIndex={selectedTabIndex}
            onSelectTab={setSelectedTabIndex}
            onAddSplitTab={() => {
              onClose();
              onOpenNewTab(table);
            }}
          />
        ) : null}

        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <TableActionRoundList
            currentTab={currentTab}
            tabTotal={tabTotal}
            selectedTabIndex={selectedTabIndex}
            rounds={rounds}
            onOpenVoidModal={handleOpenVoidModal}
            onServeItem={(item) => {
              if (item.status !== 'ready') return;
              updateOrderItemStatus(item.id, 'served');
              toast.success(`Served ${item.quantity}× ${item.productName}`);
            }}
            onServeRoundReady={(roundNum) => {
              markRoundServed(table.id, selectedTabIndex, roundNum, undefined, true);
              toast.success(`Served ready items in Round ${roundNum}`);
            }}
            onEditDoorCharge={() => setIsDoorChargeEditorOpen(true)}
            onAddDoorCharge={() => setIsDoorChargeEditorOpen(true)}
          />

          {/* Natural Service Progression Actions */}
          <View className="gap-2.5 pt-1 pb-2">
            {/* 1. ORDERING: Start Order / Next Round */}
            <Pressable
              onPress={() => {
                onClose();
                onOpenOrderEntry(table, selectedTabIndex, nextRound);
              }}
              className="flex-row items-center justify-center gap-2 py-3.5 px-5 rounded-2xl bg-velvet active:scale-[0.985] active:opacity-90 min-h-[48px]"
              accessibilityRole="button"
              accessibilityLabel={`Order Round ${nextRound}`}
            >
              <UtensilsCrossed size={18} color="#F7F5F2" strokeWidth={2.3} />
              <Text className="text-pos-base font-extrabold text-ledger-surface">
                + Order Round {nextRound}
              </Text>
            </Pressable>

            {/* 2 & 3. TAB MANAGEMENT: Split Tab, Move Items & Transfer */}
            <View className="flex-row flex-wrap gap-2">
              <Pressable
                onPress={() => {
                  onClose();
                  onOpenNewTab(table);
                }}
                className="flex-1 min-w-[110px] flex-row items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border border-ledger-border bg-ledger-canvas active:scale-[0.985] min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel="Split Tab"
              >
                <PlusCircle size={16} color="#1A1617" strokeWidth={2.2} />
                <Text className="text-pos-base font-bold text-ledger-ink">Split Tab</Text>
              </Pressable>

              {(currentTab?.items.length || 0) > 0 ? (
                <Pressable
                  onPress={() => setIsItemTransferModalOpen(true)}
                  className="flex-1 min-w-[110px] flex-row items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border border-ledger-border bg-ledger-canvas active:scale-[0.985] min-h-[48px]"
                  accessibilityRole="button"
                  accessibilityLabel="Move items"
                >
                  <ArrowRightLeft size={16} color="#1A1617" strokeWidth={2.2} />
                  <Text className="text-pos-base font-bold text-ledger-ink">Move Items</Text>
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => {
                  onClose();
                  onTransferTable(table);
                }}
                className="flex-1 min-w-[110px] flex-row items-center justify-center gap-1.5 py-3 px-3 rounded-2xl border border-ledger-border bg-ledger-canvas active:scale-[0.985] min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel="Transfer Table"
              >
                <Repeat size={16} color="#1A1617" strokeWidth={2.2} />
                <Text className="text-pos-base font-bold text-ledger-ink">Transfer</Text>
              </Pressable>
            </View>

            {/* 4. BILLING: View Bill & Settle Tab */}
            <View className="flex-row flex-wrap items-center gap-2">
              <Pressable
                onPress={() => setIsCustomerBillOpen(true)}
                className="flex-1 min-w-[125px] flex-row items-center justify-center gap-1.5 py-3.5 px-3 rounded-2xl border border-velvet bg-ledger-canvas active:scale-[0.985] min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel="View full customer bill statement"
              >
                <Receipt size={18} color="#810021" strokeWidth={2.4} />
                <Text className="text-pos-base font-extrabold text-velvet">View Bill</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  onClose();
                  onCheckout(table, selectedTabIndex);
                }}
                className="flex-[1.6] min-w-[170px] flex-row items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-velvet active:scale-[0.985] active:opacity-90 min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel={`Settle Tab for ${formatCurrency(billing.totalAmountDue)}`}
              >
                <CreditCard size={18} color="#F7F5F2" strokeWidth={2.3} />
                <Text className="text-pos-base font-extrabold text-ledger-surface tabular-nums">
                  Settle Tab · {formatCurrency(billing.totalAmountDue)}
                </Text>
              </Pressable>
            </View>

            {(table.tabs?.filter((t) => t.status === 'open').length || 0) >= 2 ? (
              <Pressable
                onPress={() => {
                  onClose();
                  onCheckout(table, selectedTabIndex, true);
                }}
                className="flex-row items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-velvet bg-ledger-card active:scale-[0.985] min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel="Settle multiple tabs on this table"
              >
                <CreditCard size={16} color="#810021" strokeWidth={2.3} />
                <Text className="text-pos-base font-extrabold text-velvet tabular-nums">
                  Settle Multiple Tabs ({table.tabs?.filter((t) => t.status === 'open').length})
                </Text>
              </Pressable>
            ) : null}

            {/* 5. CLEANUP: Close Empty Tab */}
            {hasZeroItems ? (
              <Pressable
                onPress={() => setIsConfirmCloseEmptyOpen(true)}
                className="flex-row items-center justify-center gap-2 py-3 px-4 rounded-2xl border border-ledger-border-strong bg-ledger-canvas active:scale-[0.985] min-h-[48px]"
                accessibilityRole="button"
                accessibilityLabel="Close empty tab"
              >
                <Trash2 size={16} color="#706864" strokeWidth={2.2} />
                <Text className="text-pos-base font-bold text-ledger-ink">
                  Close Empty Tab #{selectedTabIndex}
                </Text>
              </Pressable>
            ) : null}
          </View>
        </ScrollView>
      </ResponsiveModal>

      {/* Fullscreen Customer Bill Modal */}
      {isCustomerBillOpen && currentTab ? (
        <CustomerBillModal
          visible={isCustomerBillOpen}
          onClose={() => setIsCustomerBillOpen(false)}
          tableName={`Table ${table.code}`}
          tabLabel={currentTab.guestName || `Tab #${selectedTabIndex}`}
          serverName={currentUser?.displayName}
          rawItems={activeTabItems}
          subtotal={billing.grossSubtotal}
          vatableSales={billing.vatableSales}
          vatAmount={billing.vatAmount}
          vatExemptSales={billing.vatExemptSales}
          corkageAmount={billing.corkageAmount}
          serviceCharge={billing.serviceCharge}
          serviceChargeRate={serviceChargeRate}
          discountAmount={billing.totalDiscountAmount}
          grandTotal={billing.totalAmountDue}
          onPrintBill={handlePrintCustomerBill}
          isPrintingBill={isPrintingBill}
          onProceedToPay={() => {
            setIsCustomerBillOpen(false);
            onClose();
            onCheckout(table, selectedTabIndex);
          }}
        />
      ) : null}

      {/* Void Modal */}
      {isVoidModalOpen && itemToVoid ? (
        <TableActionVoidModal
          visible={isVoidModalOpen}
          item={itemToVoid}
          onClose={() => {
            setIsVoidModalOpen(false);
            setItemToVoid(null);
          }}
          onConfirmVoid={handleConfirmVoid}
        />
      ) : null}

      {/* Item Transfer Modal */}
      {isItemTransferModalOpen ? (
        <TableItemTransferModal
          visible={isItemTransferModalOpen}
          table={table}
          sourceTabIndex={selectedTabIndex}
          onClose={() => setIsItemTransferModalOpen(false)}
        />
      ) : null}

      {/* Door Charge Editor Modal */}
      {isDoorChargeEditorOpen && currentTab ? (
        <DoorChargeEditorModal
          visible={isDoorChargeEditorOpen}
          onClose={() => setIsDoorChargeEditorOpen(false)}
          tabId={currentTab.id}
          tableName={`Table ${table.code} · Tab #${selectedTabIndex}`}
          currentPax={currentDoorChargeItem?.quantity || 1}
          currentPrice={
            currentDoorChargeItem?.unitPrice ??
            (todayEvent?.has_door_charge ? todayEvent.door_charge_amount : 0) ??
            0
          }
          onSave={handleSaveDoorCharge}
          onVoid={handleVoidDoorCharge}
        />
      ) : null}

      {/* Confirmation Modal for closing empty tab */}
      <ConfirmationModal
        visible={isConfirmCloseEmptyOpen}
        title="Close Empty Customer Tab?"
        message={`Tab #${selectedTabIndex} has 0 items. Are you sure you want to remove it and release the seat?`}
        confirmText="Yes, Close Tab"
        cancelText="Keep Tab Open"
        onConfirm={handleExecuteCloseEmptyTab}
        onCancel={() => setIsConfirmCloseEmptyOpen(false)}
        variant="warning"
      />
    </>
  );
};
