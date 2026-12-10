import React, { useEffect, useRef } from 'react';
import { View, Text, Pressable, Animated, PanResponder, Platform } from 'react-native';
import { CheckCircle2, AlertCircle, AlertTriangle, Sparkles, X } from 'lucide-react-native';
import { ToastItemData, useToastStore } from './useToastStore';

interface ToastCardProps {
  toast: ToastItemData;
}

export const ToastCard: React.FC<ToastCardProps> = ({ toast }) => {
  const dismiss = useToastStore((state) => state.dismiss);

  const animOpacity = useRef(new Animated.Value(0)).current;
  const animTranslateY = useRef(new Animated.Value(-16)).current;
  const panTranslateX = useRef(new Animated.Value(0)).current;
  const panTranslateY = useRef(new Animated.Value(0)).current;
  const animScale = useRef(new Animated.Value(0.96)).current;
  const progressAnim = useRef(new Animated.Value(1)).current;

  const isDismissing = useRef(false);
  const autoDismissTimer = useRef<any>(null);

  const triggerDismiss = (direction: 'up' | 'left' | 'right' | 'fade' = 'fade') => {
    if (isDismissing.current) return;
    isDismissing.current = true;

    if (autoDismissTimer.current) {
      clearTimeout(autoDismissTimer.current);
    }

    const useDriver = Platform.OS !== 'web';

    let toX = 0;
    let toY = 0;
    if (direction === 'left') {
      toX = -400;
    } else if (direction === 'right') {
      toX = 400;
    } else if (direction === 'up') {
      toY = -120;
    } else {
      toY = -10;
    }

    Animated.parallel([
      Animated.timing(animOpacity, {
        toValue: 0,
        duration: 180,
        useNativeDriver: useDriver,
      }),
      Animated.timing(panTranslateX, {
        toValue: toX,
        duration: 200,
        useNativeDriver: useDriver,
      }),
      Animated.timing(panTranslateY, {
        toValue: toY,
        duration: 200,
        useNativeDriver: useDriver,
      }),
      Animated.timing(animScale, {
        toValue: 0.9,
        duration: 180,
        useNativeDriver: useDriver,
      }),
    ]).start(() => {
      dismiss(toast.id);
    });
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        const isHorizontal = Math.abs(gestureState.dx) > 10;
        const isUpward = gestureState.dy < -10;
        return isHorizontal || isUpward;
      },
      onPanResponderGrant: () => {
        if (autoDismissTimer.current) {
          clearTimeout(autoDismissTimer.current);
        }
      },
      onPanResponderMove: (_, gestureState) => {
        if (isDismissing.current) return;

        if (gestureState.dy < 0) {
          panTranslateY.setValue(gestureState.dy);
        } else {
          panTranslateY.setValue(gestureState.dy * 0.2);
        }

        panTranslateX.setValue(gestureState.dx);

        const distance = Math.max(
          Math.abs(gestureState.dx),
          gestureState.dy < 0 ? Math.abs(gestureState.dy) : 0
        );
        const dragRatio = Math.min(distance / 200, 1);
        animOpacity.setValue(1 - dragRatio * 0.6);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (isDismissing.current) return;

        const SWIPE_THRESHOLD_X = 75;
        const SWIPE_THRESHOLD_Y = -60;
        const VELOCITY_THRESHOLD = 0.4;

        if (
          gestureState.dy < SWIPE_THRESHOLD_Y ||
          (gestureState.dy < -20 && gestureState.vy < -VELOCITY_THRESHOLD)
        ) {
          triggerDismiss('up');
          return;
        }

        if (
          gestureState.dx < -SWIPE_THRESHOLD_X ||
          (gestureState.dx < -20 && gestureState.vx < -VELOCITY_THRESHOLD)
        ) {
          triggerDismiss('left');
          return;
        }

        if (
          gestureState.dx > SWIPE_THRESHOLD_X ||
          (gestureState.dx > 20 && gestureState.vx > VELOCITY_THRESHOLD)
        ) {
          triggerDismiss('right');
          return;
        }

        const useDriver = Platform.OS !== 'web';
        Animated.parallel([
          Animated.spring(panTranslateX, {
            toValue: 0,
            friction: 7,
            tension: 80,
            useNativeDriver: useDriver,
          }),
          Animated.spring(panTranslateY, {
            toValue: 0,
            friction: 7,
            tension: 80,
            useNativeDriver: useDriver,
          }),
          Animated.timing(animOpacity, {
            toValue: 1,
            duration: 150,
            useNativeDriver: useDriver,
          }),
        ]).start();

        autoDismissTimer.current = setTimeout(() => {
          triggerDismiss('fade');
        }, 2000);
      },
      onPanResponderTerminate: () => {
        const useDriver = Platform.OS !== 'web';
        Animated.parallel([
          Animated.spring(panTranslateX, { toValue: 0, useNativeDriver: useDriver }),
          Animated.spring(panTranslateY, { toValue: 0, useNativeDriver: useDriver }),
          Animated.timing(animOpacity, { toValue: 1, duration: 150, useNativeDriver: useDriver }),
        ]).start();
      },
    })
  ).current;

  useEffect(() => {
    const useDriver = Platform.OS !== 'web';

    Animated.parallel([
      Animated.timing(animOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: useDriver,
      }),
      Animated.spring(animTranslateY, {
        toValue: 0,
        friction: 8,
        tension: 80,
        useNativeDriver: useDriver,
      }),
      Animated.spring(animScale, {
        toValue: 1,
        friction: 8,
        tension: 80,
        useNativeDriver: useDriver,
      }),
    ]).start();

    const duration = toast.duration ?? 3500;

    Animated.timing(progressAnim, {
      toValue: 0,
      duration: duration,
      useNativeDriver: false,
    }).start();

    autoDismissTimer.current = setTimeout(() => {
      triggerDismiss('fade');
    }, duration);

    return () => {
      if (autoDismissTimer.current) {
        clearTimeout(autoDismissTimer.current);
      }
    };
  }, []);

  const getThemeConfig = () => {
    switch (toast.type) {
      case 'success':
        return {
          cardBorder: 'border-status-ready',
          badgeBg: 'bg-status-ready-subtle border border-status-ready/25',
          accentHex: '#1F7A4C',
          actionBtn: 'border-status-ready/40 bg-status-ready-subtle',
          actionText: 'text-status-ready',
          Icon: CheckCircle2,
        };
      case 'error':
        return {
          cardBorder: 'border-status-error',
          badgeBg: 'bg-status-error-subtle border border-status-error/25',
          accentHex: '#9F1239',
          actionBtn: 'border-status-error/40 bg-status-error-subtle',
          actionText: 'text-status-error',
          Icon: AlertCircle,
        };
      case 'warning':
        return {
          cardBorder: 'border-status-prep',
          badgeBg: 'bg-status-prep-subtle border border-status-prep/25',
          accentHex: '#B86B12',
          actionBtn: 'border-status-prep/40 bg-status-prep-subtle',
          actionText: 'text-status-prep',
          Icon: AlertTriangle,
        };
      case 'info':
      default:
        return {
          cardBorder: 'border-velvet',
          badgeBg: 'bg-velvet-subtle border border-velvet/20',
          accentHex: '#810021',
          actionBtn: 'border-velvet/30 bg-velvet-subtle',
          actionText: 'text-velvet',
          Icon: Sparkles,
        };
    }
  };

  const theme = getThemeConfig();
  const IconComponent = theme.Icon;

  const progressWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  return (
    <Animated.View
      {...panResponder.panHandlers}
      className={`w-full max-w-[390px] min-w-[300px] bg-ledger-surface rounded-2xl border-2 ${theme.cardBorder} mb-2.5 overflow-hidden`}
      style={[
        {
          backgroundColor: '#F5F3EB',
          borderRadius: 16,
          borderWidth: 2,
          borderColor: theme.accentHex,
          opacity: animOpacity,
          transform: [
            { translateY: Animated.add(animTranslateY, panTranslateY) },
            { translateX: panTranslateX },
            { scale: animScale },
          ],
          ...(Platform.OS === 'web'
            ? ({
                cursor: 'grab',
                userSelect: 'none',
                touchAction: 'none',
              } as any)
            : {}),
        },
      ]}
    >
      <View className="flex-row items-start py-3 px-3.5 gap-3" accessibilityRole="alert">
        {/* Left Icon Badge */}
        <View className={`w-10 h-10 rounded-xl items-center justify-center ${theme.badgeBg}`}>
          <IconComponent size={20} color={theme.accentHex} strokeWidth={2.2} aria-hidden={true} />
        </View>

        {/* Content Column */}
        <View className="flex-1 min-w-0">
          {toast.title ? (
            <Text className="text-base font-bold text-ledger-ink mb-0.5" numberOfLines={1}>
              {toast.title}
            </Text>
          ) : null}
          <Text className="text-base text-ledger-muted leading-snug" numberOfLines={3}>
            {toast.message}
          </Text>

          {toast.action ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation?.();
                toast.action?.onPress();
                triggerDismiss('fade');
              }}
              className={`mt-2 self-start min-h-[48px] px-3.5 rounded-xl border items-center justify-center active:opacity-80 ${theme.actionBtn}`}
            >
              <Text className={`text-base font-bold ${theme.actionText}`}>
                {toast.action.label}
              </Text>
            </Pressable>
          ) : null}
        </View>

        {/* Dismiss Button */}
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            triggerDismiss('fade');
          }}
          hitSlop={8}
          className="min-h-[48px] min-w-[48px] -mr-1.5 -mt-1 items-center justify-center rounded-xl active:bg-ledger-canvas"
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
        >
          <X size={18} color="#706864" aria-hidden={true} />
        </Pressable>
      </View>

      {/* Progress Countdown Bar */}
      <View className="h-[3px] mx-3.5 mb-2.5 rounded-full overflow-hidden bg-ledger-canvas">
        <Animated.View
          style={{
            height: '100%',
            width: progressWidth,
            backgroundColor: theme.accentHex,
            borderRadius: 9999,
          }}
        />
      </View>
    </Animated.View>
  );
};
