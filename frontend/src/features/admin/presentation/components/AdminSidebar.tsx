import React, { useRef } from 'react';
import { View, Text, Pressable, ScrollView, Animated } from 'react-native';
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
  Music,
  Settings,
  Shield,
} from 'lucide-react-native';
import { useAuthStore } from '@/features/auth';
import type { AdminRoute } from '../../domain/admin.types';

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
  const isAccountant = (currentUser?.role || '').toLowerCase() === 'accountant';
  const staffName = currentUser?.displayName || 'Dana Cruz';
  const staffInitials =
    staffName
      .split(' ')
      .filter(Boolean)
      .map((p: string) => p[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'DC';
  const staffRole = currentUser?.role
    ? currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)
    : 'Admin / Manager';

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

  const reportItems: NavItem[] = isAccountant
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
      <Text className="mb-1.5 px-3 text-base font-bold tracking-wide text-[#706864]">{title}</Text>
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
                  ? 'bg-[#810021]/10 border-[#810021]/20'
                  : 'bg-transparent border-transparent hover:bg-[#EFECE6]'
              }`}
            >
              <View className="flex-row items-center flex-1 min-w-0">
                <IconComponent size={20} color={isActive ? '#810021' : '#706864'} />
                <Text
                  numberOfLines={1}
                  className={`ml-3 text-base ${
                    isActive ? 'font-bold text-[#810021]' : 'font-medium text-[#1A1617]'
                  }`}
                >
                  {item.label}
                </Text>
              </View>

              {item.badgeCount && item.badgeCount > 0 ? (
                <View className="rounded-full bg-[#810021] px-2.5 py-0.5 ml-2">
                  <Text className="text-base font-bold text-white tabular-nums">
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
    <View className="hidden lg:flex w-72 flex-col justify-between bg-[#F7F5F2] border-r border-[#E2DED6] p-4 h-full">
      {/* Brand Header */}
      <Animated.View style={{ transform: [{ scale: logoScaleAnim }] }}>
        <Pressable
          onPress={handleHeaderPress}
          className="mb-4 flex-row items-center px-1 pt-1 flex-shrink-0 active:opacity-80"
          accessibilityRole="button"
          accessibilityLabel={onSwitchToFloor ? 'Switch to Floor POS View' : 'Back to Dashboard'}
        >
          <View className="h-11 w-11 items-center justify-center rounded-xl bg-white p-2 border border-[#E2DED6]">
            <Music size={22} color="#810021" />
          </View>
          <View className="ml-3 flex-1 min-w-0">
            <Text
              className="font-serif text-lg font-bold tracking-tight text-[#1A1617]"
              numberOfLines={1}
            >
              Monk's Dream
            </Text>
            <Text className="text-base font-medium text-[#706864]" numberOfLines={1}>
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
        {!isAccountant && renderNavGroup('Operations', operationsItems)}
        {!isAccountant && renderNavGroup('Manage', manageItems)}
        {renderNavGroup('Reports', reportItems)}
      </ScrollView>

      {/* Dynamic Staff Profile Footer - strictly pinned and fixed */}
      <Pressable
        onPress={isAccountant ? undefined : () => onRouteChange('profile')}
        disabled={isAccountant}
        className={`border-t border-[#E2DED6] pt-3 pb-1 mt-2 flex-shrink-0 ${
          isAccountant ? '' : 'active:opacity-85'
        }`}
        accessibilityLabel={
          isAccountant ? 'Accountant Profile' : 'Navigate to My Profile & Security'
        }
      >
        <View className="flex-row items-center px-1 py-1 min-h-[48px]">
          <View className="h-10 w-10 items-center justify-center rounded-full bg-[#810021] flex-shrink-0">
            <Text className="text-base font-bold text-white">{staffInitials}</Text>
          </View>
          <View className="ml-3 flex-1 min-w-0">
            <Text numberOfLines={1} className="text-base font-bold text-[#1A1617]">
              {staffName}
            </Text>
            <Text numberOfLines={1} className="text-base font-medium text-[#706864]">
              {staffRole}
            </Text>
          </View>
        </View>
      </Pressable>
    </View>
  );
};
