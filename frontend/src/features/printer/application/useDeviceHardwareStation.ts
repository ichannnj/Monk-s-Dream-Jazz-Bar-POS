import { create } from 'zustand';
import { toast } from '@/features/shared/toast/useToastStore';
import { isTabletApkRuntime } from '@/features/shared/utils/platformCapabilities';
import {
  getHardwareBridgeStatus,
  isBridgeUpdateRecommended,
  isPrinterDevice,
  isWindowsPlatform,
} from '../services/webPrinterTransport';
import { usePrinterStationStore } from './usePrinterStationStore';

const STORAGE_KEY = 'monks_is_hardware_station';
const OPT_OUT_KEY = 'monks_hardware_station_opt_out';

const getInitialStationStatus = (): boolean => {
  if (typeof window === 'undefined') return false;
  if (isTabletApkRuntime()) return false;
  if (window.location?.search?.includes('mode=printer')) return true;
  if (localStorage.getItem(OPT_OUT_KEY) === 'true') return false;
  if (localStorage.getItem(STORAGE_KEY) === 'true') return true;
  if (localStorage.getItem('monks_bound_printer_device') !== null) return true;
  return false;
};

interface DeviceHardwareStationState {
  isHardwareStation: boolean;
  isInitialized: boolean;
  setHardwareStation: (enabled: boolean) => void;
  detectAndActivateStation: () => Promise<boolean>;
  initDeviceStation: () => () => void;
}

let activeDeviceStationCleanup: (() => void) | null = null;
let deviceStationRefCount = 0;
let isDetectingStation = false;

export const useDeviceHardwareStation = create<DeviceHardwareStationState>((set, get) => ({
  isHardwareStation: getInitialStationStatus(),
  isInitialized: false,

  setHardwareStation: (enabled: boolean) => {
    if (typeof window !== 'undefined') {
      if (enabled) {
        localStorage.setItem(STORAGE_KEY, 'true');
        localStorage.removeItem(OPT_OUT_KEY);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.setItem(OPT_OUT_KEY, 'true');
      }
    }
    set({ isHardwareStation: enabled });
  },

  detectAndActivateStation: async (): Promise<boolean> => {
    if (typeof window === 'undefined') return false;
    if (isTabletApkRuntime()) return false;
    if (get().isHardwareStation) return true;
    if (localStorage.getItem(OPT_OUT_KEY) === 'true') return false;
    if (isDetectingStation) return false;

    isDetectingStation = true;
    try {
      // 1. Windows: Probe Silent Windows Print Service (127.0.0.1:12111)
      if (isWindowsPlatform()) {
        const status = await getHardwareBridgeStatus();
        const updateAvailable = isBridgeUpdateRecommended(status.version);
        usePrinterStationStore.setState({
          bridgeReachable: status.reachable,
          bridgeSetupRequired: !status.reachable,
          bridgeUpdateAvailable: updateAvailable,
          availableBridgePrinters: status.printers || [],
        });

        if (status.reachable && status.status === 'CONNECTED') {
          get().setHardwareStation(true);
          toast.success(
            `${status.selectedPrinter || status.device || 'USB Thermal Printer'} detected — this PC is now the active printing station.`,
            { title: 'Print Station Activated' }
          );
          return true;
        }
      }

      // 2. Linux / Apple / WinUSB: Check already-authorized USB & Serial devices
      if (typeof navigator !== 'undefined') {
        if ('usb' in navigator) {
          try {
            const devices = await (navigator as any).usb.getDevices();
            const printer = Array.isArray(devices)
              ? devices.find((d: any) => isPrinterDevice(d))
              : null;
            if (printer) {
              get().setHardwareStation(true);
              return true;
            }
          } catch {
            // Ignore WebUSB probe errors
          }
        }

        if ('serial' in navigator) {
          try {
            const ports = await (navigator as any).serial.getPorts();
            if (Array.isArray(ports) && ports.length > 0) {
              get().setHardwareStation(true);
              return true;
            }
          } catch {
            // Ignore WebSerial probe errors
          }
        }
      }

      return false;
    } finally {
      isDetectingStation = false;
    }
  },

  initDeviceStation: () => {
    // If not enabled on this device, do nothing
    if (!get().isHardwareStation) {
      return () => {};
    }

    deviceStationRefCount++;
    if (!activeDeviceStationCleanup) {
      set({ isInitialized: true });
      activeDeviceStationCleanup = usePrinterStationStore.getState().initStation();
    }

    let released = false;
    return () => {
      if (released) return;
      released = true;
      deviceStationRefCount = Math.max(0, deviceStationRefCount - 1);
      if (deviceStationRefCount === 0 && activeDeviceStationCleanup) {
        activeDeviceStationCleanup();
        activeDeviceStationCleanup = null;
        set({ isInitialized: false });
      }
    };
  },
}));
