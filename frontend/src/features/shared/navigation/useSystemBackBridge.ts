import { useEffect } from 'react';
import { Platform } from 'react-native';
import { isCapacitorNative } from '../utils/platformCapabilities';
import { useNavigationHistoryStore } from './navigationHistory.store';

const MONKS_NAV_SENTINEL = 'sentinel';
const MONKS_NAV_ACTIVE = 'active';

/**
 * Bridges system Back events from both:
 * 1. Android Capacitor WebView (`monks:system-back` dispatched by MainActivity)
 * 2. Web browsers (`window` `popstate` with a `[sentinel, active]` history trap)
 *
 * Ensures pressing Back steps through open overlays and in-app tabs/routes
 * without ever exiting the APK or navigating away from the website.
 */
export function useSystemBackBridge(): void {
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      typeof window === 'undefined' ||
      typeof window.addEventListener !== 'function'
    ) {
      return;
    }

    const handleAndroidSystemBack = () => {
      useNavigationHistoryStore.getState().handleSystemBack();
    };

    window.addEventListener('monks:system-back', handleAndroidSystemBack);

    const isBrowserWeb = Platform.OS === 'web' && !isCapacitorNative();
    if (!isBrowserWeb || !window.history) {
      return () => {
        window.removeEventListener('monks:system-back', handleAndroidSystemBack);
      };
    }

    const ensureSentinelAndActive = () => {
      try {
        const currentState = window.history.state as { __monksNav?: string } | null;
        if (!currentState || !currentState.__monksNav) {
          window.history.replaceState({ __monksNav: MONKS_NAV_SENTINEL }, '', window.location.href);
          window.history.pushState({ __monksNav: MONKS_NAV_ACTIVE }, '', window.location.href);
        } else if (currentState.__monksNav === MONKS_NAV_SENTINEL) {
          window.history.pushState({ __monksNav: MONKS_NAV_ACTIVE }, '', window.location.href);
        }
      } catch {
        // Ignore restricted history environments
      }
    };

    ensureSentinelAndActive();

    // Chrome's History Manipulation Intervention requires a user gesture before
    // pushState entries are non-skippable on Back. Re-arm on first interaction.
    const handleFirstGesture = () => {
      ensureSentinelAndActive();
    };

    window.addEventListener('pointerdown', handleFirstGesture, { capture: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { capture: true, passive: true });

    const handlePopState = (event: PopStateEvent) => {
      useNavigationHistoryStore.getState().handleSystemBack();

      const state = event.state as { __monksNav?: string } | null;
      if (state?.__monksNav !== MONKS_NAV_ACTIVE) {
        try {
          window.history.pushState({ __monksNav: MONKS_NAV_ACTIVE }, '', window.location.href);
        } catch {
          // Ignore restricted history environments
        }
      }
    };

    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('monks:system-back', handleAndroidSystemBack);
      window.removeEventListener('pointerdown', handleFirstGesture, { capture: true });
      window.removeEventListener('keydown', handleFirstGesture, { capture: true });
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);
}
