import React from 'react';
import { useBackOverlay } from '@/features/shared/navigation/useBackOverlay';
import { View, Text, TouchableOpacity, Modal } from 'react-native';
import { Clock, AlertTriangle, LogOut, ShieldAlert } from 'lucide-react-native';
import { formatRemainingSeconds } from '../../utils/inactivityPolicy';

interface InactivityWarningModalProps {
  visible: boolean;
  remainingSeconds: number;
  isLateNight: boolean;
  onStaySignedIn: () => void;
  onSignOutNow: () => void;
}

export const InactivityWarningModal: React.FC<InactivityWarningModalProps> = ({
  visible,
  remainingSeconds,
  isLateNight,
  onStaySignedIn,
  onSignOutNow,
}) => {
  useBackOverlay(visible, onStaySignedIn, { label: 'InactivityWarningModal' });
  if (!visible) return null;

  const thresholdLabel = isLateNight ? '3 hours (Late-Night)' : '6 hours';

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={onStaySignedIn}>
      <View className="flex-1 justify-center items-center px-4 bg-black/50">
        <View className="bg-[#F5F3EB] border border-[#E2DED6] rounded-[20px] p-6 w-full max-w-md items-center">
          {/* Icon Badge */}
          <View className="w-16 h-16 rounded-full bg-[#F5F3EB] border border-[#E2DED6] justify-center items-center mb-4">
            <Clock size={32} color="#810021" />
          </View>

          {/* Title */}
          <Text className="text-xl font-bold text-[#1A1617] text-center mb-1">
            Session Inactivity Warning
          </Text>

          {/* Subtitle */}
          <Text className="text-base text-[#706864] text-center mb-4">
            No activity detected for {thresholdLabel}.
          </Text>

          {/* Countdown Badge */}
          <View className="bg-[#F5F3EB] border border-[#E2DED6] rounded-[14px] py-3 px-6 mb-4 items-center w-full">
            <Text className="text-base uppercase tracking-wider text-[#810021] font-semibold mb-1">
              Automatic Sign Out In
            </Text>
            <Text className="text-4xl font-black text-[#1A1617] tabular-nums tracking-wider">
              {formatRemainingSeconds(remainingSeconds)}
            </Text>
          </View>

          {/* Fair Accounting Description */}
          <View className="flex-row items-center bg-[#F5F3EB] rounded-[12px] p-3 mb-6 border border-[#E2DED6]">
            <ShieldAlert size={20} color="#810021" style={{ marginRight: 10, flexShrink: 0 }} />
            <Text className="text-base text-[#706864] flex-1">
              To ensure fair attendance tracking for both staff and venue, your shift will be
              completed up to your last active transaction.
            </Text>
          </View>

          {/* Action Buttons */}
          <View className="w-full gap-3">
            <TouchableOpacity
              onPress={onStaySignedIn}
              activeOpacity={0.85}
              className="w-full min-h-[48px] bg-[#810021] rounded-[12px] items-center justify-center px-4 py-3"
            >
              <Text className="text-[#F5F3EB] font-bold text-base tracking-wide">
                Stay Signed In
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onSignOutNow}
              activeOpacity={0.75}
              className="w-full min-h-[48px] bg-[#F5F3EB] border border-[#E2DED6] rounded-[12px] flex-row items-center justify-center gap-2 px-4 py-3"
            >
              <LogOut size={18} color="#706864" />
              <Text className="text-[#1A1617] font-semibold text-base">
                Sign Out & Clock Out Now
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};
