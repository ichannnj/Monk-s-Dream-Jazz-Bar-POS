import type { SalesAnalyticsOverview } from '../../data/admin.api';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';
import { ACCOUNTING_LABELS, VENUE_BRAND, formatPaymentTenderLabel } from '@monks/shared';
import { FEATURE_FLAGS } from '@/features/shared/config/featureFlags';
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
  styleSectionHeaderRow,
  styleTableHeaderRow,
  styleTotalRow,
} from './excelWorkbookCore';

export async function exportFinancialOverviewToExcel(
  analytics: SalesAnalyticsOverview,
  filterLabel: string = 'Current Filter'
): Promise<Uint8Array> {
  const channelEntries = Object.entries(analytics.channelBreakdown || {});
  const b = analytics.financialBreakdown;
  const gross = Number(b?.grossSales ?? analytics.grossSales ?? 0);
  const netVatInc = Number(b?.netSalesVatInc ?? analytics.netSales ?? gross);
  const netExVat = Number(b?.netSalesExVat ?? 0);
  const vatableSales = Number(b?.vatableSales ?? 0);
  const vatAmount = Number(b?.vatAmount ?? 0);
  const vatExemptSales = Number(b?.vatExemptSales ?? 0);
  const discountSeniorPwd = Number(b?.discountSeniorPwd ?? 0);
  const discountPromoCustom = Number(b?.discountPromoCustom ?? 0);
  const discountComp = Number(b?.discountComp ?? 0);
  const corkageTotal = Number(b?.corkageTotal ?? 0);
  const serviceCharge = Number(b?.serviceChargeTotal ?? 0);
  const venueDcShare = Number(b?.doorChargeVenueShare ?? 0);
  const totalCollected = Number(
    b?.totalCollected ??
      Math.max(
        0,
        (analytics.totalTender ?? netVatInc + serviceCharge) - Number(b?.doorChargeBandShare ?? 0)
      )
  );
  const count = Number(analytics.orderCount || 0);
  const avg = Number(analytics.averageTicket || 0);
  const cogs = Number(analytics.totalCogs || 0);
  const net = Number(analytics.estimatedNetProfit || 0);

  const wb = createBrandedWorkbook();
  const subtitle = `Filter Scope: ${filterLabel} • Generated on ${new Date().toLocaleString()}`;

  // =========================================================================
  // SHEET 1: Financial Waterfall
  // =========================================================================
  const wfSheet = addBrandedSheet(wb, 'Financial Waterfall', { landscape: false });
  setColumnWidths(wfSheet, [46, 22, 24]);
  let rowIdx = addBrandBanner(
    wfSheet,
    `${VENUE_BRAND.venueNameUpper} — EXECUTIVE SALES REPORT`,
    subtitle,
    3
  );
  rowIdx += 1;

  styleSectionHeaderRow(
    wfSheet,
    rowIdx++,
    '1. SALES, VAT & SERVICE CHARGE WATERFALL (VAT-INCLUSIVE MENU)',
    3
  );

  const grossRowIdx = rowIdx;
  const grossRow = wfSheet.getRow(rowIdx++);
  grossRow.values = [ACCOUNTING_LABELS.grossSalesVatInc, gross, 'Menu Gross'];
  grossRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(grossRow, 3);

  const discRowIdx = rowIdx;
  const discRow = wfSheet.getRow(rowIdx++);
  discRow.values = [ACCOUNTING_LABELS.lessDiscounts, -(discountSeniorPwd + discountPromoCustom)];
  discRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(discRow, 3, true);

  if (discountSeniorPwd > 0) {
    const r = wfSheet.getRow(rowIdx++);
    r.values = [`  • ${ACCOUNTING_LABELS.lessSeniorPwdDiscount}`, -discountSeniorPwd];
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(r, 3);
  }
  if (discountPromoCustom > 0) {
    const r = wfSheet.getRow(rowIdx++);
    r.values = [`  • ${ACCOUNTING_LABELS.lessPromoCustomDiscount}`, -discountPromoCustom];
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(r, 3);
  }

  const compRowIdx = rowIdx;
  const compRow = wfSheet.getRow(rowIdx++);
  compRow.values = [ACCOUNTING_LABELS.lessHouseComps, -discountComp];
  compRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(compRow, 3, true);

  const netVatIncRowIdx = rowIdx;
  const netVatIncRow = wfSheet.getRow(rowIdx++);
  netVatIncRow.getCell(1).value = ACCOUNTING_LABELS.totalSalesVatInc;
  setFormulaCell(
    netVatIncRow.getCell(2),
    `B${grossRowIdx}+B${discRowIdx}+B${compRowIdx}`,
    netVatInc,
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleTotalRow(netVatIncRow, 3);

  const lessVatRowIdx = rowIdx;
  const lessVatRow = wfSheet.getRow(rowIdx++);
  lessVatRow.values = [ACCOUNTING_LABELS.lessVat, -vatAmount];
  lessVatRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(lessVatRow, 3);

  const netExVatRow = wfSheet.getRow(rowIdx++);
  netExVatRow.getCell(1).value = ACCOUNTING_LABELS.netSalesVatableNetOfVat;
  setFormulaCell(
    netExVatRow.getCell(2),
    `B${netVatIncRowIdx}+B${lessVatRowIdx}`,
    netExVat,
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleDataRow(netExVatRow, 3, true);

  const vatableRow = wfSheet.getRow(rowIdx++);
  vatableRow.values = [`  • ${ACCOUNTING_LABELS.birVatableSales}`, vatableSales];
  vatableRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(vatableRow, 3);

  const exemptRow = wfSheet.getRow(rowIdx++);
  exemptRow.values = [`  • ${ACCOUNTING_LABELS.birVatExemptSales}`, vatExemptSales];
  exemptRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(exemptRow, 3, true);

  const addVatRow = wfSheet.getRow(rowIdx++);
  addVatRow.values = [ACCOUNTING_LABELS.addVat12, vatAmount];
  addVatRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(addVatRow, 3);

  const corkageRowIdx = rowIdx;
  const corkageRow = wfSheet.getRow(rowIdx++);
  corkageRow.values = [ACCOUNTING_LABELS.addCorkage, corkageTotal];
  corkageRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(corkageRow, 3, true);

  const scRowIdx = rowIdx;
  const scRow = wfSheet.getRow(rowIdx++);
  scRow.values = [
    `${ACCOUNTING_LABELS.addServiceCharge10} — ${ACCOUNTING_LABELS.serviceChargeSubtitle}`,
    serviceCharge,
  ];
  scRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(scRow, 3);

  let venueDcRowIdx: number | null = null;
  if (venueDcShare > 0) {
    venueDcRowIdx = rowIdx;
    const venueDcRow = wfSheet.getRow(rowIdx++);
    venueDcRow.values = [ACCOUNTING_LABELS.addVenueDoorChargeShare, venueDcShare];
    venueDcRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(venueDcRow, 3, true);
  }

  const totalDueRow = wfSheet.getRow(rowIdx++);
  totalDueRow.getCell(1).value = ACCOUNTING_LABELS.totalAmountDue;
  setFormulaCell(
    totalDueRow.getCell(2),
    venueDcRowIdx !== null
      ? `B${netVatIncRowIdx}+B${corkageRowIdx}+B${scRowIdx}+B${venueDcRowIdx}`
      : `B${netVatIncRowIdx}+B${corkageRowIdx}+B${scRowIdx}`,
    totalCollected,
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleTotalRow(totalDueRow, 3);

  rowIdx += 1;
  styleSectionHeaderRow(wfSheet, rowIdx++, '2. VOLUME & UNIT ECONOMICS', 3);
  const tabsRow = wfSheet.getRow(rowIdx++);
  tabsRow.values = ['Settled Customer Tabs', count];
  tabsRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.INTEGER;
  styleDataRow(tabsRow, 3);

  const avgRow = wfSheet.getRow(rowIdx++);
  avgRow.values = ['Average Ticket Size (VAT-Inc)', avg];
  avgRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(avgRow, 3, true);

  if (FEATURE_FLAGS.COSTING_ENABLED) {
    const cogsRow = wfSheet.getRow(rowIdx++);
    cogsRow.values = ['Cost of Goods Sold (COGS)', cogs];
    cogsRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(cogsRow, 3);

    const netProfitRow = wfSheet.getRow(rowIdx);
    netProfitRow.values = ['Estimated Net Profit', net];
    netProfitRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleTotalRow(netProfitRow, 3);
  }

  // =========================================================================
  // SHEET 2: Mode & Channel Mix
  // =========================================================================
  const mixSheet = addBrandedSheet(wb, 'Mode & Channel Mix');
  setColumnWidths(mixSheet, [28, 16, 20, 16]);
  let mRow = addBrandBanner(
    mixSheet,
    `${VENUE_BRAND.venueNameUpper} — OPERATING MODE & CHANNEL MIX`,
    subtitle,
    4
  );
  mRow += 1;

  styleSectionHeaderRow(mixSheet, mRow++, '1. OPERATING MODE REVENUE SPLIT', 4);
  const modeHeader = mixSheet.getRow(mRow++);
  modeHeader.values = ['Operating Mode', 'Settled Tabs', 'Net Revenue', 'Revenue Share'];
  styleTableHeaderRow(modeHeader, 4);

  const modeStart = mRow;
  const cafeRow = mixSheet.getRow(mRow++);
  cafeRow.values = [
    'Cafe Mode',
    Number(analytics.modeBreakdown?.cafeOrderCount || 0),
    Number(analytics.modeBreakdown?.cafeSales || 0),
    Number(analytics.modeBreakdown?.cafePercent || 0) / 100,
  ];
  cafeRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.INTEGER;
  cafeRow.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  cafeRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  styleDataRow(cafeRow, 4);

  const eventRow = mixSheet.getRow(mRow++);
  eventRow.values = [
    'Event Mode',
    Number(analytics.modeBreakdown?.eventOrderCount || 0),
    Number(analytics.modeBreakdown?.eventSales || 0),
    Number(analytics.modeBreakdown?.eventPercent || 0) / 100,
  ];
  eventRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.INTEGER;
  eventRow.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  eventRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  styleDataRow(eventRow, 4, true);

  const modeEnd = mRow - 1;
  const modeTotalRow = mixSheet.getRow(mRow++);
  modeTotalRow.getCell(1).value = 'Consolidated Total';
  setFormulaCell(
    modeTotalRow.getCell(2),
    `SUM(B${modeStart}:B${modeEnd})`,
    count,
    EXCEL_NUM_FORMATS.INTEGER
  );
  setFormulaCell(
    modeTotalRow.getCell(3),
    `SUM(C${modeStart}:C${modeEnd})`,
    Number(analytics.modeBreakdown?.totalSales || gross),
    EXCEL_NUM_FORMATS.CURRENCY
  );
  modeTotalRow.getCell(4).value = 1;
  modeTotalRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  styleTotalRow(modeTotalRow, 4);
  mRow += 1;

  styleSectionHeaderRow(mixSheet, mRow++, '2. CHANNEL & FULFILLMENT BREAKDOWN', 4);
  const chanHeader = mixSheet.getRow(mRow++);
  chanHeader.values = ['Operational Channel', 'Order Count', 'Gross Revenue', 'Yield Share'];
  styleTableHeaderRow(chanHeader, 4);

  const chanStart = mRow;
  let chanCountSum = 0;
  let chanSalesSum = 0;
  channelEntries.forEach(([channel, data], idx) => {
    const r = mixSheet.getRow(mRow++);
    chanCountSum += Number(data.count || 0);
    chanSalesSum += Number(data.sales || 0);
    r.values = [
      sanitizeExcelText(channel.replace(/_/g, ' ')),
      Number(data.count || 0),
      Number(data.sales || 0),
      gross > 0 ? Number(data.sales || 0) / gross : 0,
    ];
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    r.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(4).numFmt = EXCEL_NUM_FORMATS.PERCENT;
    styleDataRow(r, 4, idx % 2 === 1);
  });

  if (channelEntries.length > 0) {
    const chanEnd = mRow - 1;
    const chanTotalRow = mixSheet.getRow(mRow);
    chanTotalRow.getCell(1).value = 'TOTAL CHANNELS';
    setFormulaCell(
      chanTotalRow.getCell(2),
      `SUM(B${chanStart}:B${chanEnd})`,
      chanCountSum,
      EXCEL_NUM_FORMATS.INTEGER
    );
    setFormulaCell(
      chanTotalRow.getCell(3),
      `SUM(C${chanStart}:C${chanEnd})`,
      chanSalesSum,
      EXCEL_NUM_FORMATS.CURRENCY
    );
    chanTotalRow.getCell(4).value = 1;
    chanTotalRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.PERCENT;
    styleTotalRow(chanTotalRow, 4);
  }

  const filename = `FINANCIAL_OVERVIEW_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}

const CHECKS_HEADERS = [
  'Receipt #',
  'Bill #',
  'Mode',
  'Date',
  'Time',
  'Channel',
  'Table / Ref',
  'Guest',
  'Cashier',
  'Tender',
  'Subtotal',
  'Discount',
  'Corkage',
  'VATable Sales',
  '12% VAT',
  'Service Charge',
  'Grand Total',
  'Items',
];

const CHECKS_WIDTHS = [14, 14, 10, 13, 10, 14, 16, 20, 16, 14, 14, 13, 12, 14, 13, 14, 15, 10];

export async function exportChecksRegisterToExcel(
  checks: SettledCheckItem[],
  filterLabel: string = 'All Checks'
): Promise<Uint8Array> {
  const sortedChecks = [...checks].sort(
    (a, b) =>
      new Date(a.settledAt).getTime() - new Date(b.settledAt).getTime() ||
      a.checkNumber.localeCompare(b.checkNumber)
  );

  const colCount = CHECKS_HEADERS.length; // 18
  const wb = createBrandedWorkbook();
  const sheet = addBrandedSheet(wb, 'Checks Register', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });
  setColumnWidths(sheet, CHECKS_WIDTHS);

  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — SETTLED CHECKS REGISTER`,
    `Scope: ${filterLabel} • Exported on ${new Date().toLocaleString()} • ${sortedChecks.length} Records`,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = CHECKS_HEADERS;
  styleTableHeaderRow(headerRow, colCount);

  const startRow = 5;
  let rowIdx = startRow;
  const colSums = new Array<number>(colCount + 1).fill(0);

  sortedChecks.forEach((chk, idx) => {
    const r = sheet.getRow(rowIdx++);
    const nums: Record<number, number> = {
      11: Number(chk.subtotal || 0),
      12: Number(chk.discountAmount || 0),
      13: Number(chk.corkageFee || 0),
      14: Number(chk.vatableSales || 0),
      15: Number(chk.vatAmount || 0),
      16: Number(chk.serviceCharge || 0),
      17: Number(chk.total || 0),
      18: Number(chk.itemsCount || 0),
    };

    r.values = [
      sanitizeExcelText(chk.checkNumber),
      sanitizeExcelText(chk.billNumber || '-'),
      sanitizeExcelText(chk.operatingMode || 'CAFE'),
      sanitizeExcelText(new Date(chk.settledAt).toLocaleDateString()),
      sanitizeExcelText(chk.timestamp),
      sanitizeExcelText(chk.orderType.toUpperCase()),
      sanitizeExcelText(chk.tableOrRef),
      sanitizeExcelText(chk.guestName),
      sanitizeExcelText(chk.cashierName),
      sanitizeExcelText(
        formatPaymentTenderLabel({
          paymentMethod: chk.paymentMethod,
          paymentChannel: chk.paymentChannel,
        })
      ),
      nums[11],
      nums[12],
      nums[13],
      nums[14],
      nums[15],
      nums[16],
      nums[17],
      nums[18],
    ];
    styleDataRow(r, colCount, idx % 2 === 1);
    for (let c = 11; c <= 17; c++) {
      r.getCell(c).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      colSums[c] += nums[c];
    }
    r.getCell(18).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    colSums[18] += nums[18];
  });

  if (sortedChecks.length > 0) {
    const endRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx);
    totalRow.getCell(1).value = `TOTALS (${sortedChecks.length} Checks)`;
    styleTotalRow(totalRow, colCount);
    for (let c = 11; c <= 18; c++) {
      const colLetter = sheet.getColumn(c).letter;
      const numFmt = c === 18 ? EXCEL_NUM_FORMATS.INTEGER : EXCEL_NUM_FORMATS.CURRENCY;
      setFormulaCell(
        totalRow.getCell(c),
        `SUM(${colLetter}${startRow}:${colLetter}${endRow})`,
        colSums[c],
        numFmt
      );
    }
  }

  const filename = `CHECKS_REGISTER_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}

const CASHLESS_HEADERS = [
  'Reference #',
  'Channel / Method',
  'Amount (PHP)',
  'Receipt #',
  'Mode',
  'Date',
  'Time',
  'Customer / Tab',
  'Table / Location',
  'Cashier / Server',
  'Payment Notes',
];

const CASHLESS_WIDTHS = [16, 16, 16, 14, 10, 13, 10, 20, 16, 16, 24];

export async function exportCashlessRegisterToExcel(
  transactions: SettledCheckItem[],
  filterLabel: string = 'All Cashless Transactions'
): Promise<Uint8Array> {
  const sortedTransactions = [...transactions].sort(
    (a, b) =>
      new Date(a.settledAt).getTime() - new Date(b.settledAt).getTime() ||
      a.checkNumber.localeCompare(b.checkNumber)
  );
  const totalAmount = sortedTransactions.reduce((acc, t) => acc + (t.total || 0), 0);

  const colCount = CASHLESS_HEADERS.length; // 11
  const wb = createBrandedWorkbook();
  const sheet = addBrandedSheet(wb, 'Cashless Payments', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });
  setColumnWidths(sheet, CASHLESS_WIDTHS);

  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — ONLINE & CASHLESS RECONCILIATION LEDGER`,
    `Scope: ${filterLabel} • Exported: ${new Date().toLocaleString()} • ${transactions.length} Transactions`,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = CASHLESS_HEADERS;
  styleTableHeaderRow(headerRow, colCount);

  const startRow = 5;
  let rowIdx = startRow;

  sortedTransactions.forEach((tx, idx) => {
    const r = sheet.getRow(rowIdx++);
    r.values = [
      sanitizeExcelText(tx.referenceNumber ? `#${tx.referenceNumber}` : 'N/A'),
      sanitizeExcelText(tx.paymentChannel || tx.paymentMethod),
      Number(tx.total || 0),
      sanitizeExcelText(tx.checkNumber),
      sanitizeExcelText(tx.operatingMode || 'CAFE'),
      sanitizeExcelText(new Date(tx.settledAt).toLocaleDateString()),
      sanitizeExcelText(tx.timestamp),
      sanitizeExcelText(tx.guestName),
      sanitizeExcelText(tx.tableOrRef),
      sanitizeExcelText(tx.cashierName),
      sanitizeExcelText(tx.notes || '-'),
    ];
    styleDataRow(r, colCount, idx % 2 === 1);
    r.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  });

  if (sortedTransactions.length > 0) {
    const endRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx);
    totalRow.getCell(1).value = 'TOTAL CASHLESS';
    totalRow.getCell(2).value = `${sortedTransactions.length} Transactions`;
    styleTotalRow(totalRow, colCount);
    setFormulaCell(
      totalRow.getCell(3),
      `SUM(C${startRow}:C${endRow})`,
      totalAmount,
      EXCEL_NUM_FORMATS.CURRENCY
    );
  }

  const filename = `CASHLESS_PAYMENTS_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}
