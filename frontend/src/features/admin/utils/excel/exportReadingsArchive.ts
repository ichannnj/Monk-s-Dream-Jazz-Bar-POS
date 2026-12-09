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
  ACCOUNTING_LABELS.grossSalesVatInc,
  'Discounts',
  ACCOUNTING_LABELS.totalSalesVatIncShort,
  'Cafe Sales',
  'Event Sales',
  'VATable Sales',
  '12% VAT',
  ACCOUNTING_LABELS.serviceCharge10,
  'Cash',
  'Card',
  'Digital',
  'Expected',
  'Counted',
  'Variance',
  'Tabs',
  'Notes',
];

const COL_WIDTHS = [
  12, 14, 11, 14, 18, 16, 14, 16, 15, 15, 16, 14, 15, 14, 14, 14, 15, 15, 14, 10, 26,
];

export async function exportReadingsArchiveToExcel(
  type: 'Z_READING' | 'Y_READING',
  records: Array<ZReadingRecord | YReadingRecord>
): Promise<Uint8Array> {
  const isZ = type === 'Z_READING';
  const title = isZ
    ? 'HISTORICAL DAILY Z-READINGS ARCHIVE'
    : 'HISTORICAL SHIFT HANDOVER (Y-REPORTS) ARCHIVE';

  const colCount = HEADERS.length; // 21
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

    const numericVals: Record<number, number> = {
      6: Number(r.gross_sales || 0),
      7: Number(r.discount_total || 0),
      8: Number(r.net_sales || 0),
      9: cafeSales,
      10: eventSales,
      11: Number(r.vatable_sales || 0),
      12: Number(r.vat_amount || 0),
      13: Number(r.service_charge || 0),
      14: Number(r.tender_cash || 0),
      15: Number(r.tender_card || 0),
      16: Number(r.tender_digital || 0),
      17: Number(r.expected_cash || 0),
      18: Number(r.counted_cash || 0),
      19: variance,
      20: Number(r.transaction_count || 0),
    };

    row.values = [
      `#${isZ ? r.z_number : r.y_number}`,
      sanitizeExcelText(new Date(r.closed_at).toLocaleDateString()),
      sanitizeExcelText(
        new Date(r.closed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      ),
      sanitizeExcelText(r.drawer_target),
      sanitizeExcelText(r.performed_by_name || r.outgoing_staff_name || 'Staff'),
      numericVals[6],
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
      sanitizeExcelText(r.notes || ''),
    ];

    styleDataRow(row, colCount, idx % 2 === 1);
    for (let c = 6; c <= 19; c++) {
      row.getCell(c).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      colSums[c] += numericVals[c];
    }
    row.getCell(20).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    colSums[20] += numericVals[20];
    styleStatusCell(row.getCell(19), variance !== 0);
  });

  if (records.length > 0) {
    const dataEndRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx);
    totalRow.getCell(1).value = `TOTALS (${records.length} Readings)`;
    styleTotalRow(totalRow, colCount);

    for (let c = 6; c <= 20; c++) {
      const colLetter = sheet.getColumn(c).letter;
      const numFmt = c === 20 ? EXCEL_NUM_FORMATS.INTEGER : EXCEL_NUM_FORMATS.CURRENCY;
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
