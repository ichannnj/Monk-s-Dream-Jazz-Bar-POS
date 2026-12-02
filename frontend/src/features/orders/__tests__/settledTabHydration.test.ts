import { describe, it, expect } from 'vitest';
import { mapHydratedTables } from '../application/hydrationMappers';
import { trackTabWrite } from '../application/tabWriteTracker';
import type { TableItem } from '../../../types/floor';

const makeDbTable = (id = 'tbl-1', tableNumber = 'C1', tabs: any[] = []) => ({
  id,
  table_number: tableNumber,
  zone: 'CAFE_AREA',
  capacity: 4,
  is_occupied: tabs.length > 0,
  tabs,
});

const makeLocalTable = (tabs: TableItem['tabs'] = []): TableItem => ({
  id: 'tbl-1',
  code: 'C1',
  area: 'cafe',
  seats: 4,
  guests: tabs?.length ? tabs.length : 0,
  status: tabs?.length ? 'preparing' : 'empty',
  elapsedTime: '05:00',
  hasOpenCheck: Boolean(tabs?.length),
  activeTabs: (tabs || []).map((t) => t.tabIndex),
  maxTabs: 99,
  isMyTable: false,
  tabs,
  totalAmount: (tabs || []).reduce((acc, t) => acc + t.totalAmount, 0),
});

describe('mapHydratedTables — Settled Tab Cross-Device Reconciliation', () => {
  it('removes a tab settled on another device even when it still has items in local state', () => {
    const settledTabId = '11111111-1111-4111-8111-111111111111';
    const currentTables = [
      makeLocalTable([
        {
          id: settledTabId,
          tabIndex: 1,
          guestName: 'Miles',
          status: 'open',
          totalAmount: 320,
          items: [
            {
              id: 'item-1',
              productId: 'prod-1',
              productName: 'Cortado',
              unitPrice: 160,
              quantity: 2,
              stationTarget: 'bar',
              status: 'served',
              roundNumber: 1,
            },
          ],
        },
      ]),
    ];

    const dbTables = [makeDbTable('tbl-1', 'C1', [])];
    const result = mapHydratedTables(dbTables, currentTables, new Set(), Date.now(), new Set());

    expect(result).toHaveLength(1);
    expect(result[0]!.tabs).toEqual([]);
    expect(result[0]!.hasOpenCheck).toBe(false);
    expect(result[0]!.status).toBe('empty');
  });

  it('preserves a local tab that has an active in-flight write on this device', async () => {
    const inFlightTabId = '22222222-2222-4222-8222-222222222222';
    let resolveWrite!: () => void;
    const pendingPromise = new Promise<void>((resolve) => {
      resolveWrite = resolve;
    });
    trackTabWrite([inFlightTabId, 'tbl-1'], pendingPromise);

    const currentTables = [
      makeLocalTable([
        {
          id: inFlightTabId,
          tabIndex: 1,
          guestName: 'Coltrane',
          status: 'open',
          totalAmount: 180,
          items: [
            {
              id: 'item-2',
              productId: 'prod-2',
              productName: 'Espresso',
              unitPrice: 180,
              quantity: 1,
              stationTarget: 'bar',
              status: 'pending',
              roundNumber: 1,
            },
          ],
        },
      ]),
    ];

    const dbTables = [makeDbTable('tbl-1', 'C1', [])];
    const result = mapHydratedTables(dbTables, currentTables, new Set(), Date.now(), new Set());

    expect(result[0]!.tabs).toHaveLength(1);
    expect(result[0]!.tabs![0]!.id).toBe(inFlightTabId);
    expect(result[0]!.hasOpenCheck).toBe(true);

    resolveWrite();
    await pendingPromise;
  });

  it('preserves a local tab that has a queued offline mutation in durableQueue', () => {
    const offlineTabId = '33333333-3333-4333-8333-333333333333';
    const currentTables = [
      makeLocalTable([
        {
          id: offlineTabId,
          tabIndex: 1,
          guestName: 'Monk',
          status: 'open',
          totalAmount: 250,
          items: [
            {
              id: 'item-3',
              productId: 'prod-3',
              productName: 'Negroni',
              unitPrice: 250,
              quantity: 1,
              stationTarget: 'bar',
              status: 'pending',
              roundNumber: 1,
            },
          ],
        },
      ]),
    ];

    const dbTables = [makeDbTable('tbl-1', 'C1', [])];
    const result = mapHydratedTables(
      dbTables,
      currentTables,
      new Set(),
      Date.now(),
      new Set([offlineTabId])
    );

    expect(result[0]!.tabs).toHaveLength(1);
    expect(result[0]!.tabs![0]!.id).toBe(offlineTabId);
    expect(result[0]!.hasOpenCheck).toBe(true);
  });

  it('removes a settled tab on a table even while another tab on the same table has an in-flight write', async () => {
    const settledTabId = '44444444-4444-4444-8444-444444444444';
    const activeTabId = '55555555-5555-4555-8555-555555555555';

    let resolveWrite!: () => void;
    const pendingPromise = new Promise<void>((resolve) => {
      resolveWrite = resolve;
    });
    trackTabWrite([activeTabId, 'tbl-1'], pendingPromise);

    const currentTables = [
      makeLocalTable([
        {
          id: settledTabId,
          tabIndex: 1,
          guestName: 'Settled Guest',
          status: 'open',
          totalAmount: 200,
          items: [
            {
              id: 'item-4',
              productId: 'prod-4',
              productName: 'Latte',
              unitPrice: 200,
              quantity: 1,
              stationTarget: 'bar',
              status: 'served',
              roundNumber: 1,
            },
          ],
        },
        {
          id: activeTabId,
          tabIndex: 2,
          guestName: 'Active Guest',
          status: 'open',
          totalAmount: 300,
          items: [
            {
              id: 'item-5',
              productId: 'prod-5',
              productName: 'Old Fashioned',
              unitPrice: 300,
              quantity: 1,
              stationTarget: 'bar',
              status: 'pending',
              roundNumber: 1,
            },
          ],
        },
      ]),
    ];

    const dbTables = [makeDbTable('tbl-1', 'C1', [])];
    const result = mapHydratedTables(dbTables, currentTables, new Set(), Date.now(), new Set());

    expect(result[0]!.tabs).toHaveLength(1);
    expect(result[0]!.tabs![0]!.id).toBe(activeTabId);

    resolveWrite();
    await pendingPromise;
  });
});
