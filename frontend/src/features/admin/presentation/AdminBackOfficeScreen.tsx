import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { SharedChatView } from '@/features/chat/presentation/SharedChatView';
import { useChatStore } from '@/features/chat';
import { useResponsive } from '@/features/shared/hooks/useResponsive';
import { realtimeGateway } from '@/features/shared/infrastructure/realtime';
import {
  useVenueStore,
  useWindowVisibilitySync,
  AnimatedFadeTransition,
  useNavigationHistoryStore,
} from '@/features/shared';
import { useAuthStore } from '@/features/auth';
import { isRouteAllowedForRole } from './components/adminNavigation.config';
import {
  isReadOnlyAuditRole,
  type AdminRoute,
  type DashboardTelemetry,
  type TimeframeFilter,
} from '../domain/admin.types';
import {
  adminApi,
  type InventoryItemAdmin,
  type ProductAdmin,
  type SalesAnalyticsOverview,
} from '../data/admin.api';
import { adminTelemetryService } from '../data/adminTelemetry';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminHeader } from './components/AdminHeader';
import { AdminBottomNav } from './components/AdminBottomNav';
import { AdminMobileDrawer } from './components/AdminMobileDrawer';
import { AdminDashboardView } from './views/AdminDashboardView';
import { AdminInventoryView } from './views/AdminInventoryView';
import { AdminRecipesView } from './views/AdminRecipesView';
import { AdminStaffView } from './views/AdminStaffView';
import { AdminAttendancePayrollView } from './views/AdminAttendancePayrollView';
import { AdminStationsView } from './views/AdminStationsView';
import { AdminTransactionsView } from './views/AdminTransactionsView';
import { AdminSettingsView } from './views/AdminSettingsView';
import { AdminTableLayoutView } from './views/AdminTableLayoutView';
import { AdminProfileView } from './views/AdminProfileView';
import { AdminEventsView } from '@/features/events';
import { ManagerModeSwitchModal } from '@/features/floor/presentation/ManagerModeSwitchModal';

export const AdminBackOfficeScreen: React.FC<{ onSwitchToFloor?: () => void }> = ({
  onSwitchToFloor,
}) => {
  const { isMobile, isTablet } = useResponsive();
  const currentUser = useAuthStore((s) => s.currentUser);
  const isReadOnlyAudit = isReadOnlyAuditRole(currentUser?.role);
  const currentRoute = useNavigationHistoryStore((s) => s.adminRoute);
  const navigateTo = useNavigationHistoryStore((s) => s.navigateTo);

  const handleRouteChange = useCallback(
    (route: AdminRoute) => {
      if (!isRouteAllowedForRole(route, currentUser?.role)) {
        return;
      }
      navigateTo({ scope: 'admin', route });
    },
    [currentUser?.role, navigateTo]
  );

  useEffect(() => {
    if (isReadOnlyAudit && !isRouteAllowedForRole(currentRoute, currentUser?.role)) {
      navigateTo({ scope: 'admin', route: 'dashboard' });
    }
  }, [isReadOnlyAudit, currentUser?.role, currentRoute, navigateTo]);
  const { operatingMode, setOperatingMode } = useVenueStore();
  const unreadChatCount = useChatStore((state) =>
    state.conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0)
  );
  const [timeframe, setTimeframe] = useState<TimeframeFilter>('today');
  const [isLoading, setIsLoading] = useState(true);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isModeSwitchModalOpen, setIsModeSwitchModalOpen] = useState(false);

  // Telemetry & back-office data state
  const [telemetry, setTelemetry] = useState<DashboardTelemetry | null>(null);
  const [inventory, setInventory] = useState<InventoryItemAdmin[]>([]);
  const [products, setProducts] = useState<ProductAdmin[]>([]);
  const [analytics, setAnalytics] = useState<SalesAnalyticsOverview | null>(null);

  const [isShowingFullDay, setIsShowingFullDay] = useState(false);
  const isShowingFullDayRef = useRef(false);
  useEffect(() => {
    isShowingFullDayRef.current = isShowingFullDay;
  }, [isShowingFullDay]);

  const timeframeRef = useRef<TimeframeFilter>(timeframe);
  useEffect(() => {
    timeframeRef.current = timeframe;
  }, [timeframe]);

  const currentRouteRef = useRef<AdminRoute>(currentRoute);
  useEffect(() => {
    currentRouteRef.current = currentRoute;
  }, [currentRoute]);

  const loadData = useCallback(
    async (tf?: TimeframeFilter, silent: boolean = false, ignoreReset?: boolean) => {
      if (!silent) setIsLoading(true);
      const activeTimeframe = tf ?? timeframeRef.current;
      const shouldIgnoreReset = ignoreReset ?? isShowingFullDayRef.current;
      const route = currentRouteRef.current;
      const needsTelemetry = route === 'dashboard' || route === 'stations';
      const needsInventory = !isReadOnlyAudit && route === 'inventory';
      const needsProducts = !isReadOnlyAudit && route === 'menu';

      try {
        const [invRes, prodRes, telemRes] = await Promise.allSettled([
          needsInventory ? adminApi.getInventoryItems() : Promise.resolve(null),
          needsProducts ? adminApi.getProductsWithBOM() : Promise.resolve(null),
          needsTelemetry
            ? adminTelemetryService.fetchDashboardTelemetry(activeTimeframe, {
                ignoreResetBaseline: shouldIgnoreReset,
              })
            : Promise.resolve(null),
        ]);

        if (invRes.status === 'fulfilled' && invRes.value !== null) {
          setInventory(invRes.value);
        } else if (invRes.status === 'rejected') {
          console.warn('[AdminBackOfficeScreen] Failed to load inventory:', invRes.reason);
        }
        if (prodRes.status === 'fulfilled' && prodRes.value !== null) {
          setProducts(prodRes.value);
        } else if (prodRes.status === 'rejected') {
          console.warn('[AdminBackOfficeScreen] Failed to load products:', prodRes.reason);
        }
        if (telemRes.status === 'fulfilled' && telemRes.value !== null) {
          setTelemetry(telemRes.value);
        } else if (telemRes.status === 'rejected') {
          console.warn('[AdminBackOfficeScreen] Failed to load telemetry:', telemRes.reason);
        }
      } catch (err) {
        console.error('[AdminBackOfficeScreen] Unexpected error in loadData:', err);
        if (!silent) {
          toast.error('Failed to refresh administrative data', { title: 'Admin Notice' });
        }
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [isReadOnlyAudit]
  );

  useEffect(() => {
    loadData(timeframeRef.current, true);
  }, [currentRoute, loadData]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Instant re-fetch on window focus / tab wake
  useWindowVisibilitySync(() => {
    loadData(timeframeRef.current, true);
  });

  // 60-Second Silent Background Self-Healing Heartbeat (skips when tab is hidden)
  useEffect(() => {
    const heartbeat = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return;
      }
      loadData(timeframeRef.current, true);
    }, 60000);
    return () => clearInterval(heartbeat);
  }, [loadData]);

  // Realtime Centralized Event-Driven Sync (tables, tabs, orders, payments, drawer, inventory)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const triggerQuietRefresh = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      loadData(timeframeRef.current, true);
    }, 1000);
  }, [loadData]);

  useEffect(() => {
    const unsub = realtimeGateway.subscribeGlobalPOSRealtime({
      onTableChange: () => triggerQuietRefresh(),
      onTabChange: () => triggerQuietRefresh(),
      onOrderChange: () => triggerQuietRefresh(),
      onOrderItemChange: () => triggerQuietRefresh(),
      onProductChange: () => triggerQuietRefresh(),
      onCategoryChange: () => triggerQuietRefresh(),
      onPaymentChange: () => triggerQuietRefresh(),
      onInventoryChange: () => triggerQuietRefresh(),
      onStockMovementChange: () => triggerQuietRefresh(),
      onWasteLogChange: () => triggerQuietRefresh(),
      onCashDrawerChange: () => triggerQuietRefresh(),
      onAttendanceChange: () => triggerQuietRefresh(),
      onPosSyncNeeded: () => triggerQuietRefresh(),
    });

    return () => {
      unsub();
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [triggerQuietRefresh]);

  const handleToggleMode = () => {
    setIsDrawerOpen(false);
    setIsModeSwitchModalOpen(true);
  };

  const handleConfirmSwitchMode = async (nextMode: 'CAFE' | 'EVENT', overrideToken?: string) => {
    await setOperatingMode(nextMode, overrideToken, currentUser?.id);
    toast.success(
      nextMode === 'EVENT'
        ? 'Event mode enabled. Orders tagged for Live Jazz Set (auto-reverts to Cafe Mode at 6:00 AM).'
        : 'Cafe mode enabled.',
      { title: 'Operating Mode' }
    );
  };

  const renderActiveView = () => {
    if (isLoading && !telemetry && currentRoute === 'dashboard') {
      return (
        <View className="flex-1 items-center justify-center bg-[#EAE6DA]">
          <ActivityIndicator size="large" color="#810021" />
          <Text className="mt-4 text-base font-medium text-stone-600">
            Loading Monk's Dream Admin Suite...
          </Text>
        </View>
      );
    }

    if (!isRouteAllowedForRole(currentRoute, currentUser?.role)) {
      return (
        <AdminDashboardView
          telemetry={telemetry}
          onRefresh={() => loadData(timeframe)}
          onNavigateRoute={handleRouteChange}
          isLoading={isLoading}
          isReadOnly={isReadOnlyAudit}
          userRole={currentUser?.role}
          timeframe={timeframe}
          onChangeTimeframe={(tf) => {
            setTimeframe(tf);
            loadData(tf);
          }}
        />
      );
    }

    switch (currentRoute) {
      case 'dashboard':
        return (
          <AdminDashboardView
            telemetry={telemetry}
            onRefresh={() => loadData(timeframe)}
            onNavigateRoute={handleRouteChange}
            isLoading={isLoading}
            isReadOnly={isReadOnlyAudit}
            userRole={currentUser?.role}
            timeframe={timeframe}
            onChangeTimeframe={(tf) => {
              setTimeframe(tf);
              loadData(tf);
            }}
          />
        );
      case 'inventory':
        return <AdminInventoryView inventory={inventory} onRefresh={loadData} />;
      case 'events':
        return <AdminEventsView />;
      case 'menu':
        return <AdminRecipesView products={products} onRefresh={loadData} />;
      case 'staff':
        return (
          <AdminStaffView
            onRefresh={loadData}
            onNavigateToAttendance={() => handleRouteChange('attendance')}
          />
        );
      case 'attendance':
        return (
          <AdminAttendancePayrollView
            onRefresh={loadData}
            onNavigateToRoster={isReadOnlyAudit ? undefined : () => handleRouteChange('staff')}
            isReadOnly={isReadOnlyAudit}
          />
        );
      case 'stations':
        return (
          <AdminStationsView
            telemetry={telemetry}
            onRefresh={() => loadData(timeframe)}
            timeframe={timeframe}
            onChangeTimeframe={(tf) => {
              setTimeframe(tf);
              loadData(tf);
            }}
            isShowingFullDay={isShowingFullDay}
            onToggleIgnoreReset={() => {
              const next = !isShowingFullDay;
              setIsShowingFullDay(next);
              loadData(timeframe, false, next);
            }}
          />
        );
      case 'sales':
        return (
          <AdminTransactionsView
            analytics={analytics}
            onRefresh={loadData}
            isReadOnly={isReadOnlyAudit}
          />
        );
      case 'tables':
        return <AdminTableLayoutView />;
      case 'settings':
        return <AdminSettingsView onRefresh={loadData} />;
      case 'profile':
        return <AdminProfileView />;
      case 'chats':
        return (
          <View className="flex-1">
            <SharedChatView senderRole="Manager" title="Central Team & Station Chat" />
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View className="flex-1 flex-row w-full overflow-hidden bg-[#EAE6DA]">
      {/* Pinned Quiet Alabaster Sidebar (Visible on Desktop >= 1024px) */}
      <AdminSidebar
        currentRoute={currentRoute}
        onRouteChange={handleRouteChange}
        unreadChatCount={unreadChatCount}
        onSwitchToFloor={isReadOnlyAudit ? undefined : onSwitchToFloor}
      />

      {/* Main Content Workspace */}
      <View className="flex-1 min-w-0 flex-col bg-[#EAE6DA] overflow-hidden">
        {/* Top Header Bar */}
        <AdminHeader
          currentRoute={currentRoute}
          operatingMode={operatingMode}
          onToggleOperatingMode={isReadOnlyAudit ? undefined : handleToggleMode}
          onSwitchToFloor={isReadOnlyAudit ? undefined : onSwitchToFloor}
          onOpenDrawer={() => setIsDrawerOpen(true)}
          onNavigateProfile={isReadOnlyAudit ? undefined : () => handleRouteChange('profile')}
        />

        {/* Dynamic Route Body */}
        <View className="flex-1 min-w-0">
          <AnimatedFadeTransition transitionKey={currentRoute}>
            {renderActiveView()}
          </AnimatedFadeTransition>
        </View>

        {/* Mobile & Read-Only Tablet Bottom Navigation Bar */}
        {(isMobile || (isTablet && isReadOnlyAudit)) && (
          <AdminBottomNav
            currentRoute={currentRoute}
            onRouteChange={handleRouteChange}
            onOpenDrawer={() => setIsDrawerOpen(true)}
            unreadChatCount={unreadChatCount}
          />
        )}
      </View>

      {/* Slide-over Full Navigation Drawer for Mobile/Tablet (< 1024px) */}
      <AdminMobileDrawer
        visible={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        currentRoute={currentRoute}
        onRouteChange={handleRouteChange}
        unreadChatCount={unreadChatCount}
        operatingMode={operatingMode}
        onToggleOperatingMode={isReadOnlyAudit ? undefined : handleToggleMode}
        onSwitchToFloor={isReadOnlyAudit ? undefined : onSwitchToFloor}
      />

      {/* Operating Mode Switch Confirmation Modal */}
      <ManagerModeSwitchModal
        visible={isModeSwitchModalOpen}
        currentMode={operatingMode}
        isAdminUser={true}
        onClose={() => setIsModeSwitchModalOpen(false)}
        onConfirmSwitch={handleConfirmSwitchMode}
      />
    </View>
  );
};
