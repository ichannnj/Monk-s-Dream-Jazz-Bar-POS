import ExcelJS from 'exceljs';
import type { AttendanceDailyLogEntry } from '../../presentation/views/attendance/attendance.types';
import { enumerateDatesInRange } from '../../presentation/views/attendance/attendanceDateUtils';
import {
  buildEmployeeDtrTimeline,
  getManilaDayInfo,
  groupDatesIntoMonSunWeeks,
  type MonSunWeekGroup,
} from '../../presentation/views/attendance/dtrReportMetrics';
import { VENUE_BRAND } from '@monks/shared';
import {
  EXCEL_BRAND_COLORS,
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
  styleSubtotalRow,
  styleSuperHeaderCell,
  styleTableHeaderRow,
  styleTotalRow,
  styleWeekendDataRow,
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

const round2 = (v: number): number => Math.round(v * 100) / 100;

export async function exportDailyTimeRecordToExcel(params: {
  dateRangeLabel: string;
  startDate?: string;
  endDate?: string;
  isSingleDay: boolean;
  items: AttendanceExportItem[];
  totals: AttendanceExportTotals;
  dailyLogs?: AttendanceDailyLogEntry[];
}): Promise<Uint8Array> {
  const { dateRangeLabel, startDate, endDate, isSingleDay, items, totals, dailyLogs = [] } = params;

  const fallbackDates = items[0]?.dailyHours?.map((d) => d.date) || [];
  const calendarDates =
    !isSingleDay && startDate && endDate
      ? enumerateDatesInRange(startDate, endDate, 31)
      : !isSingleDay
        ? fallbackDates
        : startDate
          ? [startDate]
          : [];

  const weeks: MonSunWeekGroup[] = !isSingleDay ? groupDatesIntoMonSunWeeks(calendarDates) : [];
  const has1stHalf = calendarDates.some((d) => getManilaDayInfo(d).halfMonth === '1st');
  const has2ndHalf = calendarDates.some((d) => getManilaDayInfo(d).halfMonth === '2nd');
  const showCutoffs = !isSingleDay && has1stHalf && has2ndHalf;

  const logsByUsername = new Map<string, AttendanceDailyLogEntry[]>();
  dailyLogs.forEach((log) => {
    const list = logsByUsername.get(log.username) || [];
    list.push(log);
    logsByUsername.set(log.username, list);
  });

  const wb = createBrandedWorkbook();
  const subtitle = `Period: ${dateRangeLabel} • Manila 6:00 AM Business Day • Generated ${new Date().toLocaleString()}`;

  buildDtrSummarySheet({
    wb,
    subtitle,
    isSingleDay,
    items,
    totals,
    weeks,
    showCutoffs,
    logsByUsername,
    calendarDates,
  });

  buildDailyPunchLogsSheet({
    wb,
    subtitle,
    isSingleDay,
    items,
    totals,
    dailyLogs,
  });

  if (!isSingleDay && calendarDates.length > 0) {
    buildDailyHoursMatrixSheet({
      wb,
      subtitle,
      items,
      weeks,
      calendarDates,
      showCutoffs,
    });
  }

  buildPerEmployeeDtrSheet({
    wb,
    dateRangeLabel,
    subtitle,
    items,
    dailyLogs,
    calendarDates,
  });

  const cleanDate = dateRangeLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `DAILY_TIME_RECORD_${cleanDate}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}

function buildDtrSummarySheet(params: {
  wb: ExcelJS.Workbook;
  subtitle: string;
  isSingleDay: boolean;
  items: AttendanceExportItem[];
  totals: AttendanceExportTotals;
  weeks: MonSunWeekGroup[];
  showCutoffs: boolean;
  logsByUsername: Map<string, AttendanceDailyLogEntry[]>;
  calendarDates: string[];
}): void {
  const {
    wb,
    subtitle,
    isSingleDay,
    items,
    totals,
    weeks,
    showCutoffs,
    logsByUsername,
    calendarDates,
  } = params;

  const weekHeaders = !isSingleDay ? weeks.map((w) => `${w.shortLabel} (h)`) : [];
  const cutoffHeaders = showCutoffs ? ['1st–15th (h)', '16th–End (h)'] : [];

  const headers = [
    'Staff Name',
    'Username',
    'Role / Job Title',
    'Type',
    'Days Worked',
    'Absent',
    ...weekHeaders,
    ...cutoffHeaders,
    'Regular (h)',
    'Overtime (h)',
    'Night Diff (h)',
    'Late (m)',
    'Undertime (m)',
    'Total (h)',
    'Notes',
  ];

  const colCount = headers.length;
  const sheet = addBrandedSheet(wb, 'DTR Summary', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });

  const widths = [
    22,
    15,
    19,
    14,
    12,
    10,
    ...weekHeaders.map(() => 12),
    ...cutoffHeaders.map(() => 13),
    13,
    13,
    14,
    11,
    13,
    14,
    24,
  ];
  setColumnWidths(sheet, widths);

  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — DAILY TIME RECORD (DTR) SUMMARY`,
    subtitle,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = headers;
  styleTableHeaderRow(headerRow, colCount);

  const regColIdx = 7 + weekHeaders.length + cutoffHeaders.length;
  const otColIdx = regColIdx + 1;
  const ndColIdx = regColIdx + 2;
  const lateColIdx = regColIdx + 3;
  const utColIdx = regColIdx + 4;
  const totalColIdx = regColIdx + 5;

  const startRow = 5;
  let rowIdx = startRow;

  items.forEach((item, idx) => {
    const userLogs = logsByUsername.get(item.username) || [];
    const daysWorked =
      userLogs.length > 0
        ? userLogs.filter((l) => l.status !== 'Absent').length
        : item.hoursWorked > 0
          ? 1
          : 0;
    const totalDaysInRange = Math.max(calendarDates.length, 1);
    const absentDays = Math.max(0, totalDaysInRange - daysWorked);

    const weekSums = weeks.map((w) => {
      const dateSet = new Set(w.dates.map((d) => d.isoDate));
      return round2(
        (item.dailyHours || [])
          .filter((d) => dateSet.has(d.date) && d.isPresent)
          .reduce((s, d) => s + Number(d.hoursWorked || 0), 0)
      );
    });

    const firstHalfSum = round2(
      (item.dailyHours || [])
        .filter((d) => getManilaDayInfo(d.date).halfMonth === '1st' && d.isPresent)
        .reduce((s, d) => s + Number(d.hoursWorked || 0), 0)
    );
    const secondHalfSum = round2(
      (item.dailyHours || [])
        .filter((d) => getManilaDayInfo(d.date).halfMonth === '2nd' && d.isPresent)
        .reduce((s, d) => s + Number(d.hoursWorked || 0), 0)
    );

    const ndTotal = round2(userLogs.reduce((s, l) => s + Number(l.nightDiffHours || 0), 0));
    const lateTotal = userLogs.reduce((s, l) => s + Number(l.lateMinutes || 0), 0);
    const utTotal = userLogs.reduce((s, l) => s + Number(l.undertimeMinutes || 0), 0);

    const r = sheet.getRow(rowIdx++);
    r.values = [
      sanitizeExcelText(item.name),
      sanitizeExcelText(`@${item.username}`),
      sanitizeExcelText(item.role),
      item.isPosUser ? 'POS User' : 'Support Staff',
      daysWorked,
      absentDays,
      ...weekSums,
      ...(showCutoffs ? [firstHalfSum, secondHalfSum] : []),
      Number(item.regularHours || 0),
      Number(item.overtimeHours || 0),
      ndTotal,
      lateTotal,
      utTotal,
      0,
      sanitizeExcelText(item.notes || '—'),
    ];
    styleDataRow(r, colCount, idx % 2 === 1);
    r.getCell(5).numFmt = EXCEL_NUM_FORMATS.INTEGER;
    r.getCell(6).numFmt = EXCEL_NUM_FORMATS.INTEGER;

    for (let c = 7; c < regColIdx; c++) {
      r.getCell(c).numFmt = EXCEL_NUM_FORMATS.HOURS;
    }
    r.getCell(regColIdx).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(otColIdx).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(ndColIdx).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(lateColIdx).numFmt = EXCEL_NUM_FORMATS.MINUTES;
    r.getCell(utColIdx).numFmt = EXCEL_NUM_FORMATS.MINUTES;

    const regLetter = sheet.getColumn(regColIdx).letter;
    const otLetter = sheet.getColumn(otColIdx).letter;
    const currentRow = rowIdx - 1;
    setFormulaCell(
      r.getCell(totalColIdx),
      `SUM(${regLetter}${currentRow}:${otLetter}${currentRow})`,
      Number(item.hoursWorked || 0),
      EXCEL_NUM_FORMATS.HOURS
    );
  });

  if (items.length > 0) {
    const endRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx++);
    totalRow.getCell(1).value = `TOTALS (Staff Present: ${totals.presentCount})`;
    styleTotalRow(totalRow, colCount);

    for (let c = 5; c <= totalColIdx; c++) {
      const colLetter = sheet.getColumn(c).letter;
      const fmt =
        c === 5 || c === 6
          ? EXCEL_NUM_FORMATS.INTEGER
          : c === lateColIdx || c === utColIdx
            ? EXCEL_NUM_FORMATS.MINUTES
            : EXCEL_NUM_FORMATS.HOURS;
      setFormulaCell(
        totalRow.getCell(c),
        `SUM(${colLetter}${startRow}:${colLetter}${endRow})`,
        undefined,
        fmt
      );
    }
  }

  rowIdx += 1;
  const certHeader = sheet.getRow(rowIdx++);
  certHeader.getCell(1).value = 'Daily Time Record Certification (DOLE Compliance):';
  styleMetaLabelCell(certHeader.getCell(1));
  const certRow = sheet.getRow(rowIdx);
  sheet.mergeCells(rowIdx, 1, rowIdx, Math.min(5, colCount));
  certRow.getCell(1).value = 'Prepared & Audited by (HR / Admin): _____________________________';
  if (colCount >= 6) {
    sheet.mergeCells(rowIdx, 6, rowIdx, colCount);
    certRow.getCell(6).value = 'Certified Correct (General Manager): _____________________________';
  }
  certRow.height = 28;
}

function buildDailyPunchLogsSheet(params: {
  wb: ExcelJS.Workbook;
  subtitle: string;
  isSingleDay: boolean;
  items: AttendanceExportItem[];
  totals: AttendanceExportTotals;
  dailyLogs: AttendanceDailyLogEntry[];
}): void {
  const { wb, subtitle, isSingleDay, items, totals, dailyLogs } = params;

  if (dailyLogs.length === 0 && items.length > 0 && isSingleDay) {
    const headers = [
      'Staff Name',
      'Username',
      'Role / Job Title',
      'Shift Status',
      'Clock In',
      'Clock Out',
      'Total (h)',
      'Notes',
    ];
    const pCols = headers.length;
    const sheet = addBrandedSheet(wb, 'Daily Punch Logs', {
      freezeRow: 4,
      autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: pCols } },
    });
    setColumnWidths(sheet, [22, 16, 20, 16, 15, 15, 14, 26]);
    addBrandBanner(sheet, `${VENUE_BRAND.venueNameUpper} — DAILY PUNCH LOGS`, subtitle, pCols);
    const hRow = sheet.getRow(4);
    hRow.values = headers;
    styleTableHeaderRow(hRow, pCols);

    let rIdx = 5;
    items.forEach((item, idx) => {
      const r = sheet.getRow(rIdx++);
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
    return;
  }

  const headers = [
    'Date',
    'Day',
    'Staff Name',
    'Username',
    'Role / Job Title',
    'Shift Status',
    'First In',
    'Last Out',
    'Split Punches',
    'Regular (h)',
    'Overtime (h)',
    'Night Diff (h)',
    'Late (m)',
    'Undertime (m)',
    'Total (h)',
    'Notes',
  ];
  const pCols = headers.length;
  const sheet = addBrandedSheet(wb, 'Daily Punch Logs', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: pCols } },
  });
  setColumnWidths(sheet, [13, 8, 22, 15, 18, 14, 12, 12, 26, 13, 13, 14, 11, 13, 13, 24]);
  addBrandBanner(sheet, `${VENUE_BRAND.venueNameUpper} — DAILY PUNCH LOGS`, subtitle, pCols);

  const pHeaderRow = sheet.getRow(4);
  pHeaderRow.values = headers;
  styleTableHeaderRow(pHeaderRow, pCols);

  const sortedLogs = dailyLogs.slice().sort((a, b) => {
    const dCmp = a.date.localeCompare(b.date);
    return dCmp !== 0 ? dCmp : a.name.localeCompare(b.name);
  });

  let pRowIdx = 5;
  let currentWeekStart = '';
  let weekStartRow = 5;
  let weekNum = 0;
  const weekSubtotalRowIndices: number[] = [];

  sortedLogs.forEach((log, idx) => {
    const dayInfo = getManilaDayInfo(log.date);
    if (currentWeekStart && dayInfo.weekStartDate !== currentWeekStart && !isSingleDay) {
      const subRowIdx = pRowIdx++;
      weekSubtotalRowIndices.push(subRowIdx);
      const subRow = sheet.getRow(subRowIdx);
      subRow.getCell(1).value = `Week ${weekNum} Subtotal (Mon–Sun)`;
      styleSubtotalRow(subRow, pCols);
      for (const c of [10, 11, 12, 13, 14, 15]) {
        const colLetter = sheet.getColumn(c).letter;
        const fmt = c === 13 || c === 14 ? EXCEL_NUM_FORMATS.MINUTES : EXCEL_NUM_FORMATS.HOURS;
        setFormulaCell(
          subRow.getCell(c),
          `SUM(${colLetter}${weekStartRow}:${colLetter}${subRowIdx - 1})`,
          undefined,
          fmt
        );
      }
      weekStartRow = pRowIdx;
      weekNum += 1;
    } else if (!currentWeekStart) {
      weekNum = 1;
    }
    currentWeekStart = dayInfo.weekStartDate;

    const r = sheet.getRow(pRowIdx++);
    r.values = [
      sanitizeExcelText(log.date),
      log.dayName || dayInfo.dayShort,
      sanitizeExcelText(log.name),
      sanitizeExcelText(`@${log.username}`),
      sanitizeExcelText(log.role),
      sanitizeExcelText(log.status),
      log.firstIn ? sanitizeExcelText(log.firstIn) : '—',
      log.lastOut ? sanitizeExcelText(log.lastOut) : '—',
      sanitizeExcelText(log.splitPunches || '—'),
      Number(log.regularHours || 0),
      Number(log.overtimeHours || 0),
      Number(log.nightDiffHours || 0),
      Number(log.lateMinutes || 0),
      Number(log.undertimeMinutes || 0),
      0,
      sanitizeExcelText(log.notes || '—'),
    ];
    if (dayInfo.isWeekend) {
      styleWeekendDataRow(r, pCols);
    } else {
      styleDataRow(r, pCols, idx % 2 === 1);
    }
    r.getCell(10).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(11).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(12).numFmt = EXCEL_NUM_FORMATS.HOURS;
    r.getCell(13).numFmt = EXCEL_NUM_FORMATS.MINUTES;
    r.getCell(14).numFmt = EXCEL_NUM_FORMATS.MINUTES;

    const rowNum = pRowIdx - 1;
    setFormulaCell(
      r.getCell(15),
      `SUM(J${rowNum}:K${rowNum})`,
      Number(log.hoursWorked || 0),
      EXCEL_NUM_FORMATS.HOURS
    );
  });

  if (sortedLogs.length > 0 && !isSingleDay) {
    const subRowIdx = pRowIdx++;
    weekSubtotalRowIndices.push(subRowIdx);
    const subRow = sheet.getRow(subRowIdx);
    subRow.getCell(1).value = `Week ${weekNum} Subtotal (Mon–Sun)`;
    styleSubtotalRow(subRow, pCols);
    for (const c of [10, 11, 12, 13, 14, 15]) {
      const colLetter = sheet.getColumn(c).letter;
      const fmt = c === 13 || c === 14 ? EXCEL_NUM_FORMATS.MINUTES : EXCEL_NUM_FORMATS.HOURS;
      setFormulaCell(
        subRow.getCell(c),
        `SUM(${colLetter}${weekStartRow}:${colLetter}${subRowIdx - 1})`,
        undefined,
        fmt
      );
    }
  }

  if (sortedLogs.length > 0) {
    const pTotalRow = sheet.getRow(pRowIdx);
    pTotalRow.getCell(1).value = `GRAND TOTAL (${sortedLogs.length} Records)`;
    styleTotalRow(pTotalRow, pCols);
    for (const c of [10, 11, 12, 13, 14, 15]) {
      const colLetter = sheet.getColumn(c).letter;
      const fmt = c === 13 || c === 14 ? EXCEL_NUM_FORMATS.MINUTES : EXCEL_NUM_FORMATS.HOURS;
      const formula =
        weekSubtotalRowIndices.length > 0
          ? `SUM(${weekSubtotalRowIndices.map((rIdx) => `${colLetter}${rIdx}`).join(',')})`
          : `SUM(${colLetter}5:${colLetter}${pRowIdx - 1})`;
      setFormulaCell(
        pTotalRow.getCell(c),
        formula,
        c === 10
          ? Number(totals.regularHoursTotal || 0)
          : c === 11
            ? Number(totals.overtimeHoursTotal || 0)
            : c === 15
              ? Number(totals.totalHoursLogged || 0)
              : undefined,
        fmt
      );
    }
  }
}

function buildDailyHoursMatrixSheet(params: {
  wb: ExcelJS.Workbook;
  subtitle: string;
  items: AttendanceExportItem[];
  weeks: MonSunWeekGroup[];
  calendarDates: string[];
  showCutoffs: boolean;
}): void {
  const { wb, subtitle, items, weeks, calendarDates, showCutoffs } = params;

  const dynamicCols: Array<{
    type: 'day' | 'week_total' | 'cutoff_1st' | 'cutoff_2nd' | 'grand_total';
    header: string;
    isoDate?: string;
    isWeekend?: boolean;
    weekIndex?: number;
  }> = [];

  weeks.forEach((w, wIdx) => {
    w.dates.forEach((d) => {
      dynamicCols.push({
        type: 'day',
        header: `${d.dayShort}\n${d.shortDateLabel}`,
        isoDate: d.isoDate,
        isWeekend: d.isWeekend,
        weekIndex: wIdx,
      });
    });
    dynamicCols.push({
      type: 'week_total',
      header: `${w.shortLabel}\nTotal`,
      weekIndex: wIdx,
    });
  });

  if (showCutoffs) {
    dynamicCols.push({ type: 'cutoff_1st', header: '1st–15th\nTotal' });
    dynamicCols.push({ type: 'cutoff_2nd', header: '16th–End\nTotal' });
  }
  dynamicCols.push({ type: 'grand_total', header: 'Period\nTotal (h)' });

  const mCols = 3 + dynamicCols.length;
  const sheet = addBrandedSheet(wb, 'Daily Hours Matrix', {
    freezeRow: 5,
    freezeCol: 3,
  });

  setColumnWidths(sheet, [22, 15, 18, ...dynamicCols.map((c) => (c.type === 'day' ? 9.5 : 12))]);
  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — DAILY HOURS MATRIX (MON–SUN)`,
    subtitle,
    mCols
  );

  // Row 4: Super-headers
  sheet.getRow(4).height = 20;
  sheet.mergeCells(4, 1, 4, 3);
  styleSuperHeaderCell(sheet.getCell(4, 1), 'Staff Identity', EXCEL_BRAND_COLORS.espressoHeader);

  let colCursor = 4;
  weeks.forEach((w) => {
    const span = w.dates.length + 1;
    sheet.mergeCells(4, colCursor, 4, colCursor + span - 1);
    styleSuperHeaderCell(sheet.getCell(4, colCursor), w.label, EXCEL_BRAND_COLORS.deepWine);
    colCursor += span;
  });

  const trailingCount = (showCutoffs ? 2 : 0) + 1;
  if (trailingCount > 1) {
    sheet.mergeCells(4, colCursor, 4, colCursor + trailingCount - 1);
  }
  styleSuperHeaderCell(
    sheet.getCell(4, colCursor),
    'Cutoff & Period Totals',
    EXCEL_BRAND_COLORS.velvetWine
  );

  // Row 5: Column headers
  const mHeaderRow = sheet.getRow(5);
  mHeaderRow.values = [
    'Staff Name',
    'Username',
    'Role / Job Title',
    ...dynamicCols.map((c) => c.header),
  ];
  styleTableHeaderRow(mHeaderRow, mCols);
  mHeaderRow.height = 30;
  for (let c = 4; c <= mCols; c++) {
    mHeaderRow.getCell(c).alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  }

  const mStartRow = 6;
  let mRowIdx = mStartRow;

  const dayColIndicesByWeek = new Map<number, number[]>();
  const weekTotalColIndices: number[] = [];
  const firstHalfColIndices: number[] = [];
  const secondHalfColIndices: number[] = [];

  dynamicCols.forEach((col, idx) => {
    const absCol = 4 + idx;
    if (col.type === 'day' && col.weekIndex !== undefined && col.isoDate) {
      const list = dayColIndicesByWeek.get(col.weekIndex) || [];
      list.push(absCol);
      dayColIndicesByWeek.set(col.weekIndex, list);
      if (getManilaDayInfo(col.isoDate).halfMonth === '1st') firstHalfColIndices.push(absCol);
      else secondHalfColIndices.push(absCol);
    } else if (col.type === 'week_total') {
      weekTotalColIndices.push(absCol);
    }
  });

  items.forEach((item, idx) => {
    const r = sheet.getRow(mRowIdx++);
    const rowNum = mRowIdx - 1;
    const dailyMap = new Map((item.dailyHours || []).map((d) => [d.date, d]));

    r.values = [
      sanitizeExcelText(item.name),
      sanitizeExcelText(`@${item.username}`),
      sanitizeExcelText(item.role),
      ...dynamicCols.map((col) => {
        if (col.type === 'day' && col.isoDate) {
          const entry = dailyMap.get(col.isoDate);
          return entry && entry.isPresent ? Number(entry.hoursWorked || 0) : 0;
        }
        return 0;
      }),
    ];
    styleDataRow(r, mCols, idx % 2 === 1);

    dynamicCols.forEach((col, cIdx) => {
      const absCol = 4 + cIdx;
      const cell = r.getCell(absCol);
      if (col.type === 'day') {
        cell.numFmt = EXCEL_NUM_FORMATS.DECIMAL;
        if (col.isWeekend) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3F1EB' } };
        }
      } else if (col.type === 'week_total' && col.weekIndex !== undefined) {
        const weekCols = dayColIndicesByWeek.get(col.weekIndex) || [];
        const firstL = sheet.getColumn(weekCols[0]).letter;
        const lastL = sheet.getColumn(weekCols[weekCols.length - 1]).letter;
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: EXCEL_BRAND_COLORS.velvetWine },
        };
        setFormulaCell(
          cell,
          `SUM(${firstL}${rowNum}:${lastL}${rowNum})`,
          undefined,
          EXCEL_NUM_FORMATS.HOURS
        );
      } else if (col.type === 'cutoff_1st') {
        const refs = firstHalfColIndices
          .map((c) => `${sheet.getColumn(c).letter}${rowNum}`)
          .join(',');
        setFormulaCell(cell, `SUM(${refs})`, undefined, EXCEL_NUM_FORMATS.HOURS);
      } else if (col.type === 'cutoff_2nd') {
        const refs = secondHalfColIndices
          .map((c) => `${sheet.getColumn(c).letter}${rowNum}`)
          .join(',');
        setFormulaCell(cell, `SUM(${refs})`, undefined, EXCEL_NUM_FORMATS.HOURS);
      } else if (col.type === 'grand_total') {
        const refs = weekTotalColIndices
          .map((c) => `${sheet.getColumn(c).letter}${rowNum}`)
          .join(',');
        cell.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: EXCEL_BRAND_COLORS.velvetWine },
        };
        setFormulaCell(
          cell,
          `SUM(${refs})`,
          Number(item.hoursWorked || 0),
          EXCEL_NUM_FORMATS.HOURS
        );
      }
    });
  });

  if (items.length > 0) {
    const mEndRow = mRowIdx - 1;
    const mTotalRow = sheet.getRow(mRowIdx);
    mTotalRow.getCell(1).value = `DAILY STAFFING TOTALS (${calendarDates.length} Days)`;
    styleTotalRow(mTotalRow, mCols);

    dynamicCols.forEach((col, cIdx) => {
      const absCol = 4 + cIdx;
      const colLetter = sheet.getColumn(absCol).letter;
      setFormulaCell(
        mTotalRow.getCell(absCol),
        `SUM(${colLetter}${mStartRow}:${colLetter}${mEndRow})`,
        undefined,
        col.type === 'day' ? EXCEL_NUM_FORMATS.DECIMAL : EXCEL_NUM_FORMATS.HOURS
      );
    });
  }
}

function buildPerEmployeeDtrSheet(params: {
  wb: ExcelJS.Workbook;
  dateRangeLabel: string;
  subtitle: string;
  items: AttendanceExportItem[];
  dailyLogs: AttendanceDailyLogEntry[];
  calendarDates: string[];
}): void {
  const { wb, dateRangeLabel, subtitle, items, dailyLogs, calendarDates } = params;

  const headers = [
    'Date',
    'Day',
    'Shift Status',
    'Time In',
    'Time Out',
    'Split Punches',
    'Regular (h)',
    'Overtime (h)',
    'Night Diff (h)',
    'Late (m)',
    'Undertime (m)',
    'Total (h)',
  ];
  const cCount = headers.length; // 12
  const sheet = addBrandedSheet(wb, 'Per-Employee DTR', { landscape: false });
  setColumnWidths(sheet, [13, 8, 13, 11, 11, 24, 12, 12, 13, 10, 12, 12]);
  addBrandBanner(sheet, `${VENUE_BRAND.venueNameUpper} — INDIVIDUAL DTR CARDS`, subtitle, cCount);

  const logsByUsername = new Map<string, AttendanceDailyLogEntry[]>();
  dailyLogs.forEach((l) => {
    const list = logsByUsername.get(l.username) || [];
    list.push(l);
    logsByUsername.set(l.username, list);
  });

  let rowIdx = 4;

  items.forEach((item, empIdx) => {
    if (empIdx > 0) {
      sheet.getRow(rowIdx - 1).addPageBreak();
    }

    const empLogs = logsByUsername.get(item.username) || [];
    const timeline = buildEmployeeDtrTimeline({ dates: calendarDates, logs: empLogs });

    // Employee Sub-Banner
    sheet.mergeCells(rowIdx, 1, rowIdx, cCount);
    const empTitle = sheet.getCell(rowIdx, 1);
    empTitle.value = sanitizeExcelText(
      `${item.name} (@${item.username}) — ${item.role} (${item.isPosUser ? 'POS User' : 'Support Staff'}) • Period: ${dateRangeLabel}`
    );
    empTitle.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: EXCEL_BRAND_COLORS.velvetWine },
    };
    empTitle.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: EXCEL_BRAND_COLORS.softCream },
    };
    empTitle.alignment = { horizontal: 'left', vertical: 'middle' };
    sheet.getRow(rowIdx).height = 24;
    rowIdx += 1;

    const hRow = sheet.getRow(rowIdx++);
    hRow.values = headers;
    styleTableHeaderRow(hRow, cCount);

    const empStartRow = rowIdx;
    let weekStartRow = rowIdx;
    const dayRowIndices: number[] = [];

    timeline.rows.forEach((tRow) => {
      if (tRow.kind === 'day') {
        const curRow = rowIdx++;
        dayRowIndices.push(curRow);
        const r = sheet.getRow(curRow);
        const log = tRow.log;
        r.values = [
          tRow.dayInfo.isoDate,
          tRow.dayInfo.dayShort,
          log ? sanitizeExcelText(log.status) : 'OFF / Absent',
          log?.firstIn || '—',
          log?.lastOut || '—',
          sanitizeExcelText(log?.splitPunches || '—'),
          Number(log?.regularHours || 0),
          Number(log?.overtimeHours || 0),
          Number(log?.nightDiffHours || 0),
          Number(log?.lateMinutes || 0),
          Number(log?.undertimeMinutes || 0),
          0,
        ];
        if (tRow.isWeekend || !tRow.isPresent) {
          styleWeekendDataRow(r, cCount);
        } else {
          styleDataRow(r, cCount, curRow % 2 === 1);
        }
        r.getCell(7).numFmt = EXCEL_NUM_FORMATS.HOURS;
        r.getCell(8).numFmt = EXCEL_NUM_FORMATS.HOURS;
        r.getCell(9).numFmt = EXCEL_NUM_FORMATS.HOURS;
        r.getCell(10).numFmt = EXCEL_NUM_FORMATS.MINUTES;
        r.getCell(11).numFmt = EXCEL_NUM_FORMATS.MINUTES;
        setFormulaCell(
          r.getCell(12),
          `SUM(G${curRow}:H${curRow})`,
          Number(log?.hoursWorked || 0),
          EXCEL_NUM_FORMATS.HOURS
        );
      } else {
        const subIdx = rowIdx++;
        const r = sheet.getRow(subIdx);
        r.getCell(1).value = tRow.label;
        styleSubtotalRow(r, cCount);
        const rangeEnd = subIdx - 1;
        for (const c of [7, 8, 9, 10, 11, 12]) {
          const colL = sheet.getColumn(c).letter;
          const fmt = c === 10 || c === 11 ? EXCEL_NUM_FORMATS.MINUTES : EXCEL_NUM_FORMATS.HOURS;
          if (tRow.kind === 'week_subtotal') {
            setFormulaCell(
              r.getCell(c),
              `SUM(${colL}${weekStartRow}:${colL}${rangeEnd})`,
              undefined,
              fmt
            );
          } else {
            const val =
              c === 7
                ? tRow.regularHours
                : c === 8
                  ? tRow.overtimeHours
                  : c === 9
                    ? tRow.nightDiffHours
                    : c === 10
                      ? tRow.lateMinutes
                      : c === 11
                        ? tRow.undertimeMinutes
                        : tRow.totalHours;
            r.getCell(c).value = val;
            r.getCell(c).numFmt = fmt;
          }
        }
        if (tRow.kind === 'week_subtotal') {
          weekStartRow = rowIdx;
        }
      }
    });

    const totalIdx = rowIdx++;
    const totalRow = sheet.getRow(totalIdx);
    totalRow.getCell(1).value =
      `GRAND TOTAL (${timeline.grandTotal.daysWorked} Worked / ${timeline.grandTotal.absentDays} OFF)`;
    styleTotalRow(totalRow, cCount);
    for (const c of [7, 8, 9, 10, 11, 12]) {
      const colL = sheet.getColumn(c).letter;
      const fmt = c === 10 || c === 11 ? EXCEL_NUM_FORMATS.MINUTES : EXCEL_NUM_FORMATS.HOURS;
      const formula =
        dayRowIndices.length > 0
          ? `SUM(${dayRowIndices.map((dIdx) => `${colL}${dIdx}`).join(',')})`
          : `SUM(${colL}${empStartRow}:${colL}${totalIdx - 1})`;
      setFormulaCell(totalRow.getCell(c), formula, undefined, fmt);
    }

    const sigRow = sheet.getRow(rowIdx++);
    sheet.mergeCells(rowIdx - 1, 1, rowIdx - 1, 6);
    sigRow.getCell(1).value = 'Employee Signature: ___________________________';
    sheet.mergeCells(rowIdx - 1, 7, rowIdx - 1, 12);
    sigRow.getCell(7).value = 'Supervisor / Manager Signature: ___________________________';
    sigRow.height = 24;

    rowIdx += 1;
  });
}

/** @deprecated Use exportDailyTimeRecordToExcel */
export const exportAttendancePayrollToExcel = exportDailyTimeRecordToExcel;
