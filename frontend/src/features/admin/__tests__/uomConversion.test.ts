import { describe, it, expect } from 'vitest';
import {
  normalizeUom,
  getUomConversionFactor,
  convertUomQuantity,
  combinePackAndRemainder,
} from '../presentation/views/inventory/utils/uomConversion';

describe('uomConversion', () => {
  it('normalizes spreadsheet UOM synonyms to canonical units', () => {
    expect(normalizeUom('grams')).toBe('g');
    expect(normalizeUom('GMS')).toBe('g');
    expect(normalizeUom('Milliliters')).toBe('ml');
    expect(normalizeUom('L')).toBe('l');
    expect(normalizeUom('Bottles')).toBe('bottle');
    expect(normalizeUom('pieces')).toBe('pcs');
  });

  it('converts purchase packs to base UOM and back', () => {
    expect(getUomConversionFactor('bottle', 'ml', 750, 'bottle')).toBe(750);
    expect(convertUomQuantity(2, 'bottle', 'ml', 750, 'bottle')).toBe(1500);
    expect(convertUomQuantity(375, 'ml', 'bottle', 750, 'bottle')).toBe(0.5);
  });

  it('converts metric and bar pour units accurately', () => {
    expect(convertUomQuantity(1.5, 'l', 'ml')).toBe(1500);
    expect(convertUomQuantity(2.5, 'kg', 'g')).toBe(2500);
    expect(convertUomQuantity(2, 'oz', 'ml')).toBeCloseTo(59.147, 2);
    expect(convertUomQuantity(3, 'dash', 'ml')).toBeCloseTo(2.7, 2);
    expect(convertUomQuantity(100, 'g', 'ml')).toBeNull();
  });

  it('combines sealed packs and open bottle remainder into base UOM', () => {
    expect(combinePackAndRemainder(2, 350, 750)).toBe(1850);
    expect(combinePackAndRemainder(0, 120, 750)).toBe(120);
  });
});
