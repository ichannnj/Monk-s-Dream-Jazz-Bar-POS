import { useState, useEffect } from 'react';
import { supabase } from '../infrastructure/supabase';

type TickListener = (nowMs: number) => void;

const listeners = new Set<TickListener>();
let globalTickTimerId: ReturnType<typeof setTimeout> | null = null;
let serverClockOffsetMs = 0;
let lastClockSyncMs = 0;
let clockSyncInFlight = false;
let hasMonotonicAnchor = false;
let anchorServerMs = 0;
let anchorPerfMs = 0;
let lastEmittedSecond = -1;

function getPerfNowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

export function getServerNowMs(): number {
  if (hasMonotonicAnchor) {
    return Math.round(anchorServerMs + (getPerfNowMs() - anchorPerfMs));
  }
  return Date.now() + serverClockOffsetMs;
}

export function getServerClockOffsetMs(): number {
  return serverClockOffsetMs;
}

export function setServerClockOffsetMs(offsetMs: number): void {
  if (!Number.isFinite(offsetMs)) return;
  hasMonotonicAnchor = false;
  serverClockOffsetMs = offsetMs;
  latestNowMs = getServerNowMs();
}

function applyMonotonicAnchor(
  targetServerMs: number,
  reqEndMs: number,
  isHighPrecision: boolean
): void {
  const perfNow = getPerfNowMs();
  if (!hasMonotonicAnchor) {
    anchorServerMs = targetServerMs;
    anchorPerfMs = perfNow;
    hasMonotonicAnchor = true;
    serverClockOffsetMs = targetServerMs - reqEndMs;
  } else {
    const currentEstimated = anchorServerMs + (perfNow - anchorPerfMs);
    const delta = targetServerMs - currentEstimated;
    // Smooth small drift (< 1000ms) so live timers never jump backward; snap only on large drift
    if (Math.abs(delta) > 1000 || !isHighPrecision) {
      anchorServerMs = targetServerMs;
      anchorPerfMs = perfNow;
    } else {
      anchorServerMs = currentEstimated + delta * 0.25;
      anchorPerfMs = perfNow;
    }
    serverClockOffsetMs = Math.round(anchorServerMs - reqEndMs);
  }
  latestNowMs = getServerNowMs();
}

/**
 * Calibrates local browser clock drift directly from an authoritative PostgreSQL
 * server timestamp (e.g., created_at / state_changed_at returned on write).
 */
export function calibrateClockFromServerIso(
  serverIso?: string | null,
  reqStartMs?: number,
  reqEndMs?: number
): void {
  if (!serverIso) return;
  const serverMs = new Date(serverIso).getTime();
  if (!Number.isFinite(serverMs) || serverMs <= 0) return;
  const end = reqEndMs ?? Date.now();
  const start = reqStartMs ?? end;
  const rtt = Math.max(0, end - start);
  // Ignore high-latency responses once already calibrated so slow network never skews timers
  if (hasMonotonicAnchor && rtt > 2500) return;

  const halfRtt = rtt / 2;
  const targetServerMsAtEnd = serverMs + halfRtt;
  lastClockSyncMs = end;
  applyMonotonicAnchor(targetServerMsAtEnd, end, true);
}

/**
 * Syncs local browser clock drift against authoritative PostgreSQL now() via get_server_time().
 * Runs on boot, WebSocket reconnect, tab wake-up, and every 15 minutes.
 */
export async function syncServerClockOffset(force = false): Promise<void> {
  if (clockSyncInFlight) return;
  if (!force && lastClockSyncMs > 0 && Date.now() - lastClockSyncMs < 15 * 60 * 1000) return;

  clockSyncInFlight = true;
  try {
    const reqStart = getPerfNowMs();
    const { data, error } = await (supabase.rpc as any)('get_server_time');
    const reqEnd = getPerfNowMs();
    if (error || typeof data !== 'string') return;
    const serverMs = new Date(data).getTime();
    if (!Number.isFinite(serverMs) || serverMs <= 0) return;
    const rtt = Math.max(0, reqEnd - reqStart);
    if (hasMonotonicAnchor && rtt > 2500) return;
    const nowWall = Date.now();
    lastClockSyncMs = nowWall;
    applyMonotonicAnchor(serverMs + rtt / 2, nowWall, true);
  } catch {
    // Ignore network errors during background clock sync
  } finally {
    clockSyncInFlight = false;
  }
}

let latestNowMs = getServerNowMs();

function scheduleNextSecondTick() {
  if (listeners.size === 0) {
    globalTickTimerId = null;
    return;
  }
  const nowMs = getServerNowMs();
  const msUntilNextSecond = 1000 - (nowMs % 1000) + 15;
  globalTickTimerId = setTimeout(() => {
    const tickMs = getServerNowMs();
    const currentSecond = Math.floor(tickMs / 1000);
    if (currentSecond !== lastEmittedSecond) {
      lastEmittedSecond = currentSecond;
      latestNowMs = tickMs;
      listeners.forEach((listener) => listener(latestNowMs));
    }
    scheduleNextSecondTick();
  }, msUntilNextSecond);
}

function startGlobalTicker() {
  if (lastClockSyncMs === 0 || Date.now() - lastClockSyncMs > 15 * 60 * 1000) {
    void syncServerClockOffset();
  }
  if (globalTickTimerId !== null) return;
  lastEmittedSecond = Math.floor(getServerNowMs() / 1000);
  scheduleNextSecondTick();
}

function stopGlobalTickerIfIdle() {
  if (listeners.size === 0 && globalTickTimerId !== null) {
    clearTimeout(globalTickTimerId);
    globalTickTimerId = null;
  }
}

/**
 * Subscribes a component to the shared 1-second POS real-time clock.
 * All mounted cards/tickets share a single JS interval for zero-overhead synchronization.
 */
export function useLiveNow(enabled = true): number {
  const [nowMs, setNowMs] = useState<number>(() => getServerNowMs());

  useEffect(() => {
    if (!enabled) return;

    const listener: TickListener = (tickMs) => {
      setNowMs(tickMs);
    };

    listeners.add(listener);
    startGlobalTicker();

    return () => {
      listeners.delete(listener);
      stopGlobalTickerIfIdle();
    };
  }, [enabled]);

  return nowMs;
}

/**
 * Parses a legacy fallback string such as "5m", "04:12", or "1:02:10" into seconds.
 */
export function parseFallbackDurationSeconds(fallbackText?: string | null): number {
  if (!fallbackText) return 0;
  const trimmed = fallbackText.trim();
  if (!trimmed || trimmed === '0m' || trimmed === '00:00' || trimmed === 'Idle') return 0;

  if (trimmed.includes(':')) {
    const parts = trimmed.split(':').map((p) => parseInt(p, 10) || 0);
    if (parts.length === 3) {
      return parts[0] * 3600 + parts[1] * 60 + parts[2];
    }
    if (parts.length === 2) {
      return parts[0] * 60 + parts[1];
    }
  }

  const numMinutes = parseInt(trimmed.replace(/[^0-9]/g, ''), 10);
  return Number.isFinite(numMinutes) && numMinutes > 0 ? numMinutes * 60 : 60;
}

/**
 * Computes authoritative elapsed seconds from an ISO timestamp (PostgreSQL created_at).
 */
export function getElapsedSeconds(
  isoTimestamp?: string | null,
  fallbackText?: string | null,
  nowMs: number = getServerNowMs()
): number {
  if (isoTimestamp) {
    const parsedMs = new Date(isoTimestamp).getTime();
    if (Number.isFinite(parsedMs) && parsedMs > 0) {
      return Math.max(0, Math.floor((nowMs - parsedMs) / 1000));
    }
  }
  return parseFallbackDurationSeconds(fallbackText);
}

/**
 * Formats elapsed seconds into tabular live stopwatch format:
 * - Under 60 minutes: "MM:SS" (e.g. "04:18")
 * - 60+ minutes: "H:MM:SS" (e.g. "1:04:18")
 */
export function formatElapsedTimer(totalSeconds: number): string {
  const safeSec = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safeSec / 3600);
  const minutes = Math.floor((safeSec % 3600) / 60);
  const seconds = safeSec % 60;

  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');

  if (hours > 0) {
    return `${hours}:${mm}:${ss}`;
  }
  return `${mm}:${ss}`;
}

/**
 * Returns elapsed minutes (minimum 1 when active) for FIFO ticket sorting.
 */
export function getElapsedMinutes(
  isoTimestamp?: string | null,
  fallbackText?: string | null,
  nowMs: number = getServerNowMs()
): number {
  const sec = getElapsedSeconds(isoTimestamp, fallbackText, nowMs);
  return Math.max(1, Math.ceil(sec / 60));
}

export type TimerUrgency = 'normal' | 'warning' | 'late';

/**
 * Evaluates SLA urgency against station target times:
 * - runner: 03:00 (180s)
 * - cafe: 06:00 (360s)
 * - bar: 10:00 (600s)
 * - kitchen: 15:00 (900s)
 * - floor: 15:00 (900s)
 */
export function getTimerUrgency(
  totalSeconds: number,
  stationTarget: 'bar' | 'cafe' | 'kitchen' | 'runner' | 'floor' = 'bar'
): TimerUrgency {
  const thresholds: Record<
    'bar' | 'cafe' | 'kitchen' | 'runner' | 'floor',
    { warn: number; urgent: number }
  > = {
    runner: { warn: 120, urgent: 180 },
    cafe: { warn: 240, urgent: 360 },
    bar: { warn: 420, urgent: 600 },
    kitchen: { warn: 600, urgent: 900 },
    floor: { warn: 600, urgent: 900 },
  };

  const t = thresholds[stationTarget] || thresholds.bar;
  if (totalSeconds >= t.urgent) return 'late';
  if (totalSeconds >= t.warn) return 'warning';
  return 'normal';
}

/**
 * Computes real-time ticking station average turnaround time, live active queue timer,
 * and overdue ticket count from active ticket ISO timestamps.
 * If the station is offline or has no active tickets, live active timers do not tick.
 */
export function getLiveStationTurnaround(
  stationKey: string,
  activeTicketTimestamps?: string[],
  fallbackAvg: string = 'Idle',
  fallbackLate: number = 0,
  nowMs: number = getServerNowMs(),
  isStationOnline: boolean = true
): { avgTicketTime: string; liveActiveTime: string; lateTickets: number } {
  const slaSecondsMap: Record<string, number> = {
    runner: 180,
    bar: 600,
    kitchen: 900,
  };
  const slaThreshold = slaSecondsMap[stationKey] || 600;

  // When offline or no tickets exist, preserve completed turnaround and stop live active ticking
  if (!isStationOnline || !activeTicketTimestamps || activeTicketTimestamps.length === 0) {
    return {
      avgTicketTime: fallbackAvg || 'Idle',
      liveActiveTime: 'Idle',
      lateTickets: fallbackLate || 0,
    };
  }

  let elapsedSum = 0;
  let lateCount = 0;

  for (const iso of activeTicketTimestamps) {
    const sec = getElapsedSeconds(iso, undefined, nowMs);
    elapsedSum += sec;
    if (sec > slaThreshold) {
      lateCount++;
    }
  }

  const liveActiveTime = formatElapsedTimer(elapsedSum / activeTicketTimestamps.length);

  return {
    avgTicketTime: fallbackAvg || 'Idle',
    liveActiveTime,
    lateTickets: lateCount,
  };
}

/**
 * Hook that returns a live-ticking timer for any order, round, table, or KDS ticket.
 */
export function useLiveElapsedTimer(
  isoTimestamp?: string | null,
  fallbackText?: string | null,
  stationTarget: 'bar' | 'cafe' | 'kitchen' | 'runner' | 'floor' = 'bar',
  enabled = true
) {
  const nowMs = useLiveNow(enabled);
  const totalSeconds = enabled ? getElapsedSeconds(isoTimestamp, fallbackText, nowMs) : 0;
  const formatted = enabled ? formatElapsedTimer(totalSeconds) : '00:00';
  const minutesElapsed = enabled ? Math.max(1, Math.ceil(totalSeconds / 60)) : 0;
  const urgency = getTimerUrgency(totalSeconds, stationTarget);

  return {
    formatted,
    formattedTimer: formatted,
    totalSeconds,
    minutesElapsed,
    urgency,
    nowMs,
  };
}

/**
 * Returns the timestamp when the item entered its current status.
 */
export function getItemStateTimestamp(item: {
  status: string;
  createdAt?: string;
  preparingAt?: string;
  readyAt?: string;
  servedAt?: string;
  stateChangedAt?: string;
}): string | undefined {
  const st = item.status?.toLowerCase();
  if (st === 'pending') return item.createdAt;
  if (st === 'preparing') return item.preparingAt || item.stateChangedAt || item.createdAt;
  if (st === 'ready') return item.readyAt || item.stateChangedAt || item.createdAt;
  if (st === 'served') return item.servedAt || item.stateChangedAt || item.createdAt;
  return item.stateChangedAt || item.createdAt;
}

export function pickEarliestIso(timestamps: Array<string | undefined | null>): string | undefined {
  let bestIso: string | undefined;
  let bestMs = Infinity;
  for (const ts of timestamps) {
    if (!ts) continue;
    const ms = Date.parse(ts);
    if (Number.isFinite(ms) && ms < bestMs) {
      bestMs = ms;
      bestIso = ts;
    }
  }
  return bestIso;
}

export function pickLatestIso(timestamps: Array<string | undefined | null>): string | undefined {
  let bestIso: string | undefined;
  let bestMs = -Infinity;
  for (const ts of timestamps) {
    if (!ts) continue;
    const ms = Date.parse(ts);
    if (Number.isFinite(ms) && ms > bestMs) {
      bestMs = ms;
      bestIso = ts;
    }
  }
  return bestIso;
}

/**
 * Computes exact duration breakdown per stage and total wait time.
 */
export function formatStageBreakdown(
  items: Array<{
    status: string;
    createdAt?: string;
    preparingAt?: string;
    readyAt?: string;
    servedAt?: string;
    stateChangedAt?: string;
  }>,
  nowMs: number = getServerNowMs()
): {
  currentStageTimer: string;
  totalWaitTimer: string;
  queueDuration?: string;
  prepDuration?: string;
  passDuration?: string;
  summaryText: string;
} {
  if (!items || items.length === 0) {
    return {
      currentStageTimer: '00:00',
      totalWaitTimer: '00:00',
      summaryText: '',
    };
  }

  const firstCreatedAt = pickEarliestIso(items.map((i) => i.createdAt));
  const earliestPrep = pickEarliestIso(items.map((i) => i.preparingAt));
  const earliestReady = pickEarliestIso(items.map((i) => i.readyAt));
  const latestServed = pickLatestIso(items.map((i) => i.servedAt));

  const createdMs = firstCreatedAt ? new Date(firstCreatedAt).getTime() : nowMs;
  const prepMs = earliestPrep ? new Date(earliestPrep).getTime() : undefined;
  const readyMs = earliestReady ? new Date(earliestReady).getTime() : undefined;
  const servedMs = latestServed ? new Date(latestServed).getTime() : undefined;

  // Queue duration (created -> prep or ready or now)
  let queueDuration: string | undefined;
  if (prepMs && prepMs > createdMs) {
    queueDuration = formatElapsedTimer(Math.max(0, Math.floor((prepMs - createdMs) / 1000)));
  } else if (!prepMs && readyMs && readyMs > createdMs) {
    queueDuration = formatElapsedTimer(Math.max(0, Math.floor((readyMs - createdMs) / 1000)));
  }

  // Prep duration (prep -> ready or served or now)
  let prepDuration: string | undefined;
  if (prepMs) {
    const endPrep = readyMs || servedMs || nowMs;
    prepDuration = formatElapsedTimer(Math.max(0, Math.floor((endPrep - prepMs) / 1000)));
  }

  // Pass duration (ready -> served or now)
  let passDuration: string | undefined;
  if (readyMs) {
    const endPass = servedMs || nowMs;
    passDuration = formatElapsedTimer(Math.max(0, Math.floor((endPass - readyMs) / 1000)));
  }

  // Total wait (created -> served or now)
  const totalWaitSec = Math.max(0, Math.floor(((servedMs || nowMs) - createdMs) / 1000));
  const totalWaitTimer = formatElapsedTimer(totalWaitSec);

  // Current stage duration
  const activeItems = items.filter((i) => i.status !== 'cancelled');
  const allServed = activeItems.length > 0 && activeItems.every((i) => i.status === 'served');
  const allReady = activeItems.length > 0 && activeItems.every((i) => i.status === 'ready');
  const hasPrep = activeItems.some((i) => i.status === 'preparing');

  let stageBaseMs = createdMs;
  if (allServed && servedMs) stageBaseMs = servedMs;
  else if (allReady && readyMs) stageBaseMs = readyMs;
  else if (hasPrep && prepMs) stageBaseMs = prepMs;

  const currentStageTimer = formatElapsedTimer(
    Math.max(0, Math.floor((nowMs - stageBaseMs) / 1000))
  );

  const parts: string[] = [];
  if (queueDuration) parts.push(`Queue: ${queueDuration}`);
  if (prepDuration) parts.push(`Prep: ${prepDuration}`);
  if (passDuration) parts.push(`Pass: ${passDuration}`);
  parts.push(`Total: ${totalWaitTimer}`);

  return {
    currentStageTimer,
    totalWaitTimer,
    queueDuration,
    prepDuration,
    passDuration,
    summaryText: parts.join(' · '),
  };
}

export interface ItemElapsedMetrics {
  status: 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';
  stageLabel: 'NEW' | 'PREP' | 'READY' | 'SERVED' | 'VOID';
  displayTimer: string;
  totalWaitTimer: string;
  urgency: TimerUrgency;
  isFrozen: boolean;
  breakdown: ReturnType<typeof formatStageBreakdown>;
}

/**
 * Computes per-item live elapsed metrics:
 * - Active items (pending/preparing/ready): live MM:SS in current stage with station/pass SLA urgency.
 * - Served items: frozen at Total Wait (createdAt -> servedAt) with normal urgency.
 */
export function getItemElapsedMetrics(
  item: {
    status: string;
    stationTarget?: 'bar' | 'kitchen';
    createdAt?: string;
    preparingAt?: string;
    readyAt?: string;
    servedAt?: string;
    stateChangedAt?: string;
  },
  nowMs: number = getServerNowMs()
): ItemElapsedMetrics {
  const normalized = (item.status?.toLowerCase() || 'pending') as ItemElapsedMetrics['status'];
  const breakdown = formatStageBreakdown([item], nowMs);

  if (normalized === 'cancelled') {
    return {
      status: 'cancelled',
      stageLabel: 'VOID',
      displayTimer: '00:00',
      totalWaitTimer: breakdown.totalWaitTimer,
      urgency: 'normal',
      isFrozen: true,
      breakdown,
    };
  }

  if (normalized === 'served') {
    return {
      status: 'served',
      stageLabel: 'SERVED',
      displayTimer: breakdown.totalWaitTimer,
      totalWaitTimer: breakdown.totalWaitTimer,
      urgency: 'normal',
      isFrozen: true,
      breakdown,
    };
  }

  const stageIso = getItemStateTimestamp(item);
  const stageSec = stageIso ? getElapsedSeconds(stageIso, undefined, nowMs) : 0;
  const urgencyTarget: 'bar' | 'kitchen' | 'runner' =
    normalized === 'ready' ? 'runner' : item.stationTarget === 'kitchen' ? 'kitchen' : 'bar';

  const stageLabel: ItemElapsedMetrics['stageLabel'] =
    normalized === 'ready' ? 'READY' : normalized === 'preparing' ? 'PREP' : 'NEW';

  return {
    status: normalized,
    stageLabel,
    displayTimer: formatElapsedTimer(stageSec),
    totalWaitTimer: breakdown.totalWaitTimer,
    urgency: getTimerUrgency(stageSec, urgencyTarget),
    isFrozen: false,
    breakdown,
  };
}
