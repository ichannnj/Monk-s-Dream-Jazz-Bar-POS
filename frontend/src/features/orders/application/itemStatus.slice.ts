import type { CustomerTab, FloorAlert, OrderLineItem } from '../../../types/floor';
import { ordersApi } from '../data/orders.api';
import { tablesApi } from '../../table-service/data/tables.api';
import { useAuthStore } from '../../auth/application/useAuthStore';
import { realtimeGateway } from '../../shared/infrastructure/realtime';
import { toast } from '../../shared/toast/useToastStore';
import { deriveTabTotal, deriveTableStatus, deriveTableStateTimestamp } from './order.helpers';
import type { OrderStoreSet, OrderStoreGet } from '../domain/order.types';

export const createItemStatusSlice = (set: OrderStoreSet, get: OrderStoreGet) => ({
  updateOrderItemStatus: (
    itemId: string,
    newStatus: 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled'
  ) => {
    const nowIso = new Date().toISOString();

    set((state) => {
      // 1. Update items in Tables
      const updatedTables = state.tables.map((table) => {
        let hasItem = false;
        const updatedTabs = (table.tabs || []).map((tab) => {
          const updatedItems = tab.items.map((item) => {
            if (item.id === itemId) {
              hasItem = true;
              const stageStamp: Partial<OrderLineItem> = {
                status: newStatus,
                stateChangedAt: nowIso,
              };
              if (newStatus === 'preparing') stageStamp.preparingAt = item.preparingAt || nowIso;
              if (newStatus === 'ready') stageStamp.readyAt = item.readyAt || nowIso;
              if (newStatus === 'served') stageStamp.servedAt = item.servedAt || nowIso;
              return { ...item, ...stageStamp };
            }
            return item;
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

      // 2. Update items in Takeout orders
      const updatedTakeout = state.takeoutOrders.map((order) => {
        const updatedItems = order.items.map((item) => {
          if (item.id === itemId) {
            const stageStamp: Partial<OrderLineItem> = {
              status: newStatus,
              stateChangedAt: nowIso,
            };
            if (newStatus === 'preparing') stageStamp.preparingAt = item.preparingAt || nowIso;
            if (newStatus === 'ready') stageStamp.readyAt = item.readyAt || nowIso;
            if (newStatus === 'served') stageStamp.servedAt = item.servedAt || nowIso;
            return { ...item, ...stageStamp };
          }
          return item;
        });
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

      // 3. Update items in Online delivery orders
      const updatedOnline = state.onlineOrders.map((order) => {
        const updatedItems = order.items.map((item) => {
          if (item.id === itemId) {
            const stageStamp: Partial<OrderLineItem> = {
              status: newStatus,
              stateChangedAt: nowIso,
            };
            if (newStatus === 'preparing') stageStamp.preparingAt = item.preparingAt || nowIso;
            if (newStatus === 'ready') stageStamp.readyAt = item.readyAt || nowIso;
            if (newStatus === 'served') stageStamp.servedAt = item.servedAt || nowIso;
            return { ...item, ...stageStamp };
          }
          return item;
        });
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
    });

    // Background update to Supabase
    ordersApi
      .updateOrderItemStatus(itemId, newStatus)
      .then(() => {
        realtimeGateway.broadcastPosSync('item_status_updated');
      })
      .catch((err) => {
        console.warn('[itemStatus.slice] Failed to persist item status update:', err);
        toast.error('Failed to sync item status with station database.');
      });
  },

  markRoundServed: (
    tableId: string,
    tabIndex: number,
    roundNumber: number,
    stationTarget?: 'bar' | 'kitchen',
    onlyReady: boolean = true
  ) => {
    const itemIdsToUpdate: string[] = [];
    const nowIso = new Date().toISOString();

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
              return {
                ...item,
                status: 'served' as const,
                servedAt: item.servedAt || nowIso,
                stateChangedAt: nowIso,
              };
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

    Promise.all(itemIdsToUpdate.map((id) => ordersApi.updateOrderItemStatus(id, 'served')))
      .then(() => {
        realtimeGateway.broadcastPosSync('round_served');
      })
      .catch((err) => {
        console.warn('[itemStatus.slice] Failed to persist markRoundServed:', err);
        toast.error('Failed to sync round delivery with database.');
      });
  },

  markTakeoutServed: (orderId: string) => {
    const targetOrder = get().takeoutOrders.find((o) => o.id === orderId || o.tabId === orderId);
    const itemIdsToUpdate: string[] = [];

    set((state) => {
      const updatedTakeout = state.takeoutOrders.map((order) => {
        if (order.id !== orderId && order.tabId !== orderId) return order;
        const updatedItems = order.items.map((i) => {
          if (i.status !== 'cancelled') {
            itemIdsToUpdate.push(i.id);
            return { ...i, status: 'served' as const };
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

    Promise.all(itemIdsToUpdate.map((id) => ordersApi.updateOrderItemStatus(id, 'served')))
      .then(() => {
        if (targetOrder?.isPrepaid) {
          const dbTabId = targetOrder.tabId || targetOrder.id;
          const staffId = useAuthStore.getState().currentUser?.id;
          return tablesApi.completeOffPremiseTab({ tabId: dbTabId, staffId }).then(() => {
            realtimeGateway.broadcastPosSync('takeout_served');
          });
        }
        realtimeGateway.broadcastPosSync('takeout_ready_awaiting_payment');
      })
      .catch((err) => {
        console.warn('[itemStatus.slice] Failed to persist markTakeoutServed:', err);
        toast.error('Failed to sync takeout completion with database.');
      });
  },

  markOnlineServed: (orderId: string) => {
    const targetOrder = get().onlineOrders.find((o) => o.id === orderId || o.tabId === orderId);
    const itemIdsToUpdate: string[] = [];

    set((state) => {
      const updatedOnline = state.onlineOrders.map((order) => {
        if (order.id !== orderId && order.tabId !== orderId) return order;
        const updatedItems = order.items.map((i) => {
          if (i.status !== 'cancelled') {
            itemIdsToUpdate.push(i.id);
            return { ...i, status: 'served' as const };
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

    Promise.all(itemIdsToUpdate.map((id) => ordersApi.updateOrderItemStatus(id, 'served')))
      .then(() => {
        if (targetOrder) {
          const dbTabId = targetOrder.tabId || targetOrder.id;
          const staffId = useAuthStore.getState().currentUser?.id;
          return tablesApi.completeOffPremiseTab({ tabId: dbTabId, staffId }).then(() => {
            realtimeGateway.broadcastPosSync('online_served');
          });
        }
      })
      .catch((err) => {
        console.warn('[itemStatus.slice] Failed to persist markOnlineServed:', err);
        toast.error('Failed to sync delivery completion with database.');
      });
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
