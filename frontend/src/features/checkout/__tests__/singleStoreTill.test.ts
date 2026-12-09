import { describe, it, expect } from 'vitest';
import { determineDrawerTarget } from '../application/settlementStateUpdaters';

describe('Single Store Till routing (#130)', () => {
  it('routes all settlements to main Store Till regardless of role, area, or cashier name', () => {
    expect(determineDrawerTarget('Thelonious (Bartender)', 'bar', 'station_bar')).toBe('main');
    expect(determineDrawerTarget('Bill (Barista)', 'bar', 'station_cafe')).toBe('main');
    expect(determineDrawerTarget('Coltrane (Cashier)', 'lounge', 'cashier')).toBe('main');
    expect(determineDrawerTarget('Ella (Floor Waiter)', 'cafe', 'waiter')).toBe('main');
    expect(determineDrawerTarget('')).toBe('main');
  });
});
