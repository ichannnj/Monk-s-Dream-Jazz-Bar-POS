import { supabase } from '../../shared/infrastructure/supabase';

export type StationType = 'PRINTER_STATION' | 'TIMECLOCK_KIOSK';

export interface PersistedStationSession {
  stationId: string;
  stationToken: string;
  stationType: StationType;
  stationName: string;
}

export interface StationCredentialRecord {
  id: string;
  station_type: StationType;
  station_name: string;
  pairing_expires_at: string | null;
  paired_at: string | null;
  revoked_at: string | null;
  last_seen_at: string | null;
  created_at: string;
  is_paired: boolean;
  is_revoked: boolean;
}

export interface GeneratedPairingCode {
  id: string;
  pairing_code: string;
  station_type: StationType;
  station_name: string;
  pairing_expires_at: string;
}

const STORAGE_PREFIX = 'monks_station_credential_';

export function getPersistedStationSession(
  stationType: StationType
): PersistedStationSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${stationType}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedStationSession;
    if (!parsed?.stationId || !parsed?.stationToken || parsed.stationType !== stationType) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedStationSession(session: PersistedStationSession): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${STORAGE_PREFIX}${session.stationType}`, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearPersistedStationSession(stationType: StationType): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${STORAGE_PREFIX}${stationType}`);
  } catch {
    // ignore
  }
}

export async function redeemStationPairingCode(
  pairingCode: string,
  stationType: StationType
): Promise<{ success: boolean; session?: PersistedStationSession; error?: string }> {
  const normalized = pairingCode.trim().toUpperCase();
  if (normalized.length < 4) {
    return { success: false, error: 'Enter the 6-character pairing code from Admin Settings.' };
  }

  const { data, error } = await (supabase as any).rpc('redeem_station_pairing_code', {
    p_pairing_code: normalized,
    p_station_type: stationType,
  });

  if (error) {
    return { success: false, error: error.message || 'Failed to redeem pairing code.' };
  }

  if (!data?.success || !data?.station_id || !data?.station_token) {
    return { success: false, error: data?.error || 'Invalid or expired pairing code.' };
  }

  const session: PersistedStationSession = {
    stationId: data.station_id,
    stationToken: data.station_token,
    stationType,
    stationName: data.station_name || stationType,
  };
  savePersistedStationSession(session);
  return { success: true, session };
}

export async function validatePersistedStationCredential(
  stationType: StationType
): Promise<{ valid: boolean; session?: PersistedStationSession }> {
  const session = getPersistedStationSession(stationType);
  if (!session) return { valid: false };

  const { data, error } = await (supabase as any).rpc('validate_station_credential', {
    p_station_id: session.stationId,
    p_station_token: session.stationToken,
    p_station_type: stationType,
  });

  if (error || !data?.valid) {
    clearPersistedStationSession(stationType);
    return { valid: false };
  }

  return { valid: true, session };
}

export async function createStationPairingCode(
  stationType: StationType,
  stationName?: string
): Promise<GeneratedPairingCode> {
  const { data, error } = await (supabase as any).rpc('create_station_pairing_code', {
    p_station_type: stationType,
    p_station_name: stationName || '',
  });
  if (error) throw error;
  return data as GeneratedPairingCode;
}

export async function listStationCredentials(): Promise<StationCredentialRecord[]> {
  const { data, error } = await (supabase as any).rpc('list_station_credentials');
  if (error) throw error;
  return (data || []) as StationCredentialRecord[];
}

export async function revokeStationCredential(stationId: string): Promise<boolean> {
  const { data, error } = await (supabase as any).rpc('revoke_station_credential', {
    p_station_id: stationId,
  });
  if (error) throw error;
  return Boolean(data);
}
