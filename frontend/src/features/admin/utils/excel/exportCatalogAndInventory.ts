import type { InventoryItemAdmin, ProductAdmin } from '../../data/admin.api';
import { FEATURE_FLAGS } from '@/features/shared/config/featureFlags';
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
  styleStatusCell,
  styleTableHeaderRow,
  styleTotalRow,
} from './excelWorkbookCore';

const STOCK_HEADERS = [
  'SKU Code',
  'Ingredient / Item Name',
  'Category',
  'Supplier / Vendor',
  'Current Stock',
  'UOM',
  'Par Level',
  'Stock Health',
];

const VALUATION_HEADERS = [
  'SKU Code',
  'Department',
  'Category',
  'Ingredient / Item Name',
  'Description',
  'Brand',
  'Supplier / Vendor',
  'Purchase Price (Gross)',
  'Purchase Price (Net VAT)',
  'UOM',
  'Pack Size',
  'Yield %',
  'Usable Yield',
  'Moving Avg Cost',
  'Current Stock',
  'Par Level',
  'Total Valuation',
  'Stock Health',
];

export async function exportInventoryValuationToExcel(
  items: InventoryItemAdmin[],
  categoryFilter: string = 'ALL'
): Promise<Uint8Array> {
  const filtered =
    categoryFilter === 'ALL' ? items : items.filter((i) => i.category === categoryFilter);
  const wb = createBrandedWorkbook();

  if (!FEATURE_FLAGS.COSTING_ENABLED) {
    const colCount = STOCK_HEADERS.length; // 8
    const reorderAlertCount = filtered.filter((i) => i.current_stock <= i.min_alert_level).length;
    const sheet = addBrandedSheet(wb, 'Inventory Stock', {
      freezeRow: 4,
      autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
    });
    setColumnWidths(sheet, [14, 28, 16, 20, 15, 10, 14, 16]);
    addBrandBanner(
      sheet,
      `${VENUE_BRAND.venueNameUpper} — INVENTORY STOCK LEVELS`,
      `Category Scope: ${categoryFilter} • Exported on ${new Date().toLocaleString()} • Total SKUs: ${filtered.length} • Reorder Alerts: ${reorderAlertCount}`,
      colCount
    );

    const headerRow = sheet.getRow(4);
    headerRow.values = STOCK_HEADERS;
    styleTableHeaderRow(headerRow, colCount);

    const startRow = 5;
    let rowIdx = startRow;
    let totalStock = 0;

    filtered.forEach((item, idx) => {
      const r = sheet.getRow(rowIdx++);
      const isLowStock = item.current_stock <= item.min_alert_level;
      const stock = Number(item.current_stock || 0);
      totalStock += stock;

      r.values = [
        sanitizeExcelText(item.sku),
        sanitizeExcelText(item.item_name || item.name),
        sanitizeExcelText(item.category),
        sanitizeExcelText(item.supplier?.name || item.supplier_name || 'Direct'),
        stock,
        sanitizeExcelText(item.unit),
        Number(item.min_alert_level || 0),
        isLowStock ? 'REORDER LOW' : 'OPTIMAL',
      ];
      styleDataRow(r, colCount, idx % 2 === 1);
      r.getCell(5).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
      r.getCell(7).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
      styleStatusCell(r.getCell(8), isLowStock);
    });

    if (filtered.length > 0) {
      const endRow = rowIdx - 1;
      const totalRow = sheet.getRow(rowIdx);
      totalRow.getCell(1).value = `TOTALS (${filtered.length} SKUs)`;
      styleTotalRow(totalRow, colCount);
      setFormulaCell(
        totalRow.getCell(5),
        `SUM(E${startRow}:E${endRow})`,
        totalStock,
        EXCEL_NUM_FORMATS.DECIMAL
      );
    }

    const stockFilename = `INVENTORY_STOCK_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return downloadWorkbookAsXlsx(wb, stockFilename);
  }

  // Costing Enabled: Full 18-column Valuation & Costing
  const colCount = VALUATION_HEADERS.length; // 18
  const sheet = addBrandedSheet(wb, 'Inventory Valuation', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });
  setColumnWidths(sheet, [14, 14, 16, 26, 22, 14, 20, 18, 18, 10, 12, 12, 14, 16, 15, 13, 18, 16]);
  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — INVENTORY VALUATION & COSTING`,
    `Category Scope: ${categoryFilter} • Exported on ${new Date().toLocaleString()} • Total SKUs: ${filtered.length}`,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = VALUATION_HEADERS;
  styleTableHeaderRow(headerRow, colCount);

  const startRow = 5;
  let rowIdx = startRow;
  let totalValue = 0;
  let totalStock = 0;
  let reorderAlertCount = 0;

  filtered.forEach((item, idx) => {
    const r = sheet.getRow(rowIdx++);
    const currentStock = Number(item.current_stock || 0);
    const unitCost = Number(item.unit_cost || 0);
    const lineTotal = currentStock * unitCost;
    totalValue += lineTotal;
    totalStock += currentStock;

    const isLowStock = currentStock <= item.min_alert_level;
    if (isLowStock) reorderAlertCount++;

    const packSize = Number(item.pack_size || 1);
    const yieldPct = Number(item.yield_percent || 1);
    const usableYield = Number((packSize * yieldPct).toFixed(4));

    r.values = [
      sanitizeExcelText(item.sku),
      sanitizeExcelText(item.department || 'SHARED'),
      sanitizeExcelText(item.category),
      sanitizeExcelText(item.item_name || item.name),
      sanitizeExcelText(item.description || ''),
      sanitizeExcelText(item.brand || ''),
      sanitizeExcelText(item.supplier?.name || item.supplier_name || 'Direct'),
      Number(item.purchase_price_gross || 0),
      Number(item.purchase_price_net_vat || 0),
      sanitizeExcelText(item.unit),
      packSize,
      yieldPct,
      usableYield,
      unitCost,
      currentStock,
      Number(item.min_alert_level || 0),
      0,
      isLowStock ? 'REORDER LOW' : 'OPTIMAL',
    ];
    styleDataRow(r, colCount, idx % 2 === 1);
    r.getCell(8).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(9).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(11).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
    r.getCell(12).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
    r.getCell(13).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
    r.getCell(14).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(15).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
    r.getCell(16).numFmt = EXCEL_NUM_FORMATS.DECIMAL;
    const curRow = rowIdx - 1;
    setFormulaCell(r.getCell(17), `N${curRow}*O${curRow}`, lineTotal, EXCEL_NUM_FORMATS.CURRENCY);
    styleStatusCell(r.getCell(18), isLowStock);
  });

  if (filtered.length > 0) {
    const endRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx++);
    totalRow.getCell(1).value = 'CONSOLIDATED INVENTORY VALUATION';
    totalRow.getCell(7).value = `Reorder Triggers: ${reorderAlertCount} item(s)`;
    styleTotalRow(totalRow, colCount);
    setFormulaCell(
      totalRow.getCell(15),
      `SUM(O${startRow}:O${endRow})`,
      totalStock,
      EXCEL_NUM_FORMATS.DECIMAL
    );
    setFormulaCell(
      totalRow.getCell(17),
      `SUM(Q${startRow}:Q${endRow})`,
      totalValue,
      EXCEL_NUM_FORMATS.CURRENCY
    );
  }

  rowIdx += 1;
  const sigHeader = sheet.getRow(rowIdx++);
  sigHeader.getCell(1).value = 'Audit Verification & Stocktake Sign-off:';
  styleMetaLabelCell(sigHeader.getCell(1));
  const sigRow = sheet.getRow(rowIdx);
  sheet.mergeCells(rowIdx, 1, rowIdx, 8);
  sigRow.getCell(1).value = 'Inventory Officer / Bar Manager: _____________________________';
  sheet.mergeCells(rowIdx, 9, rowIdx, colCount);
  sigRow.getCell(9).value = 'Verified by General Manager: _____________________________';
  sigRow.height = 28;

  const filename = `INVENTORY_VALUATION_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}

const DEPLETION_HEADERS = [
  'Product Name',
  'Category',
  'Destination Station',
  'Menu Selling Price',
  'BOM Ingredients',
  'Status',
];

const BOM_HEADERS = [
  'Product Name',
  'Category',
  'Destination Station',
  'Menu Selling Price',
  'Recipe COGS (BOM)',
  'Gross Profit Yield',
  'Margin %',
  'BOM Ingredients',
  'Status',
];

function getStationLabel(station: ProductAdmin['station_target']): string {
  if (station === 'bar') return 'Bar Station';
  if (station === 'cafe') return 'Cafe / Barista';
  return 'Kitchen Station';
}

export async function exportMenuCatalogToExcel(products: ProductAdmin[]): Promise<Uint8Array> {
  const wb = createBrandedWorkbook();

  if (!FEATURE_FLAGS.COSTING_ENABLED) {
    const colCount = DEPLETION_HEADERS.length; // 6
    const sheet = addBrandedSheet(wb, 'Menu & Recipe Depletion', {
      freezeRow: 4,
      autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
    });
    setColumnWidths(sheet, [28, 18, 18, 18, 16, 16]);
    addBrandBanner(
      sheet,
      `${VENUE_BRAND.venueNameUpper} — MENU & RECIPE DEPLETION`,
      `Menu Catalog & Ingredient Depletion Mapping • Exported on ${new Date().toLocaleString()} • Products: ${products.length}`,
      colCount
    );

    const headerRow = sheet.getRow(4);
    headerRow.values = DEPLETION_HEADERS;
    styleTableHeaderRow(headerRow, colCount);

    products.forEach((prod, idx) => {
      const r = sheet.getRow(5 + idx);
      r.values = [
        sanitizeExcelText(prod.name),
        sanitizeExcelText(prod.categories?.name || 'Unassigned'),
        getStationLabel(prod.station_target),
        Number(prod.base_price || 0),
        `${prod.ingredients?.length || 0} item(s)`,
        prod.auto_86 ? '86 (SOLD OUT)' : 'ACTIVE',
      ];
      styleDataRow(r, colCount, idx % 2 === 1);
      r.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
      styleStatusCell(r.getCell(6), Boolean(prod.auto_86));
    });

    const depletionFilename = `MENU_RECIPE_DEPLETION_${new Date().toISOString().slice(0, 10)}.xlsx`;
    return downloadWorkbookAsXlsx(wb, depletionFilename);
  }

  const colCount = BOM_HEADERS.length; // 9
  const sheet = addBrandedSheet(wb, 'Recipe BOM & Costing', {
    freezeRow: 4,
    autoFilter: { from: { row: 4, column: 1 }, to: { row: 4, column: colCount } },
  });
  setColumnWidths(sheet, [28, 18, 18, 18, 18, 18, 14, 16, 16]);
  addBrandBanner(
    sheet,
    `${VENUE_BRAND.venueNameUpper} — MENU & RECIPE BOM COSTING`,
    `Official Recipe Engineering & Profitability Audit • Exported on ${new Date().toLocaleString()} • Products: ${products.length}`,
    colCount
  );

  const headerRow = sheet.getRow(4);
  headerRow.values = BOM_HEADERS;
  styleTableHeaderRow(headerRow, colCount);

  const startRow = 5;
  let rowIdx = startRow;
  let totalRevenuePotential = 0;
  let totalBOMCostPotential = 0;

  products.forEach((prod, idx) => {
    const r = sheet.getRow(rowIdx++);
    let bomCost = 0;
    if (prod.ingredients && prod.ingredients.length > 0) {
      bomCost = prod.ingredients.reduce((acc, ing) => {
        const unitCost = ing.inventory_item?.unit_cost || 0;
        return acc + Number(ing.amount || 0) * unitCost;
      }, 0);
    } else if (prod.original_cost) {
      bomCost = Number(prod.original_cost);
    }

    const basePrice = Number(prod.base_price || 0);
    const grossProfit = basePrice - bomCost;
    const grossMargin = basePrice > 0 ? grossProfit / basePrice : 0;
    totalRevenuePotential += basePrice;
    totalBOMCostPotential += bomCost;

    const curRow = rowIdx - 1;
    r.values = [
      sanitizeExcelText(prod.name),
      sanitizeExcelText(prod.categories?.name || 'Unassigned'),
      getStationLabel(prod.station_target),
      basePrice,
      Number(bomCost.toFixed(2)),
      0,
      grossMargin,
      `${prod.ingredients?.length || 0} item(s)`,
      prod.auto_86 ? '86 (SOLD OUT)' : 'ACTIVE',
    ];
    styleDataRow(r, colCount, idx % 2 === 1);
    r.getCell(4).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    r.getCell(5).numFmt = EXCEL_NUM_FORMATS.CURRENCY;
    setFormulaCell(
      r.getCell(6),
      `D${curRow}-E${curRow}`,
      Number(grossProfit.toFixed(2)),
      EXCEL_NUM_FORMATS.CURRENCY
    );
    r.getCell(7).numFmt = EXCEL_NUM_FORMATS.PERCENT;
    styleStatusCell(r.getCell(7), grossMargin < 0.65);
    styleStatusCell(r.getCell(9), Boolean(prod.auto_86));
  });

  if (products.length > 0) {
    const endRow = rowIdx - 1;
    const totalRow = sheet.getRow(rowIdx++);
    totalRow.getCell(1).value = 'CATALOG PORTFOLIO TOTALS';
    styleTotalRow(totalRow, colCount);
    setFormulaCell(
      totalRow.getCell(4),
      `SUM(D${startRow}:D${endRow})`,
      totalRevenuePotential,
      EXCEL_NUM_FORMATS.CURRENCY
    );
    setFormulaCell(
      totalRow.getCell(5),
      `SUM(E${startRow}:E${endRow})`,
      Number(totalBOMCostPotential.toFixed(2)),
      EXCEL_NUM_FORMATS.CURRENCY
    );
    setFormulaCell(
      totalRow.getCell(6),
      `SUM(F${startRow}:F${endRow})`,
      Number((totalRevenuePotential - totalBOMCostPotential).toFixed(2)),
      EXCEL_NUM_FORMATS.CURRENCY
    );
    const avgMargin =
      totalRevenuePotential > 0
        ? (totalRevenuePotential - totalBOMCostPotential) / totalRevenuePotential
        : 0;
    totalRow.getCell(7).value = avgMargin;
    totalRow.getCell(7).numFmt = EXCEL_NUM_FORMATS.PERCENT;
  }

  rowIdx += 1;
  const sigHeader = sheet.getRow(rowIdx++);
  sigHeader.getCell(1).value = 'Executive Sign-off:';
  styleMetaLabelCell(sigHeader.getCell(1));
  const sigRow = sheet.getRow(rowIdx);
  sheet.mergeCells(rowIdx, 1, rowIdx, 4);
  sigRow.getCell(1).value = 'Beverage Director / Head Chef: _____________________________';
  sheet.mergeCells(rowIdx, 5, rowIdx, colCount);
  sigRow.getCell(5).value = 'Approved by General Manager: _____________________________';
  sigRow.height = 28;

  const filename = `MENU_RECIPES_BOM_${new Date().toISOString().slice(0, 10)}.xlsx`;
  return downloadWorkbookAsXlsx(wb, filename);
}
