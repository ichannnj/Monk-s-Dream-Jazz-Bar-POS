import React, { useRef } from 'react';
import { View, Text, Pressable, ScrollView, Animated, Image } from 'react-native';
import {
  LayoutGrid,
  Activity,
  MessageSquare,
  Utensils,
  Package,
  Users,
  Receipt,
  Clock,
  CalendarDays,
  Settings,
  Shield,
} from 'lucide-react-native';

const MONKS_DREAM_ICON = require('../../../../../assets/monks-dream-icon-maroon.png');
import { useAuthStore } from '@/features/auth';
import { isReadOnlyAuditRole, type AdminRoute } from '../../domain/admin.types';
import { getStaffRoleLabel } from '@/features/shared/utils/staffHelpers';

interface AdminSidebarProps {
  currentRoute: AdminRoute;
  onRouteChange: (route: AdminRoute) => void;
  unreadChatCount?: number;
  onSwitchToFloor?: () => void;
}

interface NavItem {
  id: AdminRoute;
  label: string;
  icon: React.FC<{ size: number; color: string }>;
  badgeCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentRoute,
  onRouteChange,
  unreadChatCount = 3,
  onSwitchToFloor,
}) => {
  const { currentUser } = useAuthStore();
  const isReadOnlyAudit = isReadOnlyAuditRole(currentUser?.role);
  const staffName = currentUser?.displayName || 'Dana Cruz';
  const staffInitials =
    staffName
      .split(' ')
      .filter(Boolean)
      .map((p: string) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'DC';
  const staffRole = currentUser?.role ? getStaffRoleLabel(currentUser.role) : 'Admin / Manager';

  const logoScaleAnim = useRef(new Animated.Value(1)).current;

  const handleHeaderPress = () => {
    Animated.sequence([
      Animated.timing(logoScaleAnim, {
        toValue: 0.9,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(logoScaleAnim, {
        toValue: 1,
        friction: 4,
        tension: 160,
        useNativeDriver: true,
      }),
    ]).start();

    if (onSwitchToFloor) {
      onSwitchToFloor();
    } else {
      onRouteChange('dashboard');
    }
  };

  const operationsItems: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
    { id: 'stations', label: 'Live Stations', icon: Activity },
    { id: 'chats', label: 'Team Chats', icon: MessageSquare, badgeCount: unreadChatCount },
  ];

  const manageItems: NavItem[] = [
    { id: 'menu', label: 'Menu Catalog', icon: Utensils },
    { id: 'inventory', label: 'Inventory Hub', icon: Package },
    { id: 'events', label: 'Event Logistics', icon: CalendarDays },
    { id: 'tables', label: 'Table Layout', icon: LayoutGrid },
    { id: 'staff', label: 'Staff Roster', icon: Users },
  ];

  const reportItems: NavItem[] = isReadOnlyAudit
    ? [
        { id: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
        { id: 'sales', label: 'Sales & Transactions', icon: Receipt },
        { id: 'attendance', label: 'Attendance', icon: Clock },
      ]
    : [
        { id: 'sales', label: 'Sales & Transactions', icon: Receipt },
        { id: 'attendance', label: 'Attendance', icon: Clock },
        { id: 'settings', label: 'Venue Settings', icon: Settings },
        { id: 'profile', label: 'My Profile & Security', icon: Shield },
      ];

  const renderNavGroup = (title: string, items: NavItem[]) => (
    <View className="mb-4">
      <Text className="mb-1.5 px-3 text-base font-bold tracking-wide text-[#F5F3EB]/60">
        {title}
      </Text>
      <View className="gap-1">
        {items.map((item) => {
          const isActive = currentRoute === item.id;
          const IconComponent = item.icon;
          return (
            <Pressable
              key={item.id}
              onPress={() => onRouteChange(item.id)}
              className={`min-h-[48px] flex-row items-center justify-between rounded-xl px-3 py-2.5 border active:scale-[0.98] active:opacity-85 ${
                isActive
                  ? 'bg-[#F5F3EB]/15 border-[#F5F3EB]/15'
                  : 'bg-transparent border-transparent hover:bg-[#F5F3EB]/10'
              }`}
            >
              <View className="flex-row items-center flex-1 min-w-0">
                <IconComponent size={20} color={isActive ? '#F5F3EB' : '#D4C8C6'} />
                <Text
                  numberOfLines={1}
                  className={`ml-3 text-base ${
                    isActive ? 'font-bold text-[#F5F3EB]' : 'font-medium text-[#D4C8C6]'
                  }`}
                >
                  {item.label}
                </Text>
              </View>

              {item.badgeCount && item.badgeCount > 0 ? (
                <View className="rounded-full bg-[#810021] px-2.5 py-0.5 ml-2">
                  <Text className="text-base font-bold text-[#F5F3EB] tabular-nums">
                    {item.badgeCount}
                  </Text>
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  return (
    <View className="hidden lg:flex w-60 flex-col justify-between bg-[#431721] border-r border-[#331018] p-4 h-full">
      {/* Brand Header */}
      <Animated.View style={{ transform: [{ scale: logoScaleAnim }] }}>
        <Pressable
          onPress={handleHeaderPress}
          className="mb-4 flex-row items-center px-1 pt-1 flex-shrink-0 active:opacity-80"
          accessibilityRole="button"
          accessibilityLabel={onSwitchToFloor ? 'Switch to Floor POS View' : 'Back to Dashboard'}
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl overflow-hidden border border-[#F5F3EB]/15">
            <Image
              source={MONKS_DREAM_ICON}
              style={{ width: 44, height: 44 }}
              resizeMode="cover"
              accessibilityLabel="Monk's Dream"
            />
          </View>
          <View className="ml-3 flex-1 min-w-0">
            <Text
              className="font-serif text-lg font-bold tracking-tight text-[#F5F3EB]"
              numberOfLines={1}
            >
              Monk's Dream
            </Text>
            <Text className="text-base font-medium text-[#D4C8C6]" numberOfLines={1}>
              Admin Console
            </Text>
          </View>
        </Pressable>
      </Animated.View>

      {/* Navigation Sections with ScrollView to prevent overlap on smaller heights */}
      <ScrollView
        className="flex-1 -mr-2 pr-2"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 8 }}
      >
        {!isReadOnlyAudit && renderNavGroup('Operations', operationsItems)}
        {!isReadOnlyAudit && renderNavGroup('Manage', manageItems)}
        {renderNavGroup('Reports', reportItems)}
      </ScrollView>

      {/* Dynamic Staff Profile Footer - strictly pinned and fixed */}
      <Pressable
        onPress={isReadOnlyAudit ? undefined : () => onRouteChange('profile')}
        disabled={isReadOnlyAudit}
        className={`border-t border-[#F5F3EB]/15 pt-3 pb-1 mt-2 flex-shrink-0 ${
          isReadOnlyAudit ? '' : 'active:opacity-85'
        }`}
        accessibilityLabel={
          isReadOnlyAudit ? `${staffRole} Profile` : 'Navigate to My Profile & Security'
        }
      >
        <View className="flex-row items-center px-1 py-1 min-h-[48px]">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-[#810021] flex-shrink-0">
            <Text className="text-base font-bold text-[#F5F3EB]">{staffInitials}</Text>
          </View>
          <View className="ml-3 flex-1 min-w-0">
            <Text numberOfLines={1} className="text-base font-bold text-[#F5F3EB]">
              {staffName}
            </Text>
            <Text numberOfLines={1} className="text-base font-medium text-[#D4C8C6]">
              {staffRole}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
};
