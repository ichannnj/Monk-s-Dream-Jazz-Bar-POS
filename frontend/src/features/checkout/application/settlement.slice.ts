import type { CustomerTab, OrderLineItem, TakeoutOrder } from '../../../types/floor';
import type { OrderStoreSet, OrderStoreGet } from '../../orders/domain/order.types';
import { useAuthStore } from '../../auth/application/useAuthStore';
import { useVenueStore } from '../../shared/stores/useVenueStore';
import { calculateTabBilling } from '../utils/taxAndDiscountCalculator';
import type { PricingLineItem } from '../utils/taxAndDiscountCalculator';
import { backgroundSettleTabDb } from './settlementHelpers';
import type { SettlementBillingDetails } from './settlementHelpers';
import { backgroundSettleTakeoutDb } from './offPremiseSettlement';
import { backgroundSettleTableGroupDb } from './tableGroupSettlement';
import {
  determineDrawerTarget,
  createCashDrawerEntry,
  createCheckItemRecord,
  updateTableOnSettlement,
  updateTablesForSettledTabs,
  updateTableGroupOnSettlement,
  updateTakeoutOnSettlement,
} from './settlementStateUpdaters';
import type { PaymentTender } from '../domain/splitTender.types';
import { formatCurrency } from '@monks/shared';

function formatTendersSummary(tenders: PaymentTender[]): string {
  return tenders
    .map((t) => {
      if (t.method === 'cash') {
        return `Cash: ${formatCurrency(t.amount)}`;
      }
      if (t.method === 'gcash' || t.method === 'bank_transfer' || t.method === 'digital_wallet') {
        const label = t.channel || (t.method === 'bank_transfer' ? 'Bank Transfer (QR)' : 'GCash');
        return `${label} [Ref: ${t.referenceNumber}]: ${formatCurrency(t.amount)}`;
      }
      if (t.method === 'card') {
        return `Card (${t.last4Digits ? `ending ${t.last4Digits}` : 'Terminal'}): ${formatCurrency(t.amount)}`;
      }
      return `Comp (${t.reason || 'House'}): ${formatCurrency(t.amount)}`;
    })
    .join(' • ');
}

function calculateCashTenderAmount(
  paymentMethod: string,
  tenders: PaymentTender[] | undefined,
  grandTotal: number
): number {
  if (tenders && tenders.length > 0) {
    return tenders
      .filter((t): t is PaymentTender & { method: 'cash' } => t.method === 'cash')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  }
  return paymentMethod === 'cash' ? grandTotal : 0;
}

export const createSettlementSlice = (set: OrderStoreSet, get: OrderStoreGet) => ({
  settleTab: (
    tableId: string,
    tabIndex: number,
    paymentMethod:
      | 'cash'
      | 'card'
      | 'gcash'
      | 'bank_transfer'
      | 'digital_wallet'
      | 'platform_prepaid'
      | 'comp'
      | 'split',
    cashierName?: string,
    discountAmount = 0,
    staffId?: string,
    paymentChannel?: string,
    referenceNumber?: string,
    billingDetails?: SettlementBillingDetails
  ) => {
    let grandTotalPaid = 0;
    let targetTabRef: CustomerTab | undefined;
    let computedDrawerTarget: 'main' | 'bar' = 'main';
    const effectiveCashierName =
      cashierName || useAuthStore.getState().currentUser?.displayName || 'Coltrane (Cashier)';
    const effectiveStaffId = staffId || useAuthStore.getState().currentUser?.id;

    set((state) => {
      const table = state.tables.find((t) => t.id === tableId);
      if (!table) return state;

      const targetTab = table.tabs?.find((t) => t.tabIndex === tabIndex);
      targetTabRef = targetTab;
      const itemsSubtotalFallback = (targetTab?.items || [])
        .filter((item) => item.status !== 'cancelled')
        .reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
      const subtotal = billingDetails?.grossSubtotal ?? itemsSubtotalFallback;
      const effectiveDiscount = discountAmount > 0 ? discountAmount : 0;
      const serviceCharge = billingDetails?.serviceCharge || 0;
      const netSubtotal = Math.max(0, subtotal - effectiveDiscount);
      const corkageFee =
        billingDetails?.corkageAmount ??
        (targetTab?.hasCorkageFee ? targetTab.corkageAmount || 0 : 0);
      const vatableSales = billingDetails?.vatableSales ?? Number((netSubtotal / 1.12).toFixed(2));
      const vatAmount =
        billingDetails?.vatAmount ?? Number((netSubtotal - vatableSales).toFixed(2));
      const grandTotal =
        billingDetails?.totalAmountDue !== undefined
          ? billingDetails.totalAmountDue
          : netSubtotal + serviceCharge + corkageFee;
      grandTotalPaid = grandTotal;

      computedDrawerTarget = determineDrawerTarget(
        effectiveCashierName,
        table.area,
        useAuthStore.getState().currentUser?.role
      );

      const tendersSummary =
        billingDetails?.tenders && billingDetails.tenders.length > 0
          ? formatTendersSummary(billingDetails.tenders)
          : undefined;

      const newCheck = createCheckItemRecord({
        checkNumber: 'Pending Sync...',
        orderType: 'dine_in',
        tableOrRef: `Table ${table.code} (${targetTab?.guestName || `Tab ${tabIndex}`})`,
        guestName: targetTab?.guestName || 'Guest',
        itemsCount: targetTab?.items.length || 0,
        subtotal,
        tax: vatAmount,
        total: grandTotal,
        paymentMethod,
        paymentChannel,
        referenceNumber,
        cashierName: effectiveCashierName,
        itemsSummary:
          targetTab?.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ') || 'Table Bill',
        tendersSummary,
      });

      const cashPortion = calculateCashTenderAmount(
        paymentMethod,
        billingDetails?.tenders,
        grandTotal
      );

      const nextDrawer =
        cashPortion > 0
          ? [
              createCashDrawerEntry(
                cashPortion,
                `Table ${table.code} (${targetTab?.guestName}) Cash Settle`,
                effectiveCashierName,
                computedDrawerTarget
              ),
              ...state.drawerEntries,
            ]
          : state.drawerEntries;

      return {
        tables: updateTableOnSettlement(state.tables, tableId, tabIndex),
        checks: [newCheck, ...state.checks],
        drawerEntries: nextDrawer,
      };
    });

    backgroundSettleTabDb({
      targetTabId: targetTabRef?.id,
      tableId,
      paymentMethod,
      grandTotalPaid,
      discountAmount,
      effectiveStaffId,
      effectiveCashierName,
      paymentChannel,
      referenceNumber,
      billingDetails,
      computedDrawerTarget,
    });
  },

  settleSelectedTabs: (
    selectedTabs: Array<{ tableId: string; tabIndex: number }>,
    paymentMethod:
      | 'cash'
      | 'card'
      | 'gcash'
      | 'bank_transfer'
      | 'digital_wallet'
      | 'platform_prepaid'
      | 'comp'
      | 'split',
    cashierName?: string,
    staffId?: string,
    paymentChannel?: string,
    referenceNumber?: string,
    billingDetails?: SettlementBillingDetails
  ) => {
    if (!selectedTabs || selectedTabs.length === 0) return;

    const effectiveCashierName =
      cashierName || useAuthStore.getState().currentUser?.displayName || 'Coltrane (Cashier)';
    const effectiveStaffId = staffId || useAuthStore.getState().currentUser?.id;
    let tabsToSettle: CustomerTab[] = [];
    let affectedTableIds: string[] = [];
    let groupGrandTotal = 0;
    let computedDrawerTarget: 'main' | 'bar' = 'main';

    set((state) => {
      const selectedEntries: Array<{ table: any; tab: CustomerTab }> = [];
      for (const ref of selectedTabs) {
        const tbl = state.tables.find((t) => t.id === ref.tableId);
        const tab = tbl?.tabs?.find((tb) => tb.tabIndex === ref.tabIndex && tb.status === 'open');
        if (tbl && tab) {
          selectedEntries.push({ table: tbl, tab });
        }
      }

      if (selectedEntries.length === 0) return state;

      tabsToSettle = selectedEntries.map((e) => e.tab);
      affectedTableIds = Array.from(new Set(selectedEntries.map((e) => e.table.id)));

      const venueState = useVenueStore.getState();
      const allItems: OrderLineItem[] = [];
      tabsToSettle.forEach((tab) =>
        allItems.push(...(tab.items || []).filter((it) => it.status !== 'cancelled'))
      );

      const totalCorkage =
        billingDetails?.corkageAmount ??
        tabsToSettle.reduce((acc, tab) => {
          return acc + (tab.hasCorkageFee ? tab.corkageAmount || 0 : 0);
        }, 0);

      const pricingItems: PricingLineItem[] = allItems.map((it) => ({
        id: it.id,
        productName: it.productName,
        unitPrice: it.unitPrice,
        quantity: it.quantity,
        stationTarget: it.stationTarget || 'kitchen',
        categorySlug: it.categorySlug,
      }));

      const billing = calculateTabBilling(pricingItems, {
        operatingMode: venueState.operatingMode || 'CAFE',
        orderType: 'DINE_IN',
        serviceChargeEnabled: false,
        corkageAmount: totalCorkage,
      });

      const subtotal = billingDetails?.grossSubtotal ?? billing.grossSubtotal;
      const tax = billingDetails?.vatAmount ?? billing.vatAmount;
      const grandTotal = billingDetails?.totalAmountDue ?? billing.totalAmountDue;
      groupGrandTotal = grandTotal;

      computedDrawerTarget = determineDrawerTarget(
        effectiveCashierName,
        selectedEntries[0].table.area,
        useAuthStore.getState().currentUser?.role
      );

      const tendersSummary =
        billingDetails?.tenders && billingDetails.tenders.length > 0
          ? formatTendersSummary(billingDetails.tenders)
          : undefined;

      const uniqueTableCodes = Array.from(new Set(selectedEntries.map((e) => e.table.code)));
      const tableOrRefLabel =
        uniqueTableCodes.length > 1
          ? `Tables ${uniqueTableCodes.join(', ')} (Multi-Tab)`
          : `Table ${uniqueTableCodes[0]} (Multi-Tab)`;

      const newCheck = createCheckItemRecord({
        checkNumber: 'Pending Sync...',
        orderType: 'dine_in',
        tableOrRef: tableOrRefLabel,
        guestName: tabsToSettle.map((t) => t.guestName).join(' & ') || tableOrRefLabel,
        itemsCount: allItems.length,
        subtotal,
        tax,
        total: grandTotal,
        paymentMethod,
        paymentChannel,
        referenceNumber,
        cashierName: effectiveCashierName,
        itemsSummary:
          allItems.map((i) => `${i.quantity}x ${i.productName}`).join(', ') ||
          'Combined Multi-Tab Bill',
        tendersSummary,
      });

      const cashPortion = calculateCashTenderAmount(
        paymentMethod,
        billingDetails?.tenders,
        grandTotal
      );

      const nextDrawer =
        cashPortion > 0
          ? [
              createCashDrawerEntry(
                cashPortion,
                `${tableOrRefLabel} Cash Settle`,
                effectiveCashierName,
                computedDrawerTarget
              ),
              ...state.drawerEntries,
            ]
          : state.drawerEntries;

      return {
        tables: updateTablesForSettledTabs(state.tables, selectedTabs),
        checks: [newCheck, ...state.checks],
        drawerEntries: nextDrawer,
      };
    });

    if (tabsToSettle.length > 0) {
      backgroundSettleTableGroupDb({
        tableId: affectedTableIds[0],
        affectedTableIds,
        tabsToSettle,
        paymentMethod,
        groupGrandTotal,
        effectiveStaffId,
        effectiveCashierName,
        paymentChannel,
        referenceNumber,
        billingDetails,
        computedDrawerTarget,
      });
    }
  },

  settleTableGroup: (
    tableId: string,
    paymentMethod:
      | 'cash'
      | 'card'
      | 'gcash'
      | 'bank_transfer'
      | 'digital_wallet'
      | 'platform_prepaid'
      | 'comp'
      | 'split',
    cashierName?: string,
    staffId?: string,
    paymentChannel?: string,
    referenceNumber?: string,
    billingDetails?: SettlementBillingDetails
  ) => {
    const effectiveCashierName =
      cashierName || useAuthStore.getState().currentUser?.displayName || 'Coltrane (Cashier)';
    const effectiveStaffId = staffId || useAuthStore.getState().currentUser?.id;
    let tabsToSettle: CustomerTab[] = [];
    let groupGrandTotal = 0;
    let computedDrawerTarget: 'main' | 'bar' = 'main';

    set((state) => {
      const table = state.tables.find((t) => t.id === tableId);
      if (!table) return state;

      const openTabs = (table.tabs || []).filter((t) => t.status === 'open');
      tabsToSettle = [...openTabs];
      const venueState = useVenueStore.getState();
      const allItems: OrderLineItem[] = [];
      openTabs.forEach((tab) =>
        allItems.push(...(tab.items || []).filter((it) => it.status !== 'cancelled'))
      );

      const totalCorkage =
        billingDetails?.corkageAmount ??
        openTabs.reduce((acc, tab) => {
          return acc + (tab.hasCorkageFee ? tab.corkageAmount || 0 : 0);
        }, 0);

      const pricingItems: PricingLineItem[] = allItems.map((it) => ({
        id: it.id,
        productName: it.productName,
        unitPrice: it.unitPrice,
        quantity: it.quantity,
        stationTarget: it.stationTarget || 'kitchen',
        categorySlug: it.categorySlug,
      }));

      const billing = calculateTabBilling(pricingItems, {
        operatingMode: venueState.operatingMode || 'CAFE',
        orderType: 'DINE_IN',
        serviceChargeEnabled: false,
        corkageAmount: totalCorkage,
      });

      const subtotal = billingDetails?.grossSubtotal ?? billing.grossSubtotal;
      const tax = billingDetails?.vatAmount ?? billing.vatAmount;
      const grandTotal = billingDetails?.totalAmountDue ?? billing.totalAmountDue;
      groupGrandTotal = grandTotal;

      computedDrawerTarget = determineDrawerTarget(
        effectiveCashierName,
        table.area,
        useAuthStore.getState().currentUser?.role
      );

      const tendersSummary =
        billingDetails?.tenders && billingDetails.tenders.length > 0
          ? formatTendersSummary(billingDetails.tenders)
          : undefined;

      const newCheck = createCheckItemRecord({
        checkNumber: 'Pending Sync...',
        orderType: 'dine_in',
        tableOrRef: `Table ${table.code} (Group Settle)`,
        guestName: table.tabs?.map((t) => t.guestName).join(' & ') || `Table ${table.code}`,
        itemsCount: allItems.length,
        subtotal,
        tax,
        total: grandTotal,
        paymentMethod,
        paymentChannel,
        referenceNumber,
        cashierName: effectiveCashierName,
        itemsSummary:
          allItems.map((i) => `${i.quantity}x ${i.productName}`).join(', ') ||
          'Combined Table Bill',
        tendersSummary,
      });

      const cashPortion = calculateCashTenderAmount(
        paymentMethod,
        billingDetails?.tenders,
        grandTotal
      );

      const nextDrawer =
        cashPortion > 0
          ? [
              createCashDrawerEntry(
                cashPortion,
                `Table ${table.code} Combined Group Cash Settle`,
                effectiveCashierName,
                computedDrawerTarget
              ),
              ...state.drawerEntries,
            ]
          : state.drawerEntries;

      return {
        tables: updateTableGroupOnSettlement(state.tables, tableId),
        checks: [newCheck, ...state.checks],
        drawerEntries: nextDrawer,
      };
    });

    backgroundSettleTableGroupDb({
      tableId,
      tabsToSettle,
      paymentMethod,
      groupGrandTotal,
      effectiveStaffId,
      effectiveCashierName,
      paymentChannel,
      referenceNumber,
      billingDetails,
      computedDrawerTarget,
    });
  },

  settleTakeoutOrder: (
    takeoutId: string,
    paymentMethod:
      | 'cash'
      | 'card'
      | 'gcash'
      | 'bank_transfer'
      | 'digital_wallet'
      | 'platform_prepaid'
      | 'comp'
      | 'split',
    options?: {
      completeOrder?: boolean;
      cashierName?: string;
      discountAmount?: number;
      grossSubtotal?: number;
      staffId?: string;
      paymentChannel?: string;
      referenceNumber?: string;
      serviceCharge?: number;
      vatableSales?: number;
      vatAmount?: number;
      vatExemptSales?: number;
      discountType?: string;
      seniorPwdId?: string;
      seniorPwdName?: string;
      totalAmountDue?: number;
      tenderedAmount?: number;
      shouldPrintReceipt?: boolean;
      tenders?: PaymentTender[];
    }
  ) => {
    const completeOrder = Boolean(options?.completeOrder);
    const discountAmount = options?.discountAmount || 0;
    const effectiveCashierName =
      options?.cashierName ||
      useAuthStore.getState().currentUser?.displayName ||
      'Coltrane (Cashier)';
    const effectiveStaffId = options?.staffId || useAuthStore.getState().currentUser?.id;
    const paymentChannel = options?.paymentChannel;
    const referenceNumber = options?.referenceNumber;

    let targetOrderRef: TakeoutOrder | undefined;
    let grandTotalPaid = 0;
    let computedDrawerTarget: 'main' | 'bar' = 'main';

    set((state) => {
      const targetOrder = state.takeoutOrders.find(
        (o) => o.id === takeoutId || o.tabId === takeoutId
      );
      if (!targetOrder) return state;

      targetOrderRef = targetOrder;
      const subtotal = targetOrder.total || 0;
      const netSubtotal = Math.max(0, subtotal - discountAmount);
      const vatableSales = options?.vatableSales ?? Number((netSubtotal / 1.12).toFixed(2));
      const vatAmount = options?.vatAmount ?? Number((netSubtotal - vatableSales).toFixed(2));
      const grandTotal =
        options?.totalAmountDue !== undefined ? options.totalAmountDue : netSubtotal;
      grandTotalPaid = grandTotal;

      const tendersSummary =
        options?.tenders && options.tenders.length > 0
          ? formatTendersSummary(options.tenders)
          : undefined;

      const newCheck = createCheckItemRecord({
        checkNumber: 'Pending Sync...',
        orderType: 'takeout',
        tableOrRef: `Takeout #${targetOrder.ticketNumber}`,
        guestName: targetOrder.customerName || 'Walk-in Guest',
        itemsCount: targetOrder.items.length || 1,
        subtotal: options?.grossSubtotal ?? subtotal,
        tax: vatAmount,
        total: grandTotal,
        paymentMethod,
        paymentChannel,
        referenceNumber,
        cashierName: effectiveCashierName,
        itemsSummary:
          targetOrder.items.map((i) => `${i.quantity}x ${i.productName}`).join(', ') ||
          'Takeout Order',
        tendersSummary,
      });

      const drawerTarget = determineDrawerTarget(
        effectiveCashierName,
        undefined,
        useAuthStore.getState().currentUser?.role
      );
      computedDrawerTarget = drawerTarget;

      const cashPortion = calculateCashTenderAmount(paymentMethod, options?.tenders, grandTotal);

      const nextDrawer =
        cashPortion > 0
          ? [
              createCashDrawerEntry(
                cashPortion,
                `Takeout #${targetOrder.ticketNumber} (${targetOrder.customerName}) Cash Settle`,
                effectiveCashierName,
                drawerTarget
              ),
              ...state.drawerEntries,
            ]
          : state.drawerEntries;

      return {
        takeoutOrders: updateTakeoutOnSettlement(
          state.takeoutOrders,
          takeoutId,
          completeOrder,
          paymentMethod
        ),
        checks: [newCheck, ...state.checks],
        drawerEntries: nextDrawer,
      };
    });

    backgroundSettleTakeoutDb({
      takeoutId,
      targetOrderRef,
      paymentMethod,
      grandTotalPaid,
      discountAmount,
      effectiveStaffId,
      effectiveCashierName,
      completeOrder,
      paymentChannel,
      referenceNumber,
      drawerTarget: computedDrawerTarget,
      options,
      getTakeoutOrders: () => get().takeoutOrders,
    });
  },
});
