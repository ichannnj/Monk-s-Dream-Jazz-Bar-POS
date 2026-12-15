import React, { useState, useCallback, Suspense } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { useAuthStore } from '../../application/useAuthStore';
import { toast } from '../../../shared/toast/useToastStore';
import { posApi } from '../../../shared/infrastructure/api';
import { ScreenLoadingFallback } from '../../../shared/components/ScreenLoadingFallback';
import {
  useNavigationHistoryStore,
  type AuthMode,
} from '../../../shared/navigation/navigationHistory.store';
import { TrainingModeSwitch } from '../components/TrainingModeSwitch';
import { ForgotPinModal } from '../components/ForgotPinModal';
import { StaffPinLoginForm } from '../components/StaffPinLoginForm';
import { AdminPasswordLoginForm } from '../components/AdminPasswordLoginForm';
import { LoginHeroPane } from '../components/LoginHeroPane';
import { LoginHeader } from '../components/LoginHeader';
import { TimeclockKioskScreen } from './TimeclockKioskScreen';
import { AlertCircle, User } from 'lucide-react-native';

export const LoginScreen: React.FC = () => {
  const { setUser, setIsTrainingMode } = useAuthStore();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const isTablet = windowWidth >= 768 && windowHeight >= 560;

  // Form State
  const authMode = useNavigationHistoryStore((s) => s.loginAuthMode);
  const navigateTo = useNavigationHistoryStore((s) => s.navigateTo);
  const setAuthMode = (mode: AuthMode) => navigateTo({ scope: 'auth', mode });
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isTraining, setIsTraining] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isForgotModalOpen, setIsForgotModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Button Animation
  const buttonScale = useSharedValue(1);

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handlePressIn = () => {
    buttonScale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    buttonScale.value = withSpring(1, { damping: 15, stiffness: 300 });
  };

  const clearErrors = () => {
    if (errorMessage) setErrorMessage(null);
    if (isError) setIsError(false);
  };

  const handleSignIn = useCallback(
    async (pinOverride?: string) => {
      if (isSubmitting) return;

      const trimmedUsername = username.trim();
      if (!trimmedUsername) {
        setIsError(true);
        const reqText =
          authMode === 'admin'
            ? 'Admin Username or Email is required.'
            : 'Staff ID / Username is required.';
        setErrorMessage(reqText);
        toast.warning(reqText, { title: 'Username Required' });
        return;
      }

      if (authMode === 'admin') {
        if (!adminPassword) {
          setIsError(true);
          setErrorMessage('Admin Password is required.');
          toast.warning('Please enter your Admin Password.', { title: 'Password Required' });
          return;
        }

        setIsSubmitting(true);
        setIsError(false);
        setErrorMessage(null);

        try {
          const result = await posApi.loginAdminWithPassword(trimmedUsername, adminPassword);
          if (result && result.success && result.user) {
            const mustRotate = Boolean(
              (result.user as any).mustRotateCredentials ??
              (result.user as any).must_rotate_credentials
            );
            setIsTrainingMode(isTraining);
            setUser({
              id: result.user.id,
              username: result.user.username,
              displayName: result.user.displayName,
              role: result.user.role as any,
              isActive: true,
              jobTitle: (result.user as any).jobTitle,
              email: result.user.email,
              phone: result.user.phone,
              avatarUrl: result.user.avatarUrl,
              baseDailyRate: result.user.baseDailyRate,
              lastLoginAt: (result.user as any).lastLoginAt,
              passwordUpdatedAt: (result.user as any).passwordUpdatedAt,
              pinUpdatedAt: (result.user as any).pinUpdatedAt,
              mustRotateCredentials: mustRotate,
            });

            if (mustRotate) {
              toast.warning(
                'Default credentials detected. Please rotate your password and override PIN in Profile Settings.',
                { title: 'Security Action Required' }
              );
            }

            const normalizedRole = (result.user.role || '').toLowerCase();
            const isAccountant = normalizedRole === 'accountant';
            const isOwner = normalizedRole === 'owner';
            toast.success(
              isOwner
                ? `Owner session verified: ${result.user.displayName}`
                : isAccountant
                  ? `Accountant session verified: ${result.user.displayName}`
                  : `Administrator session verified: ${result.user.displayName} (Manager)`,
              {
                title: isOwner
                  ? 'Owner Portal Access Granted'
                  : isAccountant
                    ? 'Accountant Portal Access Granted'
                    : 'Admin Console Access Granted',
              }
            );
            return;
          }
          throw new Error('Invalid Admin credentials. Access denied.');
        } catch (err: any) {
          setIsError(true);
          const errText = err.message || 'Invalid Admin credentials. Access denied.';
          setErrorMessage(errText);
          toast.error(errText, { title: 'Authentication Failed' });
        } finally {
          setIsSubmitting(false);
        }
        return;
      }

      const targetPin = (pinOverride || pin).trim();
      if (!targetPin) {
        setIsError(true);
        setErrorMessage('Please enter your 4-digit staff PIN.');
        toast.warning('Please enter your 4-digit staff PIN.', { title: 'PIN Required' });
        return;
      }

      if (targetPin.length !== 4) {
        setIsError(true);
        setErrorMessage('Staff PIN must be exactly 4 digits.');
        toast.warning('Staff PIN must be exactly 4 digits.', { title: 'Incomplete PIN' });
        return;
      }

      setIsSubmitting(true);
      setIsError(false);
      setErrorMessage(null);

      try {
        const result = await posApi.loginWithCredentials(trimmedUsername, targetPin);

        if (result && result.success && result.user) {
          const mustRotate = Boolean(
            (result.user as any).mustRotateCredentials ??
            (result.user as any).must_rotate_credentials
          );
          setIsTrainingMode(isTraining);
          setUser({
            id: result.user.id,
            username: result.user.username,
            displayName: result.user.displayName,
            role: result.user.role as any,
            isActive: true,
            jobTitle: (result.user as any).jobTitle,
            email: result.user.email,
            phone: result.user.phone,
            avatarUrl: result.user.avatarUrl,
            baseDailyRate: result.user.baseDailyRate,
            lastLoginAt: (result.user as any).lastLoginAt,
            mustRotateCredentials: mustRotate,
          });

          if (mustRotate) {
            toast.warning('Default PIN detected. Please ask an Admin to rotate your PIN.', {
              title: 'Security Action Required',
            });
          }

          toast.success(
            `Welcome, ${result.user.displayName}! Role: ${result.user.role.toUpperCase()}`,
            {
              title: isTraining ? 'Sandbox Mode Active' : 'POS Sign-In Successful',
            }
          );
          return;
        }

        throw new Error('Invalid Staff ID or PIN. Access denied.');
      } catch (err: any) {
        setIsError(true);
        const errText = err.message || 'Invalid Staff ID or PIN. Access denied.';
        setErrorMessage(errText);
        setPin('');
        toast.error(errText, { title: 'Authentication Failed' });
      } finally {
        setIsSubmitting(false);
      }
    },
    [username, pin, adminPassword, authMode, isTraining, isSubmitting, setUser, setIsTrainingMode]
  );

  const handlePinComplete = useCallback(
    (completedPin: string) => {
      if (authMode === 'admin') return;
      if (!username.trim()) {
        setIsError(true);
        setErrorMessage('Please enter your Staff ID / Username first.');
        toast.warning('Please enter your Staff ID before entering your PIN.', {
          title: 'Username Required',
        });
        return;
      }
      setTimeout(() => {
        handleSignIn(completedPin);
      }, 100);
    },
    [username, authMode, handleSignIn]
  );

  if (authMode === 'timeclock') {
    return <TimeclockKioskScreen onBackToLogin={() => setAuthMode('staff')} />;
  }

  const isCtaDisabled =
    isSubmitting || !username.trim() || (authMode === 'admin' ? !adminPassword : pin.length !== 4);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      className="flex-1 bg-[#EAE6DA]"
    >
      <ScrollView
        contentContainerClassName="flex-grow justify-center px-3 py-4 md:px-6 md:py-8"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="w-full max-w-[920px] mx-auto">
          <View className="w-full bg-[#F5F3EB] border border-[#E2DED6] rounded-[20px] overflow-hidden flex-col md:flex-row">
            {/* LEFT PANE: Brand Stage Artwork (only on tablet/desktop with sufficient height) */}
            {isTablet ? <LoginHeroPane isTablet={isTablet} /> : null}

            {/* RIGHT PANE: Velvet Ledger Sign-In Form */}
            <View className="w-full md:flex-1 bg-[#F5F3EB] p-5 md:p-8 justify-center">
              <LoginHeader
                authMode={authMode}
                setAuthMode={setAuthMode}
                onClearErrors={clearErrors}
                isTablet={isTablet}
              />

              {/* Error Banner */}
              {errorMessage ? (
                <View className="flex-row items-center py-2 mb-3" accessibilityLiveRegion="polite">
                  <AlertCircle size={18} color="#9F1239" />
                  <Text className="text-base font-medium text-[#9F1239] ml-2 flex-1">
                    {errorMessage}
                  </Text>
                </View>
              ) : null}

              <View className="gap-4">
                {/* Username / Staff ID Field */}
                <View className="gap-1.5">
                  <Text className="text-base font-semibold text-[#1A1617]">
                    {authMode === 'admin' ? 'Username or Email' : 'Staff ID / Username'}
                  </Text>
                  <View className="flex-row items-center bg-[#F5F3EB] border border-[#E2DED6] rounded-[12px] px-3.5 min-h-[48px]">
                    <User size={18} color="#706864" />
                    <TextInput
                      value={username}
                      onChangeText={(val) => {
                        setUsername(val);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      placeholder={
                        authMode === 'admin' ? 'Enter username or email' : 'Enter staff ID'
                      }
                      placeholderTextColor="#706864"
                      autoCapitalize="none"
                      autoCorrect={false}
                      spellCheck={false}
                      autoComplete={authMode === 'admin' ? 'username' : 'off'}
                      accessibilityLabel={authMode === 'admin' ? 'Username or Email' : 'Staff ID'}
                      className="flex-1 text-base text-[#1A1617] ml-2.5 py-2.5 outline-none"
                    />
                  </View>
                </View>

                {authMode === 'admin' ? (
                  <AdminPasswordLoginForm
                    adminPassword={adminPassword}
                    setAdminPassword={setAdminPassword}
                    showPassword={showPassword}
                    setShowPassword={setShowPassword}
                    onClearErrors={clearErrors}
                    onSubmit={() => handleSignIn()}
                    isTablet={isTablet}
                  />
                ) : (
                  <StaffPinLoginForm
                    pin={pin}
                    setPin={setPin}
                    isError={isError}
                    onClearErrors={clearErrors}
                    onComplete={handlePinComplete}
                    isTablet={isTablet}
                  />
                )}

                {/* Primary CTA Button */}
                <Animated.View style={buttonAnimatedStyle} className="mt-1">
                  <Pressable
                    onPress={() => handleSignIn()}
                    onPressIn={handlePressIn}
                    onPressOut={handlePressOut}
                    disabled={isCtaDisabled}
                    className={`min-h-[48px] rounded-[12px] items-center justify-center px-5 py-3 ${
                      isCtaDisabled ? 'bg-[#810021]/45' : 'bg-[#810021] active:opacity-90'
                    }`}
                    accessibilityRole="button"
                    accessibilityLabel={authMode === 'admin' ? 'Sign In Admin' : 'Sign In POS'}
                  >
                    <Text className="text-base font-bold text-[#F5F3EB] tracking-wide">
                      {isSubmitting ? 'Signing in…' : 'Sign In'}
                    </Text>
                  </Pressable>
                </Animated.View>

                {/* Bottom Row Controls */}
                <View className="flex-row items-center justify-between pt-2 border-t border-[#E2DED6]">
                  <View className="flex-row items-center gap-2.5">
                    <Text className="text-base font-medium text-[#706864]">Training</Text>
                    <TrainingModeSwitch
                      value={isTraining}
                      onValueChange={(val) => {
                        setIsTraining(val);
                        if (val) {
                          toast.info("Sandbox Mode — tickets won't route to live stations.", {
                            title: 'Sandbox ON',
                          });
                        } else {
                          toast.info('Live Mode active.', { title: 'Live Mode' });
                        }
                      }}
                    />
                  </View>

                  <Pressable
                    onPress={() => setIsForgotModalOpen(true)}
                    className="min-h-[48px] px-3 items-center justify-center"
                    accessibilityRole="link"
                  >
                    <Text className="text-base font-semibold text-[#810021]">Need help?</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        </View>

        <ForgotPinModal visible={isForgotModalOpen} onClose={() => setIsForgotModalOpen(false)} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
};
