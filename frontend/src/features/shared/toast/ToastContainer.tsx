import React from 'react';
import { createPortal } from 'react-dom';
import { View, Platform } from 'react-native';
import { useToastStore } from './useToastStore';
import { ToastCard } from './ToastCard';
import { useDeviceSafeArea } from '../hooks/useDeviceSafeArea';
import { useResponsive } from '../hooks/useResponsive';

export const ToastContainer: React.FC = () => {
  const toasts = useToastStore((state) => state.toasts);
  const insets = useDeviceSafeArea();
  const { isPhone } = useResponsive();

  if (toasts.length === 0) return null;

  const content = (
    <View
      pointerEvents="box-none"
      className={`z-[999999] max-w-[420px] ${isPhone ? 'items-center' : 'items-end'}`}
      style={{
        position: Platform.OS === 'web' ? ('fixed' as any) : 'absolute',
        zIndex: 999999,
        ...(isPhone
          ? {
              bottom: 20 + insets.bottom,
              right: 16 + insets.right,
              left: 16 + insets.left,
            }
          : {
              top: 20 + insets.top,
              right: 20 + insets.right,
            }),
      }}
    >
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </View>
  );

  // In web environment, attach portal to document.body so toasts float over all modals
  if (Platform.OS === 'web' && typeof document !== 'undefined' && document.body) {
    return createPortal(content, document.body);
  }

  return content;
};
