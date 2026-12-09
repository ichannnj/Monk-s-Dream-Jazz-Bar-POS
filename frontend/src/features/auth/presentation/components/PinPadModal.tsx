import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared/navigation/useBackOverlay';
import { View, Text, TouchableOpacity, Modal, Pressable } from 'react-native';
import { Delete, Lock, X } from 'lucide-react-native';

interface PinPadModalProps {
  visible: boolean;
  title?: string;
  userName?: string;
  onSuccess: (pin: string) => void;
  onCancel: () => void;
}

export const PinPadModal: React.FC<PinPadModalProps> = ({
  visible,
  title = 'Enter Staff PIN',
  userName,
  onSuccess,
  onCancel,
}) => {
  useBackOverlay(visible, () => handleClose(), { label: 'PinPadModal' });
  const [pin, setPin] = useState('');

  const handleDigit = (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      if (nextPin.length === 4) {
        setTimeout(() => {
          onSuccess(nextPin);
          setPin('');
        }, 150);
      }
    }
  };

  const handleDelete = () => {
    setPin((prev) => prev.slice(0, -1));
  };

  const handleClose = () => {
    setPin('');
    onCancel();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View className="flex-1 bg-black/50 items-center justify-center p-4">
        <Pressable
          className="absolute inset-0"
          onPress={handleClose}
          accessibilityLabel="Close modal"
        />
        <View className="w-full max-w-[340px] bg-[#F5F3EB] border border-[#E2DED6] rounded-[20px] p-6 items-center">
          {/* Header */}
          <View className="w-full flex-row items-center justify-between mb-4">
            <View className="flex-row items-center gap-2">
              <Lock size={18} color="#810021" />
              <Text className="text-[#1A1617] font-bold text-base">{title}</Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              className="min-h-[48px] min-w-[48px] items-center justify-center"
              accessibilityLabel="Close PIN pad"
            >
              <X size={20} color="#706864" />
            </TouchableOpacity>
          </View>

          {userName && (
            <Text className="text-[#810021] font-semibold text-base mb-3">
              Logging in as {userName}
            </Text>
          )}

          {/* 4-digit indicators */}
          <View className="flex-row gap-3 mb-6">
            {[0, 1, 2, 3].map((idx) => (
              <View
                key={idx}
                className={`w-4 h-4 rounded-full border ${
                  pin.length > idx
                    ? 'bg-[#810021] border-[#810021]'
                    : 'bg-[#F5F3EB] border-[#E2DED6]'
                }`}
              />
            ))}
          </View>

          {/* Keypad */}
          <View className="w-full flex-row flex-wrap justify-between gap-y-3">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((key, idx) => {
              if (key === '') {
                return <View key={idx} className="w-[30%] min-h-[52px]" />;
              }
              if (key === 'del') {
                return (
                  <TouchableOpacity
                    key={idx}
                    onPress={handleDelete}
                    className="w-[30%] min-h-[52px] rounded-[12px] bg-[#F5F3EB] border border-[#E2DED6] items-center justify-center"
                    accessibilityLabel="Delete digit"
                  >
                    <Delete size={20} color="#706864" />
                  </TouchableOpacity>
                );
              }
              return (
                <TouchableOpacity
                  key={idx}
                  onPress={() => handleDigit(key)}
                  className="w-[30%] min-h-[52px] rounded-[12px] bg-[#F5F3EB] border border-[#E2DED6] items-center justify-center active:bg-[#810021]/10"
                >
                  <Text className="text-[#1A1617] text-xl font-bold tabular-nums">{key}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
};
