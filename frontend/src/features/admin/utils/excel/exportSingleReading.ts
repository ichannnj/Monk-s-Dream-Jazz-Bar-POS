import type { ReadingData } from '../../data/readings.api';
import { ACCOUNTING_LABELS, VENUE_BRAND } from '@monks/shared';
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
  styleStatusCell,
  styleTableHeaderRow,
  styleTotalRow,
} from './excelWorkbookCore';

export async function exportSingleReadingToExcel(reading: ReadingData): Promise<Uint8Array> {
  const isZ = reading.reading_type === 'Z_READING';
  const isY = reading.reading_type === 'Y_READING';
  const title = isZ
    ? `SHIFT Z-READING #${reading.z_number || 1}`
    : isY
      ? `SHIFT HANDOVER Y-READING #${reading.y_number || 1}`
      : 'MID-SHIFT X-READING (INTERIM)';

  const drawerScopeLabel =
    reading.drawer_target === 'bar'
      ? 'Bar Station Till'
      : reading.drawer_target === 'main'
        ? 'Main Floor Till'
        : 'Consolidated Venue (All Tills)';

  const openedAtStr = new Date(reading.opened_at).toLocaleString();
  const closedAtStr = new Date(
    reading.generated_at || reading.closed_at || Date.now()
  ).toLocaleString();
  const managerName = reading.performed_by_name || reading.outgoing_staff_name || 'Manager';

  const wb = createBrandedWorkbook();

  // =========================================================================
  // SHEET 1: Executive Summary
  // =========================================================================
  const summarySheet = addBrandedSheet(wb, 'Executive Summary', { landscape: false });
  setColumnWidths(summarySheet, [38, 22, 24]);
  let rowIdx = addBrandBanner(
    summarySheet,
    VENUE_BRAND.venueNameUpper,
    `${title} — OFFICIAL FISCAL AUDIT`,
    3
  );
  rowIdx += 1; // blank spacer

  const metaRows: Array<[string, string]> = [
    ['Drawer / Till Scope:', drawerScopeLabel],
    ['Audit Period Start:', openedAtStr],
    ['Generated / Closed At:', closedAtStr],
    ['Accountable Staff / Manager:', managerName],
    [
      'Invoice Reference Sequence:',
      `${reading.first_receipt_no || 'N/A'} to ${reading.last_receipt_no || 'N/A'}`,
    ],
    ['Settled Transactions:', `${reading.transaction_count} tabs`],
  ];
  for (const [label, val] of metaRows) {
    const r = summarySheet.getRow(rowIdx);
    r.getCell(1).value = label;
    styleMetaLabelCell(r.getCell(1));
    summarySheet.mergeCells(rowIdx, 2, rowIdx, 3);
    r.getCell(2).value = sanitizeExcelText(val);
    r.height = 19;
    rowIdx++;
  }
  rowIdx += 1;

  // Section 1: Sales & Revenue Waterfall
  styleSectionHeaderRow(summarySheet, rowIdx++, '1. SALES & REVENUE WATERFALL', 3);

  const grossRowIdx = rowIdx;
  const grossRow = summarySheet.getRow(rowIdx++);
  grossRow.getCell(1).value = ACCOUNTING_LABELS.grossSalesVatInc;
  grossRow.getCell(2).value = Number(reading.gross_sales || 0);
  grossRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(grossRow, 3);

  const discRowIdx = rowIdx;
  const discRow = summarySheet.getRow(rowIdx++);
  discRow.getCell(1).value = `${ACCOUNTING_LABELS.discountsAndComps} (-)`;
  discRow.getCell(2).value = -Number(reading.discount_total || 0);
  discRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(discRow, 3, true);

  const netRow = summarySheet.getRow(rowIdx++);
  netRow.getCell(1).value = ACCOUNTING_LABELS.totalSalesVatInc;
  setFormulaCell(
    netRow.getCell(2),
    `SUM(B${grossRowIdx}:B${discRowIdx})`,
    Number(reading.net_sales || 0),
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleTotalRow(netRow, 3);
  rowIdx += 1;

  // Section 2: VAT & Service Charge
  styleSectionHeaderRow(summarySheet, rowIdx++, '2. VAT & SERVICE CHARGE COLLECTIONS', 3);
  const taxRows: Array<[string, number, string?]> = [
    ['VATable Sales (Net of VAT & SC)', Number(reading.vatable_sales || 0)],
    ['12% Value-Added Tax (VAT)', Number(reading.vat_amount || 0)],
    ['VAT-Exempt Sales', Number(reading.vat_exempt_sales || 0)],
    [ACCOUNTING_LABELS.serviceCharge10, Number(reading.service_charge || 0)],
  ];
  if ((reading.corkage_total ?? 0) > 0) {
    taxRows.push(['Corkage Fees', Number(reading.corkage_total || 0)]);
  }
  if ((reading.tip_total ?? 0) > 0) {
    taxRows.push(['Staff Tips', Number(reading.tip_total || 0)]);
  }
  if ((reading.door_charge_gross ?? 0) > 0) {
    taxRows.push([
      ACCOUNTING_LABELS.doorChargeBandShare,
      Number(reading.door_charge_band_share || 0),
      `${reading.door_charge_tickets || 0} tickets`,
    ]);
    taxRows.push([
      ACCOUNTING_LABELS.doorChargeVenueShare,
      Number(reading.door_charge_venue_share || 0),
    ]);
  }
  if ((reading.void_count ?? 0) > 0) {
    taxRows.push([`Voided Items (${reading.void_count} items)`, Number(reading.void_amount || 0)]);
  }

  taxRows.forEach(([label, val, note], idx) => {
    const r = summarySheet.getRow(rowIdx++);
    r.getCell(1).value = label;
    r.getCell(2).value = val;
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    if (note) r.getCell(3).value = sanitizeExcelText(note);
    styleDataRow(r, 3, idx % 2 === 1);
  });

  rowIdx += 1;
  const sigHeader = summarySheet.getRow(rowIdx++);
  sigHeader.getCell(1).value = 'Audit Verification & Sign-off:';
  styleMetaLabelCell(sigHeader.getCell(1));
  const sigRow = summarySheet.getRow(rowIdx);
  sigRow.getCell(1).value = 'Cashier Signature: __________________________';
  summarySheet.mergeCells(rowIdx, 2, rowIdx, 3);
  sigRow.getCell(2).value = 'Manager Signature: __________________________';
  sigRow.height = 28;

  // =========================================================================
  // SHEET 2: Department & Mode Sales
  // =========================================================================
  const deptSheet = addBrandedSheet(wb, 'Department & Mode Sales');
  setColumnWidths(deptSheet, [28, 18, 16, 20]);
  let dRow = addBrandBanner(
    deptSheet,
    VENUE_BRAND.venueNameUpper,
    `${title} — DEPARTMENT & OPERATING MODE BREAKDOWN`,
    4
  );
  dRow += 1;

  styleSectionHeaderRow(deptSheet, dRow++, '1. OPERATING MODE REVENUE SPLIT', 4);
  const modeHeader = deptSheet.getRow(dRow++);
  modeHeader.values = ['Operating Mode', 'Settled Tabs', 'Share %', 'Sales (VAT-Inc)'];
  styleTableHeaderRow(modeHeader, 4);

  const cafeSales = Number(reading.cafe_sales || 0);
  const eventSales = Number(reading.event_sales || 0);
  const modeTotal = cafeSales + eventSales;
  const modeStart = dRow;

  const cafeRow = deptSheet.getRow(dRow++);
  cafeRow.values = [
    'Cafe Mode',
    Number(reading.cafe_tx_count || 0),
    modeTotal > 0 ? cafeSales / modeTotal : 0,
    cafeSales,
  ];
  cafeRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.INTEGER;
  cafeRow.getCell(3).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  cafeRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(cafeRow, 4);

  const eventRow = deptSheet.getRow(dRow++);
  eventRow.values = [
    'Event Mode',
    Number(reading.event_tx_count || 0),
    modeTotal > 0 ? eventSales / modeTotal : 0,
    eventSales,
  ];
  eventRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.INTEGER;
  eventRow.getCell(3).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  eventRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
  styleDataRow(eventRow, 4, true);

  const modeEnd = dRow - 1;
  const modeTotalRow = deptSheet.getRow(dRow++);
  modeTotalRow.getCell(1).value = 'Total Operating Modes';
  setFormulaCell(
    modeTotalRow.getCell(2),
    `SUM(B${modeStart}:B${modeEnd})`,
    Number(reading.cafe_tx_count || 0) + Number(reading.event_tx_count || 0),
    EXCEL_NUM_FORMATS.INTEGER
  );
  modeTotalRow.getCell(3).value = 1;
  modeTotalRow.getCell(3).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  setFormulaCell(
    modeTotalRow.getCell(4),
    `SUM(D${modeStart}:D${modeEnd})`,
    modeTotal,
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleTotalRow(modeTotalRow, 4);
  dRow += 1;

  // Section 2: Department Breakdown
  styleSectionHeaderRow(deptSheet, dRow++, '2. DEPARTMENT & CATEGORY SALES', 4);
  const deptHeader = deptSheet.getRow(dRow++);
  deptHeader.values = ['Category', 'Station', 'Items Sold', 'Gross Sales'];
  styleTableHeaderRow(deptHeader, 4);

  const depts = reading.department_breakdown || [];
  if (depts.length === 0) {
    const emptyRow = deptSheet.getRow(dRow++);
    emptyRow.values = ['No department breakdown telemetry recorded', '—', 0, 0];
    emptyRow.getCell(3).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    emptyRow.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(emptyRow, 4);
  } else {
    const deptStart = dRow;
    let totalItems = 0;
    let totalGross = 0;
    depts.forEach((item, idx) => {
      const r = deptSheet.getRow(dRow++);
      totalItems += Number(item.item_count || 0);
      totalGross += Number(item.gross_sales || 0);
      r.values = [
        sanitizeExcelText(item.category),
        sanitizeExcelText(item.station.toUpperCase()),
        Number(item.item_count || 0),
        Number(item.gross_sales || 0),
      ];
      r.getCell(3).numFmt = EXCEL_NUM_FORMATS.INTEGER;
      r.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      styleDataRow(r, 4, idx % 2 === 1);
    });
    const deptEnd = dRow - 1;
    const deptTotalRow = deptSheet.getRow(dRow++);
    deptTotalRow.getCell(1).value = 'TOTAL DEPARTMENT SALES';
    setFormulaCell(
      deptTotalRow.getCell(3),
      `SUM(C${deptStart}:C${deptEnd})`,
      totalItems,
      EXCEL_NUM_FORMATS.INTEGER
    );
    setFormulaCell(
      deptTotalRow.getCell(4),
      `SUM(D${deptStart}:D${deptEnd})`,
      totalGross,
      EXCEL_NUM_FORMATS.CURRENCY
    );
    styleTotalRow(deptTotalRow, 4);
  }

  // =========================================================================
  // SHEET 3: Tenders & Cash Drawer
  // =========================================================================
  const cashSheet = addBrandedSheet(wb, 'Tenders & Cash Drawer');
  setColumnWidths(cashSheet, [34, 20, 22, 22, 20]);
  let cRow = addBrandBanner(
    cashSheet,
    VENUE_BRAND.venueNameUpper,
    `${title} — TENDERS & CASH DRAWER RECONCILIATION`,
    5
  );
  cRow += 1;

  styleSectionHeaderRow(cashSheet, cRow++, '1. PAYMENT TENDER BREAKDOWN', 5);
  const tenderStart = cRow;
  const hasDigitalSplit =
    Number(reading.tender_gcash || 0) > 0 || Number(reading.tender_bank_transfer || 0) > 0;
  const tenders: Array<[string, number]> = [
    ['Cash Payments', Number(reading.tender_cash || 0)],
    ['Credit / Debit Card', Number(reading.tender_card || 0)],
    ...(hasDigitalSplit
      ? ([
          ['GCash', Number(reading.tender_gcash || 0)],
          ['Bank Transfer (QR)', Number(reading.tender_bank_transfer || 0)],
          ...(Number(reading.tender_digital_other || 0) > 0
            ? ([['Legacy / Other Digital', Number(reading.tender_digital_other || 0)]] as Array<
                [string, number]
              >)
            : []),
        ] as Array<[string, number]>)
      : ([['Digital Wallets (GCash / Maya)', Number(reading.tender_digital || 0)]] as Array<
          [string, number]
        >)),
    ['Online Delivery (GrabFood / Foodpanda)', Number(reading.tender_delivery || 0)],
  ];
  tenders.forEach(([label, val], idx) => {
    const r = cashSheet.getRow(cRow++);
    r.getCell(1).value = label;
    r.getCell(2).value = val;
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(r, 5, idx % 2 === 1);
  });
  const tenderEnd = cRow - 1;
  const tenderTotalRow = cashSheet.getRow(cRow++);
  tenderTotalRow.getCell(1).value = 'Total Tender Collected';
  setFormulaCell(
    tenderTotalRow.getCell(2),
    `SUM(B${tenderStart}:B${tenderEnd})`,
    Number(reading.total_tender || 0),
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleTotalRow(tenderTotalRow, 5);
  cRow += 1;

  styleSectionHeaderRow(cashSheet, cRow++, '2. CASH DRAWER RECONCILIATION', 5);
  const drawerStart = cRow;
  const drawerItems: Array<[string, number]> = [
    ['Opening Shift Float (+)', Number(reading.opening_float || 0)],
    ['Cash Sales Intake (+)', Number(reading.tender_cash || 0)],
    ['Petty Cash In (+)', Number(reading.cash_in || 0)],
    ['Petty Cash Out (-)', -Number(reading.cash_out || 0)],
    ['Safe Drops / Cash Pickups (-)', -Number(reading.safe_drops || 0)],
  ];
  drawerItems.forEach(([label, val], idx) => {
    const r = cashSheet.getRow(cRow++);
    r.getCell(1).value = label;
    r.getCell(2).value = val;
    r.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(r, 5, idx % 2 === 1);
  });
  const drawerEnd = cRow - 1;
  const expectedRowIdx = cRow;
  const expectedRow = cashSheet.getRow(cRow++);
  expectedRow.getCell(1).value = 'System Calculated Expected Cash';
  setFormulaCell(
    expectedRow.getCell(2),
    `SUM(B${drawerStart}:B${drawerEnd})`,
    Number(reading.expected_cash || 0),
    EXCEL_NUM_FORMATS.CURRENCY
  );
  styleTotalRow(expectedRow, 5);

  if (reading.counted_cash !== undefined) {
    const countedRowIdx = cRow;
    const countedRow = cashSheet.getRow(cRow++);
    countedRow.getCell(1).value = 'Physical Cash Counted in Drawer';
    countedRow.getCell(2).value = Number(reading.counted_cash || 0);
    countedRow.getCell(2).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    styleDataRow(countedRow, 5);

    const varRow = cashSheet.getRow(cRow++);
    varRow.getCell(1).value = 'Variance (Over / Short)';
    const varianceVal = Number(reading.variance ?? reading.counted_cash - reading.expected_cash);
    setFormulaCell(
      varRow.getCell(2),
      `B${countedRowIdx}-B${expectedRowIdx}`,
      varianceVal,
      EXCEL_NUM_FORMATS.CURRENCY
    );
    styleTotalRow(varRow, 5);
    styleStatusCell(varRow.getCell(2), varianceVal !== 0);
  }

  const movements = reading.cash_movements || [];
  if (movements.length > 0) {
    cRow += 1;
    styleSectionHeaderRow(cashSheet, cRow++, '3. CASH DRAWER MOVEMENTS LOG', 5);
    const movHeader = cashSheet.getRow(cRow++);
    movHeader.values = ['Time', 'Action', 'Amount', 'Reason', 'Staff'];
    styleTableHeaderRow(movHeader, 5);

    movements.forEach((m, idx) => {
      const r = cashSheet.getRow(cRow++);
      r.values = [
        new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        sanitizeExcelText(m.action_type),
        Number(m.amount || 0),
        sanitizeExcelText(m.reason),
        sanitizeExcelText(m.performed_by_name),
      ];
      r.getCell(3).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      styleDataRow(r, 5, idx % 2 === 1);
    });
  }

  const filename = `${reading.reading_type}_${reading.drawer_target}_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}
