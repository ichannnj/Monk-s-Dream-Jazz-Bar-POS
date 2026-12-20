import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Sun, Flame, Layers, LogOut, Clock, Menu, WifiOff } from 'lucide-react-native';
import { useAuthStore } from '@/features/auth';
import {
  getStaffFirstName,
  getStaffInitials,
  getStaffRoleLabel,
} from '@/features/shared/utils/staffHelpers';
import { useNetworkLatency } from '@/features/shared/hooks/useNetworkLatency';
import { isReadOnlyAuditRole, type AdminRoute } from '../../domain/admin.types';
import { getAdminNavConfig } from './adminNavigation.config';

interface AdminHeaderProps {
  currentRoute: AdminRoute;
  operatingMode: 'CAFE' | 'EVENT';
  onToggleOperatingMode?: () => void;
  onSwitchToFloor?: () => void;
  onOpenDrawer?: () => void;
  onNavigateProfile?: () => void;
  onRouteChange?: (route: AdminRoute) => void;
  unreadChatCount?: number;
}

export const AdminHeader: React.FC<AdminHeaderProps> = ({
  currentRoute,
  operatingMode,
  onToggleOperatingMode,
  onSwitchToFloor,
  onOpenDrawer,
  onNavigateProfile,
  unreadChatCount = 0,
}) => {
  const { logout, currentUser } = useAuthStore();
  const [currentTimeStr, setCurrentTimeStr] = useState('');
  const { isSlow, isOffline } = useNetworkLatency(60000);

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
  const isReadOnlyAudit = isReadOnlyAuditRole(currentUser?.role);
  const roleLabel = getStaffRoleLabel(currentUser?.role);
  const mobileRouteTitle =
    currentRoute === 'sales'
      ? 'Reports & Fiscal'
      : (getAdminNavConfig(currentRoute)?.label ?? 'Back-Office');

  return (
    <View className="relative w-full flex-row items-center justify-between lg:justify-center border-b border-[#D8D2C5] bg-[#F5F3EB] px-3 sm:px-6 py-2.5 min-h-[68px] gap-2">
      {/* Left (< 1024px): Drawer Trigger + Mobile Section Title */}
      <View className="flex-row items-center gap-2.5 min-w-0 flex-1 md:flex-none md:absolute md:left-6 lg:hidden z-10">
        {onOpenDrawer && (
          <Pressable
            onPress={onOpenDrawer}
            className="relative min-h-[48px] min-w-[48px] h-12 w-12 items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60 active:scale-[0.98] shrink-0"
            accessibilityRole="button"
            accessibilityLabel="Open navigation menu"
          >
            <Menu size={22} color="#1A1617" />
            {!isReadOnlyAudit && unreadChatCount > 0 && (
              <View className="absolute -top-1.5 -right-1.5 h-6 min-w-[22px] items-center justify-center rounded-full bg-[#810021] px-1.5 border border-[#F5F3EB]">
                <Text className="text-base font-bold text-[#F5F3EB] tabular-nums leading-none">
                  {unreadChatCount > 99 ? '99+' : unreadChatCount}
                </Text>
              </View>
            )}
          </Pressable>
        )}
        <Text
          numberOfLines={1}
          className="md:hidden text-base font-bold text-[#1A1617] flex-1 min-w-0 text-center"
        >
          {mobileRouteTitle}
        </Text>
      </View>

      {/* Operational Controls Cluster */}
      <View className="flex-row flex-wrap items-center justify-end lg:justify-center gap-2 sm:gap-2.5 shrink-0">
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
          <View className="hidden xl:flex flex-row items-center gap-2 rounded-xl bg-transparent border border-[#D8D2C5] px-3.5 min-h-[48px]">
            <Clock size={18} color="#706864" />
            <Text className="text-base font-medium text-[#1A1617] tabular-nums">
              {currentTimeStr}
            </Text>
          </View>
        ) : null}

        {/* Operating Mode Toggle (Desktop >= 1024px only; mobile & tablet use drawer) */}
        {onToggleOperatingMode && (
          <Pressable
            onPress={onToggleOperatingMode}
            className={`hidden lg:flex min-h-[48px] px-3.5 flex-row items-center justify-center rounded-xl border active:scale-[0.98] ${
              operatingMode === 'EVENT'
                ? 'bg-[#810021] border-[#810021]'
                : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/60'
            }`}
            accessibilityLabel={`Switch operating mode. Current: ${operatingMode}`}
          >
            {operatingMode === 'EVENT' ? (
              <Flame size={18} color="#F5F3EB" />
            ) : (
              <Sun size={18} color="#1A1617" />
            )}
            <Text
              className={`ml-2 text-base font-bold whitespace-nowrap ${
                operatingMode === 'EVENT' ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
              }`}
            >
              {operatingMode === 'EVENT' ? 'Event' : 'Cafe'}
            </Text>
          </Pressable>
        )}

        {/* Switch to Floor Workspace POS (Tablet & Desktop >= 768px; in drawer on mobile) */}
        {onSwitchToFloor && (
          <Pressable
            onPress={onSwitchToFloor}
            className="hidden md:flex min-h-[48px] min-w-[48px] px-3.5 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60 active:scale-[0.98]"
            accessibilityLabel="Switch to Floor POS"
          >
            <Layers size={18} color="#1A1617" />
            <Text className="hidden sm:inline ml-2 text-base font-bold text-[#1A1617] whitespace-nowrap">
              Floor POS
            </Text>
          </Pressable>
        )}

        {/* Mobile Compact View-Only Badge (Accountant < 768px) */}
        {isReadOnlyAudit && (
          <View className="md:hidden min-h-[48px] px-3 flex-row items-center justify-center rounded-xl bg-transparent border border-[#810021]/30">
            <Text className="text-base font-bold text-[#810021] whitespace-nowrap">View-Only</Text>
          </View>
        )}

        {/* Staff Profile Pill (Tablet & Desktop >= 768px; in drawer on mobile) */}
        <Pressable
          onPress={onNavigateProfile}
          disabled={!onNavigateProfile}
          className={`hidden md:flex min-h-[48px] min-w-[48px] flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent px-2.5 ${
            onNavigateProfile
              ? 'hover:bg-[#EAE6DA]/60 active:bg-[#EAE6DA]/60 active:scale-[0.98]'
              : ''
          }`}
          accessibilityLabel={onNavigateProfile ? 'Open Admin Profile' : 'Current User'}
        >
          <View className="h-8 w-8 items-center justify-center rounded-full bg-[#810021] flex-shrink-0">
            <Text className="text-base font-bold text-[#F5F3EB] leading-none">{staffInitials}</Text>
          </View>
          <Text
            className="hidden md:flex ml-2 text-base font-bold text-[#1A1617] max-w-[120px]"
            numberOfLines={1}
          >
            {staffFirstName}
          </Text>
          {isReadOnlyAudit && (
            <View className="ml-2 rounded-full bg-transparent border border-[#810021]/30 px-2.5 py-0.5">
              <Text className="text-base font-bold text-[#810021] whitespace-nowrap">
                {roleLabel} · View-Only
              </Text>
            </View>
          )}
        </Pressable>

        {/* Logout Button */}
        <Pressable
          onPress={logout}
          className="min-h-[48px] min-w-[48px] h-12 w-12 items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60 active:scale-[0.98]"
          accessibilityRole="button"
          accessibilityLabel="Log out of admin console"
        >
          <LogOut size={20} color="#810021" />
        </Pressable>
      </View>
    </View>
  );
};
