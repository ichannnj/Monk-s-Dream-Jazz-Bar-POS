import { describe, it, expect, vi, beforeEach } from 'vitest';
import { createItemStatusSlice } from '../itemStatus.slice';

const { cancelOrderItemMock, cancelOrderItemsBatchMock, broadcastPosSyncMock } = vi.hoisted(() => ({
  cancelOrderItemMock: vi.fn(),
  cancelOrderItemsBatchMock: vi.fn(),
  broadcastPosSyncMock: vi.fn(),
}));

vi.mock('../../data/orders.api', () => ({
  ordersApi: {
    cancelOrderItem: cancelOrderItemMock,
    cancelOrderItemsBatch: cancelOrderItemsBatchMock,
    updateOrderItemStatus: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@/features/shared/infrastructure/realtime', () => ({
  realtimeGateway: {
    broadcastPosSync: broadcastPosSyncMock,
  },
}));

describe('itemStatus.slice void rollback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  function createHarness() {
    let state: any = {
      tables: [
        {
          id: 't1',
          tableNumber: 'Cafe 1',
          status: 'occupied',
          totalAmount: 200,
          activeTabs: ['Guest'],
          tabs: [
            {
              tabIndex: 0,
              customerName: 'Guest',
              totalAmount: 200,
              items: [
                {
                  id: 'item-1',
                  productId: 'prod-1',
                  productName: 'Negroni',
                  quantity: 1,
                  unitPrice: 200,
                  status: 'preparing',
                },
              ],
            },
          ],
        },
      ],
      takeoutOrders: [],
      onlineOrders: [],
      alerts: [],
    };

    const set = (updater: any) => {
      const patch = typeof updater === 'function' ? updater(state) : updater;
      state = { ...state, ...patch };
    };
    const get = () => state;
    const slice = createItemStatusSlice(set as any, get as any, {} as any);
    state = { ...state, ...slice };
    return { getState: () => state };
  }

  it('rolls back optimistic void when cancelOrderItem fails on server', async () => {
    cancelOrderItemMock.mockRejectedValueOnce(
      new Error('Manager Override Approval Token required')
    );
    const { getState } = createHarness();

    const ok = await getState().voidOrderItem('item-1', 'waiter-1', 'Spilled', 't1', 0);

    expect(ok).toBe(false);
    expect(getState().tables[0].tabs[0].items[0].status).toBe('preparing');
    expect(getState().alerts).toHaveLength(0);
    expect(broadcastPosSyncMock).not.toHaveBeenCalled();
  });

  it('voids batch atomically and persists cancelled state on success', async () => {
    cancelOrderItemsBatchMock.mockResolvedValueOnce({ success: true, cancelled_items_count: 2 });
    const { getState } = createHarness();

    const ok = await getState().voidOrderItems(
      ['item-1', 'item-2'],
      'waiter-1',
      'Ticket cancelled',
      't1',
      0,
      'override-tok'
    );

    expect(ok).toBe(true);
    expect(cancelOrderItemsBatchMock).toHaveBeenCalledWith(
      ['item-1', 'item-2'],
      'waiter-1',
      'Ticket cancelled',
      'override-tok'
    );
    expect(getState().tables[0].tabs[0].items[0].status).toBe('cancelled');
    expect(broadcastPosSyncMock).toHaveBeenCalledWith('item_voided');
  });
});
