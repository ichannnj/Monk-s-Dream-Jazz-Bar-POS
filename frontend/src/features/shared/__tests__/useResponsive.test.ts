import { describe, expect, it } from 'vitest';
import {
  BREAKPOINTS,
  COMPACT_HEIGHT_THRESHOLD,
  computeResponsiveInfo,
} from '../hooks/useResponsive';

describe('computeResponsiveInfo', () => {
  it('classifies 320px–639px phones as xs with isPhone=true and isMobile=true', () => {
    const info = computeResponsiveInfo(320, 640);
    expect(info.breakpoint).toBe('xs');
    expect(info.isPhone).toBe(true);
    expect(info.isMobile).toBe(true);
    expect(info.isTablet).toBe(false);
    expect(info.isDesktop).toBe(false);
    expect(info.isSm).toBe(false);
    expect(info.isCompactHeight).toBe(false);
  });

  it('classifies 640px–767px as sm with isPhone=false and isMobile=true', () => {
    const info = computeResponsiveInfo(BREAKPOINTS.sm, 900);
    expect(info.breakpoint).toBe('sm');
    expect(info.isPhone).toBe(false);
    expect(info.isMobile).toBe(true);
    expect(info.isSm).toBe(true);
    expect(info.isMd).toBe(false);
  });

  it('classifies 768px–1023px tablets as md with isTablet=true', () => {
    const info = computeResponsiveInfo(BREAKPOINTS.md, 1024);
    expect(info.breakpoint).toBe('md');
    expect(info.isMobile).toBe(false);
    expect(info.isTablet).toBe(true);
    expect(info.isDesktop).toBe(false);
    expect(info.isMd).toBe(true);
    expect(info.isLg).toBe(false);
  });

  it('classifies 1024px, 1280px, and 1536px–4K tiers accurately', () => {
    expect(computeResponsiveInfo(BREAKPOINTS.lg, 768).breakpoint).toBe('lg');
    expect(computeResponsiveInfo(BREAKPOINTS.lg, 768).isDesktop).toBe(true);

    const xl = computeResponsiveInfo(BREAKPOINTS.xl, 800);
    expect(xl.breakpoint).toBe('xl');
    expect(xl.isXl).toBe(true);
    expect(xl.is2xl).toBe(false);

    const fourK = computeResponsiveInfo(3840, 2160);
    expect(fourK.breakpoint).toBe('2xl');
    expect(fourK.is2xl).toBe(true);
    expect(fourK.isDesktop).toBe(true);
  });

  it('detects compact-height landscape terminals (< 520px height)', () => {
    const compactLandscape = computeResponsiveInfo(844, COMPACT_HEIGHT_THRESHOLD - 1);
    expect(compactLandscape.isLandscape).toBe(true);
    expect(compactLandscape.isCompactHeight).toBe(true);
    expect(compactLandscape.isCompactLandscape).toBe(true);

    const compactPortrait = computeResponsiveInfo(360, 480);
    expect(compactPortrait.isLandscape).toBe(false);
    expect(compactPortrait.isCompactHeight).toBe(true);
    expect(compactPortrait.isCompactLandscape).toBe(false);
  });
});
