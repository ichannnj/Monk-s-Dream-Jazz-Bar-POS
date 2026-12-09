import React, { useState, useMemo, useRef } from 'react';
import { View, Text, Pressable, Modal, ScrollView, Animated } from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import {
  LayoutGrid,
  Kanban,
  MessageSquare,
  Receipt,
  Coins,
  Bell,
  Settings,
  LogOut,
  Printer,
  LayoutDashboard,
  ConciergeBell,
  MoreHorizontal,
  X,
  ChevronRight,
} from 'lucide-react-native';
import { useAuthStore } from '@/features/auth';
import { useResponsive } from '../hooks/useResponsive';
import { useDeviceSafeArea } from '../hooks/useDeviceSafeArea';
import { useBackOverlay } from './useBackOverlay';
import { isTabletApkRuntime } from '../utils/platformCapabilities';

const MONKS_DREAM_LOGO = require('../../../../assets/images/logo-white-bg.jpeg');

import type { NavTabId } from './navigationHistory.store';
export type { NavTabId };

export interface SidebarProps {
  activeTab: NavTabId;
  onTabChange: (tab: NavTabId) => void;
  onLogout?: () => void;
  onSwitchToAdmin?: () => void;
  unreadChatCount?: number;
  alertCount?: number;
  fohBadgeCount?: number;
  fohHasDot?: boolean;
  mode?: 'pos' | 'kds';
  hiddenTabs?: NavTabId[];
}

interface NavItemConfig {
  id: NavTabId;
  label: string;
  Icon: React.ComponentType<{ size?: number; color?: string; strokeWidth?: number }>;
  badge?: number;
  hasDot?: boolean;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onTabChange,
  onLogout,
  onSwitchToAdmin,
  unreadChatCount = 0,
  alertCount = 0,
  fohBadgeCount = 0,
  fohHasDot = false,
  mode = 'pos',
  hiddenTabs = [],
}) => {
  const { isMobile } = useResponsive();
  const { currentUser } = useAuthStore();
  const [moreSheetOpen, setMoreSheetOpen] = useState(false);
  useBackOverlay(moreSheetOpen, () => setMoreSheetOpen(false), { label: 'SidebarMore' });

  const role = (currentUser?.role || '').toLowerCase();
  const isAdminOrManager = role === 'admin' || role === 'manager' || role === 'administrator';

  const logoScaleAnim = useRef(new Animated.Value(1)).current;

  const triggerLogoPressAnim = () => {
    Animated.sequence([
      Animated.timing(logoScaleAnim, {
        toValue: 0.85,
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
  };

  const handleBrandLogoPress = () => {
    triggerLogoPressAnim();
    if (isAdminOrManager && onSwitchToAdmin) {
      onSwitchToAdmin();
    } else {
      const defaultTab: NavTabId = mode === 'kds' ? 'board' : 'tables';
      onTabChange(defaultTab);
    }
  };

  const navItems: NavItemConfig[] = useMemo(() => {
    const posNavItems: NavItemConfig[] = [
      { id: 'tables', label: 'Tables', Icon: LayoutGrid },
      {
        id: 'foh',
        label: 'FOH',
        Icon: ConciergeBell,
        badge: fohBadgeCount,
        hasDot: fohHasDot,
      },
      ...(isAdminOrManager ? [{ id: 'board' as NavTabId, label: 'BOH', Icon: Kanban }] : []),
      { id: 'checks', label: 'Checks', Icon: Receipt },
      { id: 'chat', label: 'Chat', Icon: MessageSquare, badge: unreadChatCount },
      { id: 'drawer', label: 'Drawer', Icon: Coins },
      { id: 'printer', label: 'Printer', Icon: Printer },
      { id: 'alerts', label: 'Alerts', Icon: Bell, hasDot: alertCount > 0 },
    ];

    const kdsNavItems: NavItemConfig[] = [
      { id: 'board', label: 'Board', Icon: Kanban },
      { id: 'tables', label: 'Tables', Icon: LayoutGrid },
      { id: 'checks', label: 'Checks', Icon: Receipt },
      { id: 'chat', label: 'Chat', Icon: MessageSquare, badge: unreadChatCount },
      { id: 'drawer', label: 'Drawer', Icon: Coins },
      { id: 'alerts', label: 'Alerts', Icon: Bell, hasDot: alertCount > 0 },
    ];

    const raw = mode === 'kds' ? kdsNavItems : posNavItems;
    const hidePrinterOnTablet = isTabletApkRuntime();
    return raw.filter(
      (item) => !hiddenTabs.includes(item.id) && !(hidePrinterOnTablet && item.id === 'printer')
    );
  }, [mode, hiddenTabs, fohBadgeCount, fohHasDot, unreadChatCount, alertCount, isAdminOrManager]);

  const insets = useDeviceSafeArea();

  // Mobile (< 768px): Bottom Tab Bar (4 primary tabs + "More" sheet)
  if (isMobile) {
    const primaryTabs = navItems.slice(0, 4);
    const overflowTabs: NavItemConfig[] = [
      ...navItems.slice(4),
      { id: 'settings', label: 'Station Settings', Icon: Settings },
    ];

    const isOverflowActive = overflowTabs.some((t) => t.id === activeTab);
    const overflowHasAttention = overflowTabs.some(
      (t) => (typeof t.badge === 'number' && t.badge > 0) || t.hasDot
    );

    return (
      <>
        <View
          className="w-full bg-[#F5F3EB] border-t border-[#E2DED6] px-2 pt-1.5 flex-row items-center justify-around"
          style={{
            paddingBottom: Math.max(8, insets.bottom),
            paddingLeft: Math.max(8, insets.left),
            paddingRight: Math.max(8, insets.right),
          }}
        >
          {primaryTabs.map((item) => {
            const isActive = activeTab === item.id;
            const { Icon } = item;
            const badgeCount = typeof item.badge === 'number' && item.badge > 0 ? item.badge : 0;

            return (
              <Pressable
                key={item.id}
                onPress={() => onTabChange(item.id)}
                className={`flex-1 min-h-[52px] rounded-xl items-center justify-center py-1 px-1 active:opacity-80 ${
                  isActive ? 'bg-[#810021]/10' : ''
                }`}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={item.label}
              >
                <View className="relative items-center justify-center">
                  <Icon
                    size={22}
                    color={isActive ? '#810021' : '#706864'}
                    strokeWidth={isActive ? 2.3 : 1.9}
                  />
                  {badgeCount > 0 ? (
                    <View className="absolute -top-2 -right-3.5 min-w-[22px] h-6 rounded-full bg-[#810021] px-1.5 items-center justify-center border border-[#F5F3EB]">
                      <Text className="text-base font-bold text-[#F5F3EB] tabular-nums leading-none">
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </Text>
                    </View>
                  ) : item.hasDot ? (
                    <View className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#810021] border border-[#F5F3EB]" />
                  ) : null}
                </View>
                <Text
                  className={`text-base mt-0.5 ${
                    isActive ? 'font-bold text-[#810021]' : 'font-medium text-[#706864]'
                  }`}
                  numberOfLines={1}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}

          {/* 5th Tab: More */}
          <Pressable
            onPress={() => setMoreSheetOpen(true)}
            className={`flex-1 min-h-[52px] rounded-xl items-center justify-center py-1 px-1 active:opacity-80 ${
              isOverflowActive ? 'bg-[#810021]/10' : ''
            }`}
            accessibilityRole="button"
            accessibilityLabel="More workspace sections"
          >
            <View className="relative items-center justify-center">
              <MoreHorizontal
                size={22}
                color={isOverflowActive ? '#810021' : '#706864'}
                strokeWidth={2}
              />
              {overflowHasAttention ? (
                <View className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#810021] border border-[#F5F3EB]" />
              ) : null}
            </View>
            <Text
              className={`text-base mt-0.5 ${
                isOverflowActive ? 'font-bold text-[#810021]' : 'font-medium text-[#706864]'
              }`}
              numberOfLines={1}
            >
              More
            </Text>
          </Pressable>
        </View>

        {/* More Bottom Sheet Modal */}
        <Modal
          visible={moreSheetOpen}
          transparent
          animationType="slide"
          onRequestClose={() => setMoreSheetOpen(false)}
        >
          <View className="flex-1 justify-end bg-black/40">
            <Pressable
              className="flex-1"
              onPress={() => setMoreSheetOpen(false)}
              accessibilityRole="button"
              accessibilityLabel="Close menu"
            />
            <View
              className="bg-[#F5F3EB] rounded-t-3xl border-t border-[#E2DED6] px-4 pt-4 max-h-[82%]"
              style={{
                paddingBottom: Math.max(24, insets.bottom + 12),
                paddingLeft: Math.max(16, insets.left),
                paddingRight: Math.max(16, insets.right),
              }}
            >
              <View className="flex-row items-center justify-between pb-3 mb-2 border-b border-[#E2DED6]">
                <Pressable
                  onPress={() => {
                    setMoreSheetOpen(false);
                    handleBrandLogoPress();
                  }}
                  className="flex-row items-center gap-2.5 active:opacity-80"
                  accessibilityRole="button"
                  accessibilityLabel={
                    isAdminOrManager ? 'Back to Admin Dashboard' : 'Reset to default workspace'
                  }
                >
                  <View className="w-10 h-10 rounded-xl bg-[#EFECE6] border border-[#E2DED6] items-center justify-center p-1">
                    <ExpoImage
                      source={MONKS_DREAM_LOGO}
                      className="w-8 h-8 rounded-lg"
                      contentFit="contain"
                    />
                  </View>
                  <Text className="text-pos-lg font-extrabold text-[#1A1617]">Workspace</Text>
                </Pressable>

                <Pressable
                  onPress={() => setMoreSheetOpen(false)}
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-[#EFECE6] border border-[#E2DED6] items-center justify-center active:opacity-80"
                  accessibilityRole="button"
                  accessibilityLabel="Close workspace menu"
                >
                  <X size={20} color="#1A1617" />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View className="gap-2 py-1">
                  {overflowTabs.map((item) => {
                    const isActive = activeTab === item.id;
                    const { Icon } = item;
                    const badgeCount =
                      typeof item.badge === 'number' && item.badge > 0 ? item.badge : 0;

                    return (
                      <Pressable
                        key={item.id}
                        onPress={() => {
                          onTabChange(item.id);
                          setMoreSheetOpen(false);
                        }}
                        className={`min-h-[52px] rounded-xl px-4 py-3 flex-row items-center justify-between border active:opacity-85 ${
                          isActive
                            ? 'bg-[#810021]/10 border-[#810021]/25'
                            : 'bg-[#EFECE6] border-[#E2DED6]'
                        }`}
                        accessibilityRole="button"
                        accessibilityLabel={item.label}
                      >
                        <View className="flex-row items-center gap-3">
                          <Icon
                            size={20}
                            color={isActive ? '#810021' : '#1A1617'}
                            strokeWidth={2}
                          />
                          <Text
                            className={`text-base ${
                              isActive ? 'font-bold text-[#810021]' : 'font-semibold text-[#1A1617]'
                            }`}
                          >
                            {item.label}
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-2">
                          {badgeCount > 0 ? (
                            <View className="rounded-full bg-[#810021] px-2.5 py-0.5">
                              <Text className="text-base font-bold text-[#F5F3EB] tabular-nums">
                                {badgeCount}
                              </Text>
                            </View>
                          ) : item.hasDot ? (
                            <View className="w-2.5 h-2.5 rounded-full bg-[#810021]" />
                          ) : null}
                          <ChevronRight size={18} color="#706864" />
                        </View>
                      </Pressable>
                    );
                  })}

                  {(onSwitchToAdmin || onLogout) && (
                    <View className="border-t border-[#E2DED6] mt-2 pt-3 gap-2">
                      {onSwitchToAdmin ? (
                        <Pressable
                          onPress={() => {
                            setMoreSheetOpen(false);
                            onSwitchToAdmin();
                          }}
                          className="min-h-[52px] rounded-xl px-4 py-3 flex-row items-center justify-between bg-[#810021] active:opacity-90"
                          accessibilityRole="button"
                          accessibilityLabel="Back to Admin Dashboard"
                        >
                          <View className="flex-row items-center gap-3">
                            <LayoutDashboard size={20} color="#F5F3EB" strokeWidth={2} />
                            <Text className="text-base font-bold text-[#F5F3EB]">
                              Admin Back-Office
                            </Text>
                          </View>
                          <ChevronRight size={18} color="#F5F3EB" />
                        </Pressable>
                      ) : null}

                      {onLogout ? (
                        <Pressable
                          onPress={() => {
                            setMoreSheetOpen(false);
                            onLogout();
                          }}
                          className="min-h-[52px] rounded-xl px-4 py-3 flex-row items-center justify-between bg-[#EAE6DA] border border-[#E2DED6] active:opacity-85"
                          accessibilityRole="button"
                          accessibilityLabel="Switch Staff or Lock Terminal"
                        >
                          <View className="flex-row items-center gap-3">
                            <LogOut size={20} color="#810021" strokeWidth={2} />
                            <Text className="text-base font-semibold text-[#810021]">
                              Switch Staff / Lock
                            </Text>
                          </View>
                          <ChevronRight size={18} color="#810021" />
                        </Pressable>
                      ) : null}
                    </View>
                  )}
                </View>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </>
    );
  }

  // Tablet & Desktop (>= 768px): Deep Espresso-Burgundy Navigation Rail (80px, scrollable)
  return (
    <View className="w-[80px] bg-[#431721] border border-[#331018] rounded-2xl py-3 px-1.5 items-center justify-between h-full">
      {/* Top: Brand Emblem */}
      <View className="items-center mb-2 flex-shrink-0">
        <Animated.View style={{ transform: [{ scale: logoScaleAnim }] }}>
          <Pressable
            onPress={handleBrandLogoPress}
            className="w-12 h-12 rounded-xl bg-[#F5F3EB]/10 border border-[#F5F3EB]/15 items-center justify-center p-1 active:scale-[0.98] active:opacity-85"
            accessibilityRole="button"
            accessibilityLabel={
              isAdminOrManager ? 'Back to Admin Dashboard' : 'Reset to default workspace'
            }
          >
            <ExpoImage
              source={MONKS_DREAM_LOGO}
              className="w-9 h-9 rounded-lg"
              contentFit="contain"
              priority="high"
            />
          </Pressable>
        </Animated.View>
      </View>

      {/* Middle: Vertically Scrollable Navigation Rail Items (safe on < 600px landscape) */}
      <ScrollView
        className="flex-1 w-full my-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', gap: 6, paddingVertical: 4 }}
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const { Icon } = item;
          const badgeCount = typeof item.badge === 'number' && item.badge > 0 ? item.badge : 0;

          return (
            <Pressable
              key={item.id}
              onPress={() => onTabChange(item.id)}
              className={`w-full min-h-[54px] py-2 px-1 rounded-xl border items-center justify-center active:scale-[0.98] active:opacity-85 ${
                isActive
                  ? 'bg-[#F5F3EB]/15 border-[#F5F3EB]/15'
                  : 'bg-transparent border-transparent hover:bg-[#F5F3EB]/10'
              }`}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={item.label}
            >
              <View className="relative items-center justify-center">
                <Icon
                  size={22}
                  color={isActive ? '#F5F3EB' : '#D4C8C6'}
                  strokeWidth={isActive ? 2.3 : 1.9}
                />
                {badgeCount > 0 ? (
                  <View className="absolute -top-2 -right-3.5 min-w-[22px] h-6 rounded-full bg-[#810021] px-1.5 items-center justify-center border border-[#431721]">
                    <Text className="text-base font-bold text-[#F5F3EB] tabular-nums leading-none">
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </Text>
                  </View>
                ) : item.hasDot ? (
                  <View className="absolute -top-0.5 -right-1 w-2.5 h-2.5 rounded-full bg-[#810021] border border-[#431721]" />
                ) : null}
              </View>
              <Text
                className={`text-base mt-1 text-center ${
                  isActive ? 'font-bold text-[#F5F3EB]' : 'font-medium text-[#D4C8C6]'
                }`}
                numberOfLines={1}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Bottom: Admin Switch, Settings & Lock/Logout */}
      <View className="items-center gap-2 mt-2 pt-2 border-t border-[#F5F3EB]/15 w-full flex-shrink-0">
        {onSwitchToAdmin ? (
          <Pressable
            onPress={onSwitchToAdmin}
            className="min-h-[48px] min-w-[48px] w-12 h-12 rounded-xl bg-[#810021] items-center justify-center active:scale-[0.98] active:opacity-85"
            accessibilityRole="button"
            accessibilityLabel="Back to Admin Dashboard"
          >
            <LayoutDashboard size={20} color="#F5F3EB" />
          </Pressable>
        ) : null}

        <Pressable
          onPress={() => onTabChange('settings')}
          className={`min-h-[48px] min-w-[48px] w-12 h-12 rounded-xl items-center justify-center border active:scale-[0.98] active:opacity-85 ${
            activeTab === 'settings'
              ? 'bg-[#F5F3EB]/20 border-[#F5F3EB]/25'
              : 'bg-[#F5F3EB]/10 border-[#F5F3EB]/15'
          }`}
          accessibilityRole="button"
          accessibilityLabel="Station Settings"
        >
          <Settings size={20} color={activeTab === 'settings' ? '#F5F3EB' : '#D4C8C6'} />
        </Pressable>

        {onLogout ? (
          <Pressable
            onPress={onLogout}
            className="min-h-[48px] min-w-[48px] w-12 h-12 rounded-xl bg-transparent border border-transparent hover:bg-[#F5F3EB]/10 items-center justify-center active:scale-[0.98] active:opacity-85"
            accessibilityRole="button"
            accessibilityLabel="Switch Staff User"
          >
            <LogOut size={20} color="#D4C8C6" />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};
