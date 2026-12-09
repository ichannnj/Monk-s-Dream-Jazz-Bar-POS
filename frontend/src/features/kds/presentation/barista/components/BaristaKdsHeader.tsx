import React, { useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';

interface BaristaKdsHeaderProps {
  stationName?: string;
  isOnline?: boolean;
  staffName?: string;
  staffRole?: string;
  staffInitials?: string;
  onStaffPress?: () => void;
}

export const BaristaKdsHeader: React.FC<BaristaKdsHeaderProps> = ({
  stationName = 'Bar Station',
  isOnline = true,
  staffName = 'Thelonious (Bartender)',
  staffRole = 'Bartender',
  staffInitials = 'TM',
  onStaffPress,
}) => {
  const [currentTimeStr, setCurrentTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
      const month = now.toLocaleDateString('en-US', { month: 'short' });
      const day = now.getDate();
      const time = now.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      });
      setCurrentTimeStr(`${weekday}, ${month} ${day} · ${time}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <View className="min-h-[64px] bg-[#F5F3EB] rounded-[20px] border border-[#E2DED6] px-5 py-2 flex-row flex-wrap items-center justify-between mb-4 gap-3">
      {/* Left: Station Name + Online indicator pill */}
      <View className="flex-row items-center gap-3">
        <Text className="text-xl font-extrabold text-[#1A1617] tracking-tight">{stationName}</Text>
        <View
          className={`flex-row items-center px-2.5 py-1 rounded-xl border gap-1.5 ${
            isOnline ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
          }`}
        >
          <View className={`w-2 h-2 rounded-full ${isOnline ? 'bg-[#1F7A4C]' : 'bg-[#9F1239]'}`} />
          <Text className={`text-base font-bold ${isOnline ? 'text-[#1F7A4C]' : 'text-[#9F1239]'}`}>
            {isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>

      {/* Right: Realtime Clock + Staff Avatar & Details */}
      <View className="flex-row items-center gap-4">
        <Text className="text-base font-semibold text-[#706864] tabular-nums">
          {currentTimeStr || 'Tue, Oct 6 · 1:42 PM'}
        </Text>

        <Pressable
          onPress={onStaffPress}
          className="min-h-[48px] flex-row items-center gap-2.5 px-2 py-1 rounded-xl active:opacity-80 active:scale-[0.98]"
        >
          <View className="w-9 h-9 rounded-full bg-[#810021] items-center justify-center">
            <Text className="text-base font-extrabold text-[#F5F3EB]">{staffInitials}</Text>
          </View>
          <View>
            <Text className="text-base font-bold text-[#1A1617]">{staffName}</Text>
            <Text className="text-base font-medium text-[#706864]">{staffRole}</Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
};
