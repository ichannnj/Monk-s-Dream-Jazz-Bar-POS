import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockUpdateBatch = vi.hoisted(() => vi.fn());
const mockBroadcastPosSync = vi.hoisted(() => vi.fn());
const mockToastError = vi.hoisted(() => vi.fn());

vi.mock('../../data/orders.api', () => ({
  ordersApi: {
    updateOrderItemsStatusBatch: mockUpdateBatch,
    updateOrderItemStatus: vi.fn(),
  },
}));

vi.mock('../../../shared/infrastructure/realtime', () => ({
  realtimeGateway: {
    broadcastPosSync: mockBroadcastPosSync,
  },
}));

vi.mock('../../../shared/toast/useToastStore', () => ({
  toast: {
    error: mockToastError,
    success: vi.fn(),
    info: vi.fn(),
  },
}));

import { useOrderStore } from '../useOrderStore';
import {
  applyPendingStatusOverlayToItem,
  clearPendingItemStatuses,
  getPendingItemStatus,
  registerPendingItemStatuses,
  resetItemStatusTrackerForTests,
} from '../itemStatusTracker';
import { clearDurableQueue, loadDurableQueue } from '../../data/durableQueue';

describe('BOH/FOH itemStatusSyncProtection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetItemStatusTrackerForTests();
    clearDurableQueue();
    useOrderStore.setState({
      tables: [
        {
          id: 'tbl-1',
          code: 'Table 1',
          area: 'cafe',
          seats: 4,
          guests: 2,
          status: 'occupied',
          elapsedTime: '01:00',
          hasOpenCheck: true,
          activeTabs: [1],
          maxTabs: 99,
          isMyTable: false,
          tabs: [
            {
              id: 'tab-1',
              tabIndex: 1,
              guestName: 'Guest 1',
              status: 'open',
              hasCorkageFee: false,
              corkageAmount: 0,
              totalAmount: 200,
              items: [
                {
                  id: '11111111-1111-1111-1111-111111111111',
                  productId: 'prod-1',
                  productName: 'Espresso',
                  unitPrice: 100,
                  quantity: 1,
                  stationTarget: 'bar',
                  status: 'pending',
                  roundNumber: 1,
                },
                {
                  id: '22222222-2222-2222-2222-222222222222',
                  productId: 'prod-2',
                  productName: 'Cortado',
                  unitPrice: 100,
                  quantity: 1,
                  stationTarget: 'bar',
                  status: 'pending',
                  roundNumber: 1,
                },
              ],
            },
          ],
        },
      ],
      takeoutOrders: [],
      onlineOrders: [],
      syncingTicketKeys: {},
      syncingItemIds: {},
      offlineQueue: [],
    });
  });

  it('locks ticket during in-flight batch update and clears after resolution', async () => {
    let resolveBatch!: () => void;
    mockUpdateBatch.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveBatch = resolve;
        })
    );

    const promise = useOrderStore
      .getState()
      .updateOrderItemsStatus(
        ['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'],
        'preparing',
        'ticket-1'
      );

    expect(useOrderStore.getState().syncingTicketKeys['ticket-1']).toBe(1);
    expect(useOrderStore.getState().tables[0].tabs?.[0].items[0].status).toBe('preparing');
    expect(mockBroadcastPosSync).not.toHaveBeenCalled();

    resolveBatch();
    await promise;

    expect(useOrderStore.getState().syncingTicketKeys['ticket-1']).toBeUndefined();
    expect(mockBroadcastPosSync).toHaveBeenCalledWith('item_status_updated');
  });

  it('overlays pending status onto stale hydrated items and respects monotonic tokens', () => {
    const itemId = '11111111-1111-1111-1111-111111111111';
    const token1 = registerPendingItemStatuses([itemId], 'preparing', '2026-12-10T00:00:00.000Z');
    const token2 = registerPendingItemStatuses([itemId], 'ready', '2026-12-10T00:00:01.000Z');

    // Stale token1 clear must not wipe newer token2
    clearPendingItemStatuses([itemId], token1);
    const overlaid = applyPendingStatusOverlayToItem({
      id: itemId,
      productId: 'prod-1',
      productName: 'Espresso',
      unitPrice: 100,
      quantity: 1,
      stationTarget: 'bar',
      status: 'pending',
    });
    expect(overlaid.status).toBe('ready');

    clearPendingItemStatuses([itemId], token2);
    expect(getPendingItemStatus(itemId)).toBeUndefined();
  });

  it('queues network failures into durableQueue without bouncing optimistic state back', async () => {
    mockUpdateBatch.mockRejectedValueOnce(new Error('Failed to fetch'));

    const itemId = '11111111-1111-1111-1111-111111111111';
    await useOrderStore.getState().updateOrderItemsStatus([itemId], 'ready', 'ticket-1');

    // Optimistic state stays 'ready'
    expect(useOrderStore.getState().tables[0].tabs?.[0].items[0].status).toBe('ready');
    // Ticket UI lock is released, while durableQueue keeps hydration protection active
    expect(useOrderStore.getState().syncingTicketKeys['ticket-1']).toBeUndefined();
    expect(loadDurableQueue().some((m) => m.type === 'update_status')).toBe(true);
    expect(getPendingItemStatus(itemId)?.status).toBe('ready');
  });

  it('rolls back optimistic state on hard DB rejection', async () => {
    mockUpdateBatch.mockRejectedValueOnce(new Error('new row violates row-level security policy'));

    const itemId = '11111111-1111-1111-1111-111111111111';
    await useOrderStore.getState().updateOrderItemsStatus([itemId], 'ready', 'ticket-1');

    expect(useOrderStore.getState().tables[0].tabs?.[0].items[0].status).toBe('pending');
    expect(useOrderStore.getState().syncingTicketKeys['ticket-1']).toBeUndefined();
    expect(mockToastError).toHaveBeenCalled();
  });
});
