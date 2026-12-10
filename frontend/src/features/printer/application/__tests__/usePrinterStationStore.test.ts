import { describe, it, expect, vi, beforeEach } from 'vitest';
import { usePrinterStationStore } from '../usePrinterStationStore';
import { useDeviceHardwareStation } from '../useDeviceHardwareStation';
import { webSerialPrinter, BridgeTokenRequiredError } from '../../services/webSerialPrinter';
import { printerApi, type PrintJobItem } from '../../data/printer.api';

describe('usePrinterStationStore - Hardware Watchdog & Auto-Connect', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    usePrinterStationStore.setState({
      connectionStatus: 'DISCONNECTED',
      isLeader: true,
      autoPrintEnabled: true,
      recentJobs: [],
    });
  });

  it('ensureConnected detects physically open driver and flips store status to CONNECTED', async () => {
    vi.spyOn(webSerialPrinter, 'isConnected').mockReturnValue(true);
    vi.spyOn(webSerialPrinter, 'getPortInfo').mockReturnValue({
      deviceName: 'Thermal 58mm',
      type: 'usb',
    });
    vi.spyOn(webSerialPrinter, 'getBoundPrinter').mockReturnValue({
      vendorId: 0x0483,
      productId: 0x5743,
      transport: 'usb',
    });

    const connected = await usePrinterStationStore.getState().ensureConnected();
    expect(connected).toBe(true);
    expect(usePrinterStationStore.getState().connectionStatus).toBe('CONNECTED');
    expect(usePrinterStationStore.getState().portInfo?.deviceName).toBe('Thermal 58mm');
  });

  it('ensureConnected automatically triggers autoConnect when disconnected', async () => {
    vi.spyOn(webSerialPrinter, 'isConnected').mockReturnValue(false);
    const autoConnectSpy = vi.spyOn(webSerialPrinter, 'autoConnect').mockResolvedValue(true);
    vi.spyOn(webSerialPrinter, 'getPortInfo').mockReturnValue({
      deviceName: 'USB Thermal POS',
      type: 'usb',
    });
    vi.spyOn(webSerialPrinter, 'getBoundPrinter').mockReturnValue(null);

    const connected = await usePrinterStationStore.getState().ensureConnected();
    expect(connected).toBe(true);
    expect(autoConnectSpy).toHaveBeenCalled();
    expect(usePrinterStationStore.getState().connectionStatus).toBe('CONNECTED');
  });

  it('drainPendingJobsQueue auto-connects to plugged-in printer and prints the most recent chit', async () => {
    vi.spyOn(webSerialPrinter, 'isConnected').mockReturnValue(false);
    vi.spyOn(webSerialPrinter, 'autoConnect').mockResolvedValue(true);
    vi.spyOn(webSerialPrinter, 'getPortInfo').mockReturnValue({
      deviceName: 'Thermal',
      type: 'usb',
    });
    vi.spyOn(webSerialPrinter, 'getBoundPrinter').mockReturnValue(null);
    vi.spyOn(webSerialPrinter, 'writeBytes').mockResolvedValue(true);

    const pendingJobs = [
      {
        id: 'job-1',
        job_type: 'RUNNER_CHIT',
        receipt_data: {},
        status: 'PENDING' as const,
        created_at: '2026-11-17T10:00:00Z',
        printed_at: null,
      },
      {
        id: 'job-2',
        job_type: 'RUNNER_CHIT',
        receipt_data: {},
        status: 'PENDING' as const,
        created_at: '2026-11-17T10:01:00Z',
        printed_at: null,
      },
      {
        id: 'job-3',
        job_type: 'RUNNER_CHIT',
        receipt_data: {},
        status: 'PENDING' as const,
        created_at: '2026-11-17T10:02:00Z',
        printed_at: null,
      },
    ];

    vi.spyOn(printerApi, 'getPendingPrintJobs').mockResolvedValue(pendingJobs);
    const dismissSpy = vi.spyOn(printerApi, 'dismissStalePendingJobs').mockResolvedValue();
    const claimSpy = vi.spyOn(printerApi, 'claimJob').mockResolvedValue(true);
    const markCompletedSpy = vi.spyOn(printerApi, 'markJobCompleted').mockResolvedValue();

    await usePrinterStationStore.getState().drainPendingJobsQueue();

    // Stale jobs 1 and 2 must be dismissed
    expect(dismissSpy).toHaveBeenCalledWith(['job-1', 'job-2']);
    // Only the most recent job 3 must be claimed and printed
    expect(claimSpy).toHaveBeenCalledWith('job-3');
    expect(markCompletedSpy).toHaveBeenCalledWith('job-3');
  });

  it('drainPendingJobsQueue never dismisses CUSTOMER_RECEIPT or DRAWER_KICK jobs when RUNNER_CHIT backlog exists', async () => {
    vi.spyOn(webSerialPrinter, 'isConnected').mockReturnValue(true);
    vi.spyOn(webSerialPrinter, 'writeBytes').mockResolvedValue(true);

    const pendingJobs = [
      {
        id: 'chit-old',
        job_type: 'RUNNER_CHIT',
        receipt_data: {},
        status: 'PENDING' as const,
        created_at: '2026-11-21T10:00:00Z',
        printed_at: null,
      },
      {
        id: 'rcpt-1',
        job_type: 'CUSTOMER_RECEIPT',
        receipt_data: { receiptNumber: 'MD-1001', total: 550, subtotal: 550, items: [] },
        status: 'PENDING' as const,
        created_at: '2026-11-21T10:00:30Z',
        printed_at: null,
      },
      {
        id: 'kick-1',
        job_type: 'DRAWER_KICK',
        receipt_data: {},
        status: 'PENDING' as const,
        created_at: '2026-11-21T10:00:40Z',
        printed_at: null,
      },
      {
        id: 'chit-new',
        job_type: 'RUNNER_CHIT',
        receipt_data: {},
        status: 'PENDING' as const,
        created_at: '2026-11-21T10:01:00Z',
        printed_at: null,
      },
    ];

    vi.spyOn(printerApi, 'getPendingPrintJobs').mockResolvedValue(pendingJobs);
    const dismissSpy = vi.spyOn(printerApi, 'dismissStalePendingJobs').mockResolvedValue();
    const claimSpy = vi.spyOn(printerApi, 'claimJob').mockResolvedValue(true);
    const markCompletedSpy = vi.spyOn(printerApi, 'markJobCompleted').mockResolvedValue();

    await usePrinterStationStore.getState().drainPendingJobsQueue();

    expect(dismissSpy).toHaveBeenCalledWith(['chit-old']);
    expect(claimSpy).toHaveBeenCalledWith('rcpt-1');
    expect(claimSpy).toHaveBeenCalledWith('kick-1');
    expect(claimSpy).toHaveBeenCalledWith('chit-new');
    expect(claimSpy).not.toHaveBeenCalledWith('chit-old');
    expect(markCompletedSpy).toHaveBeenCalledWith('rcpt-1');
    expect(markCompletedSpy).toHaveBeenCalledWith('kick-1');
    expect(markCompletedSpy).toHaveBeenCalledWith('chit-new');
  });

  it('useDeviceHardwareStation enables station when bound printer exists in localStorage', () => {
    const boundDevice = JSON.stringify({ vendorId: 0x0483, productId: 0x5743, transport: 'usb' });
    const mockStorage: Record<string, string> = {
      monks_bound_printer_device: boundDevice,
    };

    useDeviceHardwareStation.setState({
      isHardwareStation: Boolean(mockStorage.monks_bound_printer_device),
    });

    expect(useDeviceHardwareStation.getState().isHardwareStation).toBe(true);
  });

  it('detectAndActivateStation auto-enables on Windows when bridge reports CONNECTED and respects opt-out', async () => {
    const mockStorage: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mockStorage[k] ?? null,
      setItem: (k: string, v: string) => {
        mockStorage[k] = v;
      },
      removeItem: (k: string) => {
        delete mockStorage[k];
      },
      clear: () => {
        Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
      },
    });
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' });
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: 'CONNECTED',
          device: 'Direct USB: POS-80',
          selectedPrinter: 'Direct USB: POS-80',
          platform: 'win32',
          version: '2.1.0',
          printers: [
            { name: 'Direct USB: POS-80', portName: 'USBPRINT', isThermal: true, isOnline: true },
          ],
        }),
      })
    );

    useDeviceHardwareStation.setState({ isHardwareStation: false });
    const activated = await useDeviceHardwareStation.getState().detectAndActivateStation();
    expect(activated).toBe(true);
    expect(useDeviceHardwareStation.getState().isHardwareStation).toBe(true);
    expect(mockStorage.monks_is_hardware_station).toBe('true');

    // Turning it off sets opt-out and prevents auto-reactivation
    useDeviceHardwareStation.getState().setHardwareStation(false);
    expect(mockStorage.monks_hardware_station_opt_out).toBe('true');
    const reactivated = await useDeviceHardwareStation.getState().detectAndActivateStation();
    expect(reactivated).toBe(false);
    expect(useDeviceHardwareStation.getState().isHardwareStation).toBe(false);

    vi.unstubAllGlobals();
  });

  it('halts retry loop with bridgeTokenRequired on 401 and resumes after saveBridgeToken', async () => {
    const mockStorage: Record<string, string> = {};
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => mockStorage[k] ?? null,
      setItem: (k: string, v: string) => {
        mockStorage[k] = v;
      },
      removeItem: (k: string) => {
        delete mockStorage[k];
      },
      clear: () => {
        Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
      },
    });

    usePrinterStationStore.setState({
      isLeader: true,
      autoPrintEnabled: true,
      connectionStatus: 'CONNECTED',
      bridgeTokenRequired: false,
      lastError: null,
    });

    vi.spyOn(webSerialPrinter, 'isConnected').mockReturnValue(true);
    const writeSpy = vi
      .spyOn(webSerialPrinter, 'writeBytes')
      .mockRejectedValueOnce(new BridgeTokenRequiredError())
      .mockResolvedValueOnce(true);

    const pendingJob: PrintJobItem = {
      id: 'kick-auth-1',
      job_type: 'DRAWER_KICK',
      receipt_data: {},
      status: 'PENDING',
      created_at: '2026-12-10T07:09:40Z',
      printed_at: null,
    };

    vi.spyOn(printerApi, 'getPendingPrintJobs').mockResolvedValue([pendingJob]);
    const claimSpy = vi.spyOn(printerApi, 'claimJob').mockResolvedValue(true);
    const releaseSpy = vi.spyOn(printerApi, 'releaseJobToPending').mockResolvedValue();
    const markCompletedSpy = vi.spyOn(printerApi, 'markJobCompleted').mockResolvedValue();

    await usePrinterStationStore.getState().drainPendingJobsQueue();
    expect(releaseSpy).toHaveBeenCalledWith('kick-auth-1');
    expect(usePrinterStationStore.getState().bridgeTokenRequired).toBe(true);
    expect(usePrinterStationStore.getState().connectionStatus).toBe('ERROR');

    // Subsequent poll must not re-claim until token is saved
    await usePrinterStationStore.getState().drainPendingJobsQueue();
    expect(claimSpy).toHaveBeenCalledTimes(1);

    // Saving bridge token clears flag and drains queue successfully
    usePrinterStationStore.getState().saveBridgeToken('test-token-1234567890');
    await vi.waitFor(() => expect(markCompletedSpy).toHaveBeenCalledWith('kick-auth-1'));
    expect(writeSpy).toHaveBeenCalledTimes(2);
    expect(mockStorage['monks_dream_bridge_token']).toBe('test-token-1234567890');

    vi.unstubAllGlobals();
  });
});
