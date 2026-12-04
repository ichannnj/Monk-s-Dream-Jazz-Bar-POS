import { Platform } from 'react-native';

/**
 * Detects whether the app is running inside a native Capacitor WebView shell.
 */
export function isCapacitorNative(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
}

/**
 * Detects whether the app is running as the Tablet APK build (Capacitor Android or explicit build flag).
 * Tablet APKs intentionally disable local USB/Serial/Windows-Bridge thermal printing and instead
 * dispatch print_jobs to Supabase for the counter Web PC station to print.
 */
export function isTabletApkRuntime(): boolean {
  if (Platform.OS === 'android' || Platform.OS === 'ios') return true;
  if (isCapacitorNative()) return true;
  if (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_TABLET_APK === 'true') {
    return true;
  }
  return false;
}
