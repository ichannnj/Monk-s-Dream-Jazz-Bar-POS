import React, { useRef, useEffect } from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';

interface PinCodeInputProps {
  value: string;
  length?: number;
  onChange: (pin: string) => void;
  onComplete?: (pin: string) => void;
  isError?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
}

export const PinCodeInput: React.FC<PinCodeInputProps> = ({
  value,
  length = 6,
  onChange,
  onComplete,
  isError = false,
  disabled = false,
  autoFocus = false,
}) => {
  const inputRef = useRef<TextInput>(null);
  const shakeOffset = useSharedValue(0);

  // Trigger GPU-accelerated shake animation on error
  useEffect(() => {
    if (isError) {
      shakeOffset.value = withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-8, { duration: 50 }),
        withTiming(8, { duration: 50 }),
        withTiming(-4, { duration: 50 }),
        withTiming(4, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
    }
  }, [isError, shakeOffset]);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeOffset.value }],
  }));

  const handleChangeText = (text: string) => {
    const cleaned = text.replace(/[^0-9]/g, '').slice(0, length);
    onChange(cleaned);
    if (cleaned.length === length && onComplete) {
      onComplete(cleaned);
    }
  };

  const handleCellPress = () => {
    if (!disabled && inputRef.current) {
      inputRef.current.focus();
    }
  };

  const cells = Array.from({ length }, (_, i) => i);

  return (
    <Animated.View className="w-full relative items-center" style={containerAnimatedStyle}>
      {/* Invisible Native Input */}
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={handleChangeText}
        keyboardType="number-pad"
        maxLength={length}
        autoFocus={autoFocus}
        editable={!disabled}
        textContentType="oneTimeCode"
        className="absolute inset-0 text-base opacity-[0.01] z-[1] outline-none"
        caretHidden
      />

      {/* 6 Discrete Visual Cells */}
      <Pressable
        onPress={handleCellPress}
        className="w-full flex-row justify-between items-center gap-2.5"
      >
        {cells.map((index) => {
          const isFilled = index < value.length;
          const isCurrent = index === value.length;
          const cellBorderColor = isError
            ? '#e11d48'
            : isCurrent
              ? '#641b2a'
              : isFilled
                ? '#4a121e'
                : '#e2e4e8';

          return (
            <PinCell
              key={index}
              isFilled={isFilled}
              isCurrent={isCurrent}
              borderColor={cellBorderColor}
              isError={isError}
            />
          );
        })}
      </Pressable>
    </Animated.View>
  );
};

interface PinCellProps {
  isFilled: boolean;
  isCurrent: boolean;
  borderColor: string;
  isError: boolean;
}

const PinCell: React.FC<PinCellProps> = React.memo(
  ({ isFilled, isCurrent, borderColor, isError }) => {
    const dotScale = useSharedValue(isFilled ? 1 : 0);

    useEffect(() => {
      if (isFilled) {
        dotScale.value = withSpring(1, { damping: 12, stiffness: 220 });
      } else {
        dotScale.value = withTiming(0, { duration: 120, easing: Easing.out(Easing.ease) });
      }
    }, [isFilled, dotScale]);

    const dotAnimatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: dotScale.value }],
      opacity: dotScale.value,
    }));

    return (
      <View
        className={`flex-1 h-14 rounded-[14px] border-[1.5px] items-center justify-center ${
          isCurrent ? 'bg-[#FDF8F9]' : 'bg-[#F7F5F2]'
        }`}
        style={{ borderColor }}
      >
        <Animated.View
          className={`w-3.5 h-3.5 rounded-full ${isError ? 'bg-[#9F1239]' : 'bg-[#1A1617]'}`}
          style={dotAnimatedStyle}
        />
      </View>
    );
  }
);

PinCell.displayName = 'PinCell';
