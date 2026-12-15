import { useState, useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from './useAuthStore';
import { authApi } from '../data/auth.api';
import { toast } from '../../shared/toast/useToastStore';
import { playInactivityWarningChime } from '../../shared/infrastructure/audio';
import {
  checkInactivityStatus,
  ACTIVITY_SYNC_THROTTLE_MS,
  type InactivityStatus,
} from '../utils/inactivityPolicy';

export function useInactivityWatchdog(enabled: boolean = true) {
  const currentUser = useAuthStore((s) => s.currentUser);
  const logout = useAuthStore((s) => s.logout);

  const [status, setStatus] = useState<InactivityStatus>(() =>
    checkInactivityStatus(Date.now(), Date.now())
  );

  const lastActivityMsRef = useRef<number>(Date.now());
  const lastSyncMsRef = useRef<number>(Date.now());
  const isWarningChimedRef = useRef<boolean>(false);
  const isExecutingLogoutRef = useRef<boolean>(false);

  // Reset idle clock cleanly whenever a new staff session signs in
  useEffect(() => {
    const now = Date.now();
    lastActivityMsRef.current = now;
    lastSyncMsRef.current = now;
    isWarningChimedRef.current = false;
    setStatus(checkInactivityStatus(now, now));
  }, [currentUser?.id]);

  // Reset activity timestamp locally and sync to database if throttled window passed
  const recordActivity = useCallback(() => {
    const now = Date.now();
    lastActivityMsRef.current = now;
    isWarningChimedRef.current = false;

    // Throttled database touch
    if (currentUser?.id && now - lastSyncMsRef.current >= ACTIVITY_SYNC_THROTTLE_MS) {
      lastSyncMsRef.current = now;
      authApi.touchActivity(currentUser.id).catch(() => {});
    }
  }, [currentUser?.id]);

  // Explicit action when user clicks "Stay Signed In"
  const staySignedIn = useCallback(() => {
    recordActivity();
    if (currentUser?.id) {
      authApi.touchActivity(currentUser.id).catch(() => {});
    }
    setStatus(checkInactivityStatus(Date.now(), Date.now()));
  }, [recordActivity, currentUser?.id]);

  // Execute clean POS terminal auto-logout & fair attendance auto-clock-out
  const handleAutoLogout = useCallback(async () => {
    if (isExecutingLogoutRef.current) return;
    isExecutingLogoutRef.current = true;

    try {
      if (currentUser?.id) {
        const lastActivityIso = new Date(lastActivityMsRef.current).toISOString();
        await authApi.autoClockOutInactiveUser(currentUser.id, lastActivityIso).catch(() => {});
      }
      logout();
      toast.info('POS terminal signed out due to inactivity.', {
        title: 'Auto Sign Out',
      });
    } finally {
      isExecutingLogoutRef.current = false;
    }
  }, [currentUser?.id, logout]);

  // Manual sign out now from warning modal
  const signOutNow = useCallback(() => {
    handleAutoLogout();
  }, [handleAutoLogout]);

  // Register global DOM interaction listeners on web
  useEffect(() => {
    if (
      !enabled ||
      !currentUser ||
      typeof window === 'undefined' ||
      typeof window.addEventListener !== 'function'
    )
      return;

    const handleDomEvent = () => recordActivity();

    window.addEventListener('mousemove', handleDomEvent, { passive: true });
    window.addEventListener('mousedown', handleDomEvent, { passive: true });
    window.addEventListener('keydown', handleDomEvent, { passive: true });
    window.addEventListener('touchstart', handleDomEvent, { passive: true });
    window.addEventListener('pointerdown', handleDomEvent, { passive: true });
    window.addEventListener('scroll', handleDomEvent, { passive: true });

    return () => {
      window.removeEventListener('mousemove', handleDomEvent);
      window.removeEventListener('mousedown', handleDomEvent);
      window.removeEventListener('keydown', handleDomEvent);
      window.removeEventListener('touchstart', handleDomEvent);
      window.removeEventListener('pointerdown', handleDomEvent);
      window.removeEventListener('scroll', handleDomEvent);
    };
  }, [enabled, currentUser, recordActivity]);

  // Evaluate inactivity state every second and on visibility wake-up
  useEffect(() => {
    if (!enabled || !currentUser) {
      return;
    }

    const evaluateState = () => {
      const now = Date.now();
      const nextStatus = checkInactivityStatus(lastActivityMsRef.current, now);
      setStatus(nextStatus);

      if (nextStatus.isWarning && !isWarningChimedRef.current) {
        isWarningChimedRef.current = true;
        playInactivityWarningChime();
      }

      if (nextStatus.isExpired) {
        handleAutoLogout();
      }
    };

    const intervalId = setInterval(evaluateState, 1000);

    const handleVisibility = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        evaluateState();
      }
    };

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('visibilitychange', handleVisibility);
      window.addEventListener('focus', handleVisibility);
    }

    return () => {
      clearInterval(intervalId);
      if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
        window.removeEventListener('visibilitychange', handleVisibility);
        window.removeEventListener('focus', handleVisibility);
      }
    };
  }, [enabled, currentUser, handleAutoLogout]);

  return {
    isWarning: status.isWarning,
    remainingSeconds: status.remainingSeconds,
    isLateNight: status.isLateNight,
    staySignedIn,
    signOutNow,
    recordActivity,
  };
}
