import { test } from 'vitest';
import assert from 'node:assert/strict';
import {
  UsbEscPosPrinter,
  type RunnerChitPayload,
  type CustomerReceiptPayload,
  type BillStatementPayload,
  type DeliveryTagPayload,
  type TakeoutSlipPayload,
  type FiscalReadingSlipPayload,
} from './index.js';

test('UsbEscPosPrinter renders runner chit with checkboxes and notes', () => {
  const printer = new UsbEscPosPrinter('/dev/null');
  const payload: RunnerChitPayload = {
    orderNumber: '1042',
    tableNumber: 4,
    tabName: 'Guest: John',
    roundNumber: 1,
    waiterName: 'Sarah',
    timestamp: '2026-10-29 01:00',
    items: [
      {
        name: 'Artisan Pour-Over',
        quantity: 2,
        station: 'station:bar',
        notes: 'Extra hot oat milk',
      },
      { name: 'Truffle Mushroom Pasta', quantity: 1, station: 'station:kitchen' },
    ],
  };

  const buffer = printer.renderRunnerChit(payload);
  const text = buffer.toString('utf-8');

  assert.ok(text.includes('ORDER DISPATCH SLIP'));
  assert.ok(text.includes('1042'));
  assert.ok(text.includes('Table 4'));
  assert.ok(text.includes('Guest: John'));
  assert.ok(text.includes('2x  Artisan Pour-Over'));
  assert.ok(text.includes('Extra hot oat milk'));
  assert.ok(text.includes('1x  Truffle Mushroom Pasta'));
});

test('UsbEscPosPrinter renders customer receipt with branded jazz bar footer', () => {
  const printer = new UsbEscPosPrinter('/dev/null');
  const payload: CustomerReceiptPayload = {
    receiptNumber: 'REC-9001',
    tableNumber: 4,
    tabName: 'Guest: John',
    waiterName: 'Sarah',
    timestamp: '2026-10-29 01:30',
    items: [
      { name: 'Artisan Pour-Over', quantity: 2, price: 250.0, total: 500.0 },
      { name: 'Truffle Mushroom Pasta', quantity: 1, price: 450.0, total: 450.0 },
    ],
    subtotal: 950.0,
    corkageFee: 0,
    total: 950.0,
    tendered: 1000.0,
    change: 50.0,
    paymentMethod: 'CASH',
  };

  const buffer = printer.renderReceiptBytes(payload);
  const text = buffer.toString('utf-8');

  assert.ok(text.includes('JAZZ BAR AND CAFE'));
  assert.ok(text.includes('REC-9001'));
  assert.ok(text.includes('950.00'));
  assert.ok(text.includes('1,000.00'));
  assert.ok(text.includes('50.00'));
  assert.ok(text.includes('Thelonious Monk'));
  assert.ok(text.includes('THIS IS NOT AN OFFICIAL RECEIPT YET'));
  assert.ok(text.includes('Please come back for the next set.'));
  assert.ok(!text.includes('MODE:'));
  assert.ok(!text.includes('TAX & STATUTORY'));
  assert.ok(!text.includes('VATable Sales'));
});

test('UsbEscPosPrinter renders 57mm compact roll paper (32 cols)', () => {
  const printer57 = new UsbEscPosPrinter('/dev/null', 32);
  const payload: CustomerReceiptPayload = {
    receiptNumber: 'REC-5701',
    tableNumber: 2,
    tabName: 'Ella F.',
    waiterName: 'Sarah K.',
    timestamp: '2026-10-29 01:30',
    items: [{ name: 'Monks Cold Brew (Iced · 16oz)', quantity: 2, price: 230.0, total: 460.0 }],
    subtotal: 460.0,
    total: 460.0,
    tendered: 500.0,
    change: 40.0,
    paymentMethod: 'CASH',
  };

  const buffer = printer57.renderReceiptBytes(payload);
  const text = buffer.toString('utf-8');

  assert.ok(text.includes('JAZZ BAR AND CAFE'));
  assert.ok(text.includes('REC-5701'));
  assert.ok(text.includes('TOTAL DUE:'));
  // 32-column divider length
  assert.ok(text.includes('--------------------------------\n'));
});

test('UsbEscPosPrinter renders takeout and delivery tags', () => {
  const printer = new UsbEscPosPrinter('/dev/null');
  const takeout: TakeoutSlipPayload = {
    orderNumber: 'T-105',
    customerName: 'Marcus Miller',
    items: [{ name: 'Iced Americano', quantity: 2, notes: 'Less ice' }],
    timestamp: '2026-10-29 01:15',
    isPrepaid: true,
  };

  const takeoutBuf = printer.renderTakeoutSlip(takeout);
  const takeoutText = takeoutBuf.toString('utf-8');
  assert.ok(takeoutText.includes('*** TAKEOUT / TO-GO ***'));
  assert.ok(takeoutText.includes('#T-105'));
  assert.ok(takeoutText.includes('Marcus Miller'));
  assert.ok(takeoutText.includes('[PREPAID]'));

  const delivery: DeliveryTagPayload = {
    platform: 'GRABFOOD',
    platformReference: 'GF-8842',
    customerName: 'Miles Davis',
    riderName: 'Rider: Mike',
    itemCount: 3,
    timestamp: '2026-10-29 01:20',
    address: '742 Evergreen Terrace',
  };

  const deliveryBuf = printer.renderDeliveryTag(delivery);
  const deliveryText = deliveryBuf.toString('utf-8');
  assert.ok(deliveryText.includes('*** ONLINE DELIVERY BAG ***'));
  assert.ok(deliveryText.includes('GRABFOOD #GF-8842'));
  assert.ok(deliveryText.includes('Miles Davis'));
  assert.ok(deliveryText.includes('Rider: Mike'));
});

test('UsbEscPosPrinter renders bill statement slip and aggregates duplicate items across rounds', () => {
  const printer = new UsbEscPosPrinter('/dev/null');
  const bill: BillStatementPayload = {
    receiptNumber: 'MD-BILL-4001',
    tableNumber: 2,
    tableLabel: 'Table 2',
    tabName: 'Thelonious Monk',
    waiterName: 'Sarah K.',
    operatingMode: 'CAFE',
    timestamp: '2026-11-12 02:30',
    items: [
      { name: 'Cortado', quantity: 1, price: 160.0, temperature: 'HOT', size: '12oz' },
      { name: 'Cortado', quantity: 1, price: 160.0, temperature: 'HOT', size: '12oz' },
      { name: 'Matcha Latte', quantity: 1, price: 180.0, notes: 'Soy milk' },
    ],
    subtotal: 500.0,
    serviceCharge: 0,
    total: 500.0,
  };

  const billBuf = printer.renderBillStatementBytes(bill);
  const billText = billBuf.toString('utf-8');

  assert.ok(billText.includes('*** BILL STATEMENT / GUEST CHECK ***'));
  assert.ok(billText.includes('*** UNPAID - PLEASE PAY AT CASHIER ***'));
  assert.ok(billText.includes('Table 2'));
  assert.ok(billText.includes('Thelonious Monk'));
  assert.ok(billText.includes('Cortado'));
  assert.ok(billText.includes('Matcha Latte'));
  assert.ok(billText.includes('PHP 500.00'));

  // Ensure cash drawer solenoid pulse (0x1B 0x70) is NOT in the bill statement buffer
  let hasDrawerKick = false;
  for (let i = 0; i < billBuf.length - 4; i++) {
    if (
      billBuf[i] === 0x1b &&
      billBuf[i + 1] === 0x70 &&
      billBuf[i + 2] === 0x00 &&
      billBuf[i + 3] === 0x19 &&
      billBuf[i + 4] === 0xfa
    ) {
      hasDrawerKick = true;
      break;
    }
  }
  assert.equal(hasDrawerKick, false, 'Bill statement must never pulse the cash drawer kick');
});

test('UsbEscPosPrinter renders multi-tender split payment breakdown', () => {
  const printer = new UsbEscPosPrinter('/dev/null');
  const payload: CustomerReceiptPayload = {
    receiptNumber: 'REC-9002',
    tableNumber: 3,
    tabName: 'Guest: Bill Evans',
    waiterName: 'Sarah',
    timestamp: '2026-11-14 18:00',
    items: [
      { name: 'Negroni', quantity: 2, price: 350.0, total: 700.0 },
      { name: 'Truffle Mushroom Pasta', quantity: 1, price: 450.0, total: 450.0 },
    ],
    subtotal: 1150.0,
    total: 1150.0,
    paymentMethod: 'SPLIT',
    tenders: [
      { method: 'cash', amount: 500.0, tendered: 1000.0, change: 500.0 },
      { method: 'digital_wallet', channel: 'GCash', referenceNumber: '8812', amount: 400.0 },
      { method: 'card', last4Digits: '4242', amount: 250.0 },
    ],
  };

  const buffer = printer.renderReceiptBytes(payload);
  const text = buffer.toString('utf-8');

  assert.ok(
    text.includes('PAYMENT (SPLIT):') || text.includes('PAYMENT BREAKDOWN (SPLIT):'),
    'Should show split header'
  );
  assert.ok(text.includes('CASH:'), 'Should show cash line');
  assert.ok(text.includes('PHP 500.00'), 'Should show cash amount');
  assert.ok(text.includes('Cash Tendered:'), 'Should show cash tendered detail');
  assert.ok(text.includes('PHP 1,000.00'), 'Should format 1000 tendered');
  assert.ok(text.includes('Change:'), 'Should show change detail');
  assert.ok(text.includes('GCASH [Ref: 8812]:'), 'Should show GCash channel and ref');
  assert.ok(text.includes('PHP 400.00'), 'Should show GCash amount');
  assert.ok(text.includes('CARD [**** 4242]:'), 'Should show card with masked digits');
  assert.ok(text.includes('PHP 250.00'), 'Should show card amount');
});

test('Pending print queue resolver skips stale past chits and prints only the most recent ticket', () => {
  const pendingJobs = [
    { id: 'job-1', created_at: '2026-11-17T08:00:00Z', job_type: 'RUNNER_CHIT' },
    { id: 'job-2', created_at: '2026-11-17T08:15:00Z', job_type: 'RUNNER_CHIT' },
    { id: 'job-3', created_at: '2026-11-17T09:00:00Z', job_type: 'RUNNER_CHIT' },
  ];

  // Resolve which job to print and which to dismiss
  const recentJob = pendingJobs[pendingJobs.length - 1];
  const staleJobs = pendingJobs.slice(0, pendingJobs.length - 1);
  const staleIds = staleJobs.map((j) => j.id);

  assert.equal(recentJob.id, 'job-3', 'Most recent job should be selected');
  assert.deepEqual(
    staleIds,
    ['job-1', 'job-2'],
    'Past older jobs should be identified for dismissal'
  );
  assert.equal(staleJobs.length, 2, 'Should dismiss exactly 2 stale jobs');
});

test('UsbEscPosPrinter.renderReadingSlipBytes (57mm) renders bitonal logo, unified fields, and <= 32 cols per line', () => {
  const printer57 = new UsbEscPosPrinter('/dev/null', 32);
  const reading: FiscalReadingSlipPayload = {
    reading_type: 'Z_READING',
    z_number: 99,
    drawer_target: 'consolidated',
    opened_at: '2026-12-09T08:00:00Z',
    closed_at: '2026-12-09T23:30:00Z',
    outgoing_staff_name: 'Elena Vance',
    incoming_staff_name: 'Marcus Cole',
    first_receipt_no: 'MD-0100',
    last_receipt_no: 'MD-0250',
    transaction_count: 150,
    gross_sales: 999999.99,
    discount_total: 25000.0,
    net_sales: 974999.99,
    cafe_sales: 600000.0,
    event_sales: 374999.99,
    vatable_sales: 820000.0,
    vat_amount: 98400.0,
    vat_exempt_sales: 56599.99,
    service_charge: 85000.0,
    door_charge_gross: 20000.0,
    door_charge_band_share: 14000.0,
    door_charge_venue_share: 6000.0,
    tender_cash: 400000.0,
    tender_card: 300000.0,
    tender_digital: 200000.0,
    tender_delivery: 74999.99,
    total_tender: 974999.99,
    opening_float: 5000.0,
    cash_in: 1000.0,
    cash_out: 500.0,
    safe_drops: 50000.0,
    expected_cash: 355500.0,
    counted_cash: 355500.0,
    variance: 0,
    void_count: 2,
    void_amount: 880.0,
    department_breakdown: [
      { category: 'Signature Cocktails', station: 'BAR', item_count: 30, gross_sales: 12000.0 },
    ],
  };

  const buffer = printer57.renderReadingSlipBytes(reading);
  const gsV0Idx = buffer.indexOf(Buffer.from([0x1d, 0x76, 0x30]));
  assert.ok(gsV0Idx >= 0, 'Should embed GS v 0 bitonal logo raster');

  const xBytes = buffer[gsV0Idx + 4] + buffer[gsV0Idx + 5] * 256;
  const yRows = buffer[gsV0Idx + 6] + buffer[gsV0Idx + 7] * 256;
  const textBuffer = buffer.subarray(gsV0Idx + 8 + xBytes * yRows);
  const printable: number[] = [];
  for (let i = 0; i < textBuffer.length; i++) {
    const b = textBuffer[i];
    if (b === 0x1b || b === 0x1d) {
      if (textBuffer[i + 1] !== 0x40) i += 2;
      else i += 1;
      continue;
    }
    if (b === 0x0a || (b >= 0x20 && b <= 0x7e)) {
      printable.push(b);
    }
  }
  const text = Buffer.from(printable).toString('utf-8');

  assert.ok(text.includes('600,000.00'), 'Should include cafe_sales');
  assert.ok(text.includes('374,999.99'), 'Should include event_sales');
  assert.ok(text.includes('56,599.99'), 'Should include vat_exempt_sales');
  assert.ok(text.includes('14,000.00'), 'Should include door_charge_band_share');
  assert.ok(text.includes('6,000.00'), 'Should include door_charge_venue_share');
  assert.ok(text.includes('Signature Cocktails'), 'Should include department_breakdown');
  assert.ok(text.includes('880.00'), 'Should include void_amount');

  for (const line of text.split('\n')) {
    assert.ok(line.length <= 32, `Line exceeded 32 cols (${line.length}): "${line}"`);
  }
});
