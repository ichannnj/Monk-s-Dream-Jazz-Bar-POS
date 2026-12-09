import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { posApi } from '@/features/shared/infrastructure/api';

export interface ApprovingAdminOption {
  id: string;
  displayName: string;
  username: string;
}

interface ManagerOverridePinSectionProps {
  active: boolean;
  selectedManagerId: string;
  onSelectManagerId: (id: string) => void;
  managerPin: string;
  onChangeManagerPin: (pin: string) => void;
  pinError: string;
  onClearPinError: () => void;
  label?: string;
  placeholder?: string;
  autoFocus?: boolean;
}

export const ManagerOverridePinSection: React.FC<ManagerOverridePinSectionProps> = ({
  active,
  selectedManagerId,
  onSelectManagerId,
  managerPin,
  onChangeManagerPin,
  pinError,
  onClearPinError,
  label = 'Approving Admin & Manager Override PIN',
  placeholder = '4-digit Manager PIN',
  autoFocus = false,
}) => {
  const [admins, setAdmins] = useState<ApprovingAdminOption[]>([]);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    posApi.listActiveAdmins().then((list) => {
      if (cancelled) return;
      setAdmins(list);
      if (
        list.length > 0 &&
        (!selectedManagerId || !list.some((a) => a.id === selectedManagerId))
      ) {
        onSelectManagerId(list[0].id);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [active, selectedManagerId, onSelectManagerId]);

  return (
    <View className="mb-4 gap-2">
      <View className="flex-row items-center gap-2">
        <ShieldCheck size={18} color="#810021" />
        <Text className="text-base font-bold text-stone-800">{label}</Text>
      </View>

      {admins.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {admins.map((admin) => {
            const isSelected = selectedManagerId === admin.id;
            return (
              <Pressable
                key={admin.id}
                onPress={() => {
                  onSelectManagerId(admin.id);
                  onClearPinError();
                }}
                className={`min-h-[48px] px-4 py-2 rounded-xl border justify-center ${
                  isSelected ? 'bg-[#810021] border-[#810021]' : 'bg-stone-50 border-stone-300'
                }`}
              >
                <Text
                  className={`text-base font-bold ${isSelected ? 'text-[#F5F3EB]' : 'text-stone-800'}`}
                >
                  {admin.displayName || admin.username}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      <TextInput
        value={managerPin}
        onChangeText={(txt) => {
          onChangeManagerPin(txt.replace(/[^0-9]/g, '').slice(0, 4));
          onClearPinError();
        }}
        placeholder={placeholder}
        placeholderTextColor="#706864"
        keyboardType="number-pad"
        secureTextEntry
        maxLength={4}
        autoFocus={autoFocus}
        className={`min-h-[48px] w-full rounded-xl border-[1.5px] bg-[#F5F3EB] px-4 text-center text-lg font-bold tracking-widest text-stone-900 ${
          pinError ? 'border-rose-500' : 'border-stone-300'
        }`}
      />

      {pinError ? <Text className="text-base font-semibold text-rose-600">{pinError}</Text> : null}
    </View>
  );
};
