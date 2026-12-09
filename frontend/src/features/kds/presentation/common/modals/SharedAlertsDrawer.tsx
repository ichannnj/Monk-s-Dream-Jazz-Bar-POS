import React from 'react';
import { useBackOverlay, useDeviceSafeArea } from '@/features/shared';
import { View, Modal, Pressable } from 'react-native';
import { SharedAlertsView } from '../../../../alerts/presentation/SharedAlertsView';

interface SharedAlertsDrawerProps {
  visible: boolean;
  onClose: () => void;
}

export const SharedAlertsDrawer: React.FC<SharedAlertsDrawerProps> = ({ visible, onClose }) => {
  useBackOverlay(visible, onClose, { label: 'SharedAlertsDrawer' });
  const insets = useDeviceSafeArea();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View
        className="flex-1 bg-black/45 justify-center items-center"
        style={{
          paddingTop: Math.max(16, insets.top + 4),
          paddingBottom: Math.max(16, insets.bottom + 4),
          paddingLeft: Math.max(16, insets.left + 4),
          paddingRight: Math.max(16, insets.right + 4),
        }}
      >
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close alerts"
        />
        <View className="w-full max-w-[980px] h-[92%] bg-[#EFECE6] rounded-[24px] p-5 border border-[#E2DED6]">
          <SharedAlertsView onBack={onClose} backLabel="Close Alerts" />
        </View>
      </View>
    </Modal>
  );
};
