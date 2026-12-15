import React from 'react';
import { View, Text, Pressable } from 'react-native';
import {
  LayoutGrid,
  Activity,
  MessageSquare,
  MoreHorizontal,
  Receipt,
  Clock,
} from 'lucide-react-native';
import { useAuthStore } from '@/features/auth';
import { useDeviceSafeArea } from '@/features/shared';
import { isReadOnlyAuditRole, type AdminRoute } from '../../domain/admin.types';

interface AdminBottomNavProps {
  currentRoute: AdminRoute;
  onRouteChange: (route: AdminRoute) => void;
  onOpenDrawer: () => void;
  unreadChatCount?: number;
}

export const AdminBottomNav: React.FC<AdminBottomNavProps> = ({
  currentRoute,
  onRouteChange,
  onOpenDrawer,
  unreadChatCount = 3,
}) => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const insets = useDeviceSafeArea();
  const isReadOnlyAudit = isReadOnlyAuditRole(currentUser?.role);
  const isMoreActive = !['dashboard', 'stations', 'chats'].includes(currentRoute);

  const tabs = isReadOnlyAudit
    ? [
        {
          id: 'dashboard' as AdminRoute,
          label: 'Dashboard',
          icon: LayoutGrid,
          isActive: currentRoute === 'dashboard',
          onPress: () => onRouteChange('dashboard'),
        },
        {
          id: 'sales' as AdminRoute,
          label: 'Sales',
          icon: Receipt,
          isActive: currentRoute === 'sales',
          onPress: () => onRouteChange('sales'),
        },
        {
          id: 'attendance' as AdminRoute,
          label: 'Attendance',
          icon: Clock,
          isActive: currentRoute === 'attendance',
          onPress: () => onRouteChange('attendance'),
        },
      ]
    : [
        {
          id: 'dashboard' as AdminRoute,
          label: 'Dashboard',
          icon: LayoutGrid,
          isActive: currentRoute === 'dashboard',
          onPress: () => onRouteChange('dashboard'),
        },
        {
          id: 'stations' as AdminRoute,
          label: 'Stations',
          icon: Activity,
          isActive: currentRoute === 'stations',
          onPress: () => onRouteChange('stations'),
        },
        {
          id: 'chats' as AdminRoute,
          label: 'Chats',
          icon: MessageSquare,
          badgeCount: unreadChatCount,
          isActive: currentRoute === 'chats',
          onPress: () => onRouteChange('chats'),
        },
        {
          id: 'more' as const,
          label: 'More',
          icon: MoreHorizontal,
          isActive: isMoreActive,
          onPress: onOpenDrawer,
        },
      ];

  return (
    <View
      className="border-t border-[#D8D2C5] bg-[#F5F3EB] px-2 pt-1.5"
      style={{
        paddingBottom: Math.max(8, insets.bottom),
        paddingLeft: Math.max(8, insets.left),
        paddingRight: Math.max(8, insets.right),
      }}
    >
      <View className="flex-row items-center justify-around w-full max-w-[560px] mx-auto">
        {tabs.map((tab) => {
          const IconComp = tab.icon;
          const active = tab.isActive;

          return (
            <Pressable
              key={tab.label}
              onPress={tab.onPress}
              className={`flex-1 min-h-[52px] items-center justify-center py-1.5 rounded-xl active:opacity-80 ${
                active ? 'bg-[#810021]/10' : 'active:bg-[#EAE6DA]'
              }`}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={tab.label}
            >
              <View className="relative items-center justify-center">
                <IconComp size={22} color={active ? '#810021' : '#706864'} />
                {tab.badgeCount && tab.badgeCount > 0 ? (
                  <View className="absolute -top-2 -right-3.5 h-6 min-w-[22px] items-center justify-center rounded-full bg-[#810021] px-1.5 border border-[#F5F3EB]">
                    <Text className="text-base font-bold text-[#F5F3EB] tabular-nums leading-none">
                      {tab.badgeCount > 99 ? '99+' : tab.badgeCount}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text
                className={`mt-1 text-base leading-none ${
                  active ? 'font-bold text-[#810021]' : 'font-medium text-[#706864]'
                }`}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};
