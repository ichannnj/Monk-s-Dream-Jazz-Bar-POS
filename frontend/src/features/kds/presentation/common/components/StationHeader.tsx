import React from 'react';
import { View, Text } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { Coffee, UtensilsCrossed, BellRing } from 'lucide-react-native';
import { useAuthStore } from '../../../../auth/application/useAuthStore';
import { StationType } from '../../../domain/types';

const MONKS_DREAM_LOGO = require('../../../../../../assets/Monks Dream Logo files-02.png');

interface StationHeaderProps {
  title: string;
  stationType: StationType;
  activeTicketsCount: number;
  urgentTicketsCount?: number;
  onLogout?: () => void;
  rightAccessory?: React.ReactNode;
}

export const StationHeader: React.FC<StationHeaderProps> = ({
  title,
  stationType,
  activeTicketsCount,
  urgentTicketsCount = 0,
  rightAccessory,
}) => {
  const { isOnline } = useAuthStore();

  const getStationConfig = () => {
    switch (stationType) {
      case 'bar':
        return {
          icon: Coffee,
          iconColor: '#1A1617',
          pillClass: 'bg-[#EFECE6] border-[#E2DED6]',
          textClass: 'text-[#1A1617]',
          badgeText: 'BAR & CAFE STATION',
        };
      case 'kitchen':
        return {
          icon: UtensilsCrossed,
          iconColor: '#B86B12',
          pillClass: 'bg-amber-50 border-amber-200',
          textClass: 'text-[#B86B12]',
          badgeText: 'KITCHEN CHEF KDS',
        };
      case 'runner':
        return {
          icon: BellRing,
          iconColor: '#810021',
          pillClass: 'bg-[#810021]/10 border-[#810021]/30',
          textClass: 'text-[#810021]',
          badgeText: 'FOH EXPEDITER BUZZOUT',
        };
    }
  };

  const config = getStationConfig();
  const IconComponent = config.icon;

  return (
    <View className="bg-[#F7F5F2] rounded-[20px] border border-[#E2DED6] px-4 py-3 flex-row flex-wrap items-center justify-between mb-3.5 gap-3">
      {/* Left: Station Identification + Online Status + Active Queue Badges */}
      <View className="flex-row items-center flex-wrap gap-2.5">
        <View className="hidden sm:flex w-11 h-11 rounded-[14px] bg-[#1A1617] items-center justify-center p-1.5">
          <ExpoImage
            source={MONKS_DREAM_LOGO}
            style={{ width: '100%', height: '100%' }}
            contentFit="contain"
            priority="high"
          />
        </View>

        <Text className="text-xl font-extrabold text-[#1A1617] tracking-tight">{title}</Text>

        <View
          className={`flex-row items-center gap-1.5 px-2.5 py-1 rounded-lg border ${config.pillClass}`}
        >
          <IconComponent size={16} color={config.iconColor} />
          <Text className={`text-base font-extrabold tracking-wide ${config.textClass}`}>
            {config.badgeText}
          </Text>
        </View>

        <View
          className={`flex-row items-center gap-1.5 px-2.5 py-1.5 rounded-xl border ${
            isOnline ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
          }`}
        >
          <View className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[#1F7A4C]' : 'bg-[#9F1239]'}`} />
          <Text className={`text-base font-bold ${isOnline ? 'text-[#1F7A4C]' : 'text-[#9F1239]'}`}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>

      {/* Right: Metrics & Optional Filter Dropdown */}
      <View className="flex-row items-center flex-wrap gap-2.5 w-full sm:w-auto justify-between sm:justify-end">
        <View className="flex-row items-center gap-3">
          <View className="bg-[#EFECE6] border border-[#E2DED6] px-4 py-1.5 rounded-xl items-center justify-center">
            <Text className="text-base font-extrabold text-[#810021] tracking-wide">QUEUE</Text>
            <Text className="text-lg font-black text-[#1A1617] tabular-nums">
              {activeTicketsCount}
            </Text>
          </View>
          {urgentTicketsCount > 0 ? (
            <View className="bg-rose-50 border border-rose-200 px-4 py-1.5 rounded-xl items-center justify-center relative">
              <View className="w-1.5 h-1.5 rounded-full bg-[#9F1239] absolute top-1.5 right-2" />
              <Text className="text-base font-extrabold text-[#9F1239]">READY</Text>
              <Text className="text-lg font-black text-[#9F1239] tabular-nums">
                {urgentTicketsCount}
              </Text>
            </View>
          ) : null}
        </View>

        {rightAccessory}
      </View>
    </View>
  );
};
