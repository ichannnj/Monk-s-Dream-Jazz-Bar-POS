import type { SalesTrendsReport } from '../../domain/trends.types';
import { VENUE_BRAND } from '@monks/shared';
import {
  EXCEL_NUM_FORMATS,
  addBrandBanner,
  addBrandedSheet,
  createBrandedWorkbook,
  downloadWorkbookAsXlsx,
  sanitizeExcelText,
  setColumnWidths,
  setFormulaCell,
  styleDataRow,
  styleMetaLabelCell,
  styleSectionHeaderRow,
  styleTableHeaderRow,
  styleTotalRow,
} from './excelWorkbookCore';

export async function exportTrendsReportToExcel(
  trends: SalesTrendsReport,
  periodLabel: string
): Promise<Uint8Array> {
  const wb = createBrandedWorkbook();

  // =========================================================================
  // SHEET 1: Executive Trends
  // =========================================================================
  const execSheet = addBrandedSheet(wb, 'Executive Trends', { landscape: false });
  setColumnWidths(execSheet, [28, 30, 18, 16, 18]);
  let rowIdx = addBrandBanner(
    execSheet,
    `${VENUE_BRAND.venueNameUpper} — SALES & PRODUCT TRENDS`,
    `Scope: ${periodLabel} • Generated on ${new Date().toLocaleString()}`,
    5
  );
  rowIdx += 1;

  styleSectionHeaderRow(execSheet, rowIdx++, '1. EXECUTIVE TREND ACCOLADES & PEAKS', 5);
  const accolades: Array<[string, string, number, string, number, boolean]> = [
    [
      'Best-Selling Day of Week:',
      trends.bestDayOfWeek
        ? `${trends.bestDayOfWeek.dayName} (${trends.bestDayOfWeek.percentage}% of weekly sales)`
        : 'N/A',
      Number(trends.bestDayOfWeek?.totalSales || 0),
      'Avg/Day:',
      Number(trends.bestDayOfWeek?.averageSales || 0),
      true,
    ],
    [
      'Best-Selling Date (Peak):',
      trends.bestDate ? trends.bestDate.formattedDate : 'N/A',
      Number(trends.bestDate?.sales || 0),
      'Settled Checks:',
      Number(trends.bestDate?.orderCount || 0),
      false,
    ],
    [
      'Best-Selling Week:',
      trends.bestWeek ? trends.bestWeek.weekLabel : 'N/A',
      Number(trends.bestWeek?.sales || 0),
      'Settled Checks:',
      Number(trends.bestWeek?.orderCount || 0),
      false,
    ],
    [
      'Best-Selling Month:',
      trends.bestMonth ? trends.bestMonth.monthLabel : 'N/A',
      Number(trends.bestMonth?.sales || 0),
      'Settled Checks:',
      Number(trends.bestMonth?.orderCount || 0),
      false,
    ],
    [
      'Top Earning Menu Item:',
      trends.topSellingProduct
        ? `${trends.topSellingProduct.name} [${trends.topSellingProduct.category}]`
        : 'N/A',
      Number(trends.topSellingProduct?.salesAmount || 0),
      'Volume Sold:',
      Number(trends.topSellingProduct?.soldCount || 0),
      false,
    ],
  ];

  accolades.forEach(
    ([label, desc, primaryVal, secondaryLabel, secondaryVal, isSecondaryCurrency], idx) => {
      const r = execSheet.getRow(rowIdx++);
      r.values = [label, sanitizeExcelText(desc), primaryVal, secondaryLabel, secondaryVal];
      styleDataRow(r, 5, idx % 2 === 1);
      styleMetaLabelCell(r.getCell(1));
      styleMetaLabelCell(r.getCell(4));
      r.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      r.getCell(5).numFmt = isSecondaryCurrency
        ? EXCEL_NUM_FORMATS.CURRENCY
        : EXCEL_NUM_FORMATS.INTEGER;
    }
  );

  rowIdx += 1;
  styleSectionHeaderRow(execSheet, rowIdx++, '2. OVERALL FINANCIAL PERFORMANCE SUMMARY', 5);
  const perfRows: Array<[string, number, string]> = [
    ['Total Gross Revenue:', Number(trends.totalGrossSales || 0), EXCEL_NUM_FORMATS.CURRENCY],
    ['Total Settled Checks:', Number(trends.totalOrders || 0), EXCEL_NUM_FORMATS.INTEGER],
    ['Average Ticket Size:', Number(trends.averageTicket || 0), EXCEL_NUM_FORMATS.CURRENCY],
  ];
  perfRows.forEach(([label, val, fmt], idx) => {
    const r = execSheet.getRow(rowIdx++);
    r.getCell(1).value = label;
    r.getCell(2).value = val;
    r.getCell(2).numFmt = fmt;
    styleDataRow(r, 5, idx % 2 === 1);
    styleMetaLabelCell(r.getCell(1));
  });

  rowIdx += 1;
  const sigHeader = execSheet.getRow(rowIdx++);
  sigHeader.getCell(1).value = 'Management Review & Sign-off:';
  styleMetaLabelCell(sigHeader.getCell(1));
  const sigRow = execSheet.getRow(rowIdx);
  execSheet.mergeCells(rowIdx, 1, rowIdx, 2);
  sigRow.getCell(1).value = 'Prepared by Duty Manager: _____________________________';
  execSheet.mergeCells(rowIdx, 3, rowIdx, 5);
  sigRow.getCell(3).value = 'Approved by General Manager: _____________________________';
  sigRow.height = 28;

  // =========================================================================
  // SHEET 2: Day of Week Trends
  // =========================================================================
  const dowHeaders = [
    'Day of Week',
    'Set Type',
    'Total Sales (₱)',
    'Checks',
    'Avg Daily Sales',
    '% of Week',
    'Peak Status',
  ];
  const dowSheet = addBrandedSheet(wb, 'Day of Week Trends', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: dowHeaders.length } },
  });
  setColumnWidths(dowSheet, [16, 15, 18, 12, 18, 13, 22]);
  addBrandBanner(
    dowSheet,
    'DAY-OF-WEEK REVENUE PACING & SET COMPARISON',
    `Timeframe: ${periodLabel}`,
    dowHeaders.length
  );
  const dowHeaderRow = dowSheet.getRow(4);
  dowHeaderRow.values = dowHeaders;
  styleTableHeaderRow(dowHeaderRow, dowHeaders.length);

  const dowStart = 5;
  let dowRowIdx = dowStart;
  let dowSalesSum = 0;
  let dowOrdersSum = 0;

  trends.dayOfWeekTrends.forEach((day, idx) => {
    const r = dowSheet.getRow(dowRowIdx++);
    const isWeekend = [5, 6, 0].includes(day.dayIndex);
    dowSalesSum += Number(day.totalSales || 0);
    dowOrdersSum += Number(day.orderCount || 0);
    r.values = [
      sanitizeExcelText(day.dayName),
      isWeekend ? 'Weekend Set' : 'Weekday',
      Number(day.totalSales || 0),
      Number(day.orderCount || 0),
      Number(day.averageSales || 0),
      Number(day.percentageOfWeeklyTotal || 0) / 100,
      day.isBestDay ? '★ BEST DAY OF WEEK' : '',
    ];
    styleDataRow(r, dowHeaders.length, idx % 2 === 1);
    r.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(4).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    r.getCell(5).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(6).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  });

  if (trends.dayOfWeekTrends.length > 0) {
    const dowEnd = dowRowIdx - 1;
    const totalRow = dowSheet.getRow(dowRowIdx);
    totalRow.getCell(1).value = 'WEEKLY TOTALS';
    styleTotalRow(totalRow, dowHeaders.length);
    setFormulaCell(
      totalRow.getCell(3),
      `SUM(C${dowStart}:C${dowEnd})`,
      dowSalesSum,
      EXCEL_NUM_FORMATS.CURRENCY
    );
    setFormulaCell(
      totalRow.getCell(4),
      `SUM(D${dowStart}:D${dowEnd})`,
      dowOrdersSum,
      EXCEL_NUM_FORMATS.INTEGER
    );
    totalRow.getCell(6).value = 1;
    totalRow.getCell(6).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  }

  // =========================================================================
  // SHEET 3: Daily Timeline
  // =========================================================================
  const tlHeaders = ['Date', 'Gross Sales (₱)', 'Checks Settled', 'Average Ticket', 'Peak Status'];
  const tlSheet = addBrandedSheet(wb, 'Daily Timeline', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: tlHeaders.length } },
  });
  setColumnWidths(tlSheet, [20, 18, 16, 18, 22]);
  addBrandBanner(
    tlSheet,
    'CHRONOLOGICAL DAILY SALES TIMELINE',
    `Timeframe: ${periodLabel}`,
    tlHeaders.length
  );
  const tlHeaderRow = tlSheet.getRow(4);
  tlHeaderRow.values = tlHeaders;
  styleTableHeaderRow(tlHeaderRow, tlHeaders.length);

  const tlStart = 5;
  let tlRowIdx = tlStart;
  let tlSalesSum = 0;
  let tlOrdersSum = 0;

  trends.dailyTimeline.forEach((d, idx) => {
    const r = tlSheet.getRow(tlRowIdx++);
    tlSalesSum += Number(d.sales || 0);
    tlOrdersSum += Number(d.orderCount || 0);
    r.values = [
      sanitizeExcelText(d.label),
      Number(d.sales || 0),
      Number(d.orderCount || 0),
      Number(d.averageTicket || 0),
      d.isPeak ? '★ PEAK SALES DATE' : '',
    ];
    styleDataRow(r, tlHeaders.length, idx % 2 === 1);
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(3).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    r.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  });

  if (trends.dailyTimeline.length > 0) {
    const tlEnd = tlRowIdx - 1;
    const totalRow = tlSheet.getRow(tlRowIdx);
    totalRow.getCell(1).value = `TOTALS (${trends.dailyTimeline.length} Days)`;
    styleTotalRow(totalRow, tlHeaders.length);
    setFormulaCell(
      totalRow.getCell(2),
      `SUM(B${tlStart}:B${tlEnd})`,
      tlSalesSum,
      EXCEL_NUM_FORMATS.CURRENCY
    );
    setFormulaCell(
      totalRow.getCell(3),
      `SUM(C${tlStart}:C${tlEnd})`,
      tlOrdersSum,
      EXCEL_NUM_FORMATS.INTEGER
    );
  }

  // =========================================================================
  // SHEET 4: Best Sellers Register
  // =========================================================================
  const bsHeaders = [
    'Rank',
    'Menu Item Name',
    'Category',
    'Unit Price (₱)',
    'Units Sold',
    'Total Sales (₱)',
    'Sales Share',
  ];
  const bsSheet = addBrandedSheet(wb, 'Best Sellers Register', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: bsHeaders.length } },
  });
  setColumnWidths(bsSheet, [10, 28, 18, 16, 14, 18, 14]);
  addBrandBanner(
    bsSheet,
    'MENU BEST SELLERS & PRODUCT DEMAND REGISTER',
    `Ranked by Gross Earnings • Timeframe: ${periodLabel}`,
    bsHeaders.length
  );
  const bsHeaderRow = bsSheet.getRow(4);
  bsHeaderRow.values = bsHeaders;
  styleTableHeaderRow(bsHeaderRow, bsHeaders.length);

  const bsStart = 5;
  let bsRowIdx = bsStart;
  let bsUnitsSum = 0;
  let bsSalesSum = 0;

  trends.bestSellers.forEach((item, idx) => {
    const r = bsSheet.getRow(bsRowIdx++);
    bsUnitsSum += Number(item.soldCount || 0);
    bsSalesSum += Number(item.salesAmount || 0);
    r.values = [
      Number(item.rank || idx + 1),
      sanitizeExcelText(item.name),
      sanitizeExcelText(item.category),
      Number(item.unitPrice || 0),
      Number(item.soldCount || 0),
      Number(item.salesAmount || 0),
      Number(item.revenueSharePercent || 0) / 100,
    ];
    styleDataRow(r, bsHeaders.length, idx % 2 === 1);
    r.getCell(1).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    r.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(5).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    r.getCell(6).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(7).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  });

  if (trends.bestSellers.length > 0) {
    const bsEnd = bsRowIdx - 1;
    const totalRow = bsSheet.getRow(bsRowIdx);
    totalRow.getCell(1).value = `TOTALS (${trends.bestSellers.length} Items)`;
    styleTotalRow(totalRow, bsHeaders.length);
    setFormulaCell(
      totalRow.getCell(5),
      `SUM(E${bsStart}:E${bsEnd})`,
      bsUnitsSum,
      EXCEL_NUM_FORMATS.INTEGER
    );
    setFormulaCell(
      totalRow.getCell(6),
      `SUM(F${bsStart}:F${bsEnd})`,
      bsSalesSum,
      EXCEL_NUM_FORMATS.CURRENCY
    );
  }

  const cleanPeriod = periodLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `SALES_TRENDS_REPORT_${cleanPeriod}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}
