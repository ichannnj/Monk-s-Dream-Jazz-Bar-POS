import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { KeyRound, RefreshCw, ShieldOff, Printer, Clock } from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import {
  StationType,
  StationCredentialRecord,
  GeneratedPairingCode,
  createStationPairingCode,
  listStationCredentials,
  revokeStationCredential,
} from '@/features/auth/services/stationCredential.service';

export const PairedTerminalsPanel: React.FC = () => {
  const [stationType, setStationType] = useState<StationType>('PRINTER_STATION');
  const [stationName, setStationName] = useState('');
  const [generatedCode, setGeneratedCode] = useState<GeneratedPairingCode | null>(null);
  const [credentials, setCredentials] = useState<StationCredentialRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  const loadCredentials = useCallback(async () => {
    setIsLoading(true);
    try {
      const rows = await listStationCredentials();
      setCredentials(rows);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to load paired terminals');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCredentials();
  }, [loadCredentials]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const res = await createStationPairingCode(stationType, stationName);
      setGeneratedCode(res);
      setStationName('');
      toast.success('10-minute pairing code generated');
      await loadCredentials();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to generate pairing code');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    try {
      await revokeStationCredential(id);
      toast.success('Station credential revoked');
      await loadCredentials();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to revoke credential');
    }
  };

  return (
    <View className="p-4 rounded-2xl bg-[#F5F3EB] border border-stone-200 gap-4">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-row items-center gap-2 flex-1">
          <KeyRound size={18} color="#810021" />
          <View className="flex-1">
            <Text className="text-base font-bold text-stone-900">Paired Terminals</Text>
            <Text className="text-base text-stone-500">
              Generate 1-time 10-minute pairing codes for unattended Print &amp; Timeclock stations.
            </Text>
          </View>
        </View>
        <Pressable
          onPress={loadCredentials}
          className="min-h-[48px] px-4 rounded-xl bg-[#F5F3EB] border border-stone-200 flex-row items-center gap-2"
        >
          <RefreshCw size={16} color="#57534e" />
          <Text className="text-base font-semibold text-stone-700">
            {isLoading ? 'Refreshing...' : 'Refresh'}
          </Text>
        </Pressable>
      </View>

      <View className="flex-col sm:flex-row gap-2">
        <Pressable
          onPress={() => setStationType('PRINTER_STATION')}
          className={`w-full sm:flex-1 min-h-[48px] px-4 rounded-xl border flex-row items-center justify-center gap-2 ${
            stationType === 'PRINTER_STATION'
              ? 'bg-[#810021] border-[#810021]'
              : 'bg-[#F5F3EB] border-stone-200'
          }`}
        >
          <Printer size={16} color={stationType === 'PRINTER_STATION' ? '#F5F3EB' : '#57534e'} />
          <Text
            className={`text-base font-bold ${
              stationType === 'PRINTER_STATION' ? 'text-white' : 'text-stone-700'
            }`}
          >
            Print Station
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setStationType('TIMECLOCK_KIOSK')}
          className={`w-full sm:flex-1 min-h-[48px] px-4 rounded-xl border flex-row items-center justify-center gap-2 ${
            stationType === 'TIMECLOCK_KIOSK'
              ? 'bg-[#810021] border-[#810021]'
              : 'bg-[#F5F3EB] border-stone-200'
          }`}
        >
          <Clock size={16} color={stationType === 'TIMECLOCK_KIOSK' ? '#F5F3EB' : '#57534e'} />
          <Text
            className={`text-base font-bold ${
              stationType === 'TIMECLOCK_KIOSK' ? 'text-white' : 'text-stone-700'
            }`}
          >
            Timeclock Kiosk
          </Text>
        </Pressable>
      </View>

      <View className="flex-col sm:flex-row gap-2">
        <TextInput
          value={stationName}
          onChangeText={setStationName}
          placeholder="Optional label (e.g. Bar Counter PC)"
          placeholderTextColor="#706864"
          className="w-full sm:flex-1 min-h-[48px] px-3 rounded-xl bg-[#F5F3EB] border border-stone-200 text-base text-stone-900"
        />
        <Pressable
          onPress={handleGenerate}
          disabled={isGenerating}
          className="min-h-[48px] px-5 rounded-xl bg-[#810021] active:bg-[#600018] flex-row items-center justify-center"
        >
          <Text className="text-base font-bold text-white">
            {isGenerating ? 'Generating...' : 'Generate Pairing Code'}
          </Text>
        </Pressable>
      </View>

      {generatedCode ? (
        <View className="p-4 rounded-xl bg-[#F3E8EA] border border-[#810021]/20 items-center">
          <Text className="text-base font-semibold text-[#810021] text-center">
            1-Time Pairing Code ({generatedCode.station_type}) &mdash; Expires in 10 minutes
          </Text>
          <Text className="text-2xl font-extrabold tracking-widest text-[#1A1617] mt-1 font-mono">
            {generatedCode.pairing_code}
          </Text>
        </View>
      ) : null}

      <View className="gap-2">
        {credentials.length === 0 ? (
          <Text className="text-base text-stone-500 text-center py-2">
            No station credentials issued yet.
          </Text>
        ) : (
          credentials.map((cred) => (
            <View
              key={cred.id}
              className="p-3 rounded-xl bg-[#F5F3EB] border border-stone-200 flex-row items-center justify-between gap-3"
            >
              <View className="flex-1">
                <Text className="text-base font-bold text-stone-900">
                  {cred.station_name || cred.station_type} ({cred.station_type})
                </Text>
                <Text className="text-base text-stone-500 mt-0.5">
                  {cred.is_revoked
                    ? 'Revoked'
                    : cred.is_paired
                      ? `Paired · Last seen ${cred.last_seen_at ? new Date(cred.last_seen_at).toLocaleString() : 'just now'}`
                      : `Pending pairing · Expires ${cred.pairing_expires_at ? new Date(cred.pairing_expires_at).toLocaleTimeString() : ''}`}
                </Text>
              </View>
              {!cred.is_revoked ? (
                <Pressable
                  onPress={() => handleRevoke(cred.id)}
                  className="min-h-[48px] px-4 rounded-xl bg-red-50 border border-red-200 flex-row items-center gap-1.5"
                >
                  <ShieldOff size={16} color="#B91C1C" />
                  <Text className="text-base font-bold text-red-700">Revoke</Text>
                </Pressable>
              ) : null}
            </View>
          ))
        )}
      </View>
    </View>
  );
};
