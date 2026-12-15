import type { ZReadingRecord, YReadingRecord } from '../../data/readings.api';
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
  styleStatusCell,
  styleTableHeaderRow,
  styleTotalRow,
} from './excelWorkbookCore';

const HEADERS = [
  'Reading #',
  'Date',
  'Time',
  'Drawer',
  'Performed By',
  'Receipt Range',
  ACCOUNTING_LABELS.grossSalesVatInc,
  'Discounts',
  ACCOUNTING_LABELS.totalSalesVatIncShort,
  'Cafe Sales',
  'Event Sales',
  'VATable Sales',
  '12% VAT',
  'VAT-Exempt Sales',
  ACCOUNTING_LABELS.serviceCharge10,
  'Band Door Charge',
  'Venue Door Charge',
  'Cash',
  'Card',
  'GCash',
  'Bank Transfer (QR)',
  'Other Digital',
  'Delivery',
  'Expected',
  'Counted',
  'Variance',
  'Tabs',
  'Notes',
];

const COL_WIDTHS = [
  12, 14, 11, 14, 18, 22, 16, 14, 16, 15, 15, 16, 14, 16, 15, 16, 16, 14, 14, 14, 17, 14, 14, 15,
  15, 14, 10, 26,
];

export async function exportReadingsArchiveToExcel(
  type: 'Z_READING' | 'Y_READING',
  records: Array<ZReadingRecord | YReadingRecord>
): Promise<Uint8Array> {
  const isZ = type === 'Z_READING';
  const title = isZ
    ? 'HISTORICAL DAILY Z-READINGS ARCHIVE'
    : 'HISTORICAL SHIFT HANDOVER (Y-REPORTS) ARCHIVE';

  const colCount = HEADERS.length; // 28
  const wb = createBrandedWorkbook();
  const sheet = addBrandedSheet(wb, 'Readings Archive', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });
  setColumnWidths(sheet, COL_WIDTHS);

  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — ${title}`,
    `Exported on ${new Date().toLocaleString()} • Official POS Fiscal Audit Trail`,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = HEADERS;
  styleTableHeaderRow(headerRow, colCount);

  const dataStartRow = 5;
  let rowIdx = dataStartRow;

  const colSums = new Array<number>(colCount + 1).fill(0);

  records.forEach((r: any, idx: number) => {
    const row = sheet.getRow(rowIdx++);
    const cafeSales = Number(r.cafe_sales ?? r.cafe_net_sales ?? 0);
    const eventSales = Number(r.event_sales ?? r.event_net_sales ?? 0);
    const variance = Number(r.variance ?? 0);
    const tenderDigital = Number(r.tender_digital || 0);
    const tenderGcash = Number(r.tender_gcash || 0);
    const tenderBank = Number(r.tender_bank_transfer || 0);
    const hasSplit = tenderGcash > 0 || tenderBank > 0;
    const tenderOtherDigital = hasSplit ? Number(r.tender_digital_other || 0) : tenderDigital;
    const receiptRange =
      r.first_receipt_no && r.last_receipt_no
        ? `${r.first_receipt_no} – ${r.last_receipt_no}`
        : r.first_receipt_no || 'N/A';

    const numericVals: Record<number, number> = {
      7: Number(r.gross_sales || 0),
      8: Number(r.discount_total || 0),
      9: Number(r.net_sales || 0),
      10: cafeSales,
      11: eventSales,
      12: Number(r.vatable_sales || 0),
      13: Number(r.vat_amount || 0),
      14: Number(r.vat_exempt_sales || 0),
      15: Number(r.service_charge || 0),
      16: Number(r.door_charge_band_share || 0),
      17: Number(r.door_charge_venue_share || 0),
      18: Number(r.tender_cash || 0),
      19: Number(r.tender_card || 0),
      20: tenderGcash,
      21: tenderBank,
      22: tenderOtherDigital,
      23: Number(r.tender_delivery || 0),
      24: Number(r.expected_cash || 0),
      25: Number(r.counted_cash || 0),
      26: variance,
      27: Number(r.transaction_count || 0),
    };

    row.values = [
      `#${isZ ? r.z_number : r.y_number}`,
      sanitizeExcelText(new Date(r.closed_at).toLocaleDateString()),
      sanitizeExcelText(
        new Date(r.closed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      ),
      sanitizeExcelText(r.drawer_target),
      sanitizeExcelText(r.performed_by_name || r.outgoing_staff_name || 'Staff'),
      sanitizeExcelText(receiptRange),
      numericVals[7],
      numericVals[8],
      numericVals[9],
      numericVals[10],
      numericVals[11],
      numericVals[12],
      numericVals[13],
      numericVals[14],
      numericVals[15],
      numericVals[16],
      numericVals[17],
      numericVals[18],
      numericVals[19],
      numericVals[20],
      numericVals[21],
      numericVals[22],
      numericVals[23],
      numericVals[24],
      numericVals[25],
      numericVals[26],
      numericVals[27],
      sanitizeExcelText(r.notes || ''),
    ];

    styleDataRow(row, colCount, idx % 2 === 1);
    for (let c = 7; c <= 26; c++) {
      row.getCell(c).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      colSums[c] += numericVals[c];
    }
    row.getCell(27).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    colSums[27] += numericVals[27];
    styleStatusCell(row.getCell(26), variance !== 0);
  });

  if (records.length > 0) {
    const dataEndRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx);
    totalRow.getCell(1).value = `TOTALS (${records.length} Readings)`;
    styleTotalRow(totalRow, colCount);

    for (let c = 7; c <= 27; c++) {
      const colLetter = sheet.getColumn(c).letter;
      const numFmt = c === 27 ? EXCEL_NUM_FORMATS.INTEGER : EXCEL_NUM_FORMATS.CURRENCY;
      setFormulaCell(
        totalRow.getCell(c),
        `SUM(${colLetter}${dataStartRow}:${colLetter}${dataEndRow})`,
        colSums[c],
        numFmt
      );
    }
  }

  const filename = `${type}_ARCHIVE_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}
