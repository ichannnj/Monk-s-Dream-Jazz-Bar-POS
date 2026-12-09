import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Clock, ShieldCheck, ArrowLeft, ExternalLink, AlertCircle } from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { posApi } from '@/features/shared/infrastructure/api';
import { realtimeGateway } from '@/features/shared/infrastructure/realtime';
import { PinCodeInput } from '../components/PinCodeInput';
import { PunchResultBanner } from '../components/PunchResultBanner';
import { StationPairingGate } from '../components/StationPairingGate';

const JAZZ_HERO_IMAGE = require('../../../../../assets/images/jazz-club-stage.jpg');

interface TimeclockKioskScreenProps {
  isStandaloneTab?: boolean;
  onBackToLogin?: () => void;
}

const TimeclockKioskContent: React.FC<TimeclockKioskScreenProps> = ({
  isStandaloneTab = false,
  onBackToLogin,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const isTablet = windowWidth >= 768;

  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const [currentDateStr, setCurrentDateStr] = useState('');

  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [punchResult, setPunchResult] = useState<any | null>(null);
  const [verifiedStatus, setVerifiedStatus] = useState<{
    user: { displayName: string; role: string; jobTitle?: string };
    businessDate: string;
    recommendedAction: 'CLOCK_IN' | 'CLOCK_OUT';
    currentShift: {
      shiftStatus: string;
      firstClockInAt: string | null;
      clockInAt: string | null;
      hoursWorked: number;
    } | null;
    unclosedPriorShift: { date: string; clockInAt: string | null } | null;
  } | null>(null);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTimeStr(
        now.toLocaleTimeString('en-US', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
      setCurrentDateStr(
        now.toLocaleDateString('en-US', {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      );
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleVerifyStatus = useCallback(
    async (pinOverride?: string) => {
      if (isSubmitting) return;
      const cleanUser = username.trim().toLowerCase();
      const cleanPin = (pinOverride || pin).trim();

      if (!cleanUser) {
        setErrorMessage('Please enter your Staff ID / Username.');
        toast.warning('Staff ID is required.', { title: 'Missing Staff ID' });
        return;
      }
      if (!cleanPin || cleanPin.length !== 4) {
        setErrorMessage('Please enter your 4-digit staff PIN.');
        toast.warning('4-digit PIN is required.', { title: 'Missing PIN' });
        return;
      }

      setIsSubmitting(true);
      setErrorMessage(null);
      setPunchResult(null);

      try {
        const status = await posApi.verifyTimeclockStaffStatus(cleanUser, cleanPin);
        setVerifiedStatus(status);
        if (pinOverride) setPin(pinOverride);
      } catch (err: any) {
        const msg = err.message || 'Verification failed. Please check credentials.';
        setErrorMessage(msg);
        setPin('');
        setVerifiedStatus(null);
        toast.error(msg, { title: 'Verification Error' });
      } finally {
        setIsSubmitting(false);
      }
    },
    [username, pin, isSubmitting]
  );

  const handleConfirmPunch = useCallback(
    async (action: 'CLOCK_IN' | 'CLOCK_OUT') => {
      if (isSubmitting) return;
      const cleanUser = username.trim().toLowerCase();
      const cleanPin = pin.trim();

      setIsSubmitting(true);
      setErrorMessage(null);

      try {
        const res = await posApi.punchStaffTimeclock(cleanUser, cleanPin, action);
        setPunchResult(res);
        setVerifiedStatus(null);

        try {
          realtimeGateway.broadcastPosSync('timeclock_punch');
        } catch (syncErr) {
          console.warn('[TimeclockKiosk] Realtime broadcast error:', syncErr);
        }

        const isClockIn = res.actionTaken === 'CLOCKED_IN';
        toast.success(
          `${res.user.displayName} successfully ${isClockIn ? 'Clocked In' : 'Clocked Out'}!`,
          {
            title: isClockIn ? 'Shift Started' : 'Shift Completed',
          }
        );

        setUsername('');
        setPin('');

        setTimeout(() => {
          setPunchResult(null);
        }, 6000);
      } catch (err: any) {
        const msg = err.message || 'Timeclock punch failed. Please check credentials.';
        setErrorMessage(msg);
        toast.error(msg, { title: 'Timeclock Error' });
      } finally {
        setIsSubmitting(false);
      }
    },
    [username, pin, isSubmitting]
  );

  const handlePinComplete = useCallback(
    (completedPin: string) => {
      if (!username.trim()) {
        setErrorMessage('Please enter your Staff ID / Username first.');
        return;
      }
      setTimeout(() => {
        handleVerifyStatus(completedPin);
      }, 100);
    },
    [username, handleVerifyStatus]
  );

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-[#EAE6DA]"
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-center p-3 sm:p-6 lg:p-10"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-5xl mx-auto rounded-[20px] overflow-hidden bg-[#F5F3EB] border border-[#E2DED6] flex-col md:flex-row">
          {/* Left Clock Pane (hidden on mobile/compact height so punch controls stay above the fold) */}
          {isTablet ? (
            <View className="md:w-5/12 bg-[#F5F3EB] border-r border-[#E2DED6] p-8 flex-col justify-between">
              <View>
                <View className="flex-row items-center gap-3 mb-3">
                  <View className="h-11 w-11 items-center justify-center rounded-[12px] bg-[#810021]">
                    <Clock size={22} color="#F5F3EB" />
                  </View>
                  <View>
                    <Text className="text-xl font-black tracking-tight text-[#1A1617]">
                      Monk's Dream
                    </Text>
                    <Text className="text-base font-semibold text-[#810021]">Timeclock Kiosk</Text>
                  </View>
                </View>

                {isStandaloneTab && (
                  <View className="mt-2 self-start flex-row items-center rounded-full bg-[#1F7A4C]/10 border border-[#1F7A4C]/30 px-3 py-1">
                    <View className="h-2.5 w-2.5 rounded-full bg-[#1F7A4C] mr-2" />
                    <Text className="text-base font-bold text-[#1F7A4C]">
                      Dedicated Kiosk Tab Active
                    </Text>
                  </View>
                )}
              </View>

              <View className="my-6">
                <Text className="text-4xl lg:text-5xl font-black tracking-tight text-[#1A1617] tabular-nums">
                  {currentTimeStr || '00:00:00'}
                </Text>
                <Text className="text-base font-medium text-[#706864] mt-1">{currentDateStr}</Text>
                <View className="mt-3 h-0.5 w-16 bg-[#810021] rounded-full" />
              </View>

              <View className="pt-4 border-t border-[#E2DED6]">
                <Text className="text-base font-semibold text-[#1A1617]">
                  Universal Venue Punch System
                </Text>
                <Text className="text-base text-[#706864] mt-1">
                  Every team member punches in and out here using their Staff ID and 4-digit PIN.
                  Shift hours &amp; overtime are tracked live.
                </Text>
              </View>
            </View>
          ) : null}

          {/* Right Form Pane */}
          <View className="w-full md:flex-1 bg-[#F5F3EB] p-5 sm:p-8 lg:p-10 flex-col justify-between">
            <View>
              <View className="flex-row items-center justify-between pb-4 border-b border-[#E2DED6] mb-5">
                <View>
                  <Text className="text-2xl font-black text-stone-900">Staff Clock-In / Out</Text>
                  <Text className="text-base font-medium text-stone-500">
                    Punch in for your shift or clock out to end service
                  </Text>
                </View>

                {!isStandaloneTab && onBackToLogin ? (
                  <Pressable
                    onPress={onBackToLogin}
                    className="min-h-[44px] px-3.5 flex-row items-center rounded-xl bg-stone-100 active:bg-stone-200"
                  >
                    <ArrowLeft size={16} color="#44403c" />
                    <Text className="ml-1.5 text-base font-bold text-stone-700">POS Login</Text>
                  </Pressable>
                ) : (
                  Platform.OS === 'web' && (
                    <Pressable
                      onPress={() =>
                        window.open(window.location.origin, '_blank', 'noopener,noreferrer')
                      }
                      className="min-h-[44px] px-3.5 flex-row items-center rounded-xl bg-stone-100 active:bg-stone-200"
                    >
                      <ExternalLink size={16} color="#44403c" />
                      <Text className="ml-1.5 text-base font-bold text-stone-700">Open POS</Text>
                    </Pressable>
                  )
                )}
              </View>

              {/* Success Card Confirmation Banner */}
              <PunchResultBanner punchResult={punchResult} />

              {/* Error Banner */}
              {errorMessage && (
                <View className="mb-5 flex-row items-center rounded-2xl bg-rose-50 border border-rose-200 p-3.5">
                  <AlertCircle size={18} color="#be123c" />
                  <Text className="ml-2 text-base font-bold text-rose-800 flex-1">
                    {errorMessage}
                  </Text>
                </View>
              )}

              {/* Verified Status Card (2-Step Explicit Punch) OR Credential Form */}
              {verifiedStatus ? (
                <View className="mb-4 rounded-2xl border border-stone-200 bg-[#EAE6DA] p-5 space-y-4">
                  <View className="flex-row items-center justify-between">
                    <View>
                      <Text className="text-xl font-black text-stone-900">
                        {verifiedStatus.user.displayName}
                      </Text>
                      <Text className="text-base font-semibold text-stone-600 capitalize">
                        {verifiedStatus.user.jobTitle || verifiedStatus.user.role} · Shift{' '}
                        {verifiedStatus.businessDate}
                      </Text>
                    </View>
                    <View
                      className={`rounded-full px-3 py-1 border ${
                        verifiedStatus.recommendedAction === 'CLOCK_OUT'
                          ? 'bg-[#810021]/10 border-[#810021]/30'
                          : 'bg-[#F5F3EB] border-stone-200'
                      }`}
                    >
                      <Text
                        className={`text-base font-bold ${
                          verifiedStatus.recommendedAction === 'CLOCK_OUT'
                            ? 'text-[#810021]'
                            : 'text-stone-700'
                        }`}
                      >
                        {verifiedStatus.recommendedAction === 'CLOCK_OUT'
                          ? 'Currently On Shift'
                          : verifiedStatus.currentShift?.shiftStatus === 'COMPLETED'
                            ? 'Shift Completed'
                            : 'Not Clocked In'}
                      </Text>
                    </View>
                  </View>

                  {verifiedStatus.currentShift && (
                    <View className="rounded-xl bg-[#F5F3EB] border border-stone-200 p-3">
                      <Text className="text-base font-semibold text-stone-500">
                        {verifiedStatus.currentShift.firstClockInAt
                          ? `First Clock-In: ${new Date(verifiedStatus.currentShift.firstClockInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                          : 'No punch yet'}
                        {verifiedStatus.currentShift.hoursWorked > 0
                          ? ` · ${verifiedStatus.currentShift.hoursWorked.toFixed(2)} hrs logged`
                          : ''}
                      </Text>
                    </View>
                  )}

                  {verifiedStatus.unclosedPriorShift && (
                    <View className="rounded-xl bg-amber-50 border border-amber-200 p-3">
                      <Text className="text-base font-bold text-amber-900">
                        Notice: You have an unclosed shift from{' '}
                        {verifiedStatus.unclosedPriorShift.date}. Please ask an Admin to add your
                        missed clock-out time.
                      </Text>
                    </View>
                  )}

                  <View className="flex-row gap-3 pt-1">
                    <Pressable
                      onPress={() => {
                        setVerifiedStatus(null);
                        setPin('');
                      }}
                      disabled={isSubmitting}
                      className="min-h-[50px] px-5 items-center justify-center rounded-2xl border border-stone-300 bg-[#F5F3EB] active:bg-stone-100"
                    >
                      <Text className="text-base font-bold text-stone-700">Cancel</Text>
                    </Pressable>

                    <Pressable
                      onPress={() => handleConfirmPunch(verifiedStatus.recommendedAction)}
                      disabled={isSubmitting}
                      className={`flex-1 min-h-[50px] items-center justify-center rounded-2xl bg-[#810021] shadow-md ${
                        isSubmitting ? 'opacity-50' : 'active:bg-[#6b001a]'
                      }`}
                    >
                      <Text className="text-lg font-black text-[#F5F3EB] tracking-wide">
                        {isSubmitting
                          ? 'Recording...'
                          : verifiedStatus.recommendedAction === 'CLOCK_OUT'
                            ? 'Clock Out Now'
                            : verifiedStatus.currentShift?.shiftStatus === 'COMPLETED'
                              ? 'Resume Split Shift'
                              : 'Clock In Now'}
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ) : (
                <>
                  {/* Staff ID Input */}
                  <View className="mb-5">
                    <Text className="text-base font-bold text-stone-700 mb-1.5">
                      Staff ID / Username
                    </Text>
                    <TextInput
                      value={username}
                      onChangeText={(val) => {
                        setUsername(val);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder="Enter Staff ID (e.g. coltrane_cashier, rosa_dish)"
                      placeholderTextColor="#706864"
                      autoCapitalize="none"
                      autoCorrect={false}
                      className="w-full min-h-[50px] rounded-2xl border border-stone-200 bg-stone-50/80 px-4 text-base font-semibold text-stone-900 focus:border-[#810021] focus:bg-[#F5F3EB]"
                    />
                    <Text className="mt-1 text-base text-stone-400">
                      Works for all POS and Non-POS team members
                    </Text>
                  </View>

                  {/* 4-Digit PIN Code Input */}
                  <View className="mb-6">
                    <Text className="text-base font-bold text-stone-700 mb-2">
                      4-Digit Staff PIN
                    </Text>
                    <PinCodeInput
                      value={pin}
                      length={4}
                      onChange={(val) => {
                        setPin(val);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      onComplete={handlePinComplete}
                      isError={!!errorMessage}
                    />
                  </View>

                  {/* Primary CTA Button */}
                  <Pressable
                    onPress={() => handleVerifyStatus()}
                    disabled={isSubmitting || !username.trim() || pin.length !== 4}
                    className={`w-full min-h-[52px] items-center justify-center rounded-2xl bg-[#810021] shadow-md transition-all ${
                      isSubmitting || !username.trim() || pin.length !== 4
                        ? 'opacity-40 cursor-not-allowed'
                        : 'active:bg-[#6b001a]'
                    }`}
                  >
                    <Text className="text-lg font-black text-[#F5F3EB] tracking-wide">
                      {isSubmitting ? 'Checking Status...' : 'Check Status & Continue'}
                    </Text>
                  </Pressable>
                </>
              )}
            </View>

            <View className="pt-6 border-t border-stone-100 flex-row items-center justify-center space-x-2">
              <ShieldCheck size={16} color="#78716c" />
              <Text className="text-base text-stone-500 ml-1.5">
                Cryptographically verified punch ledger · Stored securely with pgcrypto Blowfish
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

export const TimeclockKioskScreen: React.FC<TimeclockKioskScreenProps> = (props) => {
  const isStandalone =
    props.isStandaloneTab ||
    (typeof window !== 'undefined' && window.location?.search?.includes('mode=timeclock'));

  if (isStandalone) {
    return (
      <StationPairingGate stationType="TIMECLOCK_KIOSK" stationLabel="Timeclock Kiosk">
        <TimeclockKioskContent {...props} />
      </StationPairingGate>
    );
  }

  return <TimeclockKioskContent {...props} />;
};
