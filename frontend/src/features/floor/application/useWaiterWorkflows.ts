import { useState, useMemo } from 'react';
import { useOrderStore } from '@/features/orders';
import { useAuthStore } from '@/features/auth';
import { TableItem, OrderLineItem, TakeoutOrder } from '@/types/floor';
import { formatCurrency } from '@monks/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import {
  OrderEntryContext,
  CheckoutContext,
  ConfirmFloorActionContext,
} from '../domain/workflow.types';
import { useOrderEntryFlow } from './useOrderEntryFlow';

export interface UseWaiterWorkflowsOptions {
  autoStartStation?: 'bar' | 'kitchen';
}

export function useWaiterWorkflows(options?: UseWaiterWorkflowsOptions) {
  const {
    tables,
    takeoutOrders,
    onlineOrders,
    openTableTab,
    addItemsToTab,
    transferTableOrTab,
    settleTab,
    settleSelectedTabs,
    settleTableGroup,
    settleTakeoutOrder,
    createTakeoutOrder,
    addItemsToTakeoutOrder,
    updateTakeoutStatus,
    createOnlineOrder,
    addItemsToOnlineOrder,
    updateOnlineStatus,
  } = useOrderStore();
  const { currentUser } = useAuthStore();

  // Modal Visibility States
  const [selectedTable, setSelectedTable] = useState<TableItem | null>(null);
  const [initialActionTabIndex, setInitialActionTabIndex] = useState<number | undefined>(undefined);
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);

  // Always derive fresh live selected table from store
  const liveSelectedTable = useMemo(() => {
    if (!selectedTable) return null;
    return tables.find((t) => t.id === selectedTable.id) || selectedTable;
  }, [selectedTable, tables]);

  const [tableToTransfer, setTableToTransfer] = useState<TableItem | null>(null);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);

  // New Workflow Modals
  const [isOpenTabModalOpen, setIsOpenTabModalOpen] = useState(false);
  const [isOpenDirectModalOpen, setIsOpenDirectModalOpen] = useState(false);
  const [isSplitTabDirect, setIsSplitTabDirect] = useState(false);
  const [isTakeoutModalOpen, setIsTakeoutModalOpen] = useState(false);
  const [isOnlineModalOpen, setIsOnlineModalOpen] = useState(false);
  const [isOrderEntryOpen, setIsOrderEntryOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  // Context States
  const [orderEntryContext, setOrderEntryContext] = useState<OrderEntryContext | null>(null);
  const [checkoutContext, setCheckoutContext] = useState<CheckoutContext | null>(null);
  const [confirmFloorAction, setConfirmFloorAction] = useState<ConfirmFloorActionContext | null>(
    null
  );

  const handleOpenTakeoutCheckout = (order: TakeoutOrder, collectAfterPay = false) => {
    setCheckoutContext({
      takeoutOrder: order,
      takeoutCollectAfterPay: collectAfterPay,
    });
    setIsCheckoutOpen(true);
  };

  const handleExecuteFloorAction = () => {
    if (!confirmFloorAction) return;
    try {
      if (confirmFloorAction.type === 'takeout_collected') {
        const o = takeoutOrders.find((x) => x.id === confirmFloorAction.id);
        if (o && !o.isPrepaid) {
          setConfirmFloorAction(null);
          handleOpenTakeoutCheckout(o, true);
          return;
        }
        updateTakeoutStatus(confirmFloorAction.id, 'completed');
        toast.info(
          `Takeout #${o?.ticketNumber || ''} handed to ${o?.customerName || 'guest'}. Order completed.`,
          { title: 'Takeout Handed Off' }
        );
      } else if (confirmFloorAction.type === 'online_courier') {
        const o = onlineOrders.find((x) => x.id === confirmFloorAction.id);
        updateOnlineStatus(confirmFloorAction.id, 'completed');
        const plat = o?.platform === 'grabfood' ? 'GrabFood' : 'Foodpanda';
        toast.info(
          `${plat} #${o?.platformOrderRef || ''} handed to courier ${o?.riderName || ''}. Delivery on way.`,
          { title: 'Dispatched to Courier' }
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update order status. Please check connection.', {
        title: 'Action Error',
      });
    } finally {
      setConfirmFloorAction(null);
    }
  };

  // Card click handlers
  const handleTablePress = (table: TableItem, tabIndex?: number) => {
    if (table.status === 'empty') {
      setSelectedTable(table);
      setInitialActionTabIndex(undefined);
      setIsSplitTabDirect(false);
      setIsOpenDirectModalOpen(true);
    } else {
      setSelectedTable(table);
      setInitialActionTabIndex(tabIndex);
      setIsActionModalOpen(true);
    }
  };

  const handleQuickOrder = (table: TableItem, tabIndex?: number) => {
    const openTabs = (table.tabs || []).filter((t) => t.status === 'open');
    if (tabIndex !== undefined) {
      handleOpenOrderEntryFromModal(table, tabIndex);
      return;
    }
    if (openTabs.length <= 1) {
      const targetIndex = openTabs[0]?.tabIndex ?? table.activeTabs?.[0] ?? 1;
      handleOpenOrderEntryFromModal(table, targetIndex);
      return;
    }
    // 2+ tabs: open TableActionModal with tab pills highlighted so waiter picks which guest is ordering
    setSelectedTable(table);
    setInitialActionTabIndex(openTabs[0]?.tabIndex);
    setIsActionModalOpen(true);
  };

  const handleQuickSettle = (table: TableItem, tabIndex?: number) => {
    const openTabs = (table.tabs || []).filter((t) => t.status === 'open');
    const targetIndex = tabIndex ?? openTabs[0]?.tabIndex ?? table.activeTabs?.[0] ?? 1;
    handleOpenCheckout(table, targetIndex);
  };

  const handleOpenOrderEntryFromModal = (
    table: TableItem,
    tabIndex: number,
    specificRound?: number
  ) => {
    const tab = table.tabs?.find((t) => t.tabIndex === tabIndex);
    const existingItems = tab?.items || [];
    const maxRound =
      existingItems.length > 0 ? Math.max(1, ...existingItems.map((i) => i.roundNumber || 1)) : 0;
    const nextRound = specificRound || maxRound + 1;

    setOrderEntryContext({
      type: 'dine_in',
      title: `Table ${table.code} • Tab: "${tab?.guestName || `Tab #${tabIndex}`}" • Round ${nextRound}`,
      tableId: table.id,
      tabIndex: tabIndex,
      roundNumber: nextRound,
      initialItems: [],
      previousTabItems: existingItems,
      hasExistingCorkage: false,
    });
    setIsOrderEntryOpen(true);
  };

  const handleOpenNewSplitTab = (table: TableItem) => {
    setSelectedTable(table);
    setIsSplitTabDirect(true);
    setIsOpenDirectModalOpen(true);
  };

  const handleOpenCheckout = (
    table: TableItem,
    tabIndex: number,
    initialSelectAllOnTable = false
  ) => {
    const tab = table.tabs?.find((t) => t.tabIndex === tabIndex);
    setCheckoutContext({
      table,
      activeTab: tab,
      initialSelectAllOnTable,
    });
    setIsCheckoutOpen(true);
  };

  const handleOpenMultiTabCheckout = () => {
    const firstOccupied = tables.find((t) => (t.tabs || []).some((tb) => tb.status === 'open'));
    const firstTab = firstOccupied?.tabs?.find((tb) => tb.status === 'open');
    setCheckoutContext({
      table: firstOccupied || null,
      activeTab: firstTab || null,
      openCrossTablePickerInitially: true,
    });
    setIsCheckoutOpen(true);
  };

  // Modular Order Entry Flow Hook
  const {
    handleConfirmOpenTab,
    handleProceedTakeout,
    handleProceedOnline,
    handleOrderEntrySubmit: submitOrderEntry,
  } = useOrderEntryFlow({
    tables,
    takeoutOrdersCount: takeoutOrders.length,
    autoStartStation: options?.autoStartStation,
    openTableTab,
    addItemsToTab,
    createTakeoutOrder,
    addItemsToTakeoutOrder,
    createOnlineOrder,
    addItemsToOnlineOrder,
    onOpenTakeoutCheckout: handleOpenTakeoutCheckout,
    setSelectedTable,
    setOrderEntryContext,
    setIsOrderEntryOpen,
  });

  const handleOrderEntrySubmit = (
    items: OrderLineItem[],
    hasCorkage: boolean,
    corkageAmount: number
  ) => submitOrderEntry(orderEntryContext, items, hasCorkage, corkageAmount);

  // Table or Tab Transfer Dispatch
  const handleConfirmTransfer = (
    originId: string,
    targetId: string,
    mode: 'entire' | 'tab',
    tabIndex?: number,
    reason?: string
  ) => {
    try {
      const origin = tables.find((t) => t.id === originId);
      const target = tables.find((t) => t.id === targetId);
      transferTableOrTab(originId, targetId, mode, tabIndex, reason);
      setSelectedTable(null);
      setTableToTransfer(null);

      if (mode === 'entire') {
        toast.success(
          `Table ${origin?.code} transferred to Table ${target?.code} (All tabs moved)`,
          { title: 'Table Relocated' }
        );
      } else {
        const originTab = origin?.tabs?.find((t) => t.tabIndex === tabIndex);
        toast.success(
          `Tab "${originTab?.guestName || `Tab #${tabIndex}`}" moved from ${origin?.code} to ${target?.code}`,
          { title: 'Tab Relocated' }
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to transfer table/tab. Please try again.', {
        title: 'Transfer Error',
      });
    }
  };

  // Checkout Payment Confirmation
  const handleConfirmPayment = (
    mode: 'single_tab' | 'entire_table' | 'selected_tabs' | 'takeout',
    tabIndex: number,
    method:
      | 'cash'
      | 'card'
      | 'gcash'
      | 'bank_transfer'
      | 'digital_wallet'
      | 'platform_prepaid'
      | 'comp'
      | 'split',
    _tenderedAmount?: number,
    paymentChannel?: string,
    referenceNumber?: string,
    billingDetails?: any
  ) => {
    if (!checkoutContext) return;

    try {
      const methodLabels: Record<string, string> = {
        cash: 'Cash',
        card: 'Credit / Debit Card',
        gcash: paymentChannel
          ? `${paymentChannel}${referenceNumber ? ` (Ref #${referenceNumber})` : ''}`
          : 'GCash',
        bank_transfer: paymentChannel
          ? `${paymentChannel}${referenceNumber ? ` (Ref #${referenceNumber})` : ''}`
          : 'Bank Transfer (QR)',
        digital_wallet: paymentChannel
          ? `${paymentChannel}${referenceNumber ? ` (Ref #${referenceNumber})` : ''}`
          : 'Digital Wallet (QR)',
        platform_prepaid: 'Platform Prepaid',
        comp: 'House Comp (100%)',
        split: 'Split-Tender (Multi-Payment)',
      };
      const methodName = methodLabels[method] || method.toUpperCase();

      if (mode === 'takeout' || checkoutContext.takeoutOrder) {
        const toOrder = checkoutContext.takeoutOrder;
        if (!toOrder) return;
        const totalDue = billingDetails?.totalAmountDue ?? toOrder.total ?? 0;
        const completeOrder = Boolean(checkoutContext.takeoutCollectAfterPay);

        settleTakeoutOrder(toOrder.id, method, {
          completeOrder,
          cashierName: currentUser?.displayName,
          staffId: currentUser?.id,
          paymentChannel,
          referenceNumber,
          discountAmount: billingDetails?.totalDiscountAmount,
          serviceCharge: billingDetails?.serviceCharge,
          vatableSales: billingDetails?.vatableSales,
          vatAmount: billingDetails?.vatAmount,
          vatExemptSales: billingDetails?.vatExemptSales,
          discountType: billingDetails?.discountType,
          seniorPwdId: billingDetails?.seniorPwdId,
          seniorPwdName: billingDetails?.seniorPwdName,
          totalAmountDue: billingDetails?.totalAmountDue,
          tenderedAmount: billingDetails?.tenderedAmount ?? _tenderedAmount,
          shouldPrintReceipt: billingDetails?.shouldPrintReceipt,
          tenders: billingDetails?.tenders,
        });

        toast.success(
          completeOrder
            ? `Takeout #${toOrder.ticketNumber} settled via ${methodName} (${formatCurrency(totalDue)}) & handed off to ${toOrder.customerName}!`
            : `Takeout #${toOrder.ticketNumber} (${toOrder.customerName}) paid via ${methodName} (${formatCurrency(totalDue)}) • Receipt printed`,
          {
            title: completeOrder
              ? 'Takeout Settled & Collected'
              : 'Takeout Counter Payment Confirmed',
          }
        );
        return;
      }

      if (
        !checkoutContext.table &&
        (!billingDetails?.selectedTabs || billingDetails.selectedTabs.length === 0)
      )
        return;
      const tableCode = checkoutContext.table?.code || '';
      const matchedTab = checkoutContext.table?.tabs?.find((t) => t.tabIndex === tabIndex);
      const tabName =
        matchedTab?.guestName || checkoutContext.activeTab?.guestName || `Tab #${tabIndex}`;
      const totalDue =
        billingDetails?.totalAmountDue ??
        (mode === 'single_tab' && checkoutContext.activeTab
          ? checkoutContext.activeTab.totalAmount
          : checkoutContext.table?.totalAmount || 0);

      if (
        (mode === 'selected_tabs' || mode === 'entire_table') &&
        Array.isArray(billingDetails?.selectedTabs) &&
        billingDetails.selectedTabs.length > 0
      ) {
        settleSelectedTabs(
          billingDetails.selectedTabs,
          method,
          currentUser?.displayName,
          currentUser?.id,
          paymentChannel,
          referenceNumber,
          billingDetails
        );
        toast.success(
          `${billingDetails.selectedTabs.length} selected tabs settled via ${methodName} (${formatCurrency(totalDue)}) • Receipt dispatched to printer station`,
          { title: 'Multi-Tab Bill Settled' }
        );
      } else if (mode === 'entire_table' && checkoutContext.table) {
        settleTableGroup(
          checkoutContext.table.id,
          method,
          currentUser?.displayName,
          currentUser?.id,
          paymentChannel,
          referenceNumber,
          billingDetails
        );
        toast.success(
          `Table ${tableCode} settled in full via ${methodName} (${formatCurrency(totalDue)}) • Receipt dispatched to printer station`,
          { title: 'Table Bill Settled' }
        );
      } else if (checkoutContext.table) {
        settleTab(
          checkoutContext.table.id,
          tabIndex,
          method,
          currentUser?.displayName,
          billingDetails?.totalDiscountAmount || 0,
          currentUser?.id,
          paymentChannel,
          referenceNumber,
          billingDetails
        );
        toast.success(
          `Tab "${tabName}" on Table ${tableCode} settled via ${methodName} (${formatCurrency(totalDue)}) • Receipt dispatched to printer station`,
          { title: 'Tab Payment Confirmed' }
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to process payment settlement. Please check printer.', {
        title: 'Settlement Error',
      });
    } finally {
      setCheckoutContext(null);
      setSelectedTable(null);
    }
  };

  return {
    tables,
    takeoutOrders,
    onlineOrders,
    selectedTable,
    setSelectedTable,
    initialActionTabIndex,
    liveSelectedTable,
    isActionModalOpen,
    setIsActionModalOpen,
    tableToTransfer,
    setTableToTransfer,
    isTransferModalOpen,
    setIsTransferModalOpen,
    isOpenTabModalOpen,
    setIsOpenTabModalOpen,
    isOpenDirectModalOpen,
    setIsOpenDirectModalOpen,
    isSplitTabDirect,
    isTakeoutModalOpen,
    setIsTakeoutModalOpen,
    isOnlineModalOpen,
    setIsOnlineModalOpen,
    isOrderEntryOpen,
    setIsOrderEntryOpen,
    orderEntryContext,
    setOrderEntryContext,
    isCheckoutOpen,
    setIsCheckoutOpen,
    checkoutContext,
    setCheckoutContext,
    confirmFloorAction,
    setConfirmFloorAction,
    handleExecuteFloorAction,
    handleTablePress,
    handleQuickOrder,
    handleQuickSettle,
    handleOpenOrderEntryFromModal,
    handleOpenNewSplitTab,
    handleOpenCheckout,
    handleOpenMultiTabCheckout,
    handleOpenTakeoutCheckout,
    handleConfirmOpenTab,
    handleProceedTakeout,
    handleProceedOnline,
    handleOrderEntrySubmit,
    handleConfirmTransfer,
    handleConfirmPayment,
    updateTakeoutStatus,
    updateOnlineStatus,
  };
}
