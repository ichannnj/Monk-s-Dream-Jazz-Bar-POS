import React from 'react';
import { View, Text, Pressable, Modal, ScrollView } from 'react-native';
import { X } from 'lucide-react-native';
import { useResponsive } from '../hooks/useResponsive';
import { useDeviceSafeArea } from '../hooks/useDeviceSafeArea';
import { useVirtualKeyboard } from '../hooks/useVirtualKeyboard';
import { useBackOverlay } from '../navigation/useBackOverlay';

export type ResponsiveModalSize = 'sm' | 'md' | 'lg' | 'xl';
export type ResponsiveModalPhonePresentation = 'sheet' | 'fullscreen';

export interface ResponsiveModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  headerIcon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ResponsiveModalSize;
  phonePresentation?: ResponsiveModalPhonePresentation;
  closeDisabled?: boolean;
  dismissOnBackdrop?: boolean;
  scrollable?: boolean;
  contentClassName?: string;
  children: React.ReactNode;
}

const SIZE_MAX_WIDTH: Record<ResponsiveModalSize, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

/**
 * Unified responsive NativeWind modal/sheet primitive (ADR-0005, ADR-0006).
 * - Phones (< 640px): bottom-sheet or fullscreen ergonomics with safe-area padding.
 * - Tablet/Desktop (>= 640px): centered, bounded dialog with flat 1px Velvet Ledger border.
 * - Dynamically bounded by window height, safe-area insets, and virtual keyboard clearance (zero vh hacks).
 */
export const ResponsiveModal: React.FC<ResponsiveModalProps> = ({
  visible,
  onClose,
  title,
  subtitle,
  headerIcon,
  headerRight,
  footer,
  size = 'md',
  phonePresentation = 'sheet',
  closeDisabled = false,
  dismissOnBackdrop = true,
  scrollable = true,
  contentClassName = '',
  children,
}) => {
  const { isPhone, isCompactHeight, height } = useResponsive();
  const insets = useDeviceSafeArea();
  const { isKeyboardOpen, keyboardHeight, dismissKeyboard } = useVirtualKeyboard();

  const handleClose = () => {
    if (closeDisabled) return;
    dismissKeyboard();
    onClose();
  };

  useBackOverlay(visible, handleClose, {
    disabled: closeDisabled,
    label: title || 'ResponsiveModal',
  });

  if (!visible) return null;

  const isFullscreenPhone = isPhone && phonePresentation === 'fullscreen';
  const verticalChromePadding = isPhone ? (isFullscreenPhone ? 0 : 24) : isCompactHeight ? 20 : 48;
  const keyboardClearance = isKeyboardOpen ? keyboardHeight + 16 : 0;
  const computedMaxHeight = isFullscreenPhone
    ? height
    : Math.max(
        240,
        height - insets.top - insets.bottom - verticalChromePadding - keyboardClearance
      );

  const backdropPositionClass = isPhone
    ? isFullscreenPhone
      ? 'justify-start items-stretch p-0'
      : 'justify-end items-center p-0'
    : `justify-center items-center ${isCompactHeight ? 'p-2.5' : 'p-6'}`;

  const dialogShapeClass = isFullscreenPhone
    ? 'w-full flex-1 rounded-none border-0'
    : isPhone
      ? 'w-full rounded-t-3xl border-t border-x border-ledger-border'
      : `w-full ${SIZE_MAX_WIDTH[size]} rounded-2xl border border-ledger-border`;

  const handleBackdropPress = () => {
    dismissKeyboard();
    if (dismissOnBackdrop && !closeDisabled) {
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <Pressable
        onPress={handleBackdropPress}
        className={`flex-1 bg-black/55 ${backdropPositionClass}`}
        style={{
          paddingTop: isFullscreenPhone ? insets.top : 0,
          paddingBottom:
            !isPhone && isKeyboardOpen
              ? keyboardHeight + 16
              : isFullscreenPhone
                ? insets.bottom
                : 0,
        }}
        accessibilityRole="button"
        accessibilityLabel="Dismiss modal backdrop"
      >
        <Pressable
          onPress={(e) => {
            e.stopPropagation?.();
            dismissKeyboard();
          }}
          className={`bg-ledger-surface overflow-hidden ${dialogShapeClass}`}
          style={{
            maxHeight: computedMaxHeight,
            paddingBottom:
              isPhone && !isFullscreenPhone ? Math.max(insets.bottom, 12) + keyboardClearance : 0,
          }}
        >
          {(title || headerIcon || headerRight) && (
            <View
              className={`flex-row items-center justify-between border-b border-ledger-border bg-ledger-card ${
                isCompactHeight ? 'px-4 py-3' : 'px-5 py-4'
              }`}
            >
              <View className="flex-row items-center flex-1 mr-3 gap-3 min-w-0">
                {headerIcon ? <View className="shrink-0">{headerIcon}</View> : null}
                <View className="flex-1 min-w-0">
                  {title ? (
                    <Text
                      className={`${
                        isCompactHeight ? 'text-pos-md' : 'text-pos-lg'
                      } font-extrabold text-ledger-ink`}
                      numberOfLines={2}
                    >
                      {title}
                    </Text>
                  ) : null}
                  {subtitle ? (
                    <Text className="text-base text-ledger-muted mt-0.5" numberOfLines={2}>
                      {subtitle}
                    </Text>
                  ) : null}
                </View>
              </View>

              <View className="flex-row items-center gap-2 shrink-0">
                {headerRight}
                <Pressable
                  onPress={handleClose}
                  disabled={closeDisabled}
                  hitSlop={8}
                  className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-ledger-canvas border border-ledger-border active:opacity-80 ${
                    closeDisabled ? 'opacity-40' : ''
                  }`}
                  accessibilityRole="button"
                  accessibilityLabel="Close dialog"
                >
                  <X size={20} color="#1A1617" strokeWidth={2.2} />
                </Pressable>
              </View>
            </View>
          )}

          {scrollable ? (
            <ScrollView
              className={`flex-shrink ${isCompactHeight ? 'p-4' : 'p-5'} ${contentClassName}`}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : (
            <View className={`flex-shrink ${isCompactHeight ? 'p-4' : 'p-5'} ${contentClassName}`}>
              {children}
            </View>
          )}

          {footer ? (
            <View
              className={`border-t border-ledger-border bg-ledger-card ${
                isCompactHeight ? 'px-4 py-3' : 'px-5 py-4'
              }`}
            >
              {footer}
            </View>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
};
