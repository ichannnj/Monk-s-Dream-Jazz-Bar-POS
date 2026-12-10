import { useMemo, useState, useEffect } from 'react';
import { useOrderStore } from '../../../../orders/application/useOrderStore';
import { useAuthStore } from '@/features/auth/application/useAuthStore';
import { toast } from '../../../../shared/toast/useToastStore';
import { BarTicket, StockInventoryItem } from '../../barista/types';
import {
  mapDineInTableTickets,
  mapTakeoutTickets,
  mapOnlineDeliveryTickets,
} from './kdsTicketMapper';

interface UseKdsTicketsProps {
  stationTarget: 'bar' | 'kitchen';
  inventory: StockInventoryItem[];
}

/**
 * Strict FIFO comparison helper:
 * The ticket placed earliest (oldest `createdAt` timestamp) appears first (top of queue).
 * Subsequent/newer orders are placed beneath it.
 * Falls back to minutesElapsed descending if timestamps are unavailable.
 */
function compareTicketsFifo(a: BarTicket, b: BarTicket): number {
  const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
  const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0;

  if (timeA > 0 && timeB > 0 && timeA !== timeB) {
    return timeA - timeB; // Oldest timestamp first (ascending order)
  }

  // Fallback to elapsed minutes (higher elapsed = older = top)
  const elapsedDiff = (b.minutesElapsed || 0) - (a.minutesElapsed || 0);
  if (elapsedDiff !== 0) {
    return elapsedDiff;
  }

  // Deterministic secondary tie-breaker
  return a.id.localeCompare(b.id);
}

export function useKdsTickets({ stationTarget, inventory }: UseKdsTicketsProps) {
  const {
    tables,
    takeoutOrders,
    onlineOrders,
    updateOrderItemStatus,
    updateOrderItemsStatus,
    syncingTicketKeys,
    updateTakeoutStatus,
    updateOnlineStatus,
    markRoundServed,
    markTakeoutServed,
    markOnlineServed,
    voidOrderItem,
    voidOrderItems,
  } = useOrderStore();
  const currentUser = useAuthStore((s) => s.currentUser);

  const [dismissedTicketIds, setDismissedTicketIds] = useState<Set<string>>(new Set());

  const allTickets: BarTicket[] = useMemo(() => {
    const dineInTickets = mapDineInTableTickets(
      tables,
      stationTarget,
      inventory,
      dismissedTicketIds
    );
    const takeoutTicketList = mapTakeoutTickets(takeoutOrders, stationTarget, dismissedTicketIds);
    const onlineTicketList = mapOnlineDeliveryTickets(
      onlineOrders,
      stationTarget,
      dismissedTicketIds
    );

    const combined = [...dineInTickets, ...takeoutTicketList, ...onlineTicketList];
    return combined.sort(compareTicketsFifo);
  }, [tables, takeoutOrders, onlineOrders, inventory, stationTarget, dismissedTicketIds]);

  const cancelledTickets = useMemo(
    () => allTickets.filter((t) => t.stage === 'cancelled'),
    [allTickets]
  );

  // Auto-dismiss cancelled tickets after 30 seconds
  useEffect(() => {
    if (cancelledTickets.length === 0) return;
    const timers = cancelledTickets.map((t) => {
      return setTimeout(() => {
        setDismissedTicketIds((prev) => new Set([...prev, t.id]));
      }, 30000);
    });
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [cancelledTickets]);

  const newTickets = useMemo(
    () => [...cancelledTickets, ...allTickets.filter((t) => t.stage === 'new')],
    [allTickets, cancelledTickets]
  );
  const preparingTickets = useMemo(
    () => allTickets.filter((t) => t.stage === 'preparing'),
    [allTickets]
  );
  const readyTickets = useMemo(() => allTickets.filter((t) => t.stage === 'ready'), [allTickets]);
  const activeTicketsCount = newTickets.length + preparingTickets.length;

  const handleStartTicket = (ticket: BarTicket) => {
    if ((syncingTicketKeys[ticket.id] || 0) > 0) return;
    try {
      const itemIds = ticket.items.filter((i) => i.status === 'pending').map((i) => i.id);
      if (itemIds.length > 0) {
        updateOrderItemsStatus(itemIds, 'preparing', ticket.id);
      }
      toast.success(`Preparing ${ticket.orderNumber} (${ticket.tableOrSource})`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update ticket status.', {
        title: 'KDS Action Error',
      });
    }
  };

  const handleReadyTicket = (ticket: BarTicket) => {
    if ((syncingTicketKeys[ticket.id] || 0) > 0) return;
    try {
      const itemIds = ticket.items
        .filter((i) => i.status === 'preparing' || i.status === 'pending')
        .map((i) => i.id);
      if (itemIds.length > 0) {
        updateOrderItemsStatus(itemIds, 'ready', ticket.id);
      }

      if (ticket.takeoutId) {
        const order = takeoutOrders.find((o) => o.id === ticket.takeoutId);
        const otherIncomplete = (order?.items || []).some(
          (i) =>
            i.stationTarget !== stationTarget &&
            i.status !== 'ready' &&
            i.status !== 'served' &&
            i.status !== 'cancelled'
        );
        if (!otherIncomplete) {
          updateTakeoutStatus(ticket.takeoutId, 'ready');
        }
      } else if (ticket.onlineId) {
        const order = onlineOrders.find((o) => o.id === ticket.onlineId);
        const otherIncomplete = (order?.items || []).some(
          (i) =>
            i.stationTarget !== stationTarget &&
            i.status !== 'ready' &&
            i.status !== 'served' &&
            i.status !== 'cancelled'
        );
        if (!otherIncomplete) {
          updateOnlineStatus(ticket.onlineId, 'ready');
        }
      }

      toast.success(`Order Ready: ${ticket.orderNumber} (Inventory updated)`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to mark ticket ready.', {
        title: 'KDS Action Error',
      });
    }
  };

  const handleDismissReadyTicket = (ticket: BarTicket) => {
    if ((syncingTicketKeys[ticket.id] || 0) > 0) return;
    try {
      if (ticket.tableId && ticket.tabIndex !== undefined) {
        markRoundServed(
          ticket.tableId,
          ticket.tabIndex,
          ticket.roundNumber || 1,
          stationTarget,
          true,
          ticket.id
        );
      } else if (ticket.takeoutId || ticket.id.startsWith('takeout-')) {
        const orderId = ticket.takeoutId || ticket.id.replace('takeout-', '');
        const order = takeoutOrders.find((o) => o.id === orderId);
        const otherUnserved = (order?.items || []).some(
          (i) =>
            i.stationTarget !== stationTarget && i.status !== 'served' && i.status !== 'cancelled'
        );
        if (otherUnserved) {
          const itemIds = ticket.items.filter((i) => i.status !== 'cancelled').map((i) => i.id);
          if (itemIds.length > 0) updateOrderItemsStatus(itemIds, 'served', ticket.id);
        } else {
          markTakeoutServed(orderId, ticket.id);
        }
      } else if (ticket.onlineId || ticket.id.startsWith('online-')) {
        const orderId = ticket.onlineId || ticket.id.replace('online-', '');
        const order = onlineOrders.find((o) => o.id === orderId);
        const otherUnserved = (order?.items || []).some(
          (i) =>
            i.stationTarget !== stationTarget && i.status !== 'served' && i.status !== 'cancelled'
        );
        if (otherUnserved) {
          const itemIds = ticket.items.filter((i) => i.status !== 'cancelled').map((i) => i.id);
          if (itemIds.length > 0) updateOrderItemsStatus(itemIds, 'served', ticket.id);
        } else {
          markOnlineServed(orderId, ticket.id);
        }
      } else {
        const itemIds = ticket.items.filter((i) => i.status !== 'cancelled').map((i) => i.id);
        if (itemIds.length > 0) updateOrderItemsStatus(itemIds, 'served', ticket.id);
      }
      toast.success(`Picked up: ${ticket.orderNumber}`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to dismiss ticket.', {
        title: 'KDS Action Error',
      });
    }
  };

  const handleRecallTicket = (ticket: BarTicket) => {
    if ((syncingTicketKeys[ticket.id] || 0) > 0) return;
    try {
      const itemIds = ticket.items
        .filter((i) => i.status !== 'cancelled' && i.status !== 'served')
        .map((i) => i.id);
      if (itemIds.length > 0) {
        updateOrderItemsStatus(itemIds, 'preparing', ticket.id);
      }
      if (ticket.takeoutId) {
        updateTakeoutStatus(ticket.takeoutId, 'preparing');
      } else if (ticket.onlineId) {
        updateOnlineStatus(ticket.onlineId, 'preparing');
      }
      toast.info(`Recalled ${ticket.orderNumber} to Preparing`);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to recall ticket.', {
        title: 'KDS Action Error',
      });
    }
  };

  const handleToggleItem = (_ticketId: string, itemId: string) => {
    try {
      const item = allTickets.flatMap((t) => t.items).find((i) => i.id === itemId);
      if (!item || item.status === 'cancelled') return;
      if (item.status === 'served') {
        toast.info(`${item.productName} is already delivered to the guest.`);
        return;
      }
      const nextStatus = item.status === 'ready' ? 'preparing' : 'ready';
      updateOrderItemStatus(itemId, nextStatus);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to toggle item status.', {
        title: 'KDS Item Error',
      });
    }
  };

  const handleDismissTicket = (ticket: BarTicket) => {
    setDismissedTicketIds((prev) => new Set([...prev, ticket.id]));
  };

  const handleVoidItem = async (
    itemId: string,
    reason: string,
    tableId?: string,
    tabIndex?: number,
    overrideToken?: string
  ) => {
    const staffId = currentUser?.id || '';
    const success = await voidOrderItem(itemId, staffId, reason, tableId, tabIndex, overrideToken);
    if (!success) {
      toast.error('Failed to void item in database. Please verify authorization and retry.');
    }
    return success;
  };

  const handleVoidTicket = async (ticket: BarTicket, reason: string, overrideToken?: string) => {
    const staffId = currentUser?.id || '';
    const activeIds = ticket.items.filter((i) => i.status !== 'cancelled').map((i) => i.id);
    const success = await voidOrderItems(
      activeIds,
      staffId,
      reason,
      ticket.tableId,
      ticket.tabIndex,
      overrideToken
    );
    if (!success) {
      toast.error('Failed to cancel order in database. Please verify authorization and retry.');
      return false;
    }
    toast.success(`Cancelled order ${ticket.orderNumber}`);
    return true;
  };

  return {
    allTickets,
    newTickets,
    preparingTickets,
    readyTickets,
    cancelledTickets,
    activeTicketsCount,
    handleStartTicket,
    handleReadyTicket,
    handleDismissReadyTicket,
    handleDismissTicket,
    handleRecallTicket,
    handleToggleItem,
    handleVoidItem,
    handleVoidTicket,
  };
}
