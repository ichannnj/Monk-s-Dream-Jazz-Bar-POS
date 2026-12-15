import type { OrderLineItem } from '../../../types/floor';
import { loadDurableQueue } from '../data/durableQueue';
import { getServerNowMs } from '../../shared/utils/elapsedTime';

export type OrderItemStatusValue = 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';

export interface PendingItemStatusEntry {
  status: OrderItemStatusValue;
  token: number;
  stateChangedAt: string;
  preparingAt?: string;
  readyAt?: string;
  servedAt?: string;
}

let nextToken = 1;
const pendingItemStatuses = new Map<string, PendingItemStatusEntry>();
const pendingOffPremiseCompletions = new Map<string, number>();

/**
 * Register optimistic item status transitions while a DB write is in flight.
 * Returns a monotonic token so older writes cannot clear newer transitions.
 */
export function registerPendingItemStatuses(
  itemIds: string[],
  status: OrderItemStatusValue,
  nowIso: string = new Date(getServerNowMs()).toISOString()
): number {
  const token = nextToken++;
  for (const itemId of itemIds) {
    const prev = pendingItemStatuses.get(itemId);
    pendingItemStatuses.set(itemId, {
      status,
      token,
      stateChangedAt: nowIso,
      preparingAt: status === 'preparing' ? prev?.preparingAt || nowIso : prev?.preparingAt,
      readyAt: status === 'ready' ? prev?.readyAt || nowIso : prev?.readyAt,
      servedAt: status === 'served' ? prev?.servedAt || nowIso : prev?.servedAt,
    });
  }
  return token;
}

/**
 * Clear in-flight status protection only if the entry's token still matches.
 */
export function clearPendingItemStatuses(itemIds: string[], token: number): void {
  for (const itemId of itemIds) {
    const entry = pendingItemStatuses.get(itemId);
    if (entry && entry.token === token) {
      pendingItemStatuses.delete(itemId);
    }
  }
}

/**
 * Returns the active pending/queued status for an item, checking both in-flight
 * writes and any un-drained `update_status` mutations in the durable retry queue.
 */
export function getPendingItemStatus(itemId: string): PendingItemStatusEntry | undefined {
  const inFlight = pendingItemStatuses.get(itemId);
  if (inFlight) return inFlight;

  const queue = loadDurableQueue();
  for (let i = queue.length - 1; i >= 0; i--) {
    const mutation = queue[i];
    if (mutation.type !== 'update_status') continue;
    const payload = mutation.payload || {};
    const ids: string[] = Array.isArray(payload.itemIds)
      ? payload.itemIds
      : payload.itemId
        ? [payload.itemId]
        : [];
    if (ids.includes(itemId) && payload.status) {
      const ts = new Date(getServerNowMs()).toISOString();
      return {
        status: payload.status as OrderItemStatusValue,
        token: 0,
        stateChangedAt: ts,
        preparingAt: payload.status === 'preparing' ? ts : undefined,
        readyAt: payload.status === 'ready' ? ts : undefined,
        servedAt: payload.status === 'served' ? ts : undefined,
      };
    }
  }

  return undefined;
}

/**
 * Overlay any active optimistic/queued status onto a DB-hydrated OrderLineItem
 * so stale background hydrations never bounce a ticket back to an earlier stage.
 */
export function applyPendingStatusOverlayToItem(item: OrderLineItem): OrderLineItem {
  const pending = getPendingItemStatus(item.id);
  if (!pending) return item;

  return {
    ...item,
    status: pending.status,
    stateChangedAt: pending.stateChangedAt || item.stateChangedAt,
    preparingAt: pending.preparingAt || item.preparingAt,
    readyAt: pending.readyAt || item.readyAt,
    servedAt: pending.servedAt || item.servedAt,
  };
}

export function markPendingOffPremiseCompletion(tabId: string): number {
  const token = nextToken++;
  pendingOffPremiseCompletions.set(tabId, token);
  return token;
}

export function clearPendingOffPremiseCompletion(tabId: string, token: number): void {
  if (pendingOffPremiseCompletions.get(tabId) === token) {
    pendingOffPremiseCompletions.delete(tabId);
  }
}

export function hasPendingOffPremiseCompletion(tabId: string): boolean {
  return pendingOffPremiseCompletions.has(tabId);
}

export function resetItemStatusTrackerForTests(): void {
  pendingItemStatuses.clear();
  pendingOffPremiseCompletions.clear();
}
