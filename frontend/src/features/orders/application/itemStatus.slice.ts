import type { CustomerTab, FloorAlert, OrderLineItem } from '../../../types/floor';
import { ordersApi } from '../data/orders.api';
import { tablesApi } from '../../table-service/data/tables.api';
import { useAuthStore } from '../../auth/application/useAuthStore';
import { realtimeGateway } from '../../shared/infrastructure/realtime';
import { toast } from '../../shared/toast/useToastStore';
import { getServerNowMs } from '../../shared/utils/elapsedTime';
import {
  deriveTabTotal,
  deriveTableStatus,
  deriveTableStateTimestamp,
  posHlc,
} from './order.helpers';
import type { OrderStoreSet, OrderStoreGet } from '../domain/order.types';
import { enqueueDurableMutation, loadDurableQueue } from '../data/durableQueue';
import { isLikelyNetworkError } from './tabWriteTracker';
import {
  registerPendingItemStatuses,
  clearPendingItemStatuses,
  markPendingOffPremiseCompletion,
  clearPendingOffPremiseCompletion,
  type OrderItemStatusValue,
} from './itemStatusTracker';

function adjustSyncCounts(
  set: OrderStoreSet,
  itemIds: string[],
  ticketKey: string | undefined,
  delta: 1 | -1
) {
  set((state) => {
    const nextItemIds = { ...state.syncingItemIds };
    for (const id of itemIds) {
      const next = (nextItemIds[id] || 0) + delta;
      if (next > 0) nextItemIds[id] = next;
      else delete nextItemIds[id];
    }
    const nextTicketKeys = { ...state.syncingTicketKeys };
    if (ticketKey) {
      const next = (nextTicketKeys[ticketKey] || 0) + delta;
      if (next > 0) nextTicketKeys[ticketKey] = next;
      else delete nextTicketKeys[ticketKey];
    }
    return { syncingItemIds: nextItemIds, syncingTicketKeys: nextTicketKeys };
  });
}

function applyItemStatusStamp(
  item: OrderLineItem,
  newStatus: OrderItemStatusValue,
  nowIso: string
): OrderLineItem {
  const stageStamp: Partial<OrderLineItem> = {
    status: newStatus,
    stateChangedAt: nowIso,
  };
  if (newStatus === 'preparing') stageStamp.preparingAt = item.preparingAt || nowIso;
  if (newStatus === 'ready') stageStamp.readyAt = item.readyAt || nowIso;
  if (newStatus === 'served') stageStamp.servedAt = item.servedAt || nowIso;
  return { ...item, ...stageStamp };
}

function applyBatchItemStatusToState(
  state: ReturnType<OrderStoreGet>,
  itemIdSet: Set<string>,
  newStatus: OrderItemStatusValue,
  nowIso: string
) {
  const updatedTables = state.tables.map((table) => {
    let hasItem = false;
    const updatedTabs = (table.tabs || []).map((tab) => {
      const updatedItems = tab.items.map((item) => {
        if (!itemIdSet.has(item.id)) return item;
        hasItem = true;
        return applyItemStatusStamp(item, newStatus, nowIso);
      });
      return { ...tab, items: updatedItems };
    });

    if (!hasItem) return table;

    const nextStatus = deriveTableStatus(table.activeTabs.length > 0, updatedTabs);
    const stateChangedAt = deriveTableStateTimestamp(
      nextStatus,
      updatedTabs,
      table.occupiedSinceIso
    );

    return {
      ...table,
      tabs: updatedTabs,
      status: nextStatus,
      stateChangedAt,
    };
  });

  const updatedTakeout = state.takeoutOrders.map((order) => {
    let hasItem = false;
    const updatedItems = order.items.map((item) => {
      if (!itemIdSet.has(item.id)) return item;
      hasItem = true;
      return applyItemStatusStamp(item, newStatus, nowIso);
    });
    if (!hasItem) return order;
    const activeItems = updatedItems.filter((i) => i.status !== 'cancelled');
    const allReady =
      activeItems.length > 0 &&
      activeItems.every((i) => i.status === 'ready' || i.status === 'served');
    return {
      ...order,
      items: updatedItems,
      status: allReady
        ? ('ready' as const)
        : order.status === 'ready'
          ? ('preparing' as const)
          : order.status,
      stateChangedAt: nowIso,
    };
  });

  const updatedOnline = state.onlineOrders.map((order) => {
    let hasItem = false;
    const updatedItems = order.items.map((item) => {
      if (!itemIdSet.has(item.id)) return item;
      hasItem = true;
      return applyItemStatusStamp(item, newStatus, nowIso);
    });
    if (!hasItem) return order;
    const activeItems = updatedItems.filter((i) => i.status !== 'cancelled');
    const allReady =
      activeItems.length > 0 &&
      activeItems.every((i) => i.status === 'ready' || i.status === 'served');
    return {
      ...order,
      items: updatedItems,
      status: allReady
        ? ('ready' as const)
        : order.status === 'ready'
          ? ('preparing' as const)
          : order.status,
      stateChangedAt: nowIso,
    };
  });

  return {
    tables: updatedTables,
    takeoutOrders: updatedTakeout,
    onlineOrders: updatedOnline,
  };
}

export const createItemStatusSlice = (set: OrderStoreSet, get: OrderStoreGet) => ({
  updateOrderItemStatus: async (itemId: string, newStatus: OrderItemStatusValue) => {
    return get().updateOrderItemsStatus([itemId], newStatus);
  },

  updateOrderItemsStatus: async (
    itemIds: string[],
    newStatus: OrderItemStatusValue,
    ticketKey?: string
  ) => {
    const uniqueIds = Array.from(new Set(itemIds)).filter(Boolean);
    if (uniqueIds.length === 0) return;

    const nowIso = new Date(getServerNowMs()).toISOString();
    const itemIdSet = new Set(uniqueIds);
    const snapshot = {
      tables: get().tables,
      takeoutOrders: get().takeoutOrders,
      onlineOrders: get().onlineOrders,
    };

    const token = registerPendingItemStatuses(uniqueIds, newStatus, nowIso);
    adjustSyncCounts(set, uniqueIds, ticketKey, 1);

    set((state) => applyBatchItemStatusToState(state, itemIdSet, newStatus, nowIso));

    try {
      const serverRows = await ordersApi.updateOrderItemsStatusBatch(uniqueIds, newStatus);
      if (Array.isArray(serverRows) && serverRows.length > 0) {
        const rowMap = new Map(serverRows.map((r: any) => [r.id, r]));
        set((state) => ({
          tables: state.tables.map((table) => {
            let touched = false;
            const updatedTabs = (table.tabs || []).map((tab) => ({
              ...tab,
              items: tab.items.map((it) => {
                const srv = rowMap.get(it.id);
                if (!srv) return it;
                touched = true;
                return {
                  ...it,
                  preparingAt: srv.preparing_at || it.preparingAt,
                  readyAt: srv.ready_at || it.readyAt,
                  servedAt: srv.delivered_at || it.servedAt,
                  stateChangedAt: srv.state_changed_at || it.stateChangedAt,
                };
              }),
            }));
            if (!touched) return table;
            return {
              ...table,
              tabs: updatedTabs,
              stateChangedAt: deriveTableStateTimestamp(
                table.status,
                updatedTabs,
                table.occupiedSinceIso
              ),
            };
          }),
        }));
      }
      clearPendingItemStatuses(uniqueIds, token);
      adjustSyncCounts(set, uniqueIds, ticketKey, -1);
      realtimeGateway.broadcastPosSync('item_status_updated');
    } catch (err) {
      if (isLikelyNetworkError(err)) {
        enqueueDurableMutation({
          type: 'update_status',
          hlc: posHlc.now(),
          payload: { itemIds: uniqueIds, status: newStatus },
        });
        clearPendingItemStatuses(uniqueIds, token);
        adjustSyncCounts(set, uniqueIds, ticketKey, -1);
        set({ offlineQueue: loadDurableQueue() });
        console.warn('[itemStatus.slice] Network error, queued item status update for retry:', err);
      } else {
        clearPendingItemStatuses(uniqueIds, token);
        adjustSyncCounts(set, uniqueIds, ticketKey, -1);
        set(snapshot);
        console.warn('[itemStatus.slice] Failed to persist item status update:', err);
        toast.error('Failed to sync item status with station database.');
      }
    }
  },

  markRoundServed: async (
    tableId: string,
    tabIndex: number,
    roundNumber: number,
    stationTarget?: 'bar' | 'kitchen',
    onlyReady: boolean = true,
    ticketKey?: string
  ) => {
    const itemIdsToUpdate: string[] = [];
    const nowIso = new Date(getServerNowMs()).toISOString();
    const snapshot = {
      tables: get().tables,
      takeoutOrders: get().takeoutOrders,
      onlineOrders: get().onlineOrders,
    };

    set((state) => {
      const updatedTables = state.tables.map((table) => {
        if (table.id !== tableId) return table;

        const updatedTabs = (table.tabs || []).map((tab) => {
          if (tab.tabIndex !== tabIndex) return tab;

          const updatedItems = tab.items.map((item) => {
            const matchesRound = (item.roundNumber || 1) === roundNumber;
            const matchesStation = !stationTarget || item.stationTarget === stationTarget;
            const matchesStatus = onlyReady
              ? item.status === 'ready'
              : item.status !== 'cancelled' && item.status !== 'served';
            if (matchesRound && matchesStation && matchesStatus) {
              itemIdsToUpdate.push(item.id);
              return applyItemStatusStamp(item, 'served', nowIso);
            }
            return item;
          });

          return { ...tab, items: updatedItems };
        });

        const nextStatus = deriveTableStatus(table.activeTabs.length > 0, updatedTabs);
        const stateChangedAt = deriveTableStateTimestamp(
          nextStatus,
          updatedTabs,
          table.occupiedSinceIso
        );

        return {
          ...table,
          tabs: updatedTabs,
          status: nextStatus,
          stateChangedAt,
        };
      });

      return { tables: updatedTables };
    });

    if (itemIdsToUpdate.length === 0) return;

    const token = registerPendingItemStatuses(itemIdsToUpdate, 'served', nowIso);
    adjustSyncCounts(set, itemIdsToUpdate, ticketKey, 1);

    try {
      await ordersApi.updateOrderItemsStatusBatch(itemIdsToUpdate, 'served');
      clearPendingItemStatuses(itemIdsToUpdate, token);
      adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
      realtimeGateway.broadcastPosSync('round_served');
    } catch (err) {
      if (isLikelyNetworkError(err)) {
        enqueueDurableMutation({
          type: 'update_status',
          hlc: posHlc.now(),
          payload: { itemIds: itemIdsToUpdate, status: 'served' },
        });
        clearPendingItemStatuses(itemIdsToUpdate, token);
        adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
        set({ offlineQueue: loadDurableQueue() });
      } else {
        clearPendingItemStatuses(itemIdsToUpdate, token);
        adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
        set(snapshot);
        console.warn('[itemStatus.slice] Failed to persist markRoundServed:', err);
        toast.error('Failed to sync round delivery with database.');
      }
    }
  },

  markTakeoutServed: async (orderId: string, ticketKey?: string) => {
    const targetOrder = get().takeoutOrders.find((o) => o.id === orderId || o.tabId === orderId);
    const itemIdsToUpdate: string[] = [];
    const nowIso = new Date(getServerNowMs()).toISOString();
    const snapshot = {
      tables: get().tables,
      takeoutOrders: get().takeoutOrders,
      onlineOrders: get().onlineOrders,
    };

    set((state) => {
      const updatedTakeout = state.takeoutOrders.map((order) => {
        if (order.id !== orderId && order.tabId !== orderId) return order;
        const updatedItems = order.items.map((i) => {
          if (i.status !== 'cancelled') {
            itemIdsToUpdate.push(i.id);
            return applyItemStatusStamp(i, 'served', nowIso);
          }
          return i;
        });
        return {
          ...order,
          items: updatedItems,
          // Keep unpaid (DUE) takeout orders in 'ready' on the Floor Grid until settled
          status: order.isPrepaid ? ('completed' as const) : ('ready' as const),
        };
      });
      return { takeoutOrders: updatedTakeout };
    });

    const dbTabId = targetOrder?.tabId || targetOrder?.id;
    const completionToken =
      targetOrder?.isPrepaid && dbTabId ? markPendingOffPremiseCompletion(dbTabId) : null;
    const token = registerPendingItemStatuses(itemIdsToUpdate, 'served', nowIso);
    adjustSyncCounts(set, itemIdsToUpdate, ticketKey, 1);

    try {
      await ordersApi.updateOrderItemsStatusBatch(itemIdsToUpdate, 'served');
      if (targetOrder?.isPrepaid && dbTabId) {
        const staffId = useAuthStore.getState().currentUser?.id;
        await tablesApi.completeOffPremiseTab({ tabId: dbTabId, staffId });
        realtimeGateway.broadcastPosSync('takeout_served');
      } else {
        realtimeGateway.broadcastPosSync('takeout_ready_awaiting_payment');
      }
      clearPendingItemStatuses(itemIdsToUpdate, token);
      if (completionToken !== null && dbTabId) {
        clearPendingOffPremiseCompletion(dbTabId, completionToken);
      }
      adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
    } catch (err) {
      if (completionToken !== null && dbTabId) {
        clearPendingOffPremiseCompletion(dbTabId, completionToken);
      }
      if (isLikelyNetworkError(err)) {
        enqueueDurableMutation({
          type: 'update_status',
          hlc: posHlc.now(),
          payload: { itemIds: itemIdsToUpdate, status: 'served' },
        });
        clearPendingItemStatuses(itemIdsToUpdate, token);
        adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
        set({ offlineQueue: loadDurableQueue() });
      } else {
        clearPendingItemStatuses(itemIdsToUpdate, token);
        adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
        set(snapshot);
        console.warn('[itemStatus.slice] Failed to persist markTakeoutServed:', err);
        toast.error('Failed to sync takeout completion with database.');
      }
    }
  },

  markOnlineServed: async (orderId: string, ticketKey?: string) => {
    const targetOrder = get().onlineOrders.find((o) => o.id === orderId || o.tabId === orderId);
    const itemIdsToUpdate: string[] = [];
    const nowIso = new Date(getServerNowMs()).toISOString();
    const snapshot = {
      tables: get().tables,
      takeoutOrders: get().takeoutOrders,
      onlineOrders: get().onlineOrders,
    };

    set((state) => {
      const updatedOnline = state.onlineOrders.map((order) => {
        if (order.id !== orderId && order.tabId !== orderId) return order;
        const updatedItems = order.items.map((i) => {
          if (i.status !== 'cancelled') {
            itemIdsToUpdate.push(i.id);
            return applyItemStatusStamp(i, 'served', nowIso);
          }
          return i;
        });
        return {
          ...order,
          items: updatedItems,
          status: 'completed' as const,
        };
      });
      return { onlineOrders: updatedOnline };
    });

    const dbTabId = targetOrder?.tabId || targetOrder?.id;
    const completionToken = dbTabId ? markPendingOffPremiseCompletion(dbTabId) : null;
    const token = registerPendingItemStatuses(itemIdsToUpdate, 'served', nowIso);
    adjustSyncCounts(set, itemIdsToUpdate, ticketKey, 1);

    try {
      await ordersApi.updateOrderItemsStatusBatch(itemIdsToUpdate, 'served');
      if (dbTabId) {
        const staffId = useAuthStore.getState().currentUser?.id;
        await tablesApi.completeOffPremiseTab({ tabId: dbTabId, staffId });
        realtimeGateway.broadcastPosSync('online_served');
      }
      clearPendingItemStatuses(itemIdsToUpdate, token);
      if (completionToken !== null && dbTabId) {
        clearPendingOffPremiseCompletion(dbTabId, completionToken);
      }
      adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
    } catch (err) {
      if (completionToken !== null && dbTabId) {
        clearPendingOffPremiseCompletion(dbTabId, completionToken);
      }
      if (isLikelyNetworkError(err)) {
        enqueueDurableMutation({
          type: 'update_status',
          hlc: posHlc.now(),
          payload: { itemIds: itemIdsToUpdate, status: 'served' },
        });
        clearPendingItemStatuses(itemIdsToUpdate, token);
        adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
        set({ offlineQueue: loadDurableQueue() });
      } else {
        clearPendingItemStatuses(itemIdsToUpdate, token);
        adjustSyncCounts(set, itemIdsToUpdate, ticketKey, -1);
        set(snapshot);
        console.warn('[itemStatus.slice] Failed to persist markOnlineServed:', err);
        toast.error('Failed to sync delivery completion with database.');
      }
    }
  },

  voidOrderItem: async (
    itemId: string,
    staffId: string,
    reason: string,
    tableId?: string,
    tabIndex?: number,
    overrideToken?: string
  ): Promise<boolean> => {
    return get().voidOrderItems([itemId], staffId, reason, tableId, tabIndex, overrideToken);
  },

  voidOrderItems: async (
    itemIds: string[],
    staffId: string,
    reason: string,
    tableId?: string,
    tabIndex?: number,
    overrideToken?: string
  ): Promise<boolean> => {
    if (itemIds.length === 0) return true;
    const itemIdSet = new Set(itemIds);
    const snapshot = {
      tables: get().tables,
      takeoutOrders: get().takeoutOrders,
      onlineOrders: get().onlineOrders,
      alerts: get().alerts,
    };
    const cancelledNames: string[] = [];

    set((state) => {
      // 1. Update Tables
      const updatedTables = state.tables.map((table) => {
        if (tableId && table.id !== tableId) return table;

        let found = false;
        const updatedTabs = (table.tabs || []).map((tab) => {
          if (tabIndex !== undefined && tab.tabIndex !== tabIndex) return tab;

          let tabFound = false;
          const updatedItems = tab.items.map((item) => {
            if (itemIdSet.has(item.id)) {
              found = true;
              tabFound = true;
              cancelledNames.push(item.productName);
              return {
                ...item,
                status: 'cancelled' as const,
                voidReason: reason,
              };
            }
            return item;
          });

          if (!tabFound) return tab;

          const updatedTab: CustomerTab = {
            ...tab,
            items: updatedItems,
          };
          updatedTab.totalAmount = deriveTabTotal(updatedTab);
          return updatedTab;
        });

        if (!found) return table;

        const tableTotal = updatedTabs.reduce((acc, cur) => acc + (cur.totalAmount || 0), 0);
        return {
          ...table,
          tabs: updatedTabs,
          totalAmount: tableTotal,
          status: deriveTableStatus(table.activeTabs.length > 0, updatedTabs),
        };
      });

      // 2. Update Takeout
      const updatedTakeout = state.takeoutOrders.map((order) => {
        let found = false;
        const updatedItems = order.items.map((item) => {
          if (itemIdSet.has(item.id)) {
            found = true;
            cancelledNames.push(item.productName);
            return { ...item, status: 'cancelled' as const, voidReason: reason };
          }
          return item;
        });
        if (!found) return order;

        const activeItems = updatedItems.filter((i) => i.status !== 'cancelled');
        const newTotal = activeItems.reduce((acc, cur) => acc + cur.unitPrice * cur.quantity, 0);
        const allReady =
          activeItems.length > 0 &&
          activeItems.every((i) => i.status === 'ready' || i.status === 'served');
        return {
          ...order,
          items: updatedItems,
          total: newTotal,
          status: allReady ? ('ready' as const) : order.status,
        };
      });

      // 3. Update Online
      const updatedOnline = state.onlineOrders.map((order) => {
        let found = false;
        const updatedItems = order.items.map((item) => {
          if (itemIdSet.has(item.id)) {
            found = true;
            cancelledNames.push(item.productName);
            return { ...item, status: 'cancelled' as const, voidReason: reason };
          }
          return item;
        });
        if (!found) return order;

        const activeItems = updatedItems.filter((i) => i.status !== 'cancelled');
        const newTotal = activeItems.reduce((acc, cur) => acc + cur.unitPrice * cur.quantity, 0);
        const allReady =
          activeItems.length > 0 &&
          activeItems.every((i) => i.status === 'ready' || i.status === 'served');
        return {
          ...order,
          items: updatedItems,
          total: newTotal,
          status: allReady ? ('ready' as const) : order.status,
        };
      });

      const label =
        cancelledNames.length > 1 ? `${cancelledNames.length} items` : cancelledNames[0] || 'Item';

      const newAlert: FloorAlert = {
        id: `alt-void-${Date.now()}`,
        title: `🚨 Item Voided: ${label}`,
        description: `${label} cancelled. Reason: ${reason}. Restoral/waste logged.`,
        type: 'spoilage_alert',
        time: 'Just now',
        isRead: false,
      };

      return {
        tables: updatedTables,
        takeoutOrders: updatedTakeout,
        onlineOrders: updatedOnline,
        alerts: [newAlert, ...state.alerts],
      };
    });

    try {
      if (itemIds.length === 1) {
        await ordersApi.cancelOrderItem(itemIds[0], staffId, reason, overrideToken);
      } else {
        await ordersApi.cancelOrderItemsBatch(itemIds, staffId, reason, overrideToken);
      }
      realtimeGateway.broadcastPosSync('item_voided');
      return true;
    } catch (err) {
      console.warn('cancelOrderItem db error (rolling back optimistic void):', err);
      set(snapshot);
      return false;
    }
  },
});
