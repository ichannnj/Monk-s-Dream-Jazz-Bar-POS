import React from 'react';
import { View, Text } from 'react-native';
import { PinCodeInput } from './PinCodeInput';

interface StaffPinLoginFormProps {
  pin: string;
  setPin: (val: string) => void;
  isError: boolean;
  onClearErrors: () => void;
  onComplete: (completedPin: string) => void;
  isTablet?: boolean;
}

export const StaffPinLoginForm: React.FC<StaffPinLoginFormProps> = ({
  pin,
  setPin,
  isError,
  onClearErrors,
  onComplete,
  isTablet = true,
}) => {
  return (
    <View className="gap-1.5">
      <Text className="text-base font-semibold text-[#1A1617]">4-Digit Staff PIN</Text>
      <PinCodeInput
        value={pin}
        length={4}
        onChange={(val) => {
          setPin(val);
          onClearErrors();
        }}
        onComplete={onComplete}
        isError={isError}
      />
    </View>
  );
};
