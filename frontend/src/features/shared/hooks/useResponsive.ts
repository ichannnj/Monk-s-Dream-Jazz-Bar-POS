import { useWindowDimensions } from 'react-native';

export const BREAKPOINTS = {
  xs: 320,
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  '2xl': 1536,
} as const;

export type BreakpointKey = keyof typeof BREAKPOINTS;

export const COMPACT_HEIGHT_THRESHOLD = 520;

export interface ResponsiveInfo {
  width: number;
  height: number;
  breakpoint: BreakpointKey;
  isPhone: boolean;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isSm: boolean;
  isMd: boolean;
  isLg: boolean;
  isXl: boolean;
  is2xl: boolean;
  isLandscape: boolean;
  isCompactHeight: boolean;
  isCompactLandscape: boolean;
}

/**
 * Pure breakpoint computation aligned with Velvet Ledger responsive scale (320px–4K).
 */
export function computeResponsiveInfo(width: number, height: number): ResponsiveInfo {
  let breakpoint: BreakpointKey = 'xs';
  if (width >= BREAKPOINTS['2xl']) {
    breakpoint = '2xl';
  } else if (width >= BREAKPOINTS.xl) {
    breakpoint = 'xl';
  } else if (width >= BREAKPOINTS.lg) {
    breakpoint = 'lg';
  } else if (width >= BREAKPOINTS.md) {
    breakpoint = 'md';
  } else if (width >= BREAKPOINTS.sm) {
    breakpoint = 'sm';
  }

  const isLandscape = width > height;
  const isCompactHeight = height < COMPACT_HEIGHT_THRESHOLD;

  return {
    width,
    height,
    breakpoint,
    isPhone: width < BREAKPOINTS.sm,
    isMobile: width < BREAKPOINTS.md,
    isTablet: width >= BREAKPOINTS.md && width < BREAKPOINTS.lg,
    isDesktop: width >= BREAKPOINTS.lg,
    isSm: width >= BREAKPOINTS.sm,
    isMd: width >= BREAKPOINTS.md,
    isLg: width >= BREAKPOINTS.lg,
    isXl: width >= BREAKPOINTS.xl,
    is2xl: width >= BREAKPOINTS['2xl'],
    isLandscape,
    isCompactHeight,
    isCompactLandscape: isLandscape && isCompactHeight,
  };
}

/**
 * Universal responsive breakpoint hook for Monk's Dream Jazz Bar POS.
 * Breakpoints aligned with tailwind.config.js (320px–4K) + compact-height landscape detection.
 */
export const useResponsive = (): ResponsiveInfo => {
  const { width, height } = useWindowDimensions();
  return computeResponsiveInfo(width, height);
};
