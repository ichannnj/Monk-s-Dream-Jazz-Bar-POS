import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Platform, StyleProp, Text, TextStyle } from 'react-native';

export interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  durationMs?: number;
  instant?: boolean;
  useGrouping?: boolean;
  className?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}

/**
 * Smoothly interpolates numeric values using requestAnimationFrame with an ease-out cubic curve.
 * Uses tabular-nums to prevent horizontal digit jitter, and snaps immediately for print or reduced motion.
 */
export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
  value,
  prefix = '',
  suffix = '',
  decimals = 0,
  durationMs = 450,
  instant = false,
  useGrouping = true,
  className,
  style,
  numberOfLines,
}) => {
  const safeTarget = Number.isFinite(Number(value)) ? Number(value) : 0;
  const [reduceMotion, setReduceMotion] = useState(false);
  const [displayValue, setDisplayValue] = useState<number>(instant ? safeTarget : 0);
  const prevValueRef = useRef<number>(instant ? safeTarget : 0);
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
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const handleBeforePrint = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      prevValueRef.current = safeTarget;
      setDisplayValue(safeTarget);
    };
    window.addEventListener('beforeprint', handleBeforePrint);
    return () => window.removeEventListener('beforeprint', handleBeforePrint);
  }, [safeTarget]);

  useEffect(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (instant || reduceMotion || durationMs <= 0) {
      prevValueRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const startValue = prevValueRef.current;
    const delta = safeTarget - startValue;

    if (Math.abs(delta) < 1e-6) {
      prevValueRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return;
    }

    const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, Math.max(0, elapsed / durationMs));
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = startValue + delta * eased;

      setDisplayValue(current);

      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        prevValueRef.current = safeTarget;
        setDisplayValue(safeTarget);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      prevValueRef.current = safeTarget;
    };
  }, [safeTarget, durationMs, instant, reduceMotion]);

  const formatted = formatAnimatedNumber(displayValue, decimals, useGrouping);

  return (
    <Text
      className={className}
      style={[{ fontVariant: ['tabular-nums'] }, style]}
      numberOfLines={numberOfLines}
    >
      {prefix}
      {formatted}
      {suffix}
    </Text>
  );
};

export function formatAnimatedNumber(val: number, decimals = 0, useGrouping = true): string {
  const safe = Number.isFinite(val) ? val : 0;
  // Avoid "-0.00" during animation near zero
  const normalized = Math.abs(safe) < Math.pow(10, -(decimals + 1)) ? 0 : safe;
  return normalized.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    useGrouping,
  });
}
