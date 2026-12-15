import './src/global.css';
import React, { useEffect, Suspense } from 'react';
import { Platform, StatusBar, Text, TextInput, View } from 'react-native';

const DEFAULT_ROBOTO_FONT = 'Roboto, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
if (!(Text as any).defaultProps) (Text as any).defaultProps = {};
(Text as any).defaultProps.style = [
  { fontFamily: DEFAULT_ROBOTO_FONT },
  (Text as any).defaultProps.style,
];
if (!(TextInput as any).defaultProps) (TextInput as any).defaultProps = {};
(TextInput as any).defaultProps.style = [
  { fontFamily: DEFAULT_ROBOTO_FONT },
  (TextInput as any).defaultProps.style,
];
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { rem } from 'nativewind';
import { WaiterCashierScreen } from './src/features/floor';
import { BaristaKdsScreen, KitchenKdsScreen } from './src/features/kds';
import {
  ToastContainer,
  ErrorBoundary,
  ScreenLoadingFallback,
  getRealtimeSubscriptionPlan,
  useVenueStore,
  AnimatedFadeTransition,
  useDeviceSafeArea,
  isTabletApkRuntime,
  useNavigationHistoryStore,
  useSystemBackBridge,
} from './src/features/shared';
import {
  LoginScreen,
  useAuthStore,
  useInactivityWatchdog,
  InactivityWarningModal,
} from './src/features/auth';
import { useEventStore } from './src/features/events/application/useEventStore';
import { useDeviceHardwareStation } from './src/features/printer/application/useDeviceHardwareStation';
import { useOrderStore } from './src/features/orders';
import { useChatStore } from './src/features/chat';

// Lazy-loaded heavy screens to slash initial bundle footprint on floor tablets & mobile devices
const AdminBackOfficeScreen = React.lazy(() =>
  import('./src/features/admin/presentation/AdminBackOfficeScreen').then((m) => ({
    default: m.AdminBackOfficeScreen,
  }))
);

const PublicEventCalendarScreen = React.lazy(() =>
  import('./src/features/events/presentation/screens/PublicEventCalendarScreen').then((m) => ({
    default: m.PublicEventCalendarScreen,
  }))
);

const HardwarePrintStationScreen = React.lazy(() =>
  import('./src/features/printer/presentation/HardwarePrintStationScreen').then((m) => ({
    default: m.HardwarePrintStationScreen,
  }))
);

const TimeclockKioskScreen = React.lazy(() =>
  import('./src/features/auth/presentation/screens/TimeclockKioskScreen').then((m) => ({
    default: m.TimeclockKioskScreen,
  }))
);

const GroceryRunScreen = React.lazy(() =>
  import('./src/features/inventory/presentation/GroceryRunScreen').then((m) => ({
    default: m.GroceryRunScreen,
  }))
);

// Ensure 1rem = 16px root scale for tablet typography
try {
  rem.set(16);
} catch {
  // Handled in environments where rem observable is pre-configured
}

export default function App() {
  const currentUser = useAuthStore((s) => s.currentUser);
  const initRealtimeSync = useOrderStore((s) => s.initRealtimeSync);
  const adminView = useNavigationHistoryStore((s) => s.adminView);
  const navigateTo = useNavigationHistoryStore((s) => s.navigateTo);
  const syncAuthAndMode = useNavigationHistoryStore((s) => s.syncAuthAndMode);

  useSystemBackBridge();

  useEffect(() => {
    void useAuthStore.getState().restoreSession();
  }, []);

  // Scoped Realtime Subscriptions: Strictly isolate order CDC and private chat to authenticated staff.
  // Public modes (?mode=events) subscribe exclusively to public venue events.
  useEffect(() => {
    const searchString = typeof window !== 'undefined' ? window.location?.search || '' : '';
    const plan = getRealtimeSubscriptionPlan({ currentUser, searchString });

    let unsubOrders = () => {};
    let unsubChat = () => {};
    let unsubVenue = () => {};
    let unsubEvents = () => {};

    if (plan.subscribeOrders) {
      unsubOrders = initRealtimeSync();
    }

    if (plan.subscribeChat) {
      unsubChat = useChatStore.getState().setupRealtimeSubscription();
    }

    if (plan.subscribeVenueSettings) {
      unsubVenue = useVenueStore.getState().initRealtimeSubscription();
    }

    if (plan.subscribeEvents) {
      unsubEvents = useEventStore.getState().initRealtimeSubscription();
    }

    if (plan.loadInitialChat && currentUser?.id) {
      useChatStore.getState().loadInitialData(currentUser.id);
    }

    if (plan.trackPresence && currentUser?.id) {
      useChatStore.getState().trackCurrentPresence();
    }

    if (plan.loadEvents) {
      useEventStore.getState().loadEvents();
    }

    return () => {
      unsubOrders();
      unsubChat();
      unsubVenue();
      unsubEvents();
    };
  }, [initRealtimeSync, currentUser]);

  // ALWAYS reset navigation stack whenever currentUser logs in, logs out, or changes
  useEffect(() => {
    const searchString = typeof window !== 'undefined' ? window.location?.search || '' : '';
    syncAuthAndMode({
      userId: currentUser?.id ?? null,
      role: currentUser?.role ?? null,
      searchString,
    });
  }, [currentUser, syncAuthAndMode]);

  // Keep device-level hardware station active across all screens & logins if this PC is designated
  // (?mode=printer initializes its own station only after StationPairingGate authenticates)
  const isPrinterMode =
    typeof window !== 'undefined' && Boolean(window.location?.search?.includes('mode=printer'));
  const initDeviceStation = useDeviceHardwareStation((s) => s.initDeviceStation);
  const detectAndActivateStation = useDeviceHardwareStation((s) => s.detectAndActivateStation);
  const isHardwareStation = useDeviceHardwareStation((s) => s.isHardwareStation);
  useEffect(() => {
    if (isPrinterMode) return;
    const unsubStation = initDeviceStation();
    return () => {
      unsubStation();
    };
  }, [initDeviceStation, isHardwareStation, isPrinterMode]);

  // Auto-detect plugged-in USB printer / Windows Print Service on login, focus, and hotplug
  useEffect(() => {
    if (
      Platform.OS !== 'web' ||
      !currentUser ||
      isHardwareStation ||
      isPrinterMode ||
      isTabletApkRuntime()
    )
      return;
    detectAndActivateStation();

    const handleFocus = () => {
      detectAndActivateStation();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', handleFocus);
    }
    const nav = typeof navigator !== 'undefined' ? (navigator as any) : null;
    nav?.usb?.addEventListener?.('connect', handleFocus);
    nav?.serial?.addEventListener?.('connect', handleFocus);

    const pollTimer = setInterval(() => {
      detectAndActivateStation();
    }, 4000);

    return () => {
      clearInterval(pollTimer);
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', handleFocus);
      }
      nav?.usb?.removeEventListener?.('connect', handleFocus);
      nav?.serial?.removeEventListener?.('connect', handleFocus);
    };
  }, [currentUser, isHardwareStation, detectAndActivateStation]);

  // Touch Screen & Mobile Anti-Zoom Enforcer + Viewport Scroll Normalizer
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof document === 'undefined')
      return;

    // 1. Enforce strict touch viewport meta tag
    let meta = document.querySelector('meta[name="viewport"]');
    const targetContent =
      'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content';
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'viewport');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', targetContent);

    // 2. Global blur listener to normalize any mobile browser scroll-shift
    const handleGlobalBlur = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        // Immediate scroll normalization
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      }
    };

    window.addEventListener('focusout', handleGlobalBlur);
    return () => {
      window.removeEventListener('focusout', handleGlobalBlur);
    };
  }, []);

  // Check if running in dedicated headless station modes (hardware printer, public calendar, timeclock kiosk, grocery run)
  const isHeadlessMode =
    typeof window !== 'undefined' &&
    (window.location?.search?.includes('mode=printer') ||
      window.location?.search?.includes('mode=events') ||
      window.location?.search?.includes('mode=timeclock') ||
      window.location?.search?.includes('mode=grocery'));

  // Session inactivity watchdog: 6h daytime / 3h late-night (12am-6am Manila) + fair attendance auto-clock-out
  const { isWarning, remainingSeconds, isLateNight, staySignedIn, signOutNow } =
    useInactivityWatchdog(Boolean(currentUser && !isHeadlessMode));

  const renderScreen = () => {
    // Check if running in dedicated Hardware Print & Cash Drawer Station tab (?mode=printer)
    if (typeof window !== 'undefined' && window.location?.search?.includes('mode=printer')) {
      return <HardwarePrintStationScreen />;
    }

    // Check if running in dedicated Public Event Calendar tab (?mode=events)
    if (typeof window !== 'undefined' && window.location?.search?.includes('mode=events')) {
      return <PublicEventCalendarScreen />;
    }

    // Check if running in dedicated Timeclock Kiosk tab (?mode=timeclock)
    if (typeof window !== 'undefined' && window.location?.search?.includes('mode=timeclock')) {
      return <TimeclockKioskScreen isStandaloneTab />;
    }

    // Check if running in dedicated Mobile Grocery Run tab (?mode=grocery)
    if (typeof window !== 'undefined' && window.location?.search?.includes('mode=grocery')) {
      return <GroceryRunScreen />;
    }

    if (!currentUser) {
      return <LoginScreen />;
    }

    const role = (currentUser.role || '').toLowerCase();

    // Admin & Manager roles: always land on Admin Console Dashboard upon login
    if (role === 'admin' || role === 'manager' || role === 'administrator') {
      return (
        <AnimatedFadeTransition transitionKey={adminView}>
          {adminView === 'admin' ? (
            <AdminBackOfficeScreen
              onSwitchToFloor={() =>
                navigateTo({
                  scope: 'floor',
                  tab: useNavigationHistoryStore.getState().floorTab,
                })
              }
            />
          ) : (
            <WaiterCashierScreen
              onSwitchToAdmin={() =>
                navigateTo({
                  scope: 'admin',
                  route: useNavigationHistoryStore.getState().adminRoute,
                })
              }
            />
          )}
        </AnimatedFadeTransition>
      );
    }

    // Accountant & Owner roles: strictly isolated to Back-Office Sales & Attendance (no Floor POS switch)
    if (role === 'accountant' || role === 'owner') {
      return <AdminBackOfficeScreen />;
    }

    switch (role) {
      case 'station_bar':
      case 'barista':
      case 'bartender':
        return <BaristaKdsScreen />;
      case 'station_cafe':
        return <BaristaKdsScreen />;
      case 'station_food':
      case 'kitchen':
        return <KitchenKdsScreen />;
      case 'foh_runner':
      case 'cashier':
      case 'waiter':
      default:
        return <WaiterCashierScreen />;
    }
  };

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <AppRootShell
          isWarning={isWarning}
          remainingSeconds={remainingSeconds}
          isLateNight={isLateNight}
          staySignedIn={staySignedIn}
          signOutNow={signOutNow}
          renderScreen={renderScreen}
        />
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

interface AppRootShellProps {
  isWarning: boolean;
  remainingSeconds: number;
  isLateNight: boolean;
  staySignedIn: () => void;
  signOutNow: () => void;
  renderScreen: () => React.ReactNode;
}

const AppRootShell: React.FC<AppRootShellProps> = ({
  isWarning,
  remainingSeconds,
  isLateNight,
  staySignedIn,
  signOutNow,
  renderScreen,
}) => {
  const insets = useDeviceSafeArea();

  return (
    <View
      className="flex-1 bg-ledger-canvas"
      style={{
        paddingTop: insets.top,
        paddingRight: insets.right,
        paddingBottom: insets.bottom,
        paddingLeft: insets.left,
      }}
    >
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View className="flex-1 bg-ledger-canvas">
        <Suspense fallback={<ScreenLoadingFallback />}>{renderScreen()}</Suspense>
        <ToastContainer />
        <InactivityWarningModal
          visible={isWarning}
          remainingSeconds={remainingSeconds}
          isLateNight={isLateNight}
          onStaySignedIn={staySignedIn}
          onSignOutNow={signOutNow}
        />
      </View>
    </View>
  );
};
