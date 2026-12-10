/**
 * Unified Hardware Printer Driver
 * Communicates directly with USB/Serial thermal receipt printers and RJ11 cash drawers.
 * Isolates thermal printers from general USB devices (mice, keyboards, dongles).
 */

import { buildCashDrawerKickBytes } from './escposBuilder';
import {
  type SerialPortInfo,
  type BoundPrinterDevice,
  type HardwareBridgeStatus,
  BRIDGE_URL,
  getBridgeAuthHeaders,
  checkHardwareBridge,
  getHardwareBridgeStatus,
  selectBridgePrinter,
  isWindowsPlatform,
  findUsbOutEndpoint,
  isPrinterDevice,
  matchesSavedPrinter,
} from './webPrinterTransport';

export * from './webPrinterTransport';

export class BridgeSetupRequiredError extends Error {
  public readonly code = 'BRIDGE_SETUP_REQUIRED';
  constructor(message = 'Windows Print Service is not running yet.') {
    super(message);
    this.name = 'BridgeSetupRequiredError';
  }
}

export class BridgeNoPrinterError extends Error {
  public readonly code = 'BRIDGE_NO_PRINTER';
  constructor(
    message = 'Windows Print Service is running, but no physical thermal printer was detected. Plug in your USB printer and power it on.'
  ) {
    super(message);
    this.name = 'BridgeNoPrinterError';
  }
}

export class BridgeTokenRequiredError extends Error {
  public readonly code = 'BRIDGE_TOKEN_REQUIRED';
  constructor(
    message = 'Bridge token required — right-click the Print Service tray icon ("Copy Bridge Token") or copy ~/.monks-dream-bridge-token and paste it to pair.'
  ) {
    super(message);
    this.name = 'BridgeTokenRequiredError';
  }
}

export class WebSerialPrinterService {
  private static BOUND_DEVICE_KEY = 'monks_bound_printer_device';

  private serialPort: any = null;
  private serialWriter: any = null;
  private usbDevice: any = null;
  private usbEndpointOut: number = 1;
  private usbInterfaceNumber: number = 0;
  private isConnecting: boolean = false;
  private baudRate: number = 9600;
  private connectionType: 'none' | 'bridge' | 'serial' | 'usb' = 'none';
  private bridgeStatus: HardwareBridgeStatus | null = null;
  private selectedBridgePrinterName: string | null = null;
  private lastError: string | null = null;
  private lastLoggedAutoError: string | null = null;

  // Hotplug watchdog callbacks
  private onDisconnectListener: (() => void) | null = null;
  private onConnectListener: (() => void) | null = null;
  private hotplugAttached: boolean = false;

  public getLastError(): string | null {
    return this.lastError;
  }

  private formatUsbAccessDeniedMessage(deviceName: string): string {
    const isWindows =
      typeof navigator !== 'undefined' && /windows/i.test(navigator.userAgent || '');
    if (isWindows) {
      return `Access denied to "${deviceName}". Windows is using its built-in usbprint driver, which blocks Chrome WebUSB. Install the WinUSB driver for this printer using Zadig (zadig.akeo.ie), or switch Transport Mode to WebSerial (COM).`;
    }
    return `Access denied to "${deviceName}". Another program or OS driver (usblp/udev) is using it. On Linux, run 'sudo bash scripts/fix-thermal-printer-permissions.sh' and replug the printer; on Windows, install WinUSB via Zadig (zadig.akeo.ie).`;
  }

  public isSupported(): boolean {
    if (isWindowsPlatform()) return true;
    if (typeof navigator === 'undefined') return false;
    return 'usb' in navigator || 'serial' in navigator;
  }

  public isConnected(): boolean {
    if (this.connectionType === 'bridge') return true;
    if (this.connectionType === 'usb') {
      return this.usbDevice !== null && this.usbDevice.opened === true;
    }
    if (this.connectionType === 'serial') {
      return this.serialPort !== null && this.serialWriter !== null;
    }
    return false;
  }

  public getBridgeStatus(): HardwareBridgeStatus | null {
    return this.bridgeStatus;
  }

  public setSelectedBridgePrinter(printerName: string): void {
    this.selectedBridgePrinterName = printerName;
    if (this.connectionType === 'bridge') {
      this.saveBoundPrinter({
        deviceName: printerName,
        manufacturerName: 'Windows Print Service',
        transport: 'bridge',
      });
    }
  }

  public getBoundPrinter(): BoundPrinterDevice | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const raw = localStorage.getItem(WebSerialPrinterService.BOUND_DEVICE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed?.transport === 'browser') {
        localStorage.removeItem(WebSerialPrinterService.BOUND_DEVICE_KEY);
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public saveBoundPrinter(device: BoundPrinterDevice): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.setItem(WebSerialPrinterService.BOUND_DEVICE_KEY, JSON.stringify(device));
    } catch {
      // Storage unavailable or quota exceeded
    }
  }

  public clearBoundPrinter(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      localStorage.removeItem(WebSerialPrinterService.BOUND_DEVICE_KEY);
    } catch {
      // Ignore
    }
  }

  public getPortInfo(): SerialPortInfo | null {
    if (this.connectionType === 'bridge') {
      const printerName =
        this.selectedBridgePrinterName ||
        this.bridgeStatus?.selectedPrinter ||
        this.bridgeStatus?.device ||
        'Windows / Local Print Service';
      return {
        deviceName: printerName,
        manufacturerName:
          this.bridgeStatus?.platform === 'win32'
            ? 'Windows Print Service (127.0.0.1:12111)'
            : 'Local Hardware Bridge (127.0.0.1:12111)',
        type: 'bridge',
      };
    }
    if (this.connectionType === 'usb' && this.usbDevice) {
      return {
        usbVendorId: this.usbDevice.vendorId,
        usbProductId: this.usbDevice.productId,
        deviceName: this.usbDevice.productName || 'USB Thermal Printer',
        manufacturerName: this.usbDevice.manufacturerName,
        serialNumber: this.usbDevice.serialNumber,
        interfaceNumber: this.usbInterfaceNumber,
        endpointOut: this.usbEndpointOut,
        type: 'usb',
      };
    }
    if (
      this.connectionType === 'serial' &&
      this.serialPort &&
      typeof this.serialPort.getInfo === 'function'
    ) {
      const info = this.serialPort.getInfo();
      return {
        ...info,
        deviceName: 'Serial Thermal Printer',
        type: 'serial',
      };
    }
    return null;
  }

  public async checkBridge(): Promise<boolean> {
    return checkHardwareBridge();
  }

  public async verifyBridgeConnection(): Promise<boolean> {
    if (this.connectionType !== 'bridge') return this.isConnected();
    const status = await getHardwareBridgeStatus();
    this.bridgeStatus = status;
    if (status.reachable && status.status === 'CONNECTED') {
      const activePrinter =
        status.selectedPrinter || status.device || this.selectedBridgePrinterName;
      if (activePrinter) {
        this.selectedBridgePrinterName = activePrinter;
      }
      return true;
    }
    this.connectionType = 'none';
    this.selectedBridgePrinterName = null;
    if (status.reachable && status.status === 'NO_PRINTER') {
      this.lastError =
        'Windows Print Service is running — plug in and power on your USB thermal printer.';
    }
    return false;
  }

  /**
   * Set hotplug callbacks to reactively update station state when devices are plugged/unplugged
   */
  public setHotplugCallbacks(callbacks: {
    onDisconnect?: () => void;
    onConnect?: () => void;
  }): void {
    this.onDisconnectListener = callbacks.onDisconnect || null;
    this.onConnectListener = callbacks.onConnect || null;
    this.attachHotplugListeners();
  }

  private attachHotplugListeners(): void {
    if (this.hotplugAttached || typeof navigator === 'undefined') return;

    if ('usb' in navigator) {
      (navigator as any).usb.addEventListener('disconnect', this.handleUsbDisconnect);
      (navigator as any).usb.addEventListener('connect', this.handleUsbConnect);
    }

    if ('serial' in navigator) {
      (navigator as any).serial.addEventListener('disconnect', this.handleSerialDisconnect);
      (navigator as any).serial.addEventListener('connect', this.handleSerialConnect);
    }

    this.hotplugAttached = true;
  }

  private handleUsbDisconnect = (event: any) => {
    const disconnectedDev = event.device;
    if (
      this.usbDevice &&
      disconnectedDev &&
      disconnectedDev.vendorId === this.usbDevice.vendorId &&
      disconnectedDev.productId === this.usbDevice.productId
    ) {
      console.warn(
        `[WebPrinter] Bound USB printer disconnected: ${disconnectedDev.productName || 'USB Device'}`
      );
      this.disconnect();
      if (this.onDisconnectListener) {
        this.onDisconnectListener();
      }
    }
  };

  private handleUsbConnect = (event: any) => {
    const connectedDev = event.device;
    const bound = this.getBoundPrinter();
    // Only auto-reconnect if connected device matches bound printer (ignore mice, keyboards, dongles)
    if (bound && bound.transport === 'usb' && matchesSavedPrinter(connectedDev, bound)) {
      console.info(
        `[WebPrinter] Bound USB printer re-attached: ${connectedDev.productName || 'Printer'}. Auto-connecting...`
      );
      this.autoConnect(this.baudRate).then((connected) => {
        if (connected && this.onConnectListener) {
          this.onConnectListener();
        }
      });
    }
  };

  private handleSerialDisconnect = () => {
    if (this.connectionType === 'serial') {
      console.warn('[WebPrinter] Serial printer disconnected');
      this.disconnect();
      if (this.onDisconnectListener) {
        this.onDisconnectListener();
      }
    }
  };

  private handleSerialConnect = () => {
    const bound = this.getBoundPrinter();
    if (bound && bound.transport === 'serial') {
      console.info('[WebPrinter] Serial printer re-attached. Auto-connecting...');
      this.autoConnect(this.baudRate).then((connected) => {
        if (connected && this.onConnectListener) {
          this.onConnectListener();
        }
      });
    }
  };

  /**
   * Silently reconnect to authorized devices, filtering for the bound printer
   */
  public async autoConnect(baudRate: number = 9600): Promise<boolean> {
    if (this.isConnected() || this.isConnecting) {
      return this.isConnected();
    }

    try {
      this.isConnecting = true;
      this.baudRate = baudRate;
      this.lastError = null;
      this.attachHotplugListeners();

      const bound = this.getBoundPrinter();
      const savedTransport =
        typeof localStorage !== 'undefined'
          ? localStorage.getItem('monks_pos_preferred_transport')
          : null;

      if (savedTransport === 'browser' && typeof localStorage !== 'undefined') {
        localStorage.setItem('monks_pos_preferred_transport', 'auto');
      }

      // 0. On Windows (or when bridge is explicitly enabled / ?mode=printer), probe Local Print Service first
      const shouldProbeBridge =
        isWindowsPlatform() ||
        savedTransport === 'bridge' ||
        bound?.transport === 'bridge' ||
        (typeof window !== 'undefined' &&
          (localStorage.getItem('monks_enable_bridge_daemon') === 'true' ||
            window.location?.search?.includes('mode=printer')));

      if (shouldProbeBridge) {
        const status = await getHardwareBridgeStatus();
        this.bridgeStatus = status;
        if (status.reachable && status.status === 'CONNECTED') {
          let activePrinter = status.selectedPrinter || status.device || 'Windows Thermal Printer';
          if (bound?.transport === 'bridge' && bound.deviceName && status.printers?.length) {
            const matched = status.printers.find(
              (p) => p.name.toLowerCase() === bound.deviceName?.toLowerCase()
            );
            if (matched) {
              activePrinter = matched.name;
              await selectBridgePrinter(matched.name);
            }
          }
          this.connectionType = 'bridge';
          this.selectedBridgePrinterName = activePrinter;
          this.saveBoundPrinter({
            deviceName: activePrinter,
            manufacturerName:
              status.platform === 'win32' ? 'Windows Print Service' : 'Local Bridge',
            transport: 'bridge',
          });
          console.info(`[WebPrinter] Connected via Local Print Service: ${activePrinter}`);
          return true;
        }
        if (status.reachable && status.status === 'NO_PRINTER') {
          this.lastError =
            'Windows Print Service is running — plug in and power on your USB thermal printer.';
        }
      }

      // 1. Try WebUSB authorized devices
      if (typeof navigator !== 'undefined' && 'usb' in navigator) {
        try {
          const usbDevices = await (navigator as any).usb.getDevices();
          if (usbDevices.length > 0) {
            // Sort/filter: prioritize device matching bound printer or printer class
            let targetDevices: any[] = [];
            if (bound) {
              const matched = usbDevices.filter((d: any) => matchesSavedPrinter(d, bound));
              if (matched.length > 0) {
                targetDevices = matched;
              }
            }

            if (targetDevices.length === 0) {
              // Fallback to devices recognized as printers
              targetDevices = usbDevices.filter((d: any) => isPrinterDevice(d));
            }

            // Never fall back to non-printer USB devices (e.g. Wireless_Device / HID / storage)
            for (const candidate of targetDevices) {
              try {
                await this.openUsbDevice(candidate);
                this.lastError = null;
                this.lastLoggedAutoError = null;
                console.info(
                  `[WebPrinter] Silently reconnected to authorized USB device: ${candidate.productName || 'USB Printer'}`
                );
                return true;
              } catch (devErr: any) {
                const msg = devErr?.message || String(devErr);
                this.lastError = msg;
                if (this.lastLoggedAutoError !== msg) {
                  this.lastLoggedAutoError = msg;
                  console.warn(
                    `[WebPrinter] Candidate USB device ${candidate.productName || 'Device'} failed to open:`,
                    devErr
                  );
                }
              }
            }
          }
        } catch (err) {
          console.warn('[WebPrinter] WebUSB silent auto-connect failed:', err);
        }
      }

      // 2. Try WebSerial authorized ports
      if (typeof navigator !== 'undefined' && 'serial' in navigator) {
        try {
          const serialPorts = await (navigator as any).serial.getPorts();
          if (serialPorts.length > 0) {
            let targetPorts = serialPorts;
            if (bound) {
              const matched = serialPorts.filter((p: any) => {
                const info = typeof p.getInfo === 'function' ? p.getInfo() : {};
                return matchesSavedPrinter(info, bound);
              });
              if (matched.length > 0) {
                targetPorts = matched;
              }
            }
            const candidates = targetPorts.length > 0 ? targetPorts : serialPorts;
            for (const port of candidates) {
              try {
                await this.openSerialPort(port, baudRate);
                console.info('[WebPrinter] Silently reconnected to authorized Serial port');
                return true;
              } catch {
                // Try next
              }
            }
          }
        } catch {
          // Silent fallback
        }
      }

      return false;
    } finally {
      this.isConnecting = false;
    }
  }

  /**
   * Request pairing with a user prompt, supporting explicit transport choice
   */
  public async requestAndConnect(
    baudRate: number = 9600,
    preferredTransport: 'auto' | 'usb' | 'serial' | 'bridge' = 'auto'
  ): Promise<boolean> {
    try {
      this.isConnecting = true;
      this.baudRate = baudRate;
      this.lastError = null;
      this.lastLoggedAutoError = null;
      this.attachHotplugListeners();

      const isBridgeEnabled =
        isWindowsPlatform() ||
        (typeof window !== 'undefined' &&
          (localStorage.getItem('monks_enable_bridge_daemon') === 'true' ||
            window.location?.search?.includes('mode=printer')));

      if (
        preferredTransport === 'bridge' ||
        (isWindowsPlatform() && preferredTransport === 'auto')
      ) {
        const status = await getHardwareBridgeStatus();
        this.bridgeStatus = status;
        if (status.reachable && status.status === 'CONNECTED') {
          const activePrinter =
            status.selectedPrinter || status.device || 'Windows Thermal Printer';
          this.connectionType = 'bridge';
          this.selectedBridgePrinterName = activePrinter;
          this.saveBoundPrinter({
            deviceName: activePrinter,
            manufacturerName:
              status.platform === 'win32' ? 'Windows Print Service' : 'Local Bridge',
            transport: 'bridge',
          });
          return true;
        }
        if (status.reachable && status.status === 'NO_PRINTER') {
          throw new BridgeNoPrinterError();
        }
        throw new BridgeSetupRequiredError();
      }

      if (isBridgeEnabled && preferredTransport === 'auto') {
        const status = await getHardwareBridgeStatus();
        this.bridgeStatus = status;
        if (status.reachable && status.status === 'CONNECTED') {
          const activePrinter = status.selectedPrinter || status.device || 'Local Hardware Bridge';
          this.connectionType = 'bridge';
          this.selectedBridgePrinterName = activePrinter;
          return true;
        }
      }

      // Explicit Serial requested
      if (preferredTransport === 'serial') {
        if (typeof navigator !== 'undefined' && 'serial' in navigator) {
          const port = await (navigator as any).serial.requestPort();
          await this.openSerialPort(port, baudRate);
          return true;
        }
        throw new Error('WebSerial is not supported in this browser.');
      }

      // Explicit USB requested
      if (preferredTransport === 'usb') {
        if (typeof navigator !== 'undefined' && 'usb' in navigator) {
          const device = await (navigator as any).usb.requestDevice({ filters: [{}] });
          if (device) {
            await this.openUsbDevice(device);
            return true;
          }
        }
        throw new Error('WebUSB is not supported in this browser.');
      }

      // Auto mode: Try WebUSB first, fall back to WebSerial
      if (typeof navigator !== 'undefined' && 'usb' in navigator) {
        try {
          const device = await (navigator as any).usb.requestDevice({ filters: [{}] });
          if (device) {
            await this.openUsbDevice(device);
            return true;
          }
        } catch (usbErr: any) {
          if (usbErr.name === 'NotFoundError') {
            console.info('[WebPrinter] USB pairing cancelled by user');
            throw usbErr;
          }
          // If the user already selected a USB device and the OS denied access (e.g. Windows usbprint.sys),
          // surface the actionable driver message directly instead of hiding it behind a Serial dialog.
          const isDriverAccessDenied =
            usbErr.name === 'SecurityError' ||
            usbErr.message?.includes('Access denied') ||
            usbErr.message?.includes('WinUSB');
          if (!isDriverAccessDenied && 'serial' in navigator) {
            console.warn(
              '[WebPrinter] WebUSB failed, attempting WebSerial fallback:',
              usbErr.message
            );
            const port = await (navigator as any).serial.requestPort();
            await this.openSerialPort(port, baudRate);
            return true;
          }
          this.lastError = usbErr.message || String(usbErr);
          throw usbErr;
        }
      } else if (typeof navigator !== 'undefined' && 'serial' in navigator) {
        const port = await (navigator as any).serial.requestPort();
        await this.openSerialPort(port, baudRate);
        return true;
      } else {
        throw new Error(
          'WebUSB / WebSerial is not supported in this browser. Please use Chrome or Edge.'
        );
      }

      throw new Error('Printer hardware bridge or device not available.');
    } finally {
      this.isConnecting = false;
    }
  }

  private async openUsbDevice(device: any): Promise<void> {
    await this.disconnect();

    try {
      await device.open();
    } catch (err: any) {
      if (err.name === 'SecurityError' || err.message?.includes('Access denied')) {
        const msg = this.formatUsbAccessDeniedMessage(device.productName || 'Printer');
        this.lastError = msg;
        throw new Error(msg, { cause: err });
      }
      this.lastError = err?.message || String(err);
      throw err;
    }

    if (device.configuration === null) {
      try {
        await device.selectConfiguration(1);
      } catch (err: any) {
        console.warn(
          '[WebPrinter] Could not select configuration 1, using active configuration:',
          err
        );
      }
    }

    const { endpointOut, interfaceNumber } = findUsbOutEndpoint(device);

    try {
      await device.claimInterface(interfaceNumber);
    } catch (claimErr: any) {
      if (claimErr?.name === 'SecurityError') {
        throw new Error(
          `USB device "${device.productName || 'Device'}" implements a protected interface class and cannot be claimed as a printer.`,
          { cause: claimErr }
        );
      }

      console.warn(
        '[WebPrinter] Primary claimInterface failed, attempting device reset & retry:',
        claimErr
      );

      let retrySuccess = false;
      try {
        if (typeof device.reset === 'function') {
          await device.reset();
          await device.claimInterface(interfaceNumber);
          retrySuccess = true;
        }
      } catch (retryErr) {
        console.warn('[WebPrinter] Retry after reset failed:', retryErr);
      }

      if (!retrySuccess) {
        if (
          claimErr.name === 'NetworkError' ||
          claimErr.message?.includes('Unable to claim interface') ||
          claimErr.name === 'SecurityError'
        ) {
          throw new Error(
            `Unable to claim USB interface for "${device.productName || 'Printer'}". The OS kernel module (usblp) or another process is holding it. Run 'sudo bash scripts/fix-thermal-printer-permissions.sh' to release it permanently.`,
            { cause: claimErr }
          );
        }
        throw claimErr;
      }
    }

    this.usbDevice = device;
    this.usbEndpointOut = endpointOut;
    this.usbInterfaceNumber = interfaceNumber;
    this.connectionType = 'usb';

    // Persist hardware binding
    this.saveBoundPrinter({
      vendorId: device.vendorId,
      productId: device.productId,
      serialNumber: device.serialNumber,
      deviceName: device.productName || 'USB Thermal Printer',
      manufacturerName: device.manufacturerName,
      transport: 'usb',
    });

    console.info(
      `[WebPrinter] Connected to USB printer: ${device.productName || 'Device'} (VID: 0x${device.vendorId?.toString(16)}, PID: 0x${device.productId?.toString(16)}) on ep ${endpointOut} (interface ${interfaceNumber})`
    );
  }

  private async openSerialPort(port: any, baudRate: number): Promise<void> {
    await this.disconnect();
    this.baudRate = baudRate;
    await port.open({
      baudRate: this.baudRate,
      dataBits: 8,
      stopBits: 1,
      parity: 'none',
      flowControl: 'none',
    });
    this.serialPort = port;
    this.serialWriter = port.writable.getWriter();
    this.connectionType = 'serial';

    const info = typeof port.getInfo === 'function' ? port.getInfo() : {};
    this.saveBoundPrinter({
      vendorId: info.usbVendorId,
      productId: info.usbProductId,
      deviceName: 'Serial Thermal Printer',
      transport: 'serial',
    });
  }

  public async writeBytes(bytes: Uint8Array): Promise<boolean> {
    if (!this.isConnected()) {
      const bridgeConnected = await this.checkBridge();
      if (bridgeConnected) {
        this.connectionType = 'bridge';
      } else {
        throw new Error('Thermal printer is not connected.');
      }
    }

    if (this.connectionType === 'bridge') {
      const authHeaders = getBridgeAuthHeaders();
      const baseHeaders: Record<string, string> = {
        'Content-Type': 'application/octet-stream',
      };
      if (this.selectedBridgePrinterName) {
        baseHeaders['X-Printer-Name'] = encodeURIComponent(this.selectedBridgePrinterName);
      }

      const sendToBridge = async (headers: Record<string, string>) => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000);
        try {
          return await fetch(`${BRIDGE_URL}/print`, {
            method: 'POST',
            headers,
            body: bytes as any,
            signal: controller.signal,
          });
        } finally {
          clearTimeout(timeoutId);
        }
      };

      let res: Response;
      try {
        res = await sendToBridge({ ...baseHeaders, ...authHeaders });
      } catch (fetchErr: any) {
        // Legacy (< 2.1.0) Windows Print Service rejects x-bridge-token in CORS preflight.
        // Retry once without X-Bridge-Token; >= 2.1.1 bridges will reply 401 cleanly.
        if (authHeaders['X-Bridge-Token']) {
          try {
            res = await sendToBridge(baseHeaders);
          } catch {
            const msg =
              'Windows Print Service blocked the request (CORS / outdated v2.1.0). Click Update to install v2.1.1.';
            this.lastError = msg;
            throw new Error(msg, { cause: fetchErr });
          }
        } else {
          const msg =
            'Windows Print Service connection failed — ensure the service is running or install update v2.1.1.';
          this.lastError = msg;
          throw new Error(msg, { cause: fetchErr });
        }
      }

      if (res.status === 401) {
        const msg =
          'Bridge token required — right-click the Print Service tray icon ("Copy Bridge Token") or copy ~/.monks-dream-bridge-token and paste it to pair.';
        this.lastError = msg;
        throw new BridgeTokenRequiredError(msg);
      }
      const data = await res.json();
      if (!res.ok || data.success !== true) {
        throw new Error(data.error || 'Local Print Service failed to print.');
      }
      return true;
    }

    if (this.connectionType === 'usb' && this.usbDevice) {
      try {
        await this.usbDevice.transferOut(this.usbEndpointOut, bytes);
        return true;
      } catch (err) {
        await this.disconnect();
        throw err;
      }
    }

    if (this.connectionType === 'serial' && this.serialWriter) {
      try {
        await this.serialWriter.write(bytes);
        return true;
      } catch (err) {
        await this.disconnect();
        throw err;
      }
    }

    return false;
  }

  public async kickCashDrawer(): Promise<boolean> {
    if (this.connectionType === 'bridge') {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000);
        const res = await fetch(`${BRIDGE_URL}/kick`, {
          method: 'POST',
          headers: getBridgeAuthHeaders(),
          signal: controller.signal,
        }).finally(() => clearTimeout(timeoutId));
        if (res.status === 401) {
          throw new BridgeTokenRequiredError();
        }
        const data = await res.json();
        return data.success === true;
      } catch (err) {
        if (err instanceof BridgeTokenRequiredError) throw err;
        // Silent fallback
      }
    }
    const kickBytes = buildCashDrawerKickBytes();
    return this.writeBytes(kickBytes);
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.serialWriter) {
        try {
          this.serialWriter.releaseLock();
        } catch {
          // Ignore
        }
        this.serialWriter = null;
      }
      if (this.serialPort) {
        try {
          await this.serialPort.close();
        } catch {
          // Ignore
        }
        this.serialPort = null;
      }
      if (this.usbDevice) {
        try {
          await this.usbDevice.close();
        } catch {
          // Ignore
        }
        this.usbDevice = null;
      }
    } finally {
      this.connectionType = 'none';
    }
  }

  public async forgetDevice(): Promise<void> {
    await this.disconnect();
    this.clearBoundPrinter();
    this.lastError = null;
    this.lastLoggedAutoError = null;
    console.info('[WebPrinter] Printer device pairing forgotten');
  }
}

export const webSerialPrinter = new WebSerialPrinterService();
