import { Platform } from 'react-native';

interface MonksAndroidBridgeInterface {
  saveAndShareTextFile?: (filename: string, mimeType: string, content: string) => boolean;
}

/**
 * Triggers a text/XML/ICS file download on Web browsers, or routes through
 * the Android Capacitor FileProvider Share bridge when running inside the Tablet APK.
 */
export function downloadTextFile(
  content: string,
  filename: string,
  mimeType = 'text/plain;charset=utf-8;'
): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  const bridge = (window as unknown as { MonksAndroidBridge?: MonksAndroidBridgeInterface })
    .MonksAndroidBridge;
  if (bridge && typeof bridge.saveAndShareTextFile === 'function') {
    const handled = bridge.saveAndShareTextFile(filename, mimeType.split(';')[0], content);
    if (handled) return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
