import ExcelJS from 'exceljs';
import { downloadBinaryFile } from '@/features/shared/utils/downloadHelpers';

export const EXCEL_BRAND_COLORS = {
  velvetWine: 'FF810021',
  deepWine: 'FF600018',
  espressoHeader: 'FF292524',
  stoneText: 'FF1C1917',
  mutedText: 'FF57534E',
  softCream: 'FFF5EBE6',
  sectionBg: 'FFF5F5F4',
  zebraBg: 'FFFAFAF9',
  borderLight: 'FFE7E5E4',
  borderMedium: 'FFD6D3D1',
  white: 'FFFFFFFF',
} as const;

export const EXCEL_NUM_FORMATS = {
  CURRENCY: '₱#,##0.00;(₱#,##0.00);"₱0.00"',
  HOURS: '0.00" hrs"',
  PERCENT: '0.00%',
  INTEGER: '#,##0',
  DECIMAL: '#,##0.00',
  MINUTES: '#,##0" m"',
} as const;

/**
 * Strips illegal XML 1.0 control characters and neutralizes leading
 * spreadsheet formula triggers (=, +, -, @, tab, CR) to prevent CSV/Excel injection.
 */
export function sanitizeExcelText(unsafe: string | null | undefined = ''): string {
  const withoutControlChars = String(unsafe ?? '').replace(
    // eslint-disable-next-line no-control-regex
    /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g,
    ''
  );
  return /^[=+\-@\t\r]/.test(withoutControlChars) ? `'${withoutControlChars}` : withoutControlChars;
}

export function createBrandedWorkbook(creator = "Monk's Dream Jazz Bar POS"): ExcelJS.Workbook {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = creator;
  workbook.created = new Date();
  workbook.modified = new Date();
  return workbook;
}

export interface BrandedSheetOptions {
  freezeRow?: number;
  freezeCol?: number;
  autoFilter?:
    string | { from: { row: number; column: number }; to: { row: number; column: number } };
  landscape?: boolean;
}

export function addBrandedSheet(
  workbook: ExcelJS.Workbook,
  name: string,
  options: BrandedSheetOptions = {}
): ExcelJS.Worksheet {
  const safeName = sanitizeExcelText(name).slice(0, 31) || 'Sheet1';
  const sheet = workbook.addWorksheet(safeName, {
    pageSetup: {
      paperSize: 9, // A4
      orientation: options.landscape === false ? 'portrait' : 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
    views:
      options.freezeRow || options.freezeCol
        ? [
            {
              state: 'frozen',
              ySplit: options.freezeRow || 0,
              xSplit: options.freezeCol || 0,
            },
          ]
        : undefined,
  });

  if (options.autoFilter) {
    sheet.autoFilter = options.autoFilter;
  }

  return sheet;
}

/**
 * Adds a 2-row Velvet Wine (#810021) brand banner across `colCount` columns.
 * Returns the next available row index (3).
 */
export function addBrandBanner(
  sheet: ExcelJS.Worksheet,
  title: string,
  subtitle: string,
  colCount: number
): number {
  const safeCols = Math.max(1, colCount);
  sheet.mergeCells(1, 1, 1, safeCols);
  const titleCell = sheet.getCell(1, 1);
  titleCell.value = sanitizeExcelText(title);
  titleCell.font = {
    name: 'Calibri',
    size: 15,
    bold: true,
    color: { argb: EXCEL_BRAND_COLORS.white },
  };
  titleCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: EXCEL_BRAND_COLORS.velvetWine },
  };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 28;

  sheet.mergeCells(2, 1, 2, safeCols);
  const subCell = sheet.getCell(2, 1);
  subCell.value = sanitizeExcelText(subtitle);
  subCell.font = {
    name: 'Calibri',
    size: 10,
    italic: true,
    color: { argb: EXCEL_BRAND_COLORS.softCream },
  };
  subCell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: EXCEL_BRAND_COLORS.deepWine },
  };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 20;

  return 3;
}

export function styleSectionHeaderRow(
  sheet: ExcelJS.Worksheet,
  rowIndex: number,
  title: string,
  colCount: number
): void {
  const safeCols = Math.max(1, colCount);
  sheet.mergeCells(rowIndex, 1, rowIndex, safeCols);
  const cell = sheet.getCell(rowIndex, 1);
  cell.value = sanitizeExcelText(title);
  cell.font = {
    name: 'Calibri',
    size: 11,
    bold: true,
    color: { argb: EXCEL_BRAND_COLORS.velvetWine },
  };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: EXCEL_BRAND_COLORS.sectionBg },
  };
  cell.alignment = { horizontal: 'left', vertical: 'middle' };
  cell.border = {
    top: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderMedium } },
    bottom: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderMedium } },
  };
  sheet.getRow(rowIndex).height = 22;
}

export function styleTableHeaderRow(row: ExcelJS.Row, colCount: number): void {
  row.height = 22;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: EXCEL_BRAND_COLORS.white },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: EXCEL_BRAND_COLORS.espressoHeader },
    };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: 'FF000000' } },
      left: { style: 'thin', color: { argb: 'FF44403C' } },
      right: { style: 'thin', color: { argb: 'FF44403C' } },
    };
  }
}

export function setFormulaCell(
  cell: ExcelJS.Cell,
  formula: string,
  result?: number,
  numFmt?: string
): void {
  cell.value = result !== undefined ? { formula, result } : { formula };
  if (numFmt) {
    cell.numFmt = numFmt;
  }
}

export function setColumnWidths(sheet: ExcelJS.Worksheet, widths: number[]): void {
  widths.forEach((width, idx) => {
    sheet.getColumn(idx + 1).width = width;
  });
}

export function styleDataRow(row: ExcelJS.Row, colCount: number, isZebra = false): void {
  row.height = 20;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 10,
      color: { argb: EXCEL_BRAND_COLORS.stoneText },
    };
    if (isZebra) {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: EXCEL_BRAND_COLORS.zebraBg },
      };
    }
    cell.alignment = { vertical: 'middle' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderLight } },
      left: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderLight } },
      right: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderLight } },
    };
  }
}

export function styleTotalRow(row: ExcelJS.Row, colCount: number): void {
  row.height = 23;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 11,
      bold: true,
      color: { argb: EXCEL_BRAND_COLORS.velvetWine },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: EXCEL_BRAND_COLORS.softCream },
    };
    cell.alignment = { vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.velvetWine } },
      bottom: { style: 'double', color: { argb: EXCEL_BRAND_COLORS.velvetWine } },
    };
  }
}

export function styleSubtotalRow(row: ExcelJS.Row, colCount: number): void {
  row.height = 21;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: EXCEL_BRAND_COLORS.stoneText },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFEFECE4' },
    };
    cell.alignment = { vertical: 'middle' };
    cell.border = {
      top: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderMedium } },
      bottom: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderMedium } },
    };
  }
}

export function styleWeekendDataRow(row: ExcelJS.Row, colCount: number): void {
  row.height = 20;
  for (let c = 1; c <= colCount; c++) {
    const cell = row.getCell(c);
    cell.font = {
      name: 'Calibri',
      size: 10,
      color: { argb: EXCEL_BRAND_COLORS.mutedText },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF3F1EB' },
    };
    cell.alignment = { vertical: 'middle' };
    cell.border = {
      bottom: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderLight } },
      left: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderLight } },
      right: { style: 'thin', color: { argb: EXCEL_BRAND_COLORS.borderLight } },
    };
  }
}

export function styleSuperHeaderCell(
  cell: ExcelJS.Cell,
  label: string,
  fillArgb: string = EXCEL_BRAND_COLORS.deepWine
): void {
  cell.value = sanitizeExcelText(label);
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: EXCEL_BRAND_COLORS.white },
  };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: fillArgb },
  };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
  cell.border = {
    top: { style: 'thin', color: { argb: 'FF000000' } },
    bottom: { style: 'thin', color: { argb: 'FF000000' } },
    left: { style: 'thin', color: { argb: 'FF44403C' } },
    right: { style: 'thin', color: { argb: 'FF44403C' } },
  };
}

export function styleMetaLabelCell(cell: ExcelJS.Cell): void {
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: EXCEL_BRAND_COLORS.mutedText },
  };
  cell.alignment = { vertical: 'middle' };
}

export function styleStatusCell(cell: ExcelJS.Cell, isAlert: boolean): void {
  cell.font = {
    name: 'Calibri',
    size: 10,
    bold: true,
    color: { argb: isAlert ? 'FF991B1B' : 'FF166534' },
  };
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: isAlert ? 'FFFEE2E2' : 'FFDCFCE7' },
  };
  cell.alignment = { horizontal: 'center', vertical: 'middle' };
}

export async function downloadWorkbookAsXlsx(
  workbook: ExcelJS.Workbook,
  filename: string
): Promise<Uint8Array> {
  const buffer = await workbook.xlsx.writeBuffer();
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const safeFilename = filename.toLowerCase().endsWith('.xlsx')
    ? filename
    : `${filename.replace(/\.xls$/i, '')}.xlsx`;
  downloadBinaryFile(
    bytes,
    safeFilename,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  return bytes;
}
