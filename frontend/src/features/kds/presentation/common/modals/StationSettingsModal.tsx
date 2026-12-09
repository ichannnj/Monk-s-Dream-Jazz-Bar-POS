import React from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, Switch, Modal } from 'react-native';
import { X, LogOut, Volume2, Wifi, Filter, Columns2 } from 'lucide-react-native';

interface StationSettingsModalProps {
  visible: boolean;
  onClose: () => void;
  isOnline: boolean;
  onToggleOnline: (val: boolean) => void;
  audioChimes: boolean;
  onToggleAudio: (val: boolean) => void;
  filterActive?: boolean;
  barOnlyFilter?: boolean;
  onToggleFilter?: (val: boolean) => void;
  onToggleBarFilter?: (val: boolean) => void;
  dualStationMode?: boolean;
  onToggleDualStationMode?: (val: boolean) => void;
  onClockOut: () => void;
  stationName?: string;
  filterLabel?: string;
  filterDesc?: string;
}

export const StationSettingsModal: React.FC<StationSettingsModalProps> = ({
  visible,
  onClose,
  isOnline,
  onToggleOnline,
  audioChimes,
  onToggleAudio,
  filterActive,
  barOnlyFilter,
  onToggleFilter,
  onToggleBarFilter,
  dualStationMode,
  onToggleDualStationMode,
  onClockOut,
  stationName = 'Station KDS',
  filterLabel = 'Filter Station Items Only',
  filterDesc = 'Hide other station items from tickets on this screen',
}) => {
  useBackOverlay(visible, onClose, { label: 'StationSettingsModal' });
  const isFilterOn = filterActive ?? barOnlyFilter ?? false;
  const handleToggleFilter = onToggleFilter ?? onToggleBarFilter ?? (() => {});
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/45 justify-center items-center p-5">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close settings"
        />
        <View className="w-full max-w-[460px] bg-[#F5F3EB] rounded-[20px] p-5 border border-[#E2DED6]">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-4">
            <View>
              <Text className="text-xl font-extrabold text-[#1A1617]">Station Settings</Text>
              <Text className="text-base font-medium text-[#706864]">
                {stationName} Configuration
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#EAE6DA] border border-[#E2DED6] items-center justify-center active:opacity-80"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Settings Rows */}
          <View className="gap-3 mb-4">
            <View className="flex-row items-center gap-3 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl p-3">
              <View className="w-10 h-10 rounded-full bg-emerald-50 items-center justify-center">
                <Wifi size={18} color="#1F7A4C" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-[#1A1617]">Station Network Sync</Text>
                <Text className="text-base font-medium text-[#706864]">
                  Receive real-time floor tablet order dispatches
                </Text>
              </View>
              <Switch
                value={isOnline}
                onValueChange={onToggleOnline}
                trackColor={{ false: '#d1d5db', true: '#86efac' }}
                thumbColor={isOnline ? '#1F7A4C' : '#f4f3f4'}
              />
            </View>

            <View className="flex-row items-center gap-3 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl p-3">
              <View className="w-10 h-10 rounded-full bg-[#810021]/10 items-center justify-center">
                <Volume2 size={18} color="#810021" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-[#1A1617]">
                  Audio Chimes & Rush Chimes
                </Text>
                <Text className="text-base font-medium text-[#706864]">
                  Play alert sounds when new tickets arrive
                </Text>
              </View>
              <Switch
                value={audioChimes}
                onValueChange={onToggleAudio}
                trackColor={{ false: '#d1d5db', true: '#fbcfe8' }}
                thumbColor={audioChimes ? '#810021' : '#f4f3f4'}
              />
            </View>

            {onToggleDualStationMode ? (
              <View className="flex-row items-center gap-3 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl p-3">
                <View className="w-10 h-10 rounded-full bg-[#810021]/10 items-center justify-center">
                  <Columns2 size={18} color="#810021" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-bold text-[#1A1617]">
                    Combined Cafe/Bar + Kitchen Board
                  </Text>
                  <Text className="text-base font-medium text-[#706864]">
                    Show Cafe & Bar and Kitchen tickets side-by-side
                  </Text>
                </View>
                <Switch
                  value={Boolean(dualStationMode)}
                  onValueChange={onToggleDualStationMode}
                  trackColor={{ false: '#d1d5db', true: '#fbcfe8' }}
                  thumbColor={dualStationMode ? '#810021' : '#f4f3f4'}
                />
              </View>
            ) : null}

            <View className="flex-row items-center gap-3 bg-[#F5F3EB] border border-[#E2DED6] rounded-xl p-3">
              <View className="w-10 h-10 rounded-full bg-sky-50 items-center justify-center">
                <Filter size={18} color="#0369a1" />
              </View>
              <View className="flex-1">
                <Text className="text-base font-bold text-[#1A1617]">{filterLabel}</Text>
                <Text className="text-base font-medium text-[#706864]">{filterDesc}</Text>
              </View>
              <Switch
                value={isFilterOn}
                onValueChange={handleToggleFilter}
                trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                thumbColor={isFilterOn ? '#0369a1' : '#f4f3f4'}
              />
            </View>
          </View>

          {/* Clock Out / Lock Station */}
          <Pressable
            onPress={() => {
              onClose();
              onClockOut();
            }}
            className="min-h-[48px] flex-row items-center justify-center gap-2 bg-rose-50 border border-rose-200 rounded-xl px-4 active:opacity-85 active:scale-[0.98]"
          >
            <LogOut size={16} color="#9F1239" />
            <Text className="text-base font-extrabold text-[#9F1239]">
              Lock Station / Clock Out
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
