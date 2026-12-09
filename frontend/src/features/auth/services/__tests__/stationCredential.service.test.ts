import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getPersistedStationSession,
  savePersistedStationSession,
  clearPersistedStationSession,
  redeemStationPairingCode,
  validatePersistedStationCredential,
} from '../stationCredential.service';

const mockRpc = vi.fn();

vi.mock('../../../shared/infrastructure/supabase', () => ({
  supabase: {
    rpc: (...args: any[]) => mockRpc(...args),
  },
}));

describe('stationCredential.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    const store: Record<string, string> = {};
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store[k] ?? null,
        setItem: (k: string, v: string) => {
          store[k] = v;
        },
        removeItem: (k: string) => {
          delete store[k];
        },
      },
    });
  });

  it('redeems a valid pairing code and persists the station session', async () => {
    mockRpc.mockResolvedValueOnce({
      data: {
        success: true,
        station_id: 'st-1',
        station_token: 'tok-abc',
        station_type: 'PRINTER_STATION',
        station_name: 'Bar Counter PC',
      },
      error: null,
    });

    const res = await redeemStationPairingCode('abc123', 'PRINTER_STATION');
    expect(res.success).toBe(true);
    expect(res.session?.stationId).toBe('st-1');
    expect(mockRpc).toHaveBeenCalledWith('redeem_station_pairing_code', {
      p_pairing_code: 'ABC123',
      p_station_type: 'PRINTER_STATION',
    });

    const persisted = getPersistedStationSession('PRINTER_STATION');
    expect(persisted?.stationToken).toBe('tok-abc');
  });

  it('clears persisted session when validate_station_credential returns valid=false (revoked)', async () => {
    savePersistedStationSession({
      stationId: 'st-1',
      stationToken: 'tok-abc',
      stationType: 'TIMECLOCK_KIOSK',
      stationName: 'Door Kiosk',
    });

    mockRpc.mockResolvedValueOnce({
      data: { valid: false },
      error: null,
    });

    const res = await validatePersistedStationCredential('TIMECLOCK_KIOSK');
    expect(res.valid).toBe(false);
    expect(getPersistedStationSession('TIMECLOCK_KIOSK')).toBeNull();
  });

  it('returns valid=false without RPC call when no session is persisted', async () => {
    clearPersistedStationSession('PRINTER_STATION');
    const res = await validatePersistedStationCredential('PRINTER_STATION');
    expect(res.valid).toBe(false);
    expect(mockRpc).not.toHaveBeenCalled();
  });
});
