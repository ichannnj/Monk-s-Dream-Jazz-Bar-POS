import React from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Lock, Eye, EyeOff } from 'lucide-react-native';

interface AdminPasswordLoginFormProps {
  adminPassword: string;
  setAdminPassword: (val: string) => void;
  showPassword: boolean;
  setShowPassword: (val: boolean) => void;
  onClearErrors: () => void;
  onSubmit: () => void;
  isTablet?: boolean;
}

export const AdminPasswordLoginForm: React.FC<AdminPasswordLoginFormProps> = ({
  adminPassword,
  setAdminPassword,
  showPassword,
  setShowPassword,
  onClearErrors,
  onSubmit,
  isTablet = true,
}) => {
  return (
    <View className="gap-1.5">
      <Text className="text-base font-semibold text-[#1A1617]">Back-Office Password</Text>
      <View className="flex-row items-center bg-[#F7F5F2] border border-[#E2DED6] rounded-[12px] px-3.5 min-h-[48px]">
        <Lock size={18} color="#706864" />
        <TextInput
          value={adminPassword}
          onChangeText={(val) => {
            setAdminPassword(val);
            onClearErrors();
          }}
          placeholder="Enter password"
          placeholderTextColor="#706864"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          spellCheck={false}
          autoComplete="current-password"
          accessibilityLabel="Password"
          onSubmitEditing={onSubmit}
          className="flex-1 text-base text-[#1A1617] ml-2.5 py-2.5 outline-none"
        />
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          className="min-h-[48px] min-w-[48px] items-center justify-center -mr-2"
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
        >
          {showPassword ? <EyeOff size={18} color="#810021" /> : <Eye size={18} color="#706864" />}
        </Pressable>
      </View>
    </View>
  );
};
