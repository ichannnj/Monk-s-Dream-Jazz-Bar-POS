import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Sun, Flame, Layers, LogOut, Clock, Menu, WifiOff } from 'lucide-react-native';
import { useAuthStore } from '@/features/auth';
import { getStaffFirstName, getStaffInitials } from '@/features/shared/utils/staffHelpers';
import { useNetworkLatency } from '@/features/shared/hooks/useNetworkLatency';
import { getAdminNavConfig } from './adminNavigation.config';
import type { AdminRoute } from '../../domain/admin.types';

interface AdminHeaderProps {
  currentRoute: AdminRoute;
  operatingMode: 'CAFE' | 'EVENT';
  onToggleOperatingMode?: () => void;
  onSwitchToFloor?: () => void;
  onOpenDrawer?: () => void;
  onNavigateProfile?: () => void;
  onRouteChange?: (route: AdminRoute) => void;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  currentRoute,
  operatingMode,
  onToggleOperatingMode,
  onSwitchToFloor,
  onOpenDrawer,
  onNavigateProfile,
}) => {
  const { logout, currentUser } = useAuthStore();
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const { isSlow, isOffline } = useNetworkLatency(15000);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const options: Intl.DateTimeFormatOptions = {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      };
      // Format e.g. "Wed, Nov 11 - 4:06 AM"
      const formatted = now.toLocaleDateString('en-US', options).replace(/,([^,]*)$/, ' -$1');
      setCurrentTimeStr(formatted);
    };

    updateTime();
    const interval = setInterval(updateTime, 30000);
    return () => clearInterval(interval);
  }, []);

  const staffFullName = currentUser?.displayName || 'Dana Cruz';
  const staffFirstName = useMemo(() => getStaffFirstName(staffFullName), [staffFullName]);
  const staffInitials = useMemo(() => getStaffInitials(staffFullName), [staffFullName]);
  const pageTitle = useMemo(
    () => getAdminNavConfig(currentRoute)?.label ?? 'Dashboard',
    [currentRoute]
  );

  return (
    <View className="w-full flex-row items-center justify-between border-b border-[#E2DED6] bg-white px-3 sm:px-6 py-2.5 min-h-[68px] gap-3">
      {/* Left: Mobile/Tablet Drawer Trigger (< 1024px) + Left-Aligned Page Context */}
      <View className="flex-row items-center gap-3 flex-1 min-w-0">
        {onOpenDrawer && (
          <Pressable
            onPress={onOpenDrawer}
            className="lg:hidden min-h-[48px] min-w-[48px] h-12 w-12 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F7F5F2] active:bg-[#EFECE6] active:scale-[0.98] flex-shrink-0"
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu"
          >
            <Menu size={22} color="#1A1617" />
          </Pressable>
        )}
        <View className="flex-1 min-w-0">
          <Text
            className="text-lg sm:text-xl font-bold text-[#1A1617] tracking-tight"
            numberOfLines={1}
          >
            {pageTitle}
          </Text>
        </View>
      </View>

      {/* Right: Operational Controls Cluster */}
      <View className="flex-row items-center gap-2 sm:gap-2.5 flex-shrink-0">
        {/* Non-blocking Slow Connection / Offline Indicator */}
        {isSlow && (
          <View className="min-h-[48px] flex-row items-center gap-2 px-3 rounded-xl bg-[#9F1239]/10 border border-[#9F1239]/25">
            <WifiOff size={18} color="#9F1239" />
            <Text className="text-base font-semibold text-[#9F1239]">
              {isOffline ? 'Offline' : 'Slow connection'}
            </Text>
          </View>
        )}

        {/* Date Time Indicator */}
        {currentTimeStr ? (
          <View className="hidden xl:flex flex-row items-center gap-2 rounded-xl bg-[#F7F5F2] border border-[#E2DED6] px-3.5 min-h-[48px]">
            <Clock size={18} color="#706864" />
            <Text className="text-base font-medium text-[#1A1617] tabular-nums">
              {currentTimeStr}
            </Text>
          </View>
        ) : null}

        {/* Operating Mode Toggle */}
        {onToggleOperatingMode && (
          <Pressable
            onPress={onToggleOperatingMode}
            className={`min-h-[48px] px-3.5 flex-row items-center justify-center rounded-xl border active:scale-[0.98] ${
              operatingMode === 'EVENT'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-[#F7F5F2] border-[#E2DED6]'
            }`}
            accessibilityLabel={`Switch operating mode. Current: ${operatingMode}`}
          >
            {operatingMode === 'EVENT' ? (
              <Flame size={18} color="#F7F5F2" />
            ) : (
              <Sun size={18} color="#1A1617" />
            )}
            <Text
              className={`ml-2 text-base font-bold whitespace-nowrap ${
                operatingMode === 'EVENT' ? 'text-white' : 'text-[#1A1617]'
              }`}
            >
              {operatingMode === 'EVENT' ? 'Event' : 'Cafe'}
            </Text>
          </Pressable>
        )}

        {/* Switch to Floor Workspace POS */}
        {onSwitchToFloor && (
          <Pressable
            onPress={onSwitchToFloor}
            className="min-h-[48px] min-w-[48px] px-3.5 flex-row items-center justify-center rounded-xl border border-[#E2DED6] bg-white active:bg-[#EFECE6] active:scale-[0.98]"
            accessibilityLabel="Switch to Floor POS"
          >
            <Layers size={18} color="#1A1617" />
            <Text className="hidden sm:inline ml-2 text-base font-bold text-[#1A1617] whitespace-nowrap">
              Floor POS
            </Text>
          </Pressable>
        )}

        {/* Staff Profile Pill */}
        <Pressable
          onPress={onNavigateProfile}
          disabled={!onNavigateProfile}
          className={`min-h-[48px] min-w-[48px] flex-row items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F7F5F2] px-2.5 ${
            onNavigateProfile ? 'hover:bg-[#EFECE6] active:bg-[#EFECE6] active:scale-[0.98]' : ''
          }`}
          accessibilityLabel={onNavigateProfile ? 'Open Admin Profile' : 'Current User'}
        >
          <View className="h-8 w-8 items-center justify-center rounded-full bg-[#810021] flex-shrink-0">
            <Text className="text-base font-bold text-white leading-none">{staffInitials}</Text>
          </View>
          <Text
            className="hidden md:flex ml-2 text-base font-bold text-[#1A1617] max-w-[120px]"
            numberOfLines={1}
          >
            {staffFirstName}
          </Text>
        </Pressable>

        {/* Logout Button */}
        <Pressable
          onPress={logout}
          className="min-h-[48px] min-w-[48px] h-12 w-12 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F7F5F2] active:bg-[#EFECE6] active:scale-[0.98]"
          accessibilityRole="button"
          accessibilityLabel="Log out of admin console"
        >
          <LogOut size={20} color="#810021" />
        </Pressable>
      </View>
    </View>
  );
};
