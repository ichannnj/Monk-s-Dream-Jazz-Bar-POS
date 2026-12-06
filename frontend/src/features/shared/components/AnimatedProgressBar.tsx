import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, StyleProp, View, ViewStyle } from 'react-native';

export interface AnimatedProgressBarProps {
  /** Target percentage from 0 to 100 */
  percent: number;
  /** 'width' for horizontal bars, 'height' for vertical chart bars */
  axis?: 'width' | 'height';
  durationMs?: number;
  className?: string;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Smoothly animates a bar's width or height percentage using requestAnimationFrame.
 */
export const AnimatedProgressBar: React.FC<AnimatedProgressBarProps> = ({
  percent,
  axis = 'width',
  durationMs = 450,
  className,
  style,
  accessibilityLabel,
}) => {
  const clampedTarget = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0));
  const [reduceMotion, setReduceMotion] = useState(false);
  const [currentPct, setCurrentPct] = useState<number>(0);
  const prevPctRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    if (AccessibilityInfo?.isReduceMotionEnabled) {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => {
          if (mounted && enabled) setReduceMotion(true);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (reduceMotion || durationMs <= 0) {
      prevPctRef.current = clampedTarget;
      setCurrentPct(clampedTarget);
      return;
    }

    const startPct = prevPctRef.current;
    const delta = clampedTarget - startPct;
    if (Math.abs(delta) < 0.05) {
      prevPctRef.current = clampedTarget;
      setCurrentPct(clampedTarget);
      return;
    }

    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      setCurrentPct(startPct + delta * eased);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        prevPctRef.current = clampedTarget;
        setCurrentPct(clampedTarget);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      prevPctRef.current = clampedTarget;
    };
  }, [clampedTarget, durationMs, reduceMotion]);

  const dimensionStyle: ViewStyle =
    axis === 'height' ? { height: `${currentPct}%` } : { width: `${currentPct}%` };

  return (
    <View
      className={className}
      style={[dimensionStyle, style]}
      accessibilityLabel={accessibilityLabel}
    />
  );
};
