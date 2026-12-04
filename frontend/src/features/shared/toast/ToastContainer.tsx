import React from 'react';
import { createPortal } from 'react-dom';
import { View, StyleSheet, Platform } from 'react-native';
import { useToastStore } from './useToastStore';
import { ToastCard } from './ToastCard';
import { useDeviceSafeArea } from '../hooks/useDeviceSafeArea';

export const ToastContainer: React.FC = () => {
  const toasts = useToastStore((state) => state.toasts);
  const insets = useDeviceSafeArea();

  if (toasts.length === 0) return null;

  const content = (
    <View
      pointerEvents="box-none"
      style={[
        styles.container,
        Platform.OS === 'web'
          ? [styles.webContainer, { top: 20 + insets.top, right: 20 + insets.right }]
          : [styles.nativeContainer, { top: 20 + insets.top }],
      ]}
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

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 20,
    right: 20,
    zIndex: 999999,
    alignItems: 'flex-end',
    maxWidth: 420,
  },
  webContainer: {
    position: 'fixed' as any,
    top: 20,
    right: 20,
    zIndex: 999999,
  },
  nativeContainer: {
    position: 'absolute',
    top: 40,
    right: 16,
    left: 16,
    alignItems: 'center',
    zIndex: 999999,
  },
});
