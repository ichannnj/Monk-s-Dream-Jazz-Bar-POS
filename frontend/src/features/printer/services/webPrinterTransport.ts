export interface SerialPortInfo {
  usbVendorId?: number;
  usbProductId?: number;
  type?: 'bridge' | 'usb' | 'serial';
  deviceName?: string;
  manufacturerName?: string;
  serialNumber?: string;
  interfaceNumber?: number;
  endpointOut?: number;
}

export interface BoundPrinterDevice {
  vendorId?: number;
  productId?: number;
  serialNumber?: string;
  deviceName?: string;
  manufacturerName?: string;
  transport: 'usb' | 'serial' | 'bridge';
}

export interface BridgePrinterInfo {
  name: string;
  portName?: string;
  driverName?: string;
  isDefault?: boolean;
  isThermal?: boolean;
  isOnline?: boolean;
}

export interface HardwareBridgeStatus {
  reachable: boolean;
  status: 'CONNECTED' | 'NO_PRINTER' | 'OFFLINE';
  device?: string;
  selectedPrinter?: string | null;
  printers?: BridgePrinterInfo[];
  autoSelected?: boolean;
  platform?: string;
  version?: string;
  tokenRequired?: boolean;
}

export const BRIDGE_URL = 'http://127.0.0.1:12111';
export const MINIMUM_WINDOWS_BRIDGE_VERSION = '2.1.1';
const BRIDGE_TOKEN_STORAGE_KEY = 'monks_dream_bridge_token';
let lastKnownBridgeSupportsToken: boolean | null = null;

export function supportsBridgeToken(version?: string, tokenRequired?: boolean): boolean {
  if (tokenRequired === true) return true;
  if (!version) return false;
  const parse = (v: string) => v.split('.').map((n) => parseInt(n, 10) || 0);
  const [majA, minA] = parse(version);
  return majA > 2 || (majA === 2 && minA >= 1);
}

export function getBridgeToken(): string {
  try {
    if (typeof localStorage === 'undefined') return '';
    return localStorage.getItem(BRIDGE_TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setBridgeToken(token: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = token.trim();
    if (trimmed) {
      localStorage.setItem(BRIDGE_TOKEN_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(BRIDGE_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getBridgeAuthHeaders(): Record<string, string> {
  if (lastKnownBridgeSupportsToken === false) {
    return {};
  }
  const token = getBridgeToken();
  return token ? { 'X-Bridge-Token': token } : {};
}

export function isBridgeUpdateRecommended(version?: string): boolean {
  if (!version) return false;
  const parse = (v: string) => v.split('.').map((n) => parseInt(n, 10) || 0);
  const [majA, minA, patA] = parse(version);
  const [majB, minB, patB] = parse(MINIMUM_WINDOWS_BRIDGE_VERSION);
  if (majA !== majB) return majA < majB;
  if (minA !== minB) return minA < minB;
  return patA < patB;
}

export function isWindowsPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const uaDataPlatform = (navigator as any).userAgentData?.platform;
  if (typeof uaDataPlatform === 'string' && /win/i.test(uaDataPlatform)) {
    return true;
  }
  return /windows/i.test(navigator.userAgent || '');
}

// Standard USB Class Codes
export const USB_CLASS_AUDIO = 0x01;
export const USB_CLASS_HID = 0x03; // Keyboards, mice
export const USB_CLASS_PRINTER = 0x07; // USB Thermal & document printers
export const USB_CLASS_MASS_STORAGE = 0x08; // Flash drives
export const USB_CLASS_CDC = 0x02; // Communications / Virtual COM
export const USB_CLASS_VENDOR_SPEC = 0xff; // Vendor-specific protocols

export async function getHardwareBridgeStatus(): Promise<HardwareBridgeStatus> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${BRIDGE_URL}/status`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      const rawStatus = String(data.status || '').toUpperCase();
      const status: HardwareBridgeStatus['status'] =
        rawStatus === 'CONNECTED'
          ? 'CONNECTED'
          : rawStatus === 'NO_PRINTER' || rawStatus === 'OFFLINE'
            ? 'NO_PRINTER'
            : 'OFFLINE';
      const tokenSupported = supportsBridgeToken(data.version, data.tokenRequired);
      lastKnownBridgeSupportsToken = tokenSupported;
      return {
        reachable: true,
        status,
        device: data.device,
        selectedPrinter: data.selectedPrinter ?? data.device ?? null,
        printers: Array.isArray(data.printers) ? data.printers : undefined,
        autoSelected: Boolean(data.autoSelected),
        platform: data.platform,
        version: data.version,
        tokenRequired: Boolean(data.tokenRequired),
      };
    }
    return { reachable: false, status: 'OFFLINE' };
  } catch {
    return { reachable: false, status: 'OFFLINE' };
  }
}

export async function checkHardwareBridge(): Promise<boolean> {
  const status = await getHardwareBridgeStatus();
  return status.reachable && status.status === 'CONNECTED';
}

export async function listBridgePrinters(): Promise<{
  printers: BridgePrinterInfo[];
  selectedPrinter: string | null;
}> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`${BRIDGE_URL}/printers`, { signal: controller.signal });
    clearTimeout(timeoutId);
    if (!res.ok) return { printers: [], selectedPrinter: null };
    const data = await res.json();
    return {
      printers: Array.isArray(data.printers) ? data.printers : [],
      selectedPrinter: data.selectedPrinter ?? null,
    };
  } catch {
    return { printers: [], selectedPrinter: null };
  }
}

export async function selectBridgePrinter(printerName: string): Promise<boolean> {
  try {
    const res = await fetch(`${BRIDGE_URL}/select-printer`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getBridgeAuthHeaders(),
      },
      body: JSON.stringify({ printerName }),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data.success === true;
  } catch {
    return false;
  }
}

export interface UsbEndpointResult {
  endpointOut: number;
  interfaceNumber: number;
  isPrinterClass: boolean;
}

/**
 * Robustly inspects USB device configurations and interfaces.
 * Prioritizes standard USB Printer Class (0x07) interfaces and bulk OUT endpoints.
 * Explicitly skips HID (mouse/keyboard: 0x03) and Mass Storage (0x08) to isolate the printer.
 */
export function findUsbOutEndpoint(device: any): UsbEndpointResult {
  let targetInterfaceNumber = 0;
  let endpointOut = 1;
  let foundEndpoint = false;

  const interfaces = device.configuration?.interfaces || [];

  // Pass 1: Seek strict USB Printer Class (Class 7) Bulk OUT endpoint
  for (const iface of interfaces) {
    for (const alt of iface.alternates || []) {
      if (alt.interfaceClass === USB_CLASS_PRINTER) {
        for (const ep of alt.endpoints || []) {
          if (ep.direction === 'out' && ep.type === 'bulk') {
            return {
              endpointOut: ep.endpointNumber,
              interfaceNumber: iface.interfaceNumber,
              isPrinterClass: true,
            };
          }
        }
      }
    }
  }

  // Pass 2: Fall back to bulk OUT endpoint on non-HID, non-MassStorage interfaces (e.g. Vendor Specific 0xFF)
  for (const iface of interfaces) {
    for (const alt of iface.alternates || []) {
      // Strictly skip keyboards, mice, and flash storage
      if (alt.interfaceClass === USB_CLASS_HID || alt.interfaceClass === USB_CLASS_MASS_STORAGE) {
        continue;
      }

      for (const ep of alt.endpoints || []) {
        if (ep.direction === 'out') {
          if (!foundEndpoint || ep.type === 'bulk') {
            endpointOut = ep.endpointNumber;
            targetInterfaceNumber = iface.interfaceNumber;
            foundEndpoint = true;
            if (ep.type === 'bulk') {
              return { endpointOut, interfaceNumber: targetInterfaceNumber, isPrinterClass: false };
            }
          }
        }
      }
    }
  }

  return { endpointOut, interfaceNumber: targetInterfaceNumber, isPrinterClass: false };
}

/**
 * Checks whether a given USB device has Printer Class interfaces or printer naming
 */
export function isPrinterDevice(device: any): boolean {
  if (!device) return false;

  const interfaces = device.configuration?.interfaces || [];
  for (const iface of interfaces) {
    for (const alt of iface.alternates || []) {
      if (alt.interfaceClass === USB_CLASS_PRINTER) {
        return true;
      }
    }
  }

  const name = `${device.productName || ''} ${device.manufacturerName || ''}`.toLowerCase();
  return (
    name.includes('print') ||
    name.includes('pos') ||
    name.includes('receipt') ||
    name.includes('thermal') ||
    name.includes('epson') ||
    name.includes('xprinter') ||
    name.includes('star') ||
    name.includes('rongta')
  );
}

/**
 * Compares an active USB/Serial device against saved hardware identifiers
 */
export function matchesSavedPrinter(device: any, saved: BoundPrinterDevice | null): boolean {
  if (!device || !saved) return false;

  const devVid = device.vendorId ?? device.usbVendorId;
  const devPid = device.productId ?? device.usbProductId;
  const devSerial = device.serialNumber;

  if (saved.vendorId !== undefined && devVid !== undefined && saved.vendorId !== devVid) {
    return false;
  }
  if (saved.productId !== undefined && devPid !== undefined && saved.productId !== devPid) {
    return false;
  }
  if (saved.serialNumber && devSerial && saved.serialNumber !== devSerial) {
    return false;
  }

  // If vendorId and productId matched (or matched when serialNumber was omitted)
  return saved.vendorId === devVid && saved.productId === devPid;
}
