import { describe, it, expect } from 'vitest';
import { extractItemsForSelectedTabs } from '../presentation/bill-settlement/components/settlementItemExtractors';
import { updateTablesForSettledTabs } from '../application/settlementStateUpdaters';
import { mapRawPaymentToCheck } from '@/features/check-history/data/checkMapper';
import {
  buildReceiptBytes,
  buildBillStatementBytes,
} from '@/features/printer/services/escposBuilder';
import type { TableItem } from '@/types/floor';

const makeTables = (): TableItem[] => [
  {
    id: 'tbl-1',
    code: '1',
    area: 'cafe',
    seats: 4,
    status: 'served',
    guests: 3,
    hasOpenCheck: true,
    totalAmount: 900,
    activeTabs: [1, 2, 3],
    elapsedTime: '20m',
    tabs: [
      {
        id: 'tab-1a',
        tabIndex: 1,
        guestName: 'Alice',
        status: 'open',
        totalAmount: 300,
        items: [
          {
            id: 'it-1',
            productId: 'p-1',
            productName: 'Latte',
            unitPrice: 150,
            quantity: 2,
            stationTarget: 'bar',
            status: 'served',
          },
        ],
      },
      {
        id: 'tab-1b',
        tabIndex: 2,
        guestName: 'Bob',
        status: 'open',
        totalAmount: 250,
        items: [
          {
            id: 'it-2',
            productId: 'p-2',
            productName: 'Pasta',
            unitPrice: 250,
            quantity: 1,
            stationTarget: 'kitchen',
            status: 'served',
          },
        ],
      },
      {
        id: 'tab-1c',
        tabIndex: 3,
        guestName: 'Charlie',
        status: 'open',
        totalAmount: 350,
        items: [
          {
            id: 'it-3',
            productId: 'p-3',
            productName: 'Old Fashioned',
            unitPrice: 350,
            quantity: 1,
            stationTarget: 'bar',
            status: 'served',
          },
        ],
      },
    ],
  },
  {
    id: 'tbl-2',
    code: '2',
    area: 'bar',
    seats: 2,
    status: 'served',
    guests: 1,
    hasOpenCheck: true,
    totalAmount: 500,
    activeTabs: [1],
    elapsedTime: '10m',
    tabs: [
      {
        id: 'tab-2a',
        tabIndex: 1,
        guestName: 'Diana',
        status: 'open',
        totalAmount: 500,
        items: [
          {
            id: 'it-4',
            productId: 'p-4',
            productName: 'Negroni',
            unitPrice: 500,
            quantity: 1,
            stationTarget: 'bar',
            status: 'served',
          },
        ],
      },
    ],
  },
];

describe('Multi-Tab & Cross-Table Settlement', () => {
  it('extracts items only for the selected subset of tabs across multiple tables', () => {
    const tables = makeTables();
    const items = extractItemsForSelectedTabs(tables, [
      { tableId: 'tbl-1', tabIndex: 1 },
      { tableId: 'tbl-2', tabIndex: 1 },
    ]);

    expect(items).toHaveLength(2);
    expect(items.map((i) => i.productName)).toEqual(['Latte', 'Negroni']);
  });

  it('releases only emptied tables and keeps unselected tabs open on partially settled tables', () => {
    const tables = makeTables();
    const updated = updateTablesForSettledTabs(tables, [
      { tableId: 'tbl-1', tabIndex: 1 },
      { tableId: 'tbl-1', tabIndex: 2 },
      { tableId: 'tbl-2', tabIndex: 1 },
    ]);

    const t1 = updated.find((t) => t.id === 'tbl-1')!;
    const t2 = updated.find((t) => t.id === 'tbl-2')!;

    expect(t1.status).not.toBe('empty');
    expect(t1.tabs?.map((tb) => tb.tabIndex)).toEqual([3]);
    expect(t1.activeTabs).toEqual([3]);
    expect(t1.totalAmount).toBe(350);

    expect(t2.status).toBe('empty');
    expect(t2.tabs).toEqual([]);
    expect(t2.activeTabs).toEqual([]);
    expect(t2.hasOpenCheck).toBe(false);
  });
});

describe('VAT Fallback & Thermal Printing', () => {
  it('computes fallback vatableSales and vatAmount in checkMapper for legacy 0-VAT non-COMP checks', () => {
    const check = mapRawPaymentToCheck(
      {
        id: 'pay-1',
        tab_id: 'tab-1',
        amount: 1120,
        discount_amount: 0,
        corkage_amount: 0,
        service_charge: 0,
        vatable_sales: 0,
        vat_amount: 0,
        vat_exempt_sales: 0,
        payment_method: 'CASH',
        created_at: '2026-12-04T12:00:00Z',
        tabs: { customer_name: 'Alice', order_channel: 'CAFE_AREA' },
      },
      new Map()
    );

    expect(check.vatableSales).toBe(1000);
    expect(check.vatAmount).toBe(120);
  });

  it('prints non-zero 12% VAT breakdown on receipts and bill statements even if legacy payload omits VAT', () => {
    const receiptText = new TextDecoder().decode(
      buildReceiptBytes({
        receiptNumber: 'MD-000100',
        subtotal: 1120,
        total: 1120,
        items: [{ name: 'Pasta', quantity: 2, price: 560 }],
        paymentMethod: 'CASH',
      })
    );
    expect(receiptText).toContain('(V) VATable Sale:');
    expect(receiptText).toContain('1,000.00');
    expect(receiptText).toContain('12% VAT Amount:');
    expect(receiptText).toContain('120.00');

    const billText = new TextDecoder().decode(
      buildBillStatementBytes({
        billNumber: 'BILL-000100',
        subtotal: 1120,
        total: 1120,
        items: [{ name: 'Pasta', quantity: 2, price: 560 }],
      })
    );
    expect(billText).toContain('(V) VATable Sale:');
    expect(billText).toContain('1,000.00');
    expect(billText).toContain('12% VAT Amount:');
    expect(billText).toContain('120.00');
  });
});
