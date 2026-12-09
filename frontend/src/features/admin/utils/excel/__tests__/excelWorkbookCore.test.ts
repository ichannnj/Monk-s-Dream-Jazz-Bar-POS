import { describe, it, expect } from 'vitest';
import ExcelJS from 'exceljs';
import {
  sanitizeExcelText,
  createBrandedWorkbook,
  addBrandedSheet,
  addBrandBanner,
  styleTableHeaderRow,
  setFormulaCell,
  EXCEL_NUM_FORMATS,
} from '../excelWorkbookCore';

describe('sanitizeExcelText', () => {
  it('neutralizes leading formula triggers (=, +, -, @, tab, CR)', () => {
    expect(sanitizeExcelText('=SUM(A1:A5)')).toBe("'=SUM(A1:A5)");
    expect(sanitizeExcelText('+1234')).toBe("'+1234");
    expect(sanitizeExcelText('-1234')).toBe("'-1234");
    expect(sanitizeExcelText('@cmd')).toBe("'@cmd");
    expect(sanitizeExcelText('\tcmd')).toBe("'\tcmd");
    expect(sanitizeExcelText('\rcmd')).toBe("'\rcmd");
  });

  it('strips illegal XML 1.0 control characters', () => {
    expect(sanitizeExcelText('Hello\u0000\u0007World\u001F!')).toBe('HelloWorld!');
  });

  it('preserves normal text and handles null/undefined', () => {
    expect(sanitizeExcelText("Monk's Dream Espresso")).toBe("Monk's Dream Espresso");
    expect(sanitizeExcelText(null)).toBe('');
    expect(sanitizeExcelText(undefined)).toBe('');
  });
});

describe('excelWorkbookCore', () => {
  it('produces a valid .xlsx buffer parseable by ExcelJS with banner, formula, and formatting', async () => {
    const wb = createBrandedWorkbook();
    const sheet = addBrandedSheet(wb, 'Sales Summary', {
      freezeRow: 3,
      autoFilter: 'A3:B3',
    });

    const nextRow = addBrandBanner(
      wb.getWorksheet('Sales Summary')!,
      'Test Report',
      '2026-12-09',
      2
    );
    expect(nextRow).toBe(3);

    const headerRow = sheet.getRow(3);
    headerRow.values = ['Item', 'Amount'];
    styleTableHeaderRow(headerRow, 2);

    sheet.getRow(4).values = ['Espresso', 150];
    sheet.getRow(5).values = ['Negroni', 350];

    const totalCell = sheet.getCell('B6');
    setFormulaCell(totalCell, 'SUM(B4:B5)', 500, EXCEL_NUM_FORMATS.CURRENCY);

    const buffer = await wb.xlsx.writeBuffer();
    const parsed = new ExcelJS.Workbook();
    await parsed.xlsx.load(buffer as ArrayBuffer);

    const parsedSheet = parsed.getWorksheet('Sales Summary');
    expect(parsedSheet).toBeDefined();
    expect(parsedSheet!.getCell('A1').value).toBe('Test Report');
    expect(parsedSheet!.getCell('B6').value).toEqual({ formula: 'SUM(B4:B5)', result: 500 });
  });
});
