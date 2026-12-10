import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  WebSerialPrinterService,
  BridgeSetupRequiredError,
  BridgeTokenRequiredError,
} from '../webSerialPrinter';

describe('WebSerialPrinterService Device Binding and Persistence', () => {
  let printerService: WebSerialPrinterService;
  let mockStorage: Record<string, string> = {};

  beforeEach(() => {
    mockStorage = {};
    const fakeLocalStorage = {
      getItem: (key: string) => mockStorage[key] ?? null,
      setItem: (key: string, val: string) => {
        mockStorage[key] = val;
      },
      removeItem: (key: string) => {
        delete mockStorage[key];
      },
      clear: () => {
        mockStorage = {};
      },
    };

    vi.stubGlobal('localStorage', fakeLocalStorage);
    printerService = new WebSerialPrinterService();
  });

  it('saves and retrieves bound printer device in localStorage', () => {
    expect(printerService.getBoundPrinter()).toBeNull();

    const boundInfo = {
      vendorId: 0x0483,
      productId: 0x5740,
      deviceName: 'Thermal Receipt 80mm',
      manufacturerName: 'Monks POS',
      transport: 'usb' as const,
    };

    printerService.saveBoundPrinter(boundInfo);
    const retrieved = printerService.getBoundPrinter();

    expect(retrieved).not.toBeNull();
    expect(retrieved?.vendorId).toBe(0x0483);
    expect(retrieved?.productId).toBe(0x5740);
    expect(retrieved?.deviceName).toBe('Thermal Receipt 80mm');
    expect(retrieved?.transport).toBe('usb');
  });

  it('clears bound printer device on clearBoundPrinter', () => {
    printerService.saveBoundPrinter({
      vendorId: 0x0416,
      productId: 0x5011,
      transport: 'usb',
    });
    expect(printerService.getBoundPrinter()).not.toBeNull();

    printerService.clearBoundPrinter();
    expect(printerService.getBoundPrinter()).toBeNull();
  });

  it('isolates bound printer from other connected devices (mouse/keyboard)', () => {
    printerService.saveBoundPrinter({
      vendorId: 0x04b8,
      productId: 0x0202,
      deviceName: 'Epson TM-T88',
      transport: 'usb',
    });

    const bound = printerService.getBoundPrinter();

    const mouseDevice = {
      vendorId: 0x046d, // Logitech
      productId: 0xc534,
      productName: 'USB Optical Mouse',
    };

    const printerDevice = {
      vendorId: 0x04b8, // Epson
      productId: 0x0202,
      productName: 'Epson TM-T88VI',
    };

    // Verify isolation logic
    const isMouse =
      bound?.vendorId === mouseDevice.vendorId && bound?.productId === mouseDevice.productId;
    const isPrinter =
      bound?.vendorId === printerDevice.vendorId && bound?.productId === printerDevice.productId;

    expect(isMouse).toBe(false);
    expect(isPrinter).toBe(true);
  });

  describe('Windows Bridge & Legacy Browser Migration', () => {
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    it('auto-migrates legacy browser boundDevice and preferredTransport back to auto', () => {
      mockStorage['monks_bound_printer_device'] = JSON.stringify({
        deviceName: 'Windows / Browser Print Spooler',
        transport: 'browser',
      });
      expect(printerService.getBoundPrinter()).toBeNull();
      expect(mockStorage['monks_bound_printer_device']).toBeUndefined();
    });

    it('throws BridgeSetupRequiredError on Windows when autoConnect/requestAndConnect cannot reach bridge', async () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
      vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Connection refused')));

      await expect(printerService.requestAndConnect(9600, 'auto')).rejects.toThrow(
        BridgeSetupRequiredError
      );
    });

    it('connects to Windows Print Service automatically when 127.0.0.1:12111 is reachable', async () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
      vi.stubGlobal(
        'fetch',
        vi.fn().mockResolvedValue({
          ok: true,
          json: async () => ({
            status: 'CONNECTED',
            device: 'XP-80C',
            selectedPrinter: 'XP-80C',
            platform: 'win32',
            printers: [{ name: 'XP-80C', portName: 'USB001', isThermal: true }],
          }),
        })
      );

      const ok = await printerService.autoConnect(9600);
      expect(ok).toBe(true);
      expect(printerService.isConnected()).toBe(true);
      expect(printerService.getPortInfo()?.type).toBe('bridge');
      expect(printerService.getPortInfo()?.deviceName).toBe('XP-80C');
    });

    it('throws BridgeTokenRequiredError when bridge /print returns HTTP 401', async () => {
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
      vi.stubGlobal(
        'fetch',
        vi
          .fn()
          .mockResolvedValueOnce({
            ok: true,
            status: 200,
            json: async () => ({
              status: 'CONNECTED',
              device: 'XP-80C',
              selectedPrinter: 'XP-80C',
              platform: 'win32',
              version: '2.1.1',
              tokenRequired: true,
            }),
          })
          .mockResolvedValueOnce({
            ok: false,
            status: 401,
            json: async () => ({ success: false, error: 'Missing or invalid X-Bridge-Token' }),
          })
      );

      await printerService.autoConnect(9600);
      await expect(printerService.writeBytes(new Uint8Array([0x1b, 0x40]))).rejects.toThrow(
        BridgeTokenRequiredError
      );
    });

    it('omits X-Bridge-Token for legacy (< 2.1.0) Windows Print Service even if localStorage has a token', async () => {
      mockStorage['monks_dream_bridge_token'] = 'stale-token-value';
      vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
      const fetchMock = vi
        .fn()
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({
            status: 'CONNECTED',
            device: 'XP-80C',
            selectedPrinter: 'XP-80C',
            platform: 'win32',
            version: '2.0.0',
          }),
        })
        .mockResolvedValueOnce({
          ok: true,
          status: 200,
          json: async () => ({ success: true }),
        });
      vi.stubGlobal('fetch', fetchMock);

      await printerService.autoConnect(9600);
      const ok = await printerService.writeBytes(new Uint8Array([0x1b, 0x40]));
      expect(ok).toBe(true);
      const printCallHeaders = fetchMock.mock.calls[1]?.[1]?.headers || {};
      expect(printCallHeaders['X-Bridge-Token']).toBeUndefined();
    });
  });
});
