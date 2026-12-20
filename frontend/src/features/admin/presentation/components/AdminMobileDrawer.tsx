import React from 'react';
import { View, Text, Pressable, ScrollView, Modal, Platform, Image } from 'react-native';
import { useBackOverlay } from '@/features/shared';
import {
  LayoutGrid,
  Activity,
  MessageSquare,
  Utensils,
  Package,
  Users,
  Receipt,
  Clock,
  Wallet,
  CalendarDays,
  Settings,
  Shield,
  X,
  LogOut,
  Layers,
  Flame,
  Sun,
} from 'lucide-react-native';

const MONKS_DREAM_ICON = require('../../../../../assets/monks-dream-icon-maroon.png');
import { useAuthStore } from '@/features/auth';
import { useDeviceSafeArea } from '@/features/shared';
import { isReadOnlyAuditRole, type AdminRoute } from '../../domain/admin.types';
import { getStaffRoleLabel } from '@/features/shared/utils/staffHelpers';

interface AdminMobileDrawerProps {
  visible: boolean;
  onClose: () => void;
  currentRoute: AdminRoute;
  onRouteChange: (route: AdminRoute) => void;
  unreadChatCount?: number;
  operatingMode: 'CAFE' | 'EVENT';
  onToggleOperatingMode?: () => void;
  onSwitchToFloor?: () => void;
}

interface NavItem {
  id: AdminRoute;
  label: string;
  icon: React.FC<{ size: number; color: string }>;
  badgeCount?: number;
}

export const AdminMobileDrawer: React.FC<AdminMobileDrawerProps> = ({
  visible,
  onClose,
  currentRoute,
  onRouteChange,
  unreadChatCount = 3,
  operatingMode,
  onToggleOperatingMode,
  onSwitchToFloor,
}) => {
  useBackOverlay(visible, onClose, { label: 'AdminMobileDrawer' });
  const { currentUser, logout } = useAuthStore();
  const insets = useDeviceSafeArea();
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

  const handleSelectRoute = (route: AdminRoute) => {
    onRouteChange(route);
    onClose();
  };

  const renderNavGroup = (title: string, items: NavItem[]) => (
    <View className="mb-5">
      <Text className="mb-2 px-3 text-base font-bold tracking-wide text-[#F5F3EB]/60">{title}</Text>
      <View className="gap-1">
        {items.map((item) => {
          const isActive = currentRoute === item.id;
          const IconComponent = item.icon;
          return (
            <Pressable
              key={item.id}
              onPress={() => handleSelectRoute(item.id)}
              className={`min-h-[48px] flex-row items-center justify-between rounded-xl px-3.5 py-2.5 border active:scale-[0.98] active:opacity-85 ${
                isActive
                  ? 'bg-[#F5F3EB]/15 border-[#F5F3EB]/15'
                  : 'bg-transparent border-transparent active:bg-[#F5F3EB]/10'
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
    <Modal visible={visible} animationType="fade" transparent={true} onRequestClose={onClose}>
      <View className="flex-1 flex-row bg-black/40">
        {/* Drawer Card */}
        <View
          className="w-[85%] max-w-[300px] h-full flex-col justify-between bg-[#431721] border-r border-[#331018] p-5 z-20"
          style={{
            paddingTop: Math.max(20, insets.top + 12),
            paddingBottom: Math.max(20, insets.bottom + 12),
            paddingLeft: Math.max(20, insets.left + 12),
          }}
        >
          {/* Header & Navigation */}
          <View className="flex-1 min-h-0">
            {/* Top Bar inside Drawer: Brand + Close button */}
            <View className="mb-5 flex-row items-center justify-between pt-1">
              <Pressable
                onPress={() => {
                  onClose();
                  if (onSwitchToFloor) {
                    onSwitchToFloor();
                  } else {
                    onRouteChange('dashboard');
                  }
                }}
                className="flex-row items-center active:opacity-80 active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel={
                  onSwitchToFloor ? 'Switch to Floor POS View' : 'Back to Dashboard'
                }
              >
                <View className="h-12 w-12 items-center justify-center rounded-xl overflow-hidden border border-[#F5F3EB]/15">
                  <Image
                    source={MONKS_DREAM_ICON}
                    style={{ width: 48, height: 48 }}
                    resizeMode="cover"
                    accessibilityLabel="Monk's Dream"
                  />
                </View>
                <View className="ml-3">
                  <Text className="font-serif text-lg font-bold tracking-tight text-[#F5F3EB]">
                    Monk's Dream
                  </Text>
                  <Text className="text-base font-medium text-[#D4C8C6]">
                    {isReadOnlyAudit ? 'Audit & Reports' : 'Admin Console'}
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={onClose}
                className="min-h-[48px] min-w-[48px] h-12 w-12 items-center justify-center rounded-xl bg-[#F5F3EB]/10 border border-[#F5F3EB]/15 active:bg-[#F5F3EB]/20"
                accessibilityLabel="Close Drawer"
              >
                <X size={22} color="#F5F3EB" />
              </Pressable>
            </View>

            {/* Staff Card (Clickable to Profile for Admin only) */}
            <Pressable
              onPress={isReadOnlyAudit ? undefined : () => handleSelectRoute('profile')}
              disabled={isReadOnlyAudit}
              className={`mb-5 flex-row items-center rounded-xl bg-[#F5F3EB]/10 p-3 border border-[#F5F3EB]/15 ${
                isReadOnlyAudit ? '' : 'active:bg-[#F5F3EB]/20'
              }`}
              accessibilityLabel={
                isReadOnlyAudit ? `${staffRole} Profile` : 'View Profile & Security'
              }
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-[#810021] flex-shrink-0">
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
            </Pressable>

            {/* Scrollable Nav Items */}
            <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
              {!isReadOnlyAudit && renderNavGroup('Operations', operationsItems)}
              {!isReadOnlyAudit && renderNavGroup('Manage', manageItems)}
              {renderNavGroup(isReadOnlyAudit ? 'Navigation' : 'Reports', reportItems)}
            </ScrollView>
          </View>

          {/* Bottom Actions Footer (Strict 3-Color Velvet Ledger) */}
          <View className="border-t border-[#F5F3EB]/20 pt-4 gap-2.5 flex-shrink-0">
            {/* Operating Mode Switcher */}
            {onToggleOperatingMode && (
              <Pressable
                onPress={onToggleOperatingMode}
                className={`min-h-[48px] flex-row items-center justify-center rounded-xl border px-4 py-2.5 active:scale-[0.98] active:opacity-85 ${
                  operatingMode === 'EVENT'
                    ? 'bg-[#F5F3EB]/15 border-[#F5F3EB]/40'
                    : 'bg-[#F5F3EB] border-[#F5F3EB] active:bg-[#EAE6DA]'
                }`}
              >
                {operatingMode === 'EVENT' ? (
                  <Flame size={20} color="#F5F3EB" />
                ) : (
                  <Sun size={20} color="#810021" />
                )}
                <Text
                  className={`ml-2 text-base font-bold ${
                    operatingMode === 'EVENT' ? 'text-[#F5F3EB]' : 'text-[#810021]'
                  }`}
                >
                  {operatingMode === 'EVENT' ? 'Switch to Cafe Mode' : 'Switch to Event Mode'}
                </Text>
              </Pressable>
            )}

            {/* Switch to Floor Workspace POS */}
            {onSwitchToFloor && (
              <Pressable
                onPress={() => {
                  onClose();
                  onSwitchToFloor();
                }}
                className="min-h-[48px] flex-row items-center justify-center rounded-xl border border-[#F5F3EB] bg-[#F5F3EB] px-4 py-2.5 active:bg-[#EAE6DA]"
              >
                <Layers size={20} color="#810021" />
                <Text className="ml-2 text-base font-bold text-[#810021]">Switch to Floor POS</Text>
              </Pressable>
            )}

            {/* Log Out */}
            <Pressable
              onPress={() => {
                onClose();
                logout();
              }}
              className="min-h-[48px] flex-row items-center justify-center rounded-xl border border-[#F5F3EB]/30 bg-[#F5F3EB]/15 px-4 py-2.5 active:bg-[#F5F3EB]/25"
            >
              <LogOut size={20} color="#F5F3EB" />
              <Text className="ml-2 text-base font-bold text-[#F5F3EB]">Log Out</Text>
            </Pressable>
          </View>
        </View>

        {/* Backdrop Press Dismiss */}
        <Pressable
          className="flex-1"
          onPress={onClose}
          accessibilityLabel="Dismiss menu backdrop"
        />
      </View>
    </Modal>
  );
};
