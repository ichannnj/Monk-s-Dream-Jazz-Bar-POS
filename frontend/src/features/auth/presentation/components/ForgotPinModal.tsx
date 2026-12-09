import React from 'react';
import { useBackOverlay } from '@/features/shared/navigation/useBackOverlay';
import { View, Text, Pressable, Modal } from 'react-native';
import { ShieldCheck, X, ShieldAlert, UserCheck } from 'lucide-react-native';

interface ForgotPinModalProps {
  visible: boolean;
  onClose: () => void;
}

export const ForgotPinModal: React.FC<ForgotPinModalProps> = ({ visible, onClose }) => {
  useBackOverlay(visible, onClose, { label: 'ForgotPinModal' });
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-center items-center p-5">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close modal"
        />
        <View className="w-full max-w-[440px] bg-[#F5F3EB] border border-[#E2DED6] rounded-[20px] p-6">
          {/* Header */}
          <View className="flex-row justify-between items-center mb-4">
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-[12px] bg-[#F5F3EB] border border-[#E2DED6] justify-center items-center">
                <ShieldCheck size={20} color="#810021" />
              </View>
              <View>
                <Text className="text-lg font-bold text-[#1A1617]">Credential Security</Text>
                <Text className="text-base text-[#706864]">Monk's Dream Jazz Bar POS</Text>
              </View>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] items-center justify-center"
              accessibilityLabel="Close modal"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Security Policy Notice */}
          <View className="flex-row items-start bg-[#FDF2F4] border border-[#9F1239]/30 rounded-[12px] p-3.5 mb-4">
            <ShieldAlert size={18} color="#9F1239" style={{ marginTop: 2, marginRight: 8 }} />
            <Text className="text-base text-[#9F1239] flex-1">
              For audit security and shift fraud prevention, staff PINs are confidential and cannot
              be viewed on floor tablets.
            </Text>
          </View>

          <Text className="text-base text-[#1A1617] mb-4">
            If you have forgotten your PIN or your account is locked, contact a Shift Administrator
            to verify your identity and reset your PIN in the Admin Accounts Dashboard.
          </Text>

          {/* Admin Contact Reference */}
          <Text className="text-base font-semibold text-[#706864] mb-2">Shift Administrators:</Text>
          <View className="flex-row items-center gap-3 bg-[#F5F3EB] border border-[#E2DED6] rounded-[12px] p-3.5 mb-5">
            <View className="w-10 h-10 rounded-full bg-[#F5F3EB] border border-[#E2DED6] items-center justify-center">
              <UserCheck size={18} color="#810021" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-[#1A1617]">Miles (Manager)</Text>
              <Text className="text-base text-[#706864]">
                Shift Administrator · Admin Accounts Panel
              </Text>
            </View>
          </View>

          {/* Close button */}
          <Pressable
            onPress={onClose}
            className="min-h-[48px] bg-[#810021] rounded-[12px] items-center justify-center px-4 py-3"
          >
            <Text className="text-base font-bold text-[#F5F3EB]">Return to Clock-In</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
