import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react-native';

export interface PosDateTriggerBarProps {
  label: string;
  onPress: () => void;
  showSteppers?: boolean;
  onPrev?: () => void;
  onNext?: () => void;
  disableNext?: boolean;
  isHighlighted?: boolean;
  className?: string;
}

export const PosDateTriggerBar: React.FC<PosDateTriggerBarProps> = ({
  label,
  onPress,
  showSteppers = false,
  onPrev,
  onNext,
  disableNext = false,
  isHighlighted = false,
  className = '',
}) => {
  return (
    <View className={`flex-row items-center gap-1.5 ${className}`}>
      {showSteppers && onPrev && (
        <Pressable
          onPress={onPrev}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-80"
          accessibilityRole="button"
          accessibilityLabel="Previous period"
        >
          <ChevronLeft size={18} color="#1A1617" />
        </Pressable>
      )}

      <Pressable
        onPress={onPress}
        className={`min-h-[48px] px-3.5 py-2 rounded-xl border flex-row items-center justify-between gap-2 active:opacity-85 ${
          isHighlighted ? 'bg-[#F5EBEF] border-[#810021]' : 'bg-[#F5F3EB] border-[#D8D2C5]'
        }`}
        accessibilityRole="button"
        accessibilityLabel={`Selected timeframe: ${label}`}
      >
        <View className="flex-row items-center gap-2 min-w-0">
          <Calendar size={18} color="#810021" />
          <Text
            numberOfLines={1}
            className={`text-base font-bold ${isHighlighted ? 'text-[#810021]' : 'text-[#1A1617]'}`}
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {label}
          </Text>
        </View>
        <ChevronDown size={16} color="#706864" />
      </Pressable>

      {showSteppers && onNext && (
        <Pressable
          onPress={onNext}
          disabled={disableNext}
          className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] ${
            disableNext ? 'opacity-40' : 'active:opacity-80'
          }`}
          accessibilityRole="button"
          accessibilityLabel="Next period"
        >
          <ChevronRight size={18} color="#1A1617" />
        </Pressable>
      )}
    </View>
  );
};
