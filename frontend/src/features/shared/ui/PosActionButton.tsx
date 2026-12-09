import React from 'react';
import { Pressable, Text, View, ActivityIndicator } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useAsyncAction } from '../hooks/useAsyncAction';

export type PosActionButtonVariant =
  'primary' | 'secondary' | 'outline' | 'destructive' | 'brass' | 'ghost' | 'success';

export interface PosActionButtonProps {
  label: string;
  loadingLabel?: string;
  onPress: () => void | Promise<unknown>;
  variant?: PosActionButtonVariant;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  className?: string;
  accessibilityLabel?: string;
  autoLock?: boolean;
}

const BUTTON_VARIANTS: Record<
  PosActionButtonVariant,
  { container: string; pressed: string; text: string; spinnerColor: string; iconColor: string }
> = {
  primary: {
    container: 'bg-velvet border border-velvet-strong',
    pressed: 'active:bg-velvet-strong',
    text: 'text-ledger-surface font-bold',
    spinnerColor: '#F7F5F2',
    iconColor: '#F7F5F2',
  },
  secondary: {
    container: 'bg-ledger-surface border border-ledger-border',
    pressed: 'active:bg-ledger-canvas',
    text: 'text-ledger-ink font-bold',
    spinnerColor: '#1A1617',
    iconColor: '#1A1617',
  },
  outline: {
    container: 'bg-transparent border border-ledger-border',
    pressed: 'active:bg-ledger-canvas',
    text: 'text-ledger-ink font-semibold',
    spinnerColor: '#1A1617',
    iconColor: '#706864',
  },
  destructive: {
    container: 'bg-status-error-subtle border border-status-error/30',
    pressed: 'active:opacity-85',
    text: 'text-status-error font-bold',
    spinnerColor: '#9F1239',
    iconColor: '#9F1239',
  },
  brass: {
    container: 'bg-status-prep border border-status-prep',
    pressed: 'active:opacity-90',
    text: 'text-ledger-surface font-bold',
    spinnerColor: '#F7F5F2',
    iconColor: '#F7F5F2',
  },
  ghost: {
    container: 'bg-transparent border border-transparent',
    pressed: 'active:bg-ledger-canvas',
    text: 'text-ledger-muted font-semibold',
    spinnerColor: '#706864',
    iconColor: '#706864',
  },
  success: {
    container: 'bg-status-ready-subtle border border-status-ready/30',
    pressed: 'active:opacity-85',
    text: 'text-status-ready font-bold',
    spinnerColor: '#1F7A4C',
    iconColor: '#1F7A4C',
  },
};

export const PosActionButton: React.FC<PosActionButtonProps> = ({
  label,
  loadingLabel,
  onPress,
  variant = 'secondary',
  icon: Icon,
  iconPosition = 'left',
  loading: controlledLoading,
  disabled = false,
  fullWidth = false,
  className = '',
  accessibilityLabel,
  autoLock = true,
}) => {
  const { execute, isLoading: hookLoading } = useAsyncAction(async () => {
    await onPress();
  });

  const effectiveLoading =
    controlledLoading !== undefined ? controlledLoading : autoLock ? hookLoading : false;
  const v = BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.secondary;
  const isDisabled = disabled || effectiveLoading;

  const handlePress = () => {
    if (autoLock && controlledLoading === undefined) {
      execute();
    } else {
      onPress();
    }
  };

  const currentLabel = effectiveLoading ? loadingLabel || label : label;

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || currentLabel}
      accessibilityState={{ disabled: isDisabled, busy: effectiveLoading }}
      className={`min-h-[48px] min-w-[48px] px-4 py-2.5 rounded-xl flex-row items-center justify-center ${
        fullWidth ? 'w-full' : ''
      } ${v.container} ${!isDisabled ? `${v.pressed} active:scale-[0.985]` : 'opacity-60'} ${className}`}
    >
      {effectiveLoading ? (
        <View className="flex-row items-center justify-center gap-2">
          <ActivityIndicator size="small" color={v.spinnerColor} />
          <Text className={`text-base tracking-tight tabular-nums ${v.text}`}>{currentLabel}</Text>
        </View>
      ) : (
        <>
          {Icon && iconPosition === 'left' && (
            <View className="mr-2">
              <Icon size={18} color={v.iconColor} />
            </View>
          )}
          <Text className={`text-base tracking-tight tabular-nums ${v.text}`}>{currentLabel}</Text>
          {Icon && iconPosition === 'right' && (
            <View className="ml-2">
              <Icon size={18} color={v.iconColor} />
            </View>
          )}
        </>
      )}
    </Pressable>
  );
};
