export type CanonicalBaseUom = 'ml' | 'g' | 'pcs';

const UOM_ALIASES: Record<string, string> = {
  g: 'g',
  gm: 'g',
  gms: 'g',
  gram: 'g',
  grams: 'g',
  kg: 'kg',
  kgs: 'kg',
  kilogram: 'kg',
  kilograms: 'kg',
  ml: 'ml',
  mls: 'ml',
  milliliter: 'ml',
  milliliters: 'ml',
  millilitre: 'ml',
  millilitres: 'ml',
  l: 'l',
  ltr: 'l',
  liter: 'l',
  liters: 'l',
  litre: 'l',
  litres: 'l',
  cl: 'cl',
  oz: 'oz',
  fl_oz: 'oz',
  dash: 'dash',
  dashes: 'dash',
  tsp: 'tsp',
  tbsp: 'tbsp',
  pc: 'pcs',
  pcs: 'pcs',
  piece: 'pcs',
  pieces: 'pcs',
  ea: 'pcs',
  each: 'pcs',
  bottle: 'bottle',
  bottles: 'bottle',
  btl: 'bottle',
  pack: 'pack',
  packs: 'pack',
  pkt: 'pack',
  can: 'can',
  cans: 'can',
  bag: 'bag',
  bags: 'bag',
  box: 'box',
  boxes: 'box',
  case: 'case',
  cases: 'case',
  unit: 'unit',
  units: 'unit',
};

const VOLUME_TO_ML: Record<string, number> = {
  ml: 1,
  cl: 10,
  l: 1000,
  oz: 29.5735,
  dash: 0.9,
  tsp: 5,
  tbsp: 15,
};

const WEIGHT_TO_G: Record<string, number> = {
  g: 1,
  kg: 1000,
};

const PACK_UNITS = new Set(['bottle', 'pack', 'can', 'bag', 'box', 'case', 'unit']);
const COUNT_UNITS = new Set(['pcs', 'bottle', 'can', 'unit', 'shot']);

/**
 * Normalizes UOM strings (e.g. "grams" -> "g", "L" -> "l", "Bottles" -> "bottle").
 */
export function normalizeUom(raw: string | null | undefined): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase();
  if (!cleaned) return 'pcs';
  return UOM_ALIASES[cleaned] ?? cleaned;
}

/**
 * Returns the multiplier to convert `fromUnit` into `toBaseUnit`.
 * Returns `null` when the units are dimensionally incompatible.
 */
export function getUomConversionFactor(
  fromUnit: string,
  toBaseUnit: string,
  packSize?: number | null,
  purchaseUnit?: string | null
): number | null {
  const from = normalizeUom(fromUnit);
  const to = normalizeUom(toBaseUnit);

  if (from === to) return 1;

  // Count-to-count conversion (e.g. bottle <-> pcs, can <-> pcs) for 1:1 count items
  if (COUNT_UNITS.has(from) && COUNT_UNITS.has(to)) {
    return 1;
  }

  const normalizedPurchase = purchaseUnit ? normalizeUom(purchaseUnit) : null;
  const validPack = Number(packSize) > 0 ? Number(packSize) : null;

  if (validPack && (from === normalizedPurchase || PACK_UNITS.has(from))) {
    return validPack;
  }

  if (validPack && (to === normalizedPurchase || PACK_UNITS.has(to))) {
    return 1 / validPack;
  }

  if (from in VOLUME_TO_ML && to in VOLUME_TO_ML) {
    return VOLUME_TO_ML[from] / VOLUME_TO_ML[to];
  }

  if (from in WEIGHT_TO_G && to in WEIGHT_TO_G) {
    return WEIGHT_TO_G[from] / WEIGHT_TO_G[to];
  }

  return null;
}

/**
 * Returns strictly dimensionally compatible recipe units for an inventory item.
 */
export function getValidRecipeUnitsForItem(
  item?: {
    unit?: string | null;
    purchase_unit?: string | null;
    pack_size?: number | null;
  } | null
): string[] {
  const baseRaw = item?.unit || 'pcs';
  const base = normalizeUom(baseRaw);
  const opts = new Set<string>();

  if (base in VOLUME_TO_ML) {
    ['ml', 'oz', 'cl', 'l', 'tsp', 'tbsp', 'dash'].forEach((u) => opts.add(u));
  } else if (base in WEIGHT_TO_G) {
    ['g', 'kg'].forEach((u) => opts.add(u));
  } else {
    opts.add(baseRaw);
    if (base !== 'pcs') opts.add('pcs');
  }

  if (item?.purchase_unit && Number(item.pack_size || 0) > 0) {
    opts.add(item.purchase_unit);
  }

  return Array.from(opts);
}

/**
 * Converts a quantity from `fromUnit` into `toBaseUnit`, or returns `null` if incompatible.
 */
export function convertUomQuantity(
  quantity: number,
  fromUnit: string,
  toBaseUnit: string,
  packSize?: number | null,
  purchaseUnit?: string | null
): number | null {
  if (!Number.isFinite(quantity)) return null;
  const factor = getUomConversionFactor(fromUnit, toBaseUnit, packSize, purchaseUnit);
  if (factor === null) return null;
  return Number((quantity * factor).toFixed(4));
}

/**
 * Combines sealed pack count and open remainder (in base UOM) into total base UOM quantity.
 */
export function combinePackAndRemainder(
  packCount: number,
  remainderQty: number,
  packSize: number
): number {
  const safePacks = Math.max(0, Number.isFinite(packCount) ? packCount : 0);
  const safeRemainder = Math.max(0, Number.isFinite(remainderQty) ? remainderQty : 0);
  const safePackSize = Math.max(0, Number.isFinite(packSize) ? packSize : 0);
  return Number((safePacks * safePackSize + safeRemainder).toFixed(4));
}
