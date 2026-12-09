import type { AttendanceDailyLogEntry } from '../../presentation/views/attendance/attendance.types';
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
  styleTableHeaderRow,
  styleTotalRow,
} from './excelWorkbookCore';

export interface AttendanceExportItem {
  name: string;
  username: string;
  role: string;
  jobTitle?: string | null;
  isPosUser: boolean;
  status: string;
  clockIn?: string | null;
  clockOut?: string | null;
  regularHours: number;
  overtimeHours: number;
  hoursWorked: number;
  notes?: string | null;
  dailyHours?: Array<{ date: string; label: string; hoursWorked: number; isPresent: boolean }>;
}

export interface AttendanceExportTotals {
  presentCount: number;
  clockedInCount: number;
  completedCount: number;
  totalHoursLogged: number;
  regularHoursTotal: number;
  overtimeHoursTotal: number;
}

export async function exportDailyTimeRecordToExcel(params: {
  dateRangeLabel: string;
  isSingleDay: boolean;
  items: AttendanceExportItem[];
  totals: AttendanceExportTotals;
  dailyLogs?: AttendanceDailyLogEntry[];
}): Promise<Uint8Array> {
  const { dateRangeLabel, isSingleDay, items, totals, dailyLogs } = params;
  const dateCols = !isSingleDay && items[0]?.dailyHours ? items[0].dailyHours : [];
  const wb = createBrandedWorkbook();
  const subtitle = `Period: ${dateRangeLabel} • Generated on ${new Date().toLocaleString()} • Present Staff: ${totals.presentCount}`;

  // =========================================================================
  // SHEET 1: DTR Summary
  // =========================================================================
  const summaryHeaders = [
    'Staff Name',
    'Username',
    'Role / Job Title',
    'Type',
    'Shift Status',
    'Regular (h)',
    'Overtime (h)',
    'Total (h)',
    'Notes',
  ];
  const sCols = summaryHeaders.length; // 9
  const summarySheet = addBrandedSheet(wb, 'DTR Summary', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: sCols } },
  });
  setColumnWidths(summarySheet, [22, 16, 20, 15, 16, 14, 14, 14, 26]);
  addBrandBanner(
    summarySheet,
    `${VENUE_BRAND.venueNameUpper} — DAILY TIME RECORD (DTR) SUMMARY`,
    subtitle,
    sCols
  );

  const sHeaderRow = summarySheet.getRow(4);
  sHeaderRow.values = summaryHeaders;
  styleTableHeaderRow(sHeaderRow, sCols);

  const sStartRow = 5;
  let sRowIdx = sStartRow;
  items.forEach((item, idx) => {
    const r = summarySheet.getRow(sRowIdx++);
    r.values = [
      sanitizeExcelText(item.name),
      sanitizeExcelText(`@${item.username}`),
      sanitizeExcelText(item.role),
      item.isPosUser ? 'POS User' : 'Support Staff',
      sanitizeExcelText(item.status),
      Number(item.regularHours || 0),
      Number(item.overtimeHours || 0),
      0,
      sanitizeExcelText(item.notes || '—'),
    ];
    styleDataRow(r, sCols, idx % 2 === 1);
    r.getCell(6).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(7).numFmt = EXCEL_NUM_FORMATS.HOURS;
    setFormulaCell(
      r.getCell(8),
      `SUM(F${sRowIdx - 1}:G${sRowIdx - 1})`,
      Number(item.hoursWorked || 0),
      EXCEL_NUM_FORMATS.HOURS
    );
  });

  if (items.length > 0) {
    const sEndRow = sRowIdx - 1;
    const totalRow = summarySheet.getRow(sRowIdx++);
    totalRow.getCell(1).value = `TOTALS (Staff Present: ${totals.presentCount})`;
    styleTotalRow(totalRow, sCols);
    setFormulaCell(
      totalRow.getCell(6),
      `SUM(F${sStartRow}:F${sEndRow})`,
      Number(totals.regularHoursTotal || 0),
      EXCEL_NUM_FORMATS.HOURS
    );
    setFormulaCell(
      totalRow.getCell(7),
      `SUM(G${sStartRow}:G${sEndRow})`,
      Number(totals.overtimeHoursTotal || 0),
      EXCEL_NUM_FORMATS.HOURS
    );
    setFormulaCell(
      totalRow.getCell(8),
      `SUM(H${sStartRow}:H${sEndRow})`,
      Number(totals.totalHoursLogged || 0),
      EXCEL_NUM_FORMATS.HOURS
    );
  }

  sRowIdx += 1;
  const certHeader = summarySheet.getRow(sRowIdx++);
  certHeader.getCell(1).value = 'Daily Time Record Certification:';
  styleMetaLabelCell(certHeader.getCell(1));
  const certRow = summarySheet.getRow(sRowIdx);
  summarySheet.mergeCells(sRowIdx, 1, sRowIdx, 4);
  certRow.getCell(1).value = 'Prepared & Audited by (HR / Admin): _____________________________';
  summarySheet.mergeCells(sRowIdx, 5, sRowIdx, 9);
  certRow.getCell(5).value = 'Certified Correct (General Manager): _____________________________';
  certRow.height = 28;

  // =========================================================================
  // SHEET 2: Daily Punch Logs
  // =========================================================================
  if (dailyLogs !== undefined) {
    const punchHeaders = [
      'Date',
      'Staff Name',
      'Username',
      'Role / Job Title',
      'Shift Status',
      'First In',
      'Last Out',
      'Split Punches',
      'Regular (h)',
      'Overtime (h)',
      'Total (h)',
      'Notes',
    ];
    const pCols = punchHeaders.length; // 12
    const punchSheet = addBrandedSheet(wb, 'Daily Punch Logs', {
      freezeRow: 4,
      autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: pCols } },
    });
    setColumnWidths(punchSheet, [13, 22, 16, 18, 14, 12, 12, 28, 13, 13, 13, 26]);
    addBrandBanner(punchSheet, `${VENUE_BRAND.venueNameUpper} — DAILY PUNCH LOGS`, subtitle, pCols);

    const pHeaderRow = punchSheet.getRow(4);
    pHeaderRow.values = punchHeaders;
    styleTableHeaderRow(pHeaderRow, pCols);

    const pStartRow = 5;
    let pRowIdx = pStartRow;
    dailyLogs.forEach((log, idx) => {
      const r = punchSheet.getRow(pRowIdx++);
      r.values = [
        sanitizeExcelText(log.date),
        sanitizeExcelText(log.name),
        sanitizeExcelText(`@${log.username}`),
        sanitizeExcelText(log.role),
        sanitizeExcelText(log.status),
        log.firstIn ? sanitizeExcelText(log.firstIn) : '—',
        log.lastOut ? sanitizeExcelText(log.lastOut) : '—',
        sanitizeExcelText(log.splitPunches || '—'),
        Number(log.regularHours || 0),
        Number(log.overtimeHours || 0),
        0,
        sanitizeExcelText(log.notes || '—'),
      ];
      styleDataRow(r, pCols, idx % 2 === 1);
      r.getCell(9).numFmt = EXCEL_NUM_FORMATS.HOURS;
      r.getCell(10).numFmt = EXCEL_NUM_FORMATS.HOURS;
      setFormulaCell(
        r.getCell(11),
        `SUM(I${pRowIdx - 1}:J${pRowIdx - 1})`,
        Number(log.hoursWorked || 0),
        EXCEL_NUM_FORMATS.HOURS
      );
    });

    if (dailyLogs.length > 0) {
      const pEndRow = pRowIdx - 1;
      const pTotalRow = punchSheet.getRow(pRowIdx);
      pTotalRow.getCell(1).value = `TOTAL LOGGED HOURS (${dailyLogs.length} Records)`;
      styleTotalRow(pTotalRow, pCols);
      setFormulaCell(
        pTotalRow.getCell(9),
        `SUM(I${pStartRow}:I${pEndRow})`,
        Number(totals.regularHoursTotal || 0),
        EXCEL_NUM_FORMATS.HOURS
      );
      setFormulaCell(
        pTotalRow.getCell(10),
        `SUM(J${pStartRow}:J${pEndRow})`,
        Number(totals.overtimeHoursTotal || 0),
        EXCEL_NUM_FORMATS.HOURS
      );
      setFormulaCell(
        pTotalRow.getCell(11),
        `SUM(K${pStartRow}:K${pEndRow})`,
        Number(totals.totalHoursLogged || 0),
        EXCEL_NUM_FORMATS.HOURS
      );
    }
  } else {
    const punchHeaders = [
      'Staff Name',
      'Username',
      'Role / Job Title',
      'Shift Status',
      'Clock In',
      'Clock Out',
      'Total (h)',
      'Notes',
    ];
    const pCols = punchHeaders.length; // 8
    const punchSheet = addBrandedSheet(wb, 'Daily Punch Logs', {
      freezeRow: 4,
      autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: pCols } },
    });
    setColumnWidths(punchSheet, [22, 16, 20, 16, 15, 15, 14, 26]);
    addBrandBanner(punchSheet, `${VENUE_BRAND.venueNameUpper} — DAILY PUNCH LOGS`, subtitle, pCols);

    const pHeaderRow = punchSheet.getRow(4);
    pHeaderRow.values = punchHeaders;
    styleTableHeaderRow(pHeaderRow, pCols);

    const pStartRow = 5;
    let pRowIdx = pStartRow;
    items.forEach((item, idx) => {
      const r = punchSheet.getRow(pRowIdx++);
      r.values = [
        sanitizeExcelText(item.name),
        sanitizeExcelText(`@${item.username}`),
        sanitizeExcelText(item.role),
        sanitizeExcelText(item.status),
        item.clockIn ? sanitizeExcelText(item.clockIn) : '—',
        item.clockOut ? sanitizeExcelText(item.clockOut) : '—',
        Number(item.hoursWorked || 0),
        sanitizeExcelText(item.notes || '—'),
      ];
      styleDataRow(r, pCols, idx % 2 === 1);
      r.getCell(7).numFmt = EXCEL_NUM_FORMATS.HOURS;
    });

    if (items.length > 0) {
      const pEndRow = pRowIdx - 1;
      const pTotalRow = punchSheet.getRow(pRowIdx);
      pTotalRow.getCell(1).value = `TOTAL LOGGED HOURS (${items.length} Staff)`;
      styleTotalRow(pTotalRow, pCols);
      setFormulaCell(
        pTotalRow.getCell(7),
        `SUM(G${pStartRow}:G${pEndRow})`,
        Number(totals.totalHoursLogged || 0),
        EXCEL_NUM_FORMATS.HOURS
      );
    }
  }

  // =========================================================================
  // SHEET 3: Daily Hours Matrix (Multi-day ranges)
  // =========================================================================
  if (!isSingleDay && dateCols.length > 0) {
    const matrixHeaders = [
      'Staff Name',
      'Username',
      'Role / Job Title',
      ...dateCols.map((d) => sanitizeExcelText(d.label)),
      'Total (h)',
    ];
    const mCols = matrixHeaders.length;
    const matrixSheet = addBrandedSheet(wb, 'Daily Hours Matrix', {
      freezeRow: 4,
      autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: mCols } },
    });
    setColumnWidths(matrixSheet, [22, 16, 18, ...dateCols.map(() => 11), 14]);
    addBrandBanner(
      matrixSheet,
      `${VENUE_BRAND.venueNameUpper} — DAILY HOURS MATRIX`,
      subtitle,
      mCols
    );

    const mHeaderRow = matrixSheet.getRow(4);
    mHeaderRow.values = matrixHeaders;
    styleTableHeaderRow(mHeaderRow, mCols);

    const mStartRow = 5;
    let mRowIdx = mStartRow;
    const firstDateColLetter = matrixSheet.getColumn(4).letter;
    const lastDateColLetter = matrixSheet.getColumn(3 + dateCols.length).letter;

    items.forEach((item, idx) => {
      const r = matrixSheet.getRow(mRowIdx++);
      const dayValues = dateCols.map((_, dIdx) => {
        const d = item.dailyHours?.[dIdx];
        return d && d.isPresent ? Number(d.hoursWorked || 0) : 0;
      });
      r.values = [
        sanitizeExcelText(item.name),
        sanitizeExcelText(`@${item.username}`),
        sanitizeExcelText(item.role),
        ...dayValues,
        0,
      ];
      styleDataRow(r, mCols, idx % 2 === 1);
      for (let c = 4; c <= 3 + dateCols.length; c++) {
        r.getCell(c).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
      }
      const rowNum = mRowIdx - 1;
      setFormulaCell(
        r.getCell(mCols),
        `SUM(${firstDateColLetter}${rowNum}:${lastDateColLetter}${rowNum})`,
        Number(item.hoursWorked || 0),
        EXCEL_NUM_FORMATS.HOURS
      );
    });

    if (items.length > 0) {
      const mEndRow = mRowIdx - 1;
      const mTotalRow = matrixSheet.getRow(mRowIdx);
      mTotalRow.getCell(1).value = 'DAILY TOTALS';
      styleTotalRow(mTotalRow, mCols);
      for (let c = 4; c <= mCols; c++) {
        const colLetter = matrixSheet.getColumn(c).letter;
        const colSum = items.reduce((acc, item) => {
          if (c === mCols) return acc + Number(item.hoursWorked || 0);
          const d = item.dailyHours?.[c - 4];
          return acc + (d && d.isPresent ? Number(d.hoursWorked || 0) : 0);
        }, 0);
        setFormulaCell(
          mTotalRow.getCell(c),
          `SUM(${colLetter}${mStartRow}:${colLetter}${mEndRow})`,
          colSum,
          c === mCols ? EXCEL_NUM_FORMATS.HOURS : EXCEL_NUM_FORMATS.DECIMAL
        );
      }
    }
  }

  const cleanDate = dateRangeLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `DAILY_TIME_RECORD_${cleanDate}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}

/** @deprecated Use exportDailyTimeRecordToExcel */
export const exportAttendancePayrollToExcel = exportDailyTimeRecordToExcel;
