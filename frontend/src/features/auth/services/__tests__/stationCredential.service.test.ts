import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  getPersistedStationSession,
  savePersistedStationSession,
  clearPersistedStationSession,
  redeemStationPairingCode,
  validatePersistedStationCredential,
} from '../stationCredential.service';

const mockInvoke = vi.fn();
const mockSetSession = vi.fn();
const mockSignOut = vi.fn();

vi.mock('../../../shared/infrastructure/supabase', () => ({
  supabase: {
    functions: {
      invoke: (...args: any[]) => mockInvoke(...args),
    },
    auth: {
      setSession: (...args: any[]) => mockSetSession(...args),
      signOut: (...args: any[]) => mockSignOut(...args),
    },
  },
}));

describe('stationCredential.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSetSession.mockResolvedValue({ data: {}, error: null });
    mockSignOut.mockResolvedValue({ error: null });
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

  it('redeems a valid pairing code via auth-gateway, hydrates Supabase session, and persists credential', async () => {
    mockInvoke.mockResolvedValueOnce({
      data: {
        success: true,
        stationId: 'st-1',
        stationToken: 'tok-abc',
        stationType: 'PRINTER_STATION',
        stationName: 'Bar Counter PC',
        session: { access_token: 'acc-1', refresh_token: 'ref-1' },
      },
      error: null,
    });

    const res = await redeemStationPairingCode('abc123', 'PRINTER_STATION');
    expect(res.success).toBe(true);
    expect(res.session?.stationId).toBe('st-1');
    expect(mockInvoke).toHaveBeenCalledWith('auth-gateway', {
      body: {
        action: 'station-pair',
        pairingCode: 'ABC123',
        stationType: 'PRINTER_STATION',
      },
    });
    expect(mockSetSession).toHaveBeenCalledWith({
      access_token: 'acc-1',
      refresh_token: 'ref-1',
    });

    const persisted = getPersistedStationSession('PRINTER_STATION');
    expect(persisted?.stationToken).toBe('tok-abc');
  });

  it('clears persisted session and signs out when station-validate returns valid=false (revoked)', async () => {
    savePersistedStationSession({
      stationId: 'st-1',
      stationToken: 'tok-abc',
      stationType: 'TIMECLOCK_KIOSK',
      stationName: 'Door Kiosk',
    });

    mockInvoke.mockResolvedValueOnce({
      data: { valid: false },
      error: null,
    });

    const res = await validatePersistedStationCredential('TIMECLOCK_KIOSK');
    expect(res.valid).toBe(false);
    expect(getPersistedStationSession('TIMECLOCK_KIOSK')).toBeNull();
    expect(mockSignOut).toHaveBeenCalled();
  });

  it('returns valid=false without gateway call when no session is persisted', async () => {
    clearPersistedStationSession('PRINTER_STATION');
    const res = await validatePersistedStationCredential('PRINTER_STATION');
    expect(res.valid).toBe(false);
    expect(mockInvoke).not.toHaveBeenCalled();
  });
});
