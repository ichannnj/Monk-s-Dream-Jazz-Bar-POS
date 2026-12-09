import React, { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';

interface TrainingModeSwitchProps {
  value: boolean;
  onValueChange: (val: boolean) => void;
  disabled?: boolean;
}

const TRACK_WIDTH = 44;
const TRACK_HEIGHT = 24;
const KNOB_SIZE = 18;
const TRANSLATE_DISTANCE = TRACK_WIDTH - KNOB_SIZE - 6;

export const TrainingModeSwitch: React.FC<TrainingModeSwitchProps> = ({
  value,
  onValueChange,
  disabled = false,
}) => {
  const progress = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(value ? 1 : 0, {
      damping: 18,
      stiffness: 240,
    });
  }, [value, progress]);

  const trackAnimatedStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(progress.value, [0, 1], ['#d1d5db', '#641b2a']);
    return { backgroundColor };
  });

  const knobAnimatedStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: progress.value * TRANSLATE_DISTANCE }],
    };
  });

  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}
      className="py-1 px-0.5 items-center justify-center min-h-[48px] min-w-[48px]"
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
    >
      <Animated.View
        className="w-[44px] h-[24px] rounded-full justify-center px-[3px]"
        style={trackAnimatedStyle}
      >
        <Animated.View
          className="w-[18px] h-[18px] rounded-full bg-[#F7F5F2] border border-[#E2DED6]"
          style={knobAnimatedStyle}
        />
      </Animated.View>
    </Pressable>
  );
};
