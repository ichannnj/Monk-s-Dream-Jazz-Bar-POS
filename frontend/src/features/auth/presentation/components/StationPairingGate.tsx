import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { KeyRound, ShieldCheck } from 'lucide-react-native';
import {
  StationType,
  PersistedStationSession,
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

  const checkCredential = useCallback(async () => {
    try {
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
  }, [stationType]);

  useEffect(() => {
    checkCredential();
    const interval = setInterval(checkCredential, 30000);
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
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#810021" />
        <Text style={styles.loadingText}>Verifying {stationLabel} credential...</Text>
      </View>
    );
  }

  if (session) {
    return <>{children}</>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <View style={styles.iconBadge}>
          <KeyRound size={24} color="#810021" />
        </View>
        <Text style={styles.title}>Pair {stationLabel}</Text>
        <Text style={styles.subtitle}>
          Enter the 1-time 10-minute pairing code generated in Admin Settings &rarr; Paired
          Terminals.
        </Text>

        <TextInput
          style={styles.input}
          value={pairingCode}
          onChangeText={(t) => setPairingCode(t.toUpperCase())}
          placeholder="6-CHARACTER CODE"
          placeholderTextColor="#9ca3af"
          autoCapitalize="characters"
          autoCorrect={false}
          maxLength={12}
          onSubmitEditing={handlePair}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, isSubmitting && styles.buttonDisabled]}
          onPress={handlePair}
          disabled={isSubmitting}
        >
          <ShieldCheck size={18} color="#ffffff" />
          <Text style={styles.buttonText}>{isSubmitting ? 'Pairing...' : 'Pair Terminal'}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#EFECE6',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 15,
    color: '#706864',
    fontWeight: '500',
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#F7F5F2',
    borderRadius: 16,
    padding: 28,
    borderWidth: 1,
    borderColor: '#E2DDD5',
    alignItems: 'center',
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#F3E8EA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1A1617',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: '#706864',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  input: {
    width: '100%',
    height: 48,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D6D0C6',
    borderRadius: 10,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '700',
    color: '#1A1617',
    textAlign: 'center',
    letterSpacing: 3,
    marginBottom: 12,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
    textAlign: 'center',
  },
  button: {
    width: '100%',
    height: 48,
    backgroundColor: '#810021',
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
