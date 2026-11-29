export type InventoryStockHealth = 'DEPLETED' | 'BELOW_PAR' | 'IN_PAR';

/**
 * Classifies an inventory item's stock level against its minimum alert threshold.
 */
export function getStockStatus(currentStock: number, minAlertLevel: number): InventoryStockHealth {
  const stock = Number(currentStock || 0);
  const par = Number(minAlertLevel || 0);
  if (stock <= 0) return 'DEPLETED';
  if (stock <= par) return 'BELOW_PAR';
  return 'IN_PAR';
}

/**
 * Computes how much quantity should be purchased on a grocery run.
 * Uses targetStockLevel when configured; otherwise falls back to 2x minAlertLevel
 * when the item is at or below par.
 */
export function calculateSuggestedBuyQty(
  currentStock: number,
  minAlertLevel: number,
  targetStockLevel?: number | null
): number {
  const stock = Math.max(0, Number(currentStock || 0));
  const par = Math.max(0, Number(minAlertLevel || 0));
  const hasExplicitTarget =
    targetStockLevel !== null &&
    targetStockLevel !== undefined &&
    !Number.isNaN(Number(targetStockLevel)) &&
    Number(targetStockLevel) > 0;

  if (hasExplicitTarget) {
    const target = Number(targetStockLevel);
    return Math.max(0, Number((target - stock).toFixed(3)));
  }

  if (stock > par) return 0;
  const fallbackTarget = Math.max(par * 2, par > 0 ? par : 1);
  return Math.max(0, Number((fallbackTarget - stock).toFixed(3)));
}

/**
 * Computes the new Weighted Moving Average Cost (MAC) upon delivery intake.
 * Mirrors PostgreSQL `intake_inventory_restock`.
 */
export function calculateWeightedMac(
  currentStock: number,
  currentUnitCost: number,
  receivedQty: number,
  invoiceUnitCost: number
): number {
  const safeQty = Number(receivedQty);
  const safeInvoiceCost = Math.max(0, Number(invoiceUnitCost || 0));
  if (!Number.isFinite(safeQty) || safeQty <= 0) {
    return Math.max(0, Number(currentUnitCost || 0));
  }

  const oldStock = Number(currentStock || 0);
  const oldCost = Math.max(0, Number(currentUnitCost || 0));

  if (oldStock <= 0) {
    return Number(safeInvoiceCost.toFixed(4));
  }

  const totalValue = oldStock * oldCost + safeQty * safeInvoiceCost;
  const newTotalStock = oldStock + safeQty;
  return Number((totalValue / newTotalStock).toFixed(4));
}

export const DEFAULT_VARIANCE_TOLERANCE_PERCENT = 2;

export function calculateNonVatPrice(grossPrice: number, isVatExempt: boolean): number {
  const safeGross = Math.max(0, Number.isFinite(grossPrice) ? grossPrice : 0);
  if (isVatExempt) return Number(safeGross.toFixed(2));
  return Number((safeGross / 1.12).toFixed(4));
}

export function calculateEffectiveYieldQty(packSize: number, yieldPercent: number): number {
  const safePack = Math.max(0, Number.isFinite(packSize) ? packSize : 0);
  const safeYield = Math.min(1, Math.max(0, Number.isFinite(yieldPercent) ? yieldPercent : 1));
  return Number((safePack * safeYield).toFixed(4));
}

export function calculateYieldAdjustedCostPerUom(params: {
  grossPrice: number;
  packSize: number;
  yieldPercent: number;
  isVatExempt?: boolean;
  useNonVatCosting?: boolean;
}): number {
  const effectiveYield = calculateEffectiveYieldQty(params.packSize, params.yieldPercent);
  if (effectiveYield <= 0) return 0;
  const basisPrice = params.useNonVatCosting
    ? calculateNonVatPrice(params.grossPrice, Boolean(params.isVatExempt))
    : Math.max(0, Number.isFinite(params.grossPrice) ? params.grossPrice : 0);
  return Number((basisPrice / effectiveYield).toFixed(4));
}

export function calculatePackWeightedIncomingCost(params: {
  entryCost: number;
  entryMode: 'BASE' | 'PACK';
  packSize: number;
  yieldPercent: number;
  isVatExempt?: boolean;
  useNonVatCosting?: boolean;
}): number {
  const safeCost = Math.max(0, Number.isFinite(params.entryCost) ? params.entryCost : 0);
  if (params.entryMode !== 'PACK') {
    return Number(safeCost.toFixed(4));
  }
  return calculateYieldAdjustedCostPerUom({
    grossPrice: safeCost,
    packSize: params.packSize,
    yieldPercent: params.yieldPercent,
    isVatExempt: params.isVatExempt,
    useNonVatCosting: params.useNonVatCosting,
  });
}

export function calculatePeriodExpectedStock(params: {
  opening: number;
  restocks: number;
  theoreticalUsage: number;
  waste: number;
}): number {
  const opening = Number.isFinite(params.opening) ? params.opening : 0;
  const restocks = Math.max(0, Number.isFinite(params.restocks) ? params.restocks : 0);
  const usage = Math.max(0, Number.isFinite(params.theoreticalUsage) ? params.theoreticalUsage : 0);
  const waste = Math.max(0, Number.isFinite(params.waste) ? params.waste : 0);
  return Number((opening + restocks - usage - waste).toFixed(3));
}

export interface StocktakeVarianceResult {
  varianceQty: number;
  varianceCost: number;
  variancePercent: number;
  exceedsTolerance: boolean;
}

export function evaluateStocktakeVariance(params: {
  expectedQty: number;
  actualQty: number;
  unitCost: number;
  tolerancePercent?: number;
}): StocktakeVarianceResult {
  const expected = Number.isFinite(params.expectedQty) ? params.expectedQty : 0;
  const actual = Number.isFinite(params.actualQty) ? params.actualQty : 0;
  const cost = Math.max(0, Number.isFinite(params.unitCost) ? params.unitCost : 0);
  const tolerance = Math.max(
    0,
    Number.isFinite(params.tolerancePercent)
      ? Number(params.tolerancePercent)
      : DEFAULT_VARIANCE_TOLERANCE_PERCENT
  );

  const varianceQty = Number((actual - expected).toFixed(3));
  const varianceCost = Number((varianceQty * cost).toFixed(2));

  let variancePercent = 0;
  if (Math.abs(expected) > 0.0001) {
    variancePercent = Number(((varianceQty / Math.abs(expected)) * 100).toFixed(2));
  } else if (Math.abs(varianceQty) > 0.0001) {
    variancePercent = varianceQty > 0 ? 100 : -100;
  }

  return {
    varianceQty,
    varianceCost,
    variancePercent,
    exceedsTolerance: Math.abs(variancePercent) > tolerance,
  };
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateRestockInput(qtyRaw: string, costRaw: string): ValidationResult {
  const qty = parseFloat(qtyRaw);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { valid: false, error: 'Received quantity must be greater than 0.' };
  }
  const cost = parseFloat(costRaw);
  if (!Number.isFinite(cost) || cost < 0) {
    return { valid: false, error: 'Invoice unit cost must be 0 or greater.' };
  }
  return { valid: true };
}

export function validateQuickAdjustInput(newStockRaw: string, parRaw: string): ValidationResult {
  const stock = parseFloat(newStockRaw);
  if (!Number.isFinite(stock) || stock < 0) {
    return { valid: false, error: 'Shelf stock count cannot be negative.' };
  }
  const par = parseFloat(parRaw);
  if (!Number.isFinite(par) || par < 0) {
    return { valid: false, error: 'Minimum par level cannot be negative.' };
  }
  return { valid: true };
}

export function validateWasteInput(qtyRaw: string): ValidationResult {
  const qty = parseFloat(qtyRaw);
  if (!Number.isFinite(qty) || qty <= 0) {
    return { valid: false, error: 'Waste quantity must be greater than 0.' };
  }
  return { valid: true };
}

export function validateInventoryItemInput(params: {
  name: string;
  sku: string;
  minAlertLevel: string;
  targetStockLevel: string;
  unitCost: string;
  currentStock: string;
  isEditing: boolean;
}): ValidationResult {
  if (!params.name.trim()) {
    return { valid: false, error: 'Item name is required.' };
  }
  if (!params.sku.trim()) {
    return { valid: false, error: 'SKU code is required.' };
  }
  const par = parseFloat(params.minAlertLevel);
  if (!Number.isFinite(par) || par < 0) {
    return { valid: false, error: 'Min par level must be 0 or greater.' };
  }
  if (params.targetStockLevel.trim() !== '') {
    const target = parseFloat(params.targetStockLevel);
    if (!Number.isFinite(target) || target < 0) {
      return { valid: false, error: 'Target reorder level must be 0 or greater.' };
    }
    if (target < par) {
      return {
        valid: false,
        error: 'Target reorder level should be at least equal to Min Par.',
      };
    }
  }
  const cost = parseFloat(params.unitCost);
  if (!Number.isFinite(cost) || cost < 0) {
    return { valid: false, error: 'Unit cost cannot be negative.' };
  }
  if (!params.isEditing) {
    const initialStock = parseFloat(params.currentStock);
    if (!Number.isFinite(initialStock) || initialStock < 0) {
      return { valid: false, error: 'Initial stock cannot be negative.' };
    }
  }
  return { valid: true };
}
