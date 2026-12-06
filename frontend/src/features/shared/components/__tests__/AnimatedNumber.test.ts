import { describe, it, expect } from 'vitest';
import { formatAnimatedNumber } from '../AnimatedNumber';

describe('formatAnimatedNumber', () => {
  it('formats currency-style numbers with 2 decimals and grouping', () => {
    expect(formatAnimatedNumber(12450.5, 2)).toBe('12,450.50');
    expect(formatAnimatedNumber(0, 2)).toBe('0.00');
  });

  it('normalizes near-zero negative values to avoid -0.00', () => {
    expect(formatAnimatedNumber(-0.0001, 2)).toBe('0.00');
  });

  it('handles non-finite inputs safely', () => {
    expect(formatAnimatedNumber(Number.NaN, 2)).toBe('0.00');
    expect(formatAnimatedNumber(Number.POSITIVE_INFINITY, 0)).toBe('0');
  });
});
