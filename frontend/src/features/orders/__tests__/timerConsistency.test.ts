import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  calibrateClockFromServerIso,
  getServerNowMs,
  setServerClockOffsetMs,
} from '../../shared/utils/elapsedTime';
import { deriveTableStateTimestamp } from '../application/order.helpers';
import { mapDineInTableTickets } from '../../kds/presentation/common/hooks/kdsTicketMapper';
import type { TableItem } from '../../../types/floor';

describe('Timer consistency & server clock calibration', () => {
  beforeEach(() => {
    setServerClockOffsetMs(0);
  });

  afterEach(() => {
    setServerClockOffsetMs(0);
  });

  it('calibrates getServerNowMs when device clock is 8 minutes ahead of PostgreSQL', () => {
    const clientNow = Date.now();
    const serverIso = new Date(clientNow - 8 * 60 * 1000).toISOString();
    calibrateClockFromServerIso(serverIso, clientNow - 50, clientNow + 50);

    const adjusted = getServerNowMs();
    expect(Math.abs(adjusted - (clientNow - 8 * 60 * 1000))).toBeLessThan(200);
  });

  it('deriveTableStateTimestamp falls back to stateChangedAt when legacy servedAt is future-skewed', () => {
    const nowMs = Date.now();
    const realServedIso = new Date(nowMs - 45 * 1000).toISOString();
    const futureSkewedDeliveredAt = new Date(nowMs + 8 * 60 * 1000).toISOString();

    const ts = deriveTableStateTimestamp(
      'served',
      [
        {
          id: 'tab-1',
          tabIndex: 1,
          guestName: 'Guest 1',
          status: 'open',
          hasCorkageFee: false,
          corkageAmount: 0,
          totalAmount: 200,
          openedAtIso: new Date(nowMs - 10 * 60 * 1000).toISOString(),
          items: [
            {
              id: 'item-1',
              productId: 'p1',
              productName: 'Espresso',
              unitPrice: 200,
              quantity: 1,
              stationTarget: 'bar',
              status: 'served',
              roundNumber: 1,
              createdAt: new Date(nowMs - 5 * 60 * 1000).toISOString(),
              servedAt: futureSkewedDeliveredAt,
              stateChangedAt: realServedIso,
            },
          ],
        },
      ],
      undefined,
      nowMs
    );

    expect(ts).toBe(realServedIso);
  });

  it('mapDineInTickets starts a newly punched Round 2 at ~00:01 even if table is 8 minutes old', () => {
    const nowMs = Date.now();
    const eightMinAgoIso = new Date(nowMs - 8 * 60 * 1000).toISOString();
    const twoSecAgoIso = new Date(nowMs - 2000).toISOString();

    const tables: TableItem[] = [
      {
        id: 'tbl-1',
        code: 'T1',
        area: 'cafe',
        seats: 4,
        guests: 2,
        status: 'preparing',
        elapsedTime: '08:00',
        occupiedSinceIso: eightMinAgoIso,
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
            totalAmount: 400,
            openedAtIso: eightMinAgoIso,
            items: [
              {
                id: 'item-r2',
                productId: 'p2',
                productName: 'Latte',
                unitPrice: 200,
                quantity: 1,
                stationTarget: 'bar',
                status: 'pending',
                roundNumber: 2,
                createdAt: twoSecAgoIso,
              },
            ],
          },
        ],
      },
    ];

    const tickets = mapDineInTableTickets(tables, 'bar', []);
    expect(tickets).toHaveLength(1);
    expect(tickets[0].minutesElapsed).toBe(1);
    expect(tickets[0].elapsedTime.startsWith('00:')).toBe(true);
  });
});
