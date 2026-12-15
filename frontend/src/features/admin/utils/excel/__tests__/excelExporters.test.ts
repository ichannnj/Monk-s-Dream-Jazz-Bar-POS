import { describe, it, expect, vi, beforeEach } from 'vitest';
import ExcelJS from 'exceljs';
import * as downloadHelpers from '@/features/shared/utils/downloadHelpers';
import { exportSingleReadingToExcel } from '../exportSingleReading';
import { exportReadingsArchiveToExcel } from '../exportReadingsArchive';
import {
  exportDailyTimeRecordToExcel,
  exportAttendancePayrollToExcel,
} from '../exportAttendancePayroll';
import {
  exportFinancialOverviewToExcel,
  exportChecksRegisterToExcel,
  exportCashlessRegisterToExcel,
} from '../exportFinancialAndChecks';
import { exportTrendsReportToExcel } from '../exportTrendsReport';
import {
  exportInventoryValuationToExcel,
  exportMenuCatalogToExcel,
} from '../exportCatalogAndInventory';
import { exportEventsScheduleToExcel } from '../exportEventsSchedule';
import type { ReadingData, ZReadingRecord } from '../../../data/readings.api';
import type {
  InventoryItemAdmin,
  ProductAdmin,
  SalesAnalyticsOverview,
} from '../../../data/admin.api';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';
import type { SalesTrendsReport } from '../../../domain/trends.types';
import type { VenueEvent } from '@/features/events/domain/event.types';

async function loadXlsx(bytes: Uint8Array): Promise<ExcelJS.Workbook> {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(bytes.buffer as ArrayBuffer);
  return wb;
}

describe('Back-office .xlsx Exporters Round-Trip Suite', () => {
  const downloadedFiles: string[] = [];

  beforeEach(() => {
    downloadedFiles.length = 0;
    vi.spyOn(downloadHelpers, 'downloadBinaryFile').mockImplementation(
      (_bytes: Uint8Array, filename: string) => {
        downloadedFiles.push(filename);
      }
    );
  });

  it('exportSingleReadingToExcel produces 3-sheet executive workbook with live formulas', async () => {
    const reading: ReadingData = {
      reading_type: 'Z_READING',
      z_number: 12,
      drawer_target: 'consolidated',
      opened_at: '2026-12-09T06:00:00Z',
      closed_at: '2026-12-09T23:00:00Z',
      performed_by_name: 'Nette',
      gross_sales: 10000,
      discount_total: 1000,
      net_sales: 9000,
      cafe_sales: 3000,
      event_sales: 6000,
      cafe_tx_count: 5,
      event_tx_count: 10,
      vatable_sales: 8035.71,
      vat_amount: 964.29,
      vat_exempt_sales: 0,
      service_charge: 803.57,
      tender_cash: 4000,
      tender_card: 3000,
      tender_digital: 2803.57,
      tender_delivery: 0,
      total_tender: 9803.57,
      opening_float: 2000,
      cash_in: 500,
      cash_out: 200,
      safe_drops: 1000,
      expected_cash: 5300,
      counted_cash: 5300,
      variance: 0,
      transaction_count: 15,
      first_receipt_no: 'MD-000100',
      last_receipt_no: 'MD-000114',
      department_breakdown: [
        { category: 'Cocktails', station: 'bar', item_count: 20, gross_sales: 6000 },
        { category: 'Coffee', station: 'cafe', item_count: 15, gross_sales: 4000 },
      ],
      cash_movements: [
        {
          id: 'm1',
          action_type: 'CASH_IN',
          amount: 500,
          reason: 'Change fund',
          drawer_target: 'main',
          performed_by_name: 'Cashier',
          created_at: '2026-12-09T10:00:00Z',
        },
      ],
    };

    const bytes = await exportSingleReadingToExcel(reading);
    expect(downloadedFiles[0]).toMatch(/^Z_READING_consolidated_.*\.xlsx$/);

    const wb = await loadXlsx(bytes);
    expect(wb.worksheets.map((s) => s.name)).toEqual([
      'Executive Summary',
      'Department & Mode Sales',
      'Tenders & Cash Drawer',
    ]);

    const summary = wb.getWorksheet('Executive Summary')!;
    const netFormulaCell = summary.getRow(14).getCell(2).value as ExcelJS.CellFormulaValue;
    expect(netFormulaCell.formula).toMatch(/^SUM\(B\d+:B\d+\)$/);
    expect(netFormulaCell.result).toBe(9000);

    const dept = wb.getWorksheet('Department & Mode Sales')!;
    expect(dept.getRow(12).getCell(1).value).toBe('Cocktails');

    const cash = wb.getWorksheet('Tenders & Cash Drawer')!;
    expect(cash.getRow(9).getCell(2).value).toEqual({
      formula: 'SUM(B5:B8)',
      result: 9803.57,
    });
  });

  it('exportReadingsArchiveToExcel produces 28-column accounting sheet with Receipt Range, VAT-Exempt, GCash/Bank, Door Charge & =SUM totals', async () => {
    const records: ZReadingRecord[] = [
      {
        id: 'z1',
        z_number: 1,
        drawer_target: 'consolidated',
        opened_at: '2026-12-08T06:00:00Z',
        closed_at: '2026-12-08T23:00:00Z',
        performed_by: 'u1',
        performed_by_name: 'Manager',
        gross_sales: 5000,
        net_sales: 4500,
        cafe_net_sales: 2000,
        event_net_sales: 2500,
        discount_total: 500,
        vatable_sales: 4017.86,
        vat_amount: 482.14,
        vat_exempt_sales: 0,
        service_charge: 401.79,
        tender_cash: 2000,
        tender_card: 1500,
        tender_digital: 1401.79,
        tender_gcash: 900,
        tender_bank_transfer: 501.79,
        tender_digital_other: 0,
        tender_delivery: 0,
        door_charge_band_share: 350,
        door_charge_venue_share: 150,
        total_tender: 4901.79,
        opening_float: 2000,
        cash_in: 0,
        cash_out: 0,
        safe_drops: 0,
        expected_cash: 4000,
        counted_cash: 4000,
        variance: 0,
        transaction_count: 10,
        first_receipt_no: 'MD-000001',
        last_receipt_no: 'MD-000010',
        notes: 'OK',
        created_at: '2026-12-08T23:00:00Z',
      },
    ];

    const bytes = await exportReadingsArchiveToExcel('Z_READING', records);
    expect(downloadedFiles[0]).toMatch(/^Z_READING_ARCHIVE_.*\.xlsx$/);

    const wb = await loadXlsx(bytes);
    const sheet = wb.getWorksheet('Readings Archive')!;
    expect(sheet.getRow(4).actualCellCount).toBe(28);
    expect(sheet.getRow(5).actualCellCount).toBe(28);
    expect(sheet.getRow(5).getCell(6).value).toBe('MD-000001 – MD-000010');
    expect(sheet.getRow(5).getCell(16).value).toBe(350);
    expect(sheet.getRow(5).getCell(17).value).toBe(150);
    expect(sheet.getRow(5).getCell(20).value).toBe(900);
    expect(sheet.getRow(5).getCell(21).value).toBe(501.79);
    expect(sheet.getRow(6).getCell(7).value).toEqual({ formula: 'SUM(G5:G5)', result: 5000 });
  });

  it('exportDailyTimeRecordToExcel emits multi-sheet DTR workbook without Payroll labels', async () => {
    expect(exportAttendancePayrollToExcel).toBe(exportDailyTimeRecordToExcel);
    const bytes = await exportDailyTimeRecordToExcel({
      dateRangeLabel: 'Dec 1 - Dec 3, 2026',
      isSingleDay: false,
      items: [
        {
          name: 'Juan Dela Cruz',
          username: 'juan',
          role: 'Bartender',
          isPosUser: true,
          status: 'COMPLETED',
          clockIn: '16:00',
          clockOut: '01:00',
          regularHours: 8,
          overtimeHours: 1,
          hoursWorked: 9,
          dailyHours: [
            { date: '2026-12-01', label: 'Dec 1', hoursWorked: 4, isPresent: true },
            { date: '2026-12-02', label: 'Dec 2', hoursWorked: 5, isPresent: true },
          ],
        },
      ],
      totals: {
        presentCount: 1,
        clockedInCount: 0,
        completedCount: 1,
        totalHoursLogged: 9,
        regularHoursTotal: 8,
        overtimeHoursTotal: 1,
      },
    });

    expect(downloadedFiles[0]).toMatch(/^DAILY_TIME_RECORD_.*\.xlsx$/);
    const wb = await loadXlsx(bytes);
    expect(wb.worksheets.map((s) => s.name)).toEqual([
      'DTR Summary',
      'Daily Punch Logs',
      'Daily Hours Matrix',
      'Per-Employee DTR',
    ]);

    const summary = wb.getWorksheet('DTR Summary')!;
    expect(String(summary.getCell('A1').value)).not.toMatch(/payroll/i);
    // Cols: Name(1), User(2), Role(3), Type(4), Days(5), Absent(6), Wk1(7), Reg(8), OT(9), ND(10), Late(11), UT(12), Total(13)
    expect(summary.getRow(5).getCell(13).value).toEqual({ formula: 'SUM(H5:I5)', result: 9 });
    expect(summary.getRow(6).getCell(13).value).toEqual({
      formula: 'SUM(M5:M5)',
      result: undefined,
    });

    const matrix = wb.getWorksheet('Daily Hours Matrix')!;
    // Row 5 headers include Mon/Tue day names; Row 6 data has Dec 1 (D6), Dec 2 (E6), Wk1 Total (F6)
    expect(String(matrix.getRow(5).getCell(4).value)).toMatch(/Tue\nDec 1/);
    expect(matrix.getRow(6).getCell(6).value).toEqual({ formula: 'SUM(D6:E6)', result: undefined });

    const perEmp = wb.getWorksheet('Per-Employee DTR')!;
    expect(perEmp.getRow(5).getCell(2).value).toBe('Day');
  });

  it('exportDailyTimeRecordToExcel populates Sheet 2 (Daily Punch Logs) when dailyLogs is passed', async () => {
    const bytes = await exportDailyTimeRecordToExcel({
      dateRangeLabel: 'Dec 8 - Dec 9, 2026',
      isSingleDay: false,
      items: [
        {
          name: 'Juan Dela Cruz',
          username: 'juan',
          role: 'Bartender',
          isPosUser: true,
          status: '2 shifts',
          regularHours: 10,
          overtimeHours: 1,
          hoursWorked: 11,
        },
      ],
      dailyLogs: [
        {
          userId: 'u-1',
          name: 'Juan Dela Cruz',
          username: 'juan',
          role: 'Bartender',
          isPosUser: true,
          date: '2026-12-08',
          status: 'Completed',
          firstIn: '04:00 PM',
          lastOut: '12:00 AM',
          splitPunches: '04:00 PM -> 12:00 AM',
          regularHours: 8,
          overtimeHours: 0,
          hoursWorked: 8,
          notes: 'Regular shift',
        },
        {
          userId: 'u-1',
          name: 'Juan Dela Cruz',
          username: 'juan',
          role: 'Bartender',
          isPosUser: true,
          date: '2026-12-09',
          status: 'Clocked In',
          firstIn: '04:00 PM',
          lastOut: null,
          splitPunches: '04:00 PM -> Active',
          regularHours: 2,
          overtimeHours: 1,
          hoursWorked: 3,
          notes: null,
        },
      ],
      totals: {
        presentCount: 2,
        clockedInCount: 1,
        completedCount: 1,
        totalHoursLogged: 11,
        regularHoursTotal: 10,
        overtimeHoursTotal: 1,
      },
    });

    const wb = await loadXlsx(bytes);
    const punchSheet = wb.getWorksheet('Daily Punch Logs')!;
    expect(punchSheet.getRow(5).getCell(1).value).toBe('2026-12-08');
    expect(punchSheet.getRow(5).getCell(2).value).toBe('Tue');
    expect(punchSheet.getRow(5).getCell(9).value).toBe('04:00 PM -> 12:00 AM');
    expect(punchSheet.getRow(5).getCell(15).value).toEqual({ formula: 'SUM(J5:K5)', result: 8 });
    expect(punchSheet.getRow(6).getCell(9).value).toBe('04:00 PM -> Active');
    expect(punchSheet.getRow(8).getCell(15).value).toEqual({ formula: 'SUM(O7)', result: 11 });
  });

  it('exportFinancialOverviewToExcel & exportCashlessRegisterToExcel produce reconciled .xlsx without corkage double-count', async () => {
    const analytics: SalesAnalyticsOverview = {
      grossSales: 11760,
      netSales: 11760,
      totalTender: 13260,
      orderCount: 10,
      averageTicket: 1176,
      totalCogs: 3000,
      estimatedNetProfit: 8760,
      channelBreakdown: {
        CAFE_AREA: { count: 6, sales: 6560 },
        BAR_AREA: { count: 4, sales: 5200 },
      },
      tenderBreakdown: {
        cash: 6000,
        card: 2000,
        digital: 5260,
        gcash: 3260,
        bankTransfer: 2000,
        digitalOther: 0,
        delivery: 0,
        total: 13260,
      },
      hourlySales: [],
      modeBreakdown: {
        cafeOrderCount: 6,
        cafeSales: 6560,
        cafePercent: 56,
        eventOrderCount: 4,
        eventSales: 5200,
        eventPercent: 44,
        totalSales: 11760,
      },
      financialBreakdown: {
        grossSales: 11760,
        discountTotal: 0,
        discountSeniorPwd: 0,
        discountPromoCustom: 0,
        discountComp: 0,
        discountOther: 0,
        netSalesVatInc: 11760, // 11,200 F&B + 560 itemized corkage
        fnbNetSales: 11200,
        netSalesExVat: 10500,
        vatableSales: 10500,
        vatAmount: 1260,
        vatExemptSales: 0,
        isVatEstimated: false,
        corkageTotal: 560,
        legacyCorkageTotal: 0,
        itemizedCorkageTotal: 560,
        tipTotal: 0,
        serviceChargeTotal: 1000,
        cafeServiceCharge: 500,
        eventServiceCharge: 500,
        scAppliedOrderCount: 10,
        scWaivedOrderCount: 0,
        totalCollected: 12910, // 13,260 tender - 350 band share = 10,500 + 1,260 + 1,000 + 150 venue DC
        doorChargeGross: 500,
        doorChargeBandShare: 350,
        doorChargeVenueShare: 150,
        doorChargeTickets: 1,
        doorChargeBandPaid: 0,
        doorChargeBandUnsettled: 350,
      },
    };

    const finBytes = await exportFinancialOverviewToExcel(analytics, 'Today');
    const finWb = await loadXlsx(finBytes);
    expect(finWb.worksheets.map((s) => s.name)).toEqual([
      'Financial Waterfall',
      'Mode & Channel Mix',
    ]);

    const wfSheet = finWb.getWorksheet('Financial Waterfall')!;
    const labels: string[] = [];
    let totalDueFormula: ExcelJS.CellFormulaValue | null = null;
    let totalTenderFormula: ExcelJS.CellFormulaValue | null = null;
    let netVenueTenderFormula: ExcelJS.CellFormulaValue | null = null;

    wfSheet.eachRow((row) => {
      const label = String(row.getCell(1).value || '');
      labels.push(label);
      if (label === 'Total Amount Due') {
        totalDueFormula = row.getCell(2).value as ExcelJS.CellFormulaValue;
      } else if (label === 'Total Register Tender Collected') {
        totalTenderFormula = row.getCell(2).value as ExcelJS.CellFormulaValue;
      } else if (label.startsWith('Net Venue Collections')) {
        netVenueTenderFormula = row.getCell(2).value as ExcelJS.CellFormulaValue;
      }
    });

    // Itemized corkage must appear only as non-additive memo, never added twice
    expect(labels).toContain('Memo: Itemized Corkage (Included in VATable Sales)');
    expect(labels).not.toContain('Add: Corkage Fees (Non-SC)');
    expect(labels).toContain('GCash');
    expect(labels).toContain('Bank Transfer (QR)');
    expect(totalDueFormula).not.toBeNull();
    expect((totalDueFormula as any).result).toBe(12910);
    // Formula adds Net Ex-VAT + Add VAT + SC + Venue DC (4 terms, no corkage double-count)
    expect((totalDueFormula as any).formula.split('+')).toHaveLength(4);
    expect((totalTenderFormula as any).result).toBe(13260);
    expect((netVenueTenderFormula as any).result).toBe(12910);

    const check: SettledCheckItem = {
      id: 'c1',
      paymentId: 'p1',
      tabId: 't1',
      checkNumber: 'MD-000001',
      billNumber: 'BILL-000001',
      operatingMode: 'CAFE',
      settledAt: '2026-12-09T14:00:00Z',
      timestamp: '14:00',
      orderType: 'dine_in',
      tableOrRef: 'T1',
      guestName: 'Miles',
      cashierName: 'Cashier',
      paymentMethod: 'SPLIT',
      paymentChannel: 'GCash',
      referenceNumber: undefined,
      discountType: 'SENIOR_CITIZEN',
      seniorPwdId: 'OSCA-1234',
      seniorPwdName: 'Miles Davis',
      subtotal: 1000,
      discountAmount: 0,
      corkageFee: 0,
      vatableSales: 892.86,
      vatAmount: 107.14,
      vatExemptSales: 0,
      serviceCharge: 89.29,
      total: 1089.29,
      itemsCount: 3,
      items: [],
      tenders: [
        { id: 'leg1', method: 'cash', amount: 400 },
        {
          id: 'leg2',
          method: 'digital_wallet',
          channel: 'GCash',
          amount: 689.29,
          referenceNumber: '8921',
        },
      ],
    };

    // Cashless register must export ONLY the 689.29 cashless leg, not the 400 cash leg
    const cashlessBytes = await exportCashlessRegisterToExcel([check], 'Today');
    const cashlessWb = await loadXlsx(cashlessBytes);
    const cashlessSheet = cashlessWb.getWorksheet('Cashless Payments')!;
    expect(cashlessSheet.getRow(4).actualCellCount).toBe(11);
    expect(cashlessSheet.getRow(5).getCell(1).value).toBe('#8921');
    expect(cashlessSheet.getRow(5).getCell(3).value).toBe(689.29);
    expect(cashlessSheet.getRow(6).getCell(3).value).toEqual({
      formula: 'SUM(C5:C5)',
      result: 689.29,
    });

    // Checks register now emits 23 accounting columns including Ref #, Discount Type, Senior ID/Name, VAT-Exempt
    const checksBytes = await exportChecksRegisterToExcel([check], 'Today');
    const checksWb = await loadXlsx(checksBytes);
    const checksSheet = checksWb.getWorksheet('Checks Register')!;
    expect(checksSheet.getRow(4).actualCellCount).toBe(23);
    expect(checksSheet.getRow(5).getCell(10).value).toContain('CASH ₱400.00');
    expect(checksSheet.getRow(5).getCell(10).value).toContain('GCash ₱689.29 (#8921)');
    expect(checksSheet.getRow(5).getCell(11).value).toBe('#8921');
    expect(checksSheet.getRow(5).getCell(12).value).toBe('SENIOR_CITIZEN');
    expect(checksSheet.getRow(5).getCell(13).value).toBe('OSCA-1234');
    expect(checksSheet.getRow(6).getCell(22).value).toEqual({
      formula: 'SUM(V5:V5)',
      result: 1089.29,
    });
  });

  it('exportTrendsReportToExcel emits 4 sheets with =SUM formulas', async () => {
    const trends: SalesTrendsReport = {
      totalGrossSales: 5000,
      totalOrders: 10,
      averageTicket: 500,
      bestDayOfWeek: {
        dayName: 'Saturday',
        dayIndex: 6,
        totalSales: 5000,
        orderCount: 10,
        averageSales: 5000,
        percentage: 100,
      },
      bestDate: {
        dateKey: '2026-12-09',
        formattedDate: 'Dec 9, 2026',
        sales: 5000,
        orderCount: 10,
      },
      bestWeek: null,
      bestMonth: null,
      topSellingProduct: {
        productId: 'p1',
        name: 'Negroni',
        category: 'Cocktails',
        unitPrice: 450,
        soldCount: 10,
        salesAmount: 4500,
        revenueSharePercent: 90,
      },
      dayOfWeekTrends: [
        {
          dayName: 'Saturday',
          dayIndex: 6,
          totalSales: 5000,
          orderCount: 10,
          averageSales: 5000,
          percentageOfWeeklyTotal: 100,
          isBestDay: true,
        },
      ],
      dailyTimeline: [
        {
          dateKey: '2026-12-09',
          label: 'Dec 9',
          sales: 5000,
          orderCount: 10,
          averageTicket: 500,
          isPeak: true,
        },
      ],
      weeklyTimeline: [],
      monthlyTimeline: [],
      bestSellers: [
        {
          rank: 1,
          productId: 'p1',
          name: 'Negroni',
          category: 'Cocktails',
          unitPrice: 450,
          soldCount: 10,
          salesAmount: 4500,
          revenueSharePercent: 90,
        },
      ],
    };

    const bytes = await exportTrendsReportToExcel(trends, 'This Week');
    const wb = await loadXlsx(bytes);
    expect(wb.worksheets.map((s) => s.name)).toEqual([
      'Executive Trends',
      'Day of Week Trends',
      'Daily Timeline',
      'Best Sellers Register',
    ]);
    expect(wb.getWorksheet('Best Sellers Register')!.getRow(6).getCell(6).value).toEqual({
      formula: 'SUM(F5:F5)',
      result: 4500,
    });
  });

  it('exportInventoryValuationToExcel & exportMenuCatalogToExcel match header and data column counts', async () => {
    const items: InventoryItemAdmin[] = [
      {
        id: 'i1',
        sku: 'GIN-001',
        name: 'London Dry Gin',
        item_name: 'London Dry Gin',
        category: 'Spirits',
        unit: 'ml',
        current_stock: 1500,
        min_alert_level: 500,
        unit_cost: 2,
        is_active: true,
      },
    ];
    const invBytes = await exportInventoryValuationToExcel(items, 'ALL');
    const invWb = await loadXlsx(invBytes);
    const invSheet = invWb.worksheets[0];
    expect(invSheet.getRow(4).actualCellCount).toBe(invSheet.getRow(5).actualCellCount);

    const products: ProductAdmin[] = [
      {
        id: 'p1',
        name: 'Negroni',
        base_price: 450,
        station_target: 'bar',
        is_available: true,
        auto_86: false,
        categories: { name: 'Cocktails' },
        ingredients: [],
      },
    ];
    const menuBytes = await exportMenuCatalogToExcel(products);
    const menuWb = await loadXlsx(menuBytes);
    const menuSheet = menuWb.worksheets[0];
    expect(menuSheet.getRow(4).actualCellCount).toBe(menuSheet.getRow(5).actualCellCount);
  });

  it('exportEventsScheduleToExcel produces valid Event Logistics .xlsx', async () => {
    const events: VenueEvent[] = [
      {
        id: 'e1',
        title: 'Midnight Quartet',
        event_date: '2026-12-09',
        start_time: '20:00',
        end_time: '23:00',
        performer_name: 'Monk Quartet',
        genre: 'Bebop',
        status: 'scheduled',
      } as VenueEvent,
    ];

    const bytes = await exportEventsScheduleToExcel(events, 'Dec 2026');
    expect(downloadedFiles[0]).toMatch(/^EVENT_LOGISTICS_.*\.xlsx$/);
    const wb = await loadXlsx(bytes);
    const sheet = wb.getWorksheet('Event Logistics')!;
    expect(sheet.getRow(4).actualCellCount).toBe(9);
    expect(sheet.getRow(5).actualCellCount).toBe(9);
    expect(sheet.getRow(5).getCell(2).value).toBe('Midnight Quartet');
  });
});
