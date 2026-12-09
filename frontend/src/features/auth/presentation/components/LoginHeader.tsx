import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Users, Shield, Clock } from 'lucide-react-native';

const MONKS_DREAM_LOGO = require('../../../../../assets/monks-dream-logo-lockup.png');

interface LoginHeaderProps {
  authMode: 'staff' | 'admin' | 'timeclock';
  setAuthMode: (mode: 'staff' | 'admin' | 'timeclock') => void;
  onClearErrors: () => void;
  isTablet?: boolean;
}

export const LoginHeader: React.FC<LoginHeaderProps> = ({
  authMode,
  setAuthMode,
  onClearErrors,
  isTablet = true,
}) => {
  const renderTab = (
    mode: 'staff' | 'admin' | 'timeclock',
    label: string,
    a11yLabel: string,
    Icon: React.ComponentType<{ size?: number; color?: string }>
  ) => {
    const active = authMode === mode;
    return (
      <Pressable
        key={mode}
        onPress={() => {
          setAuthMode(mode);
          onClearErrors();
        }}
        className={`flex-1 min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-[10px] px-2 py-2 ${
          active ? 'bg-[#F5F3EB] border border-[#E2DED6]' : ''
        }`}
        accessibilityRole="tab"
        accessibilityState={{ selected: active }}
        accessibilityLabel={a11yLabel}
      >
        <Icon size={16} color={active ? '#810021' : '#706864'} />
        <Text
          className={`text-base font-semibold ${active ? 'text-[#810021]' : 'text-[#706864]'}`}
          numberOfLines={1}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <>
      {isTablet ? (
        <View className="items-center mb-5">
          <ExpoImage
            source={MONKS_DREAM_LOGO}
            style={{ width: 180, height: 56 }}
            contentFit="contain"
            priority="high"
            accessibilityLabel="Monk's Dream Jazz Bar logo"
          />
          <Text className="text-base text-[#706864] text-center mt-2">
            Sign in to access your station terminal and start your shift.
          </Text>
        </View>
      ) : null}

      {/* Mode Toggle Pills */}
      <View
        className="flex-row bg-[#F5F3EB] border border-[#E2DED6] rounded-[12px] p-1 mb-5 gap-1"
        accessibilityRole="tablist"
      >
        {renderTab('staff', 'Floor POS', 'Floor POS Mode', Users)}
        {renderTab('admin', 'Back-Office', 'Back-Office Portal Mode', Shield)}
        {renderTab('timeclock', 'Clock In', 'Timeclock Mode', Clock)}
      </View>
    </>
  );
};
