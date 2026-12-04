import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context';

const ZERO_INSETS: EdgeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

function parseCssPx(value: string | null | undefined): number {
  if (!value) return 0;
  const parsed = parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

/**
 * Reads CSS safe-area insets from both standard `env(safe-area-inset-*)` (iOS/modern browsers)
 * and Capacitor Android's `--safe-area-inset-*` CSS variables injected via WindowInsetsCompat.
 */
export function readWebSafeAreaInsets(): EdgeInsets {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return ZERO_INSETS;
  }

  const win = window as unknown as {
    __MONKS_SAFE_AREA_INSETS__?: Partial<EdgeInsets>;
  };
  const nativeBridge = win.__MONKS_SAFE_AREA_INSETS__;
  const rootStyle = getComputedStyle(document.documentElement);

  const top = Math.max(
    parseCssPx(rootStyle.getPropertyValue('--app-safe-top')),
    parseCssPx(rootStyle.getPropertyValue('--safe-area-inset-top')),
    nativeBridge?.top ?? 0
  );
  const right = Math.max(
    parseCssPx(rootStyle.getPropertyValue('--app-safe-right')),
    parseCssPx(rootStyle.getPropertyValue('--safe-area-inset-right')),
    nativeBridge?.right ?? 0
  );
  const bottom = Math.max(
    parseCssPx(rootStyle.getPropertyValue('--app-safe-bottom')),
    parseCssPx(rootStyle.getPropertyValue('--safe-area-inset-bottom')),
    nativeBridge?.bottom ?? 0
  );
  const left = Math.max(
    parseCssPx(rootStyle.getPropertyValue('--app-safe-left')),
    parseCssPx(rootStyle.getPropertyValue('--safe-area-inset-left')),
    nativeBridge?.left ?? 0
  );

  return { top, right, bottom, left };
}

/**
 * Cross-platform Safe Area hook that combines `react-native-safe-area-context`
 * with Web `env(safe-area-inset-*)` and Android Edge-to-Edge WindowInsetsCompat CSS variables.
 */
export function useDeviceSafeArea(): EdgeInsets {
  const nativeInsets = useSafeAreaInsets();
  const [webInsets, setWebInsets] = useState<EdgeInsets>(() =>
    Platform.OS === 'web' ? readWebSafeAreaInsets() : ZERO_INSETS
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const syncInsets = () => {
      const next = readWebSafeAreaInsets();
      setWebInsets((prev) =>
        prev.top === next.top &&
        prev.right === next.right &&
        prev.bottom === next.bottom &&
        prev.left === next.left
          ? prev
          : next
      );
    };

    syncInsets();
    window.addEventListener('resize', syncInsets);
    window.addEventListener('orientationchange', syncInsets);
    window.addEventListener('monks:safe-area-change', syncInsets);

    return () => {
      window.removeEventListener('resize', syncInsets);
      window.removeEventListener('orientationchange', syncInsets);
      window.removeEventListener('monks:safe-area-change', syncInsets);
    };
  }, []);

  if (Platform.OS !== 'web') {
    return nativeInsets;
  }

  return {
    top: Math.max(nativeInsets.top, webInsets.top),
    right: Math.max(nativeInsets.right, webInsets.right),
    bottom: Math.max(nativeInsets.bottom, webInsets.bottom),
    left: Math.max(nativeInsets.left, webInsets.left),
  };
}
