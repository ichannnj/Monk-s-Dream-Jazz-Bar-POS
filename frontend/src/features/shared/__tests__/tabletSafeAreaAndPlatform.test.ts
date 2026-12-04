import { describe, it, expect, afterEach, vi } from 'vitest';
import { isCapacitorNative, isTabletApkRuntime } from '../utils/platformCapabilities';
import { readWebSafeAreaInsets } from '../hooks/useDeviceSafeArea';

describe('platformCapabilities', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.EXPO_PUBLIC_TABLET_APK;
  });

  it('returns false when running in standard web browser', () => {
    vi.stubGlobal('window', {});
    expect(isCapacitorNative()).toBe(false);
    expect(isTabletApkRuntime()).toBe(false);
  });

  it('detects Capacitor native runtime', () => {
    vi.stubGlobal('window', {
      Capacitor: { isNativePlatform: () => true },
    });
    expect(isCapacitorNative()).toBe(true);
    expect(isTabletApkRuntime()).toBe(true);
  });

  it('detects explicit EXPO_PUBLIC_TABLET_APK build flag', () => {
    process.env.EXPO_PUBLIC_TABLET_APK = 'true';
    expect(isTabletApkRuntime()).toBe(true);
  });
});

describe('readWebSafeAreaInsets', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns zero insets when window or document is unavailable', () => {
    expect(readWebSafeAreaInsets()).toEqual({ top: 0, right: 0, bottom: 0, left: 0 });
  });

  it('reads max of CSS variables and __MONKS_SAFE_AREA_INSETS__ bridge', () => {
    vi.stubGlobal('window', {
      __MONKS_SAFE_AREA_INSETS__: { top: 24, right: 0, bottom: 16, left: 32 },
    });
    vi.stubGlobal('document', { documentElement: {} });
    vi.stubGlobal('getComputedStyle', () => ({
      getPropertyValue: (prop: string) => {
        if (prop === '--app-safe-top') return '28px';
        if (prop === '--safe-area-inset-bottom') return '12px';
        return '0px';
      },
    }));

    expect(readWebSafeAreaInsets()).toEqual({
      top: 28,
      right: 0,
      bottom: 16,
      left: 32,
    });
  });
});
