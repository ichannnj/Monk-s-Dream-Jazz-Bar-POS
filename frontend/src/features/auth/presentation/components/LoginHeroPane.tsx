import React from 'react';
import { View, Text } from 'react-native';
import { Image as ExpoImage } from 'expo-image';

const COCKTAIL_HERO_IMAGE = require('../../../../../assets/images/cocktail-neon-sign.jpg');
const MONKS_DREAM_LOGO_WHITE = require('../../../../../assets/monks-dream-logo-lockup-white.png');

interface LoginHeroPaneProps {
  isTablet: boolean;
}

export const LoginHeroPane: React.FC<LoginHeroPaneProps> = ({ isTablet }) => {
  return (
    <View className="relative w-full md:w-[44%] min-h-[460px] overflow-hidden justify-center items-center">
      <ExpoImage
        source={COCKTAIL_HERO_IMAGE}
        className="absolute inset-0 w-full h-full"
        contentFit="cover"
        transition={300}
        priority="high"
        accessibilityLabel="Monk's Dream Signature Cocktail with Neon Sign"
      />
      <View className="absolute inset-0 bg-[#1A1617]/75" />

      <View className="relative z-10 items-center px-6">
        <ExpoImage
          source={MONKS_DREAM_LOGO_WHITE}
          style={{ width: 220, height: 110 }}
          contentFit="contain"
          priority="high"
          accessibilityLabel="Monk's Dream logo"
        />
        {isTablet && (
          <Text className="text-base font-medium text-[#F7F5F2]/90 text-center mt-3">
            Coffee. Food. Music. Conversations.
          </Text>
        )}
      </View>
    </View>
  );
};
