import { describe, it, expect, vi, beforeEach } from 'vitest';
import ExcelJS from 'exceljs';
import { mapRawPaymentToCheck, filterSettledChecks } from '../checkMapper';
import { chunkIds } from '../checks.api';
import { exportChecksRegisterToExcel } from '@/features/admin/utils/excel/exportFinancialAndChecks';
import * as downloadHelpers from '@/features/shared/utils/downloadHelpers';

describe('Sequential Receipt & Bill Serial Numbers', () => {
  it('maps receipt_number and bill_number from PostgreSQL payment + tab rows', () => {
    const check = mapRawPaymentToCheck(
      {
        id: '11111111-2222-3333-4444-555555555555',
        tab_id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
        receipt_number: 'MD-000042',
        amount: 450,
        payment_method: 'CASH',
        created_at: '2026-11-26T12:00:00Z',
        tabs: {
          id: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
          bill_number: 'BILL-000019',
          customer_name: 'Miles Davis',
          order_channel: 'CAFE_AREA',
          operating_mode: 'CAFE',
        },
      },
      new Map()
    );

    expect(check.checkNumber).toBe('MD-000042');
    expect(check.billNumber).toBe('BILL-000019');
  });

  it('preserves stored vatable_sales, vat_amount, and vat_exempt_sales on mapped checks for reprints', () => {
    const check = mapRawPaymentToCheck(
      {
        id: '33333333-3333-3333-4444-555555555555',
        tab_id: 'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee',
        receipt_number: 'MD-000106',
        amount: 1023.93,
        service_charge: 83.93,
        vatable_sales: 839.29,
        vat_amount: 100.71,
        vat_exempt_sales: 0,
        payment_method: 'DIGITAL_WALLET',
        created_at: '2026-12-03T11:06:18Z',
        tabs: {
          id: 'cccccccc-bbbb-cccc-dddd-eeeeeeeeeeee',
          bill_number: 'BILL-000050',
          customer_name: 'Coltrane',
          order_channel: 'CAFE_AREA',
          operating_mode: 'CAFE',
        },
      },
      new Map()
    );

    expect(check.vatableSales).toBe(839.29);
    expect(check.vatAmount).toBe(100.71);
    expect(check.vatExemptSales).toBe(0);
    expect(check.serviceCharge).toBe(83.93);
  });

  it('filters checks by both Receipt # and Bill #', () => {
    const items = [
      mapRawPaymentToCheck(
        {
          id: '11111111-1111-1111-1111-111111111111',
          tab_id: 't1',
          receipt_number: 'MD-000001',
          amount: 200,
          created_at: '2026-11-26T10:00:00Z',
          tabs: { bill_number: 'BILL-000005', customer_name: 'Guest A' },
        },
        new Map()
      ),
      mapRawPaymentToCheck(
        {
          id: '22222222-2222-2222-2222-222222222222',
          tab_id: 't2',
          receipt_number: 'MD-000002',
          amount: 300,
          created_at: '2026-11-26T11:00:00Z',
          tabs: { bill_number: 'BILL-000006', customer_name: 'Guest B' },
        },
        new Map()
      ),
    ];

    expect(filterSettledChecks(items, { searchQuery: 'MD-000002' })).toHaveLength(1);
    expect(filterSettledChecks(items, { searchQuery: 'BILL-000005' })[0]?.checkNumber).toBe(
      'MD-000001'
    );
  });

  it('finds split-tender checks by leg reference number and payment channel', () => {
    const splitCheck = mapRawPaymentToCheck(
      {
        id: '33333333-3333-3333-3333-333333333333',
        tab_id: 't-split',
        receipt_number: 'MD-000088',
        amount: 1200,
        payment_method: 'SPLIT',
        created_at: '2026-12-10T14:00:00Z',
        tabs: { bill_number: 'BILL-000088', customer_name: 'Bill Evans' },
      },
      new Map()
    );
    splitCheck.tenders = [
      { method: 'CASH', amount: 500 },
      { method: 'DIGITAL', channel: 'GCash', referenceNumber: '8921', amount: 400 },
      {
        method: 'DIGITAL',
        channel: 'Bank Transfer (QR)',
        referenceNumber: '4421',
        amount: 300,
      },
    ];

    expect(filterSettledChecks([splitCheck], { searchQuery: '8921' })).toHaveLength(1);
    expect(filterSettledChecks([splitCheck], { searchQuery: '4421' })).toHaveLength(1);
    expect(filterSettledChecks([splitCheck], { searchQuery: 'bank transfer' })).toHaveLength(1);
    expect(filterSettledChecks([splitCheck], { searchQuery: '9999' })).toHaveLength(0);
  });

  it('chunks large tab_id arrays into <=100-UUID batches to prevent HTTP 414', () => {
    const ids = Array.from({ length: 250 }, (_, idx) => `tab-${idx}`);
    const batches = chunkIds(ids);
    expect(batches.map((b) => b.length)).toEqual([100, 100, 50]);
    expect(chunkIds([])).toEqual([]);
  });

  describe('exportChecksRegisterToExcel', () => {
    let capturedFilename = '';

    beforeEach(() => {
      capturedFilename = '';
      vi.spyOn(downloadHelpers, 'downloadBinaryFile').mockImplementation(
        (_bytes: Uint8Array, filename: string) => {
          capturedFilename = filename;
        }
      );
    });

    it('sorts checks ascending by Receipt # and includes Receipt # and Bill # headers in .xlsx', async () => {
      const newestFirst = [
        mapRawPaymentToCheck(
          {
            id: '22222222-2222-2222-2222-222222222222',
            tab_id: 't2',
            receipt_number: 'MD-000002',
            amount: 300,
            created_at: '2026-11-26T11:00:00Z',
            tabs: { bill_number: 'BILL-000002', customer_name: 'Second' },
          },
          new Map()
        ),
        mapRawPaymentToCheck(
          {
            id: '11111111-1111-1111-1111-111111111111',
            tab_id: 't1',
            receipt_number: 'MD-000001',
            amount: 200,
            created_at: '2026-11-26T10:00:00Z',
            tabs: { bill_number: 'BILL-000001', customer_name: 'First' },
          },
          new Map()
        ),
      ];

      const bytes = await exportChecksRegisterToExcel(newestFirst, 'Test');
      expect(capturedFilename).toMatch(/\.xlsx$/);

      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(bytes.buffer as ArrayBuffer);
      const sheet = wb.getWorksheet('Checks Register');
      expect(sheet).toBeDefined();
      expect(sheet!.getRow(4).getCell(1).value).toBe('Receipt #');
      expect(sheet!.getRow(4).getCell(2).value).toBe('Bill #');
      expect(sheet!.getRow(5).getCell(1).value).toBe('MD-000001');
      expect(sheet!.getRow(6).getCell(1).value).toBe('MD-000002');
    });
  });
});
