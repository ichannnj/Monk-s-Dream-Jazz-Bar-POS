import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleProp, ViewStyle } from 'react-native';

export interface DashboardMotionCardProps {
  children: React.ReactNode;
  /** Stagger index for initial/timeframe entrance */
  index?: number;
  /** Only re-triggers entrance animation when motionKey changes (not on background ticks) */
  motionKey?: string | number;
  onPress?: () => void;
  className?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Staggered fade + subtle 8px slide-up entrance for dashboard cards/sections.
 * Uses subtle tactile press-in feedback (scale 0.985) when interactive—never pops up.
 */
export const DashboardMotionCard: React.FC<DashboardMotionCardProps> = ({
  children,
  index = 0,
  motionKey = 'default',
  onPress,
  className,
  style,
}) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(8)).current;
  const pressScale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(8);

    const delay = Math.min(index * 45, 270);
    const anim = Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 280,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 280,
        delay,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [motionKey, index, opacity, translateY]);

  const handlePressIn = () => {
    if (!onPress) return;
    Animated.timing(pressScale, {
      toValue: 0.985,
      duration: 90,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    if (!onPress) return;
    Animated.spring(pressScale, {
      toValue: 1,
      friction: 7,
      tension: 120,
      useNativeDriver: true,
    }).start();
  };

  const animatedNode = (
    <Animated.View
      className={onPress ? undefined : className}
      style={[
        onPress ? undefined : style,
        {
          opacity,
          transform: [{ translateY }, { scale: pressScale }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        className={className}
        style={style}
      >
        {animatedNode}
      </Pressable>
    );
  }

  return animatedNode;
};
