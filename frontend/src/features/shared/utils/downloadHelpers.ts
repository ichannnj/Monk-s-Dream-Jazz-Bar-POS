import { Platform } from 'react-native';

interface MonksAndroidBridgeInterface {
  saveAndShareTextFile?: (filename: string, mimeType: string, content: string) => boolean;
  saveAndShareBase64File?: (filename: string, mimeType: string, base64Data: string) => boolean;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function triggerBrowserBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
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
  triggerBrowserBlobDownload(blob, filename);
}

/**
 * Triggers a binary file download (.xlsx, .pdf, etc.) on Web browsers, or routes through
 * the Android Capacitor FileProvider Share bridge when running inside the Tablet APK.
 */
export function downloadBinaryFile(
  data: ArrayBuffer | Uint8Array,
  filename: string,
  mimeType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
): void {
  if (Platform.OS !== 'web' || typeof window === 'undefined') return;

  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const bridge = (window as unknown as { MonksAndroidBridge?: MonksAndroidBridgeInterface })
    .MonksAndroidBridge;

  if (bridge && typeof bridge.saveAndShareBase64File === 'function') {
    const base64 = uint8ArrayToBase64(bytes);
    const handled = bridge.saveAndShareBase64File(filename, mimeType.split(';')[0], base64);
    if (handled) return;
  }

  const blob = new Blob([bytes.slice()], { type: mimeType });
  triggerBrowserBlobDownload(blob, filename);
}
