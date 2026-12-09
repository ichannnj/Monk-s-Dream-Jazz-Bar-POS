import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { LucideIcon, AlertCircle, CheckCircle2, AlertTriangle, Info } from 'lucide-react-native';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { ResponsiveModal } from './ResponsiveModal';

export type ConfirmationVariant = 'primary' | 'danger' | 'warning' | 'success';

export interface ConfirmationModalProps {
  visible: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmationVariant;
  icon?: LucideIcon;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  visible,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'primary',
  icon: CustomIcon,
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  const { execute, isLoading: internalLoading } = useAsyncAction(async () => {
    await onConfirm();
  });

  const effectiveLoading = isLoading || internalLoading;

  const handleDismiss = () => {
    if (effectiveLoading) return;
    onCancel();
  };

  const handleConfirmPress = () => {
    if (effectiveLoading) return;
    execute();
  };

  const getVariantStyles = () => {
    switch (variant) {
      case 'danger':
        return {
          DefaultIcon: AlertCircle,
          iconBg: 'bg-status-error-subtle border border-status-error/25',
          iconColor: '#9F1239',
          confirmBtn: 'bg-status-error active:opacity-90',
          confirmText: 'text-ledger-surface',
          spinnerColor: '#F7F5F2',
        };
      case 'warning':
        return {
          DefaultIcon: AlertTriangle,
          iconBg: 'bg-status-prep-subtle border border-status-prep/25',
          iconColor: '#B86B12',
          confirmBtn: 'bg-status-prep active:opacity-90',
          confirmText: 'text-ledger-surface',
          spinnerColor: '#F7F5F2',
        };
      case 'success':
        return {
          DefaultIcon: CheckCircle2,
          iconBg: 'bg-status-ready-subtle border border-status-ready/25',
          iconColor: '#1F7A4C',
          confirmBtn: 'bg-status-ready active:opacity-90',
          confirmText: 'text-ledger-surface',
          spinnerColor: '#F7F5F2',
        };
      case 'primary':
      default:
        return {
          DefaultIcon: Info,
          iconBg: 'bg-velvet-subtle border border-velvet/25',
          iconColor: '#810021',
          confirmBtn: 'bg-velvet active:bg-velvet-strong',
          confirmText: 'text-ledger-surface',
          spinnerColor: '#F7F5F2',
        };
    }
  };

  const currentVariant = getVariantStyles();
  const IconComponent = CustomIcon || currentVariant.DefaultIcon;

  return (
    <ResponsiveModal
      visible={visible}
      onClose={handleDismiss}
      title={title}
      size="md"
      phonePresentation="sheet"
      closeDisabled={effectiveLoading}
      dismissOnBackdrop={!effectiveLoading}
      headerIcon={
        <View
          className={`w-12 h-12 rounded-xl ${currentVariant.iconBg} items-center justify-center`}
        >
          <IconComponent size={24} color={currentVariant.iconColor} strokeWidth={2.2} />
        </View>
      }
      footer={
        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={handleDismiss}
            disabled={effectiveLoading}
            className={`flex-1 min-h-[48px] rounded-xl bg-ledger-canvas border border-ledger-border active:opacity-80 items-center justify-center px-4 ${
              effectiveLoading ? 'opacity-40' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel={cancelText}
          >
            <Text className="text-base font-bold text-ledger-ink">{cancelText}</Text>
          </Pressable>

          <Pressable
            onPress={handleConfirmPress}
            disabled={effectiveLoading}
            className={`flex-1 min-h-[48px] rounded-xl ${currentVariant.confirmBtn} items-center justify-center px-4 ${
              effectiveLoading ? 'opacity-70' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel={confirmText}
          >
            {effectiveLoading ? (
              <View className="flex-row items-center justify-center gap-2">
                <ActivityIndicator size="small" color={currentVariant.spinnerColor} />
                <Text className={`text-base font-extrabold ${currentVariant.confirmText}`}>
                  Processing...
                </Text>
              </View>
            ) : (
              <Text className={`text-base font-extrabold ${currentVariant.confirmText}`}>
                {confirmText}
              </Text>
            )}
          </Pressable>
        </View>
      }
    >
      <View className="bg-ledger-card rounded-xl p-4 border border-ledger-border">
        <Text className="text-base text-ledger-ink font-medium leading-relaxed">{message}</Text>
      </View>
    </ResponsiveModal>
  );
};
