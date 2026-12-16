import React from 'react';
import { View, Text, ActivityIndicator, Image } from 'react-native';

const MONKS_DREAM_LOGO = require('../../../../assets/monks-dream-logo-lockup.png');

export interface ScreenLoadingFallbackProps {
  message?: string;
  subMessage?: string;
}

/**
 * Monk's Dream Jazz Bar POS - Suspense Fallback
 * Flat Velvet Ledger loading state while lazy modules are fetched.
 */
export const ScreenLoadingFallback: React.FC<ScreenLoadingFallbackProps> = ({
  message = "Loading Monk's Dream POS...",
  subMessage = 'Preparing workstation environment',
}) => {
  return (
    <View
      className="flex-1 bg-ledger-canvas items-center justify-center p-6"
      accessibilityRole="progressbar"
      aria-busy={true}
    >
      <View className="items-center w-full max-w-[360px] py-8 px-6 rounded-2xl bg-ledger-surface border border-ledger-border">
        <View className="mb-5 opacity-95">
          <Image
            source={MONKS_DREAM_LOGO}
            style={{ width: 192, height: 64 }}
            resizeMode="contain"
            accessibilityLabel="Monk's Dream Jazz Bar"
          />
        </View>

        <View className="mb-4">
          <ActivityIndicator size="large" color="#810021" />
        </View>

        <Text className="text-base font-bold text-ledger-ink text-center tracking-wide">
          {message}
        </Text>
        {subMessage ? (
          <Text className="text-base text-ledger-muted text-center mt-1.5">{subMessage}</Text>
        ) : null}
      </View>
    </View>
  );
};
