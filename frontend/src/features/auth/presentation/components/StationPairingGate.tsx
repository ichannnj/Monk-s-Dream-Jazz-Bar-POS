import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { KeyRound, ShieldCheck } from 'lucide-react-native';
import { supabase } from '@/features/shared/infrastructure/supabase';
import {
  StationType,
  PersistedStationSession,
  getPersistedStationSession,
  redeemStationPairingCode,
  validatePersistedStationCredential,
} from '../../services/stationCredential.service';

interface StationPairingGateProps {
  stationType: StationType;
  stationLabel: string;
  children: React.ReactNode;
}

export const StationPairingGate: React.FC<StationPairingGateProps> = ({
  stationType,
  stationLabel,
  children,
}) => {
  const [isChecking, setIsChecking] = useState(true);
  const [session, setSession] = useState<PersistedStationSession | null>(null);
  const [pairingCode, setPairingCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const checkCredential = useCallback(
    async (forceServerCheck = false) => {
      try {
        if (!forceServerCheck) {
          const persisted = getPersistedStationSession(stationType);
          if (persisted) {
            const { data } = await supabase.auth.getSession();
            const expiresAtSec = data?.session?.expires_at ?? 0;
            const nowSec = Math.floor(Date.now() / 1000);
            if (data?.session && expiresAtSec - nowSec > 300) {
              setSession(persisted);
              return;
            }
          }
        }
        const res = await validatePersistedStationCredential(stationType);
        if (res.valid && res.session) {
          setSession(res.session);
        } else {
          setSession(null);
        }
      } catch {
        setSession(null);
      } finally {
        setIsChecking(false);
      }
    },
    [stationType]
  );

  useEffect(() => {
    checkCredential(true);
    const interval = setInterval(() => {
      void checkCredential(false);
    }, 60000);
    return () => clearInterval(interval);
  }, [checkCredential]);

  const handlePair = async () => {
    setError(null);
    setIsSubmitting(true);
    try {
      const res = await redeemStationPairingCode(pairingCode, stationType);
      if (!res.success || !res.session) {
        setError(res.error || 'Invalid or expired pairing code.');
        return;
      }
      setSession(res.session);
      setPairingCode('');
    } catch (err: any) {
      setError(err?.message || 'Pairing failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isChecking) {
    return (
      <View className="flex-1 bg-[#EAE6DA] items-center justify-center p-6">
        <ActivityIndicator size="large" color="#810021" />
        <Text className="mt-3 text-base text-[#706864] font-medium">
          Verifying {stationLabel} credential...
        </Text>
      </View>
    );
  }

  if (session) {
    return <>{children}</>;
  }

  return (
    <View className="flex-1 bg-[#EAE6DA] items-center justify-center p-6">
      <View className="w-full max-w-[420px] bg-[#F5F3EB] rounded-2xl p-7 border border-[#E2DDD5] items-center">
        <View className="w-[52px] h-[52px] rounded-full bg-[#F3E8EA] items-center justify-center mb-4">
          <KeyRound size={24} color="#810021" />
        </View>
        <Text className="text-xl font-bold text-[#1A1617] mb-2 text-center">
          Pair {stationLabel}
        </Text>
        <Text className="text-base text-[#706864] text-center leading-6 mb-5">
          Enter the 1-time 10-minute pairing code generated in Admin Settings &rarr; Paired
          Terminals.
        </Text>

        <TextInput
          className="w-full min-h-[48px] bg-[#F5F3EB] border border-[#D6D0C6] rounded-xl px-4 text-base font-bold text-[#1A1617] text-center tracking-widest mb-3"
          value={pairingCode}
          onChangeText={(t) => setPairingCode(t.toUpperCase())}
          placeholder="6-CHARACTER CODE"
          placeholderTextColor="#706864"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          onSubmitEditing={handlePair}
        />

        {error ? (
          <Text className="text-base text-red-700 font-semibold mb-3 text-center">{error}</Text>
        ) : null}

        <TouchableOpacity
          className={`w-full min-h-[48px] bg-[#810021] rounded-xl flex-row items-center justify-center gap-2 ${
            isSubmitting ? 'opacity-60' : ''
          }`}
          onPress={handlePair}
          disabled={isSubmitting}
        >
          <ShieldCheck size={18} color="#F5F3EB" />
          <Text className="text-base text-[#F5F3EB] font-bold">
            {isSubmitting ? 'Pairing...' : 'Pair Terminal'}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};
