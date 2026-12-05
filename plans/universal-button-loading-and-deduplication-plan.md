# Universal Button Loading, Confirmation Feedback & Strengthened Deduplication Plan

## Goal Description

Across Monk's Dream Jazz Bar POS, several operational flows (notably `openTableTab`, `addItemsToTab`, `settleTab`, `createTakeoutOrder`, `createOnlineOrder`, and many KDS/Admin/Cash Drawer forms) currently either:

1. Use fire-and-forget optimistic updates (`void` return) that close modals immediately before Supabase confirms or rejects the write, leaving staff unsure if the click actually succeeded;
2. Use raw `Pressable` / `TouchableOpacity` elements (199 files) without a unified loading indicator, synchronous tap lock, or post-action confirmation/error state; or
3. Perform deduplication silently in the background (`inFlightDedupe`, `useKeyedCooldown`, `settle_tab_and_record_payment` returning `deduplicated: true`, or SELECT-before-INSERT `external_order_ref` checks without a DB `UNIQUE` index), without showing the user on the client that a duplicate submission was intercepted.

This plan establishes a **universal click-to-feedback architecture** and **strengthened client + PostgreSQL idempotency** across the entire application:

- **Every async/server/hardware button** follows a uniform lifecycle: `Idle -> Loading (Spinner + Synchronous Lock) -> Await Server/Queue Response -> Visual Result (✓ Confirmed / ⚠ Queued Offline / ↺ Duplicate Prevented / ✕ Error + Retry)`.
- **Core POS workflows** (`OrderEntryModal`, `BillSettlementModal`, `OpenTableTabModal`, `OpenTableDirectModal`, `NewTakeoutModal`, `OnlineDeliveryModal`, KDS, Cash Drawer) **await server confirmation** before closing modals, while safely falling back to the durable offline queue (`monks_pos_offline_queue`) **only** on genuine network failures for queueable order flows.
- **Deduplication is enforced at 3 layers** (Synchronous UI Lock + Client Fingerprint/In-Flight Window + PostgreSQL `UNIQUE` Constraints & Idempotent RPCs) and **surfaced visibly on the client** via button state, inline banners, and toasts whenever a duplicate is blocked or resolved from an existing record.

---

## User Review Required

> [!IMPORTANT]
> **Behavior Change on Core POS Modals (Await Confirmation vs. Instant Close):**
> `addItemsToTab`, `openTableTab`, `settleTab`, `settleSelectedTabs`, `settleTableGroup`, `settleTakeoutOrder`, `createTakeoutOrder`, and `createOnlineOrder` will transition from synchronous `void` fire-and-forget calls to `async` Promises. Modals (`OrderEntryModal`, `BillSettlementModal`, `ConfirmationModal`) will remain open with a button spinner until Supabase confirms (typically 150–600ms) and briefly show `✓ Confirmed` (~500ms) before closing.
>
> - **Offline Orders:** If the network is unreachable during order dispatch, the order is persisted to `durableQueue`, the button shows `Queued Offline`, an amber toast informs the staff (`"Saved Offline · Will Auto-Sync"`), and the modal closes safely.
> - **Financial & Admin Actions (Settlement, Cash Drawer, Payroll, Auth, Admin CRUD):** Never silently close on failure; they remain open with an inline error banner and re-enabled Retry button.

> [!NOTE]
> **PR Size Invariant Alignment:**
> Per `AGENTS.md` (200–400 LOC max per PR), this work is structured into **5 sequential, self-contained PR slices** off `dev` so each PR stays small, reviewable, and independently verifiable.

---

## Architecture Overview

```mermaid
flowchart TD
    Tap["User Clicks Action Button"] --> SyncLock{"Synchronous Ref Lock<br/>& Cooldown Check"}
    SyncLock -- "Already In-Flight / Recent Identical" --> DedupeUI["Client Visible Dedupe Feedback<br/>Button: 'Already Processing / Duplicate Blocked'<br/>+ Info Toast"]
    SyncLock -- "Acquired" --> Fingerprint["Compute Payload Fingerprint<br/>+ Client Request UUID (idempotency key)"]
    Fingerprint --> DedupeMap{"inFlightDedupe /<br/>Recent Success Window"}
    DedupeMap -- "Hit" --> DedupeUI
    DedupeMap -- "Miss" --> LoadingUI["Button Shows Spinner + Loading Label<br/>Modal Backdrop & Cancel Locked"]
    LoadingUI --> ServerCall["Supabase RPC / Table Write<br/>with external_order_ref / client_request_id"]
    ServerCall -- "200 OK (fresh)" --> SuccessUI["Button Flashes ✓ Confirmed (~500ms)<br/>+ Success Toast -> Close Modal"]
    ServerCall -- "200 OK (deduplicated: true) or 23505" --> ServerDedupeUI["Button Shows 'Already Processed'<br/>+ Info Toast ('Duplicate Prevented')<br/>Reconcile State from Existing Record"]
    ServerCall -- "Network Offline (Order Queueable)" --> OfflineUI["Save to durableQueue -> Button: 'Queued Offline'<br/>+ Amber Sync Toast -> Close Modal"]
    ServerCall -- "DB / Validation Error" --> ErrorUI["Rollback Optimistic State (if any)<br/>Button Resets to Retry + Inline Error Banner<br/>Modal Stays Open"]
```

---

## Proposed Changes

### PR 1 — Core Async Action, Button Feedback & Client-Visible Deduplication Primitives

Strengthen the shared primitives in `frontend/src/features/shared/` so every feature can adopt the unified lifecycle with minimal boilerplate.

#### [MODIFY] [inFlightDedupe.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/utils/inFlightDedupe.ts)

- Add `computePayloadFingerprint(scope: string, payload: unknown): string` using deterministic canonical key sorting + FNV-1a/djb2 hash so identical rapid clicks with equivalent payloads share a stable dedupe key.
- Add `dedupeWithStatus<T>(key: string, task: () => Promise<T>, options?: { recentSuccessWindowMs?: number; onDeduplicated?: (reason: 'in_flight' | 'recent_success') => void }): Promise<{ result: T; deduplicated: boolean; source: 'fresh' | 'in_flight' | 'recent_success' }>`.
- Maintain a bounded short-lived `recentSuccessMap` (default 2,000ms TTL, configurable per action) so a second tap immediately after a fast response (or across a re-mounted dialog) is also caught and visibly reported as deduplicated rather than re-submitting.

#### [MODIFY] [useAsyncAction.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/hooks/useAsyncAction.ts)

- Extend `useAsyncAction` with an explicit status state machine:
  `export type AsyncActionStatus = 'idle' | 'loading' | 'success' | 'queued_offline' | 'deduplicated' | 'error';`
- Add options:
  - `dedupeKey?: string` / `getDedupeKey?: (...args: TArgs) => string`
  - `recentSuccessWindowMs?: number`
  - `successHoldMs?: number` (default `500`, configurable `0` for instant-feedback non-modal buttons)
  - `dedupeHoldMs?: number` (default `1200`)
  - `successMessage?: string | ((result: TResult) => string)`
  - `errorMessage?: string`
  - `onDeduplicated?: (source: 'in_flight' | 'cooldown' | 'recent_success' | 'server') => void`
- When a tap hits `isRunningRef.current` or `dedupeWithStatus` reports `deduplicated: true` (or the returned result contains `{ deduplicated: true }`), set `status = 'deduplicated'`, surface a clear toast (`toast.info('Duplicate action prevented — already processing or completed.', { title: 'Duplicate Guard' })`), and hold the visual badge briefly so the client clearly sees it.
- Export `useTapGuard(cooldownMs = 350)` for instant local UI triggers (e.g., opening a modal or switching screens) so rapid double-taps never spawn stacked modals without adding unnecessary spinners.

#### [MODIFY] [PosActionButton.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/ui/PosActionButton.tsx)

- Support `status?: AsyncActionStatus`, `successLabel?: string`, `dedupLabel?: string`, `queuedLabel?: string`, `errorLabel?: string`, `successHoldMs?: number`, `dedupeKey?: string`, and `onSuccessHoldComplete?: () => void`.
- Render distinct visual states inside the button:
  - `'loading'`: `<ActivityIndicator />` + `loadingLabel || label`
  - `'success'`: `<Check />` + `successLabel || 'Confirmed'` (emerald/wine confirmation tint)
  - `'queued_offline'`: `<Clock />` + `queuedLabel || 'Queued Offline'` (amber tint)
  - `'deduplicated'`: `<ShieldCheck />` + `dedupLabel || 'Already Processed'` (sky/stone info tint)
  - `'error'`: `<AlertCircle />` + `errorLabel || 'Retry'` (rose tint)
- Ensure `onPress` can return `{ status?: AsyncActionStatus; deduplicated?: boolean } | void`, allowing parent controllers to propagate server-side `deduplicated: true` directly back onto the button's visual state.

#### [MODIFY] [AdminActionButton.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/admin/presentation/components/AdminActionButton.tsx)

- Forward all new `PosActionButtonProps` (`status`, `successLabel`, `dedupLabel`, `errorLabel`, `dedupeKey`, `successHoldMs`) cleanly to `PosActionButton`.

#### [NEW] [ActionStatusBanner.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/ui/ActionStatusBanner.tsx)

- Compact inline status banner for modals and forms that displays real-time action feedback (`loading` progress, `deduplicated` notice with reason, `queued_offline` notice, or `error` message with dismiss/retry context) so users never lose form state on failure and always see why an entry was blocked or queued.

#### [MODIFY] [ConfirmationModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/ui/ConfirmationModal.tsx)

- Wire `useAsyncAction` status (`status`, `error`) to a `PosActionButton` for Confirm and an inline `ActionStatusBanner` on error.
- Keep the confirmation modal open during `loading` and `success` hold (~500ms) and **keep it open on error** so the user sees the failure reason and can immediately retry.

#### [MODIFY] [index.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/index.ts)

- Export `ActionStatusBanner` and new `AsyncActionStatus` / `useTapGuard` / `computePayloadFingerprint` helpers.

---

### PR 2 — PostgreSQL Idempotency Hardening & Migration

Strengthen database-level deduplication so concurrent network retries or multi-terminal race conditions can never insert duplicate orders, tabs, payments, drawer transactions, stock movements, or chat messages, and always return `deduplicated: true` to the client.

#### [NEW] [20261205000002_strengthen_idempotency_and_dedupe_guards.sql](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/supabase/migrations/20261205000002_strengthen_idempotency_and_dedupe_guards.sql)

- **Tabs & Orders `external_order_ref` Uniqueness:**
  - Deduplicate/normalize any historical conflicting non-null `external_order_ref` rows safely before creating indexes.
  - Create partial unique index `idx_tabs_external_order_ref_unique ON public.tabs (external_order_ref) WHERE external_order_ref IS NOT NULL AND status <> 'CANCELLED'`.
  - Create partial unique index `idx_orders_external_order_ref_unique ON public.orders (external_order_ref) WHERE external_order_ref IS NOT NULL AND status <> 'CANCELLED'`.
- **Client Request Idempotency Keys (`client_request_id`):**
  - Add `client_request_id TEXT` column (idempotent `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) + partial `UNIQUE INDEX` (`WHERE client_request_id IS NOT NULL`) on:
    - `public.cash_drawer_transactions`
    - `public.stock_movements`
    - `public.waste_logs`
    - `public.print_jobs`
    - `public.chat_messages`
    - `public.order_items` (optional client line UUID guard or rely on deterministic `id` / `order_id`)
- **Atomic Idempotent RPCs:**
  - Add `public.record_cash_drawer_transaction_idempotent(...)` (or update existing drawer insert path) returning `{ success, transaction, deduplicated: boolean }`.
  - Verify `settle_tab_and_record_payment` and `punch_staff_timeclock` explicitly include `deduplicated: boolean` (and/or `action: 'ALREADY_CLOCKED_IN' | ...`) in their JSONB responses so the client always knows when a server-side dedupe hit occurred.

---

### PR 3 — Core Floor POS, Order Entry, Takeout, Delivery & Bill Settlement (Await Confirmation)

Convert core POS store actions from fire-and-forget `void` calls into awaited `Promise<MutationAck>` workflows with rollback on hard DB errors, offline queue fallback on network drops, and visible button/client deduplication feedback.

#### [MODIFY] [order.types.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/domain/order.types.ts)

- Define `MutationAck<T = unknown>`:
  ```ts
  export interface MutationAck<T = unknown> {
    status: 'confirmed' | 'queued_offline' | 'deduplicated';
    deduplicated?: boolean;
    dedupeReason?: string;
    data?: T;
  }
  ```

#### [MODIFY] [dispatch.api.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/data/dispatch.api.ts) & [tabLifecycle.api.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/data/tabLifecycle.api.ts)

- Update `CreateOrderWithItemsResult` to include `deduplicated?: boolean`.
- In `createOrderWithItems`:
  - Wrap with `dedupeWithStatus` keyed by `externalOrderRef` (or deterministic payload fingerprint fallback).
  - If `INSERT` into `orders` raises PostgreSQL `23505` (unique violation on `idx_orders_external_order_ref_unique`), gracefully fetch the existing order + items and return `{ ..., deduplicated: true }` instead of failing or duplicating!
  - Same `23505` recovery in `ensureTab` for `idx_tabs_external_order_ref_unique`.

#### [MODIFY] [tableTab.slice.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/table-service/application/tableTab.slice.ts)

- Make `openTableTab`, `addItemsToTab`, `closeEmptyTab`, and `transferOrderItemsToTab` return `Promise<MutationAck>`:
  - `addItemsToTab`: await `ordersApi.createOrderWithItems(...)`.
    - On server success: dequeue from `durableQueue`, reconcile item IDs/timestamps, return `{ status: res.deduplicated ? 'deduplicated' : 'confirmed', deduplicated: res.deduplicated }`.
    - On network error (`isLikelyNetworkError(err)`): retain in `durableQueue` and return `{ status: 'queued_offline' }` so UI notifies the user cleanly.
    - On non-network DB error (e.g., permission/validation): roll back the optimistic round items from `tables` state, dequeue the invalid mutation, and rethrow so the modal stays open and shows the error for retry!
  - `openTableTab`: await `tablesApi.createTab(...)`; roll back optimistic tab on non-network rejection (or enqueue offline if network down).

#### [MODIFY] [takeoutOrderActions.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/application/takeoutOrderActions.ts) & [onlineDeliveryOrderActions.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/application/onlineDeliveryOrderActions.ts)

- Make `createTakeoutOrder`, `addItemsToTakeoutOrder`, `updateTakeoutStatus`, `createOnlineOrder`, `addItemsToOnlineOrder`, `updateOnlineStatus` return `Promise<MutationAck>` with identical confirmation/offline-queue/rollback semantics.

#### [MODIFY] [settlement.slice.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/checkout/application/settlement.slice.ts), [settlementHelpers.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/checkout/application/settlementHelpers.ts), [offPremiseSettlement.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/checkout/application/offPremiseSettlement.ts), [tableGroupSettlement.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/checkout/application/tableGroupSettlement.ts)

- Await `tablesApi.settleTabAndRecordPayment` **before** finalizing/closing the modal:
  - Return `{ status: res?.deduplicated ? 'deduplicated' : 'confirmed', deduplicated: Boolean(res?.deduplicated) }`.
  - Only mutate local Zustand `tables` / `checks` / `drawerEntries` upon server confirmation (or roll back cleanly on failure), preventing ghost settled checks when a DB rejection occurs!
  - Surface a clear client toast & button badge when `res?.deduplicated === true` (`"Payment already recorded — duplicate settlement prevented"`).

#### [MODIFY] Floor & Checkout UI Components

- [useOrderEntryFlow.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/floor/application/useOrderEntryFlow.ts) & [useWaiterWorkflows.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/floor/application/useWaiterWorkflows.ts): make `handleConfirmOpenTab`, `handleSendOrder`, `handleConfirmPayment`, `handleExecuteFloorAction` `async` and return `Promise<MutationAck>` so modal controllers await them.
- [useOrderEntryController.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/presentation/order-entry/useOrderEntryController.ts) & [OrderCartSidebar.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/orders/presentation/order-entry/OrderCartSidebar.tsx):
  - Replace raw `Pressable` Send button in `OrderCartSidebar.tsx` with `PosActionButton` wired to `isDispatching` / `dispatchStatus`.
  - Keep `OrderEntryModal` and `ConfirmationModal` open while `await onSendOrder(...)` resolves; show `✓ Sent` / `Queued Offline` / `Already Sent` hold (~500ms) before closing.
- [useBillSettlementController.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/checkout/presentation/bill-settlement/components/useBillSettlementController.ts) & [BillConfirmSettlementDialog.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/checkout/presentation/bill-settlement/components/BillConfirmSettlementDialog.tsx):
  - Replace raw `Pressable` Print Bill / Confirm & Settle buttons with `PosActionButton`.
  - Await `onConfirmPayment(...)` inside `handleFinalizePayment`; display inline `ActionStatusBanner` on error so payment modal never closes on failed settlement.
- [OpenTableTabModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/table-service/presentation/OpenTableTabModal.tsx), [OpenTableDirectModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/table-service/presentation/OpenTableDirectModal.tsx), [NewTakeoutModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/takeout/presentation/NewTakeoutModal.tsx), [OnlineDeliveryModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/delivery/presentation/OnlineDeliveryModal.tsx), [TableItemTransferModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/table-service/presentation/TableItemTransferModal.tsx), [TableActionVoidModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/table-service/presentation/table-action/TableActionVoidModal.tsx), [ManagerModeSwitchModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/floor/presentation/ManagerModeSwitchModal.tsx):
  - Standardize submit buttons to `PosActionButton` + `useAsyncAction` + `ActionStatusBanner` + await store Promises.

---

### PR 4 — Universal Rollout: KDS, Cash Drawer, Checks, Auth/Timeclock, Chat & Printer

Extend the exact same `Loading -> Await Confirmation -> Visual Feedback + Visible Dedupe` pattern across all remaining operational terminals.

#### KDS & FOH Runner (`frontend/src/features/kds/`)

- Create a shared per-item/per-ticket keyed async tracker hook `useKeyedAsyncAction` (in `useAsyncAction.ts`) that tracks `Map<string, AsyncActionStatus>` for cards/rows with multiple independent buttons.
- [BaristaTicketActions.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/barista/components/BaristaTicketActions.tsx), [BaristaTicketItemRow.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/barista/components/BaristaTicketItemRow.tsx), Kitchen KDS card actions, [RunnerTicketCard.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/foh-runner/components/RunnerTicketCard.tsx), [RunnerTicketItemList.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/foh-runner/components/RunnerTicketItemList.tsx):
  - Show inline spinner + `✓` on `Start`, `Ready`, `Recall`, `Deliver`, `Hand Off` while awaiting `ordersApi.updateOrderItemStatus` / `tablesApi.completeOffPremiseTab`, and show visible `"Already Updated"` feedback if tapped concurrently or already in target state.
- [KdsVoidModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/common/components/KdsVoidModal.tsx), [OutOfStockModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/barista/modals/OutOfStockModal.tsx), [AdjustStockModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/kds/presentation/barista/modals/AdjustStockModal.tsx): migrate buttons to `PosActionButton` + `ActionStatusBanner`.

#### Cash Drawer, Checks & Alerts (`cash-drawer/`, `check-history/`, `alerts/`)

- [CashDrawerActionModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/cash-drawer/presentation/cash-drawer/CashDrawerActionModal.tsx) & [CashDrawerModalView.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/cash-drawer/presentation/CashDrawerModalView.tsx): attach deterministic `client_request_id` per form submission, await DB insert/RPC, use `PosActionButton` with `✓ Recorded` / `Duplicate Prevented` feedback.
- [ChecksHistoryView.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/check-history/presentation/ChecksHistoryView.tsx): standardize Reprint Thermal Receipt, Browser Print, and Excel Export buttons with `PosActionButton` + `dedupeInFlight` feedback.
- [SharedAlertsView.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/alerts/presentation/SharedAlertsView.tsx): lock "Dismiss" / "Dismiss All" actions with loading/feedback.

#### Auth, Timeclock, Chat & Printer (`auth/`, `chat/`, `printer/`)

- [StaffPinLoginForm.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/auth/presentation/components/StaffPinLoginForm.tsx), [AdminPasswordLoginForm.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/auth/presentation/components/AdminPasswordLoginForm.tsx), [TimeclockKioskScreen.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/auth/presentation/screens/TimeclockKioskScreen.tsx), [ForgotPinModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/auth/presentation/components/ForgotPinModal.tsx), [InactivityWarningModal.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/auth/presentation/components/InactivityWarningModal.tsx):
  - Use `PosActionButton` + `useAsyncAction` for Sign In, Clock In/Out Punch, and Stay Signed In.
  - Surface explicit feedback when `punch_staff_timeclock` deduplicates a rapid double-punch (`"Already punched within cooldown — duplicate prevented"`).
- [SharedChatView.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/chat/presentation/SharedChatView.tsx) & [useSharedChatController.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/chat/presentation/hooks/useSharedChatController.ts): attach `client_request_id` to outgoing `chat_messages`, lock Send button during transmit, and show retry badge on failure.
- [PrinterTerminalScreen.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/printer/presentation/PrinterTerminalScreen.tsx) & [HardwarePrintStationScreen.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/printer/presentation/HardwarePrintStationScreen.tsx): lock Connect USB/Serial, Test Print, Test Drawer Kick, and Reprint buttons with `PosActionButton` + `client_request_id` on print job enqueue.

---

### PR 5 — Universal Rollout: Admin Back-Office, Inventory, Events, Payroll & Client Sync Visibility

Migrate all remaining Admin Back-Office, Inventory, Events, and Payroll buttons to `AdminActionButton` / `PosActionButton`, add `client_request_id` to inventory/waste/stocktake submissions, and surface global client sync/deduplication visibility.

#### Admin Back-Office, Inventory, Menu, Staff, Attendance/Payroll, Readings & Events

- **Inventory & Grocery (`frontend/src/features/admin/presentation/views/inventory/` & `GroceryRunScreen.tsx`):**
  - `InventoryItemModal.tsx`, `RestockIntakeModal.tsx`, `StocktakeAuditModal.tsx`, `WasteLoggerModal.tsx`, `QuickAdjustStockModal.tsx`, `SupplierModal.tsx`, `GroceryRunScreen.tsx`: replace raw `Pressable` submit buttons with `AdminActionButton` + `ActionStatusBanner` + `client_request_id` on `stock_movements` / `waste_logs` so double-tapping "Confirm Delivery", "Commit Audit", or "Confirm Waste Entry" can never double-adjust stock!
- **Menu & Recipes (`frontend/src/features/admin/presentation/views/menu/`):**
  - `MenuItemModal.tsx`, `CategoryModal.tsx`, `ModifierGroupModal.tsx`, `RecipeBomModal.tsx`, `AdminItemImageModal.tsx`: replace raw `Pressable` buttons with `AdminActionButton` + `ActionStatusBanner`.
- **Staff, Profile, Attendance & Payroll (`AdminStaffView.tsx`, `views/profile/`, `views/attendance/`, `payroll/`):**
  - Staff create/edit/reset-password, Profile update/password-change/PIN-rotate, Attendance manual Clock In/Out/Bonus, Payroll Run finalize/payout, and Excel/Print report exports all use `AdminActionButton` + `dedupeWithStatus` + visible feedback.
- **Tables, Settings, QR Channels, Readings & Events (`AdminTableLayoutView.tsx`, `AdminSettingsView.tsx`, `AdminQrPaymentManager.tsx`, `views/readings/`, `features/events/`):**
  - Table CRUD & Force-Release Table, Venue Mode Switch, QR upload/toggle, X/Y/Z Shift Readings submit/export, and Event Save / Artist Door Charge Payout (`settle_artist_door_charge_payout`) all use `AdminActionButton` + `ActionStatusBanner`.

#### Client-Side Sync & Duplicate Guard Visibility

- [UnifiedCommandBar.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/floor/presentation/UnifiedCommandBar.tsx) & [AdminHeader.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/admin/presentation/components/AdminHeader.tsx):
  - Enhance the existing `offlineQueueCount` pill to show active background sync state (`Syncing (N)…` with small spinner vs `Offline Queue (N)`), clickable to view/retry pending mutations and see any server-deduplicated confirmations.
  - Ensure all modal-opening & navigation buttons across screens use `useTapGuard` so rapid double-taps cannot open duplicate stacked modals.

---

## Verification Plan

### Automated Tests

1. **Unit & Hook Tests (Vitest — `pnpm test`):**
   - `frontend/src/features/shared/__tests__/inFlightDedupe.test.ts`: test `computePayloadFingerprint`, `dedupeWithStatus` (`fresh`, `in_flight`, `recent_success` window), and cleanup on rejection.
   - `frontend/src/features/shared/__tests__/useAsyncAction.test.ts` _(new)_: verify state transitions (`idle -> loading -> success -> idle`, `idle -> loading -> error -> idle`, `deduplicated` interception on concurrent & cooldown calls, `queued_offline` handling, `useKeyedAsyncAction`, and `useTapGuard`).
   - `frontend/src/features/orders/__tests__/doubleOrderPrevention.test.ts`: verify awaited `addItemsToTab` returns `{ status: 'confirmed' | 'queued_offline' | 'deduplicated' }`, rolls back optimistic items on non-network DB rejection, preserves offline queue fallback on network errors, and handles PostgreSQL `23505` conflict as `deduplicated: true`.
   - `frontend/src/features/checkout/__tests__/splitTender.test.ts` & `multiTabSettlement.test.ts`: verify awaited settlement propagates `{ status: 'deduplicated', deduplicated: true }` cleanly and rolls back on non-network DB error.
2. **Static Verification & Build:**
   - `pnpm typecheck`
   - `pnpm lint`
   - `pnpm db:lint`
   - `pnpm build`

### Manual Verification

1. **Order Dispatch & Double-Tap Stress Test:** Open a table tab, add items, tap **Send Order to Stations** rapidly 3 times under simulated Slow 3G network throttling:
   - Verify button immediately locks with spinner (`Sending…`), modal stays open until Supabase responds, button flashes `✓ Confirmed` (~500ms) then closes.
   - Verify only **1** order + **1** chit are created in PostgreSQL.
   - Trigger a second identical request within the recent-success window and verify the client displays `"Duplicate prevented / Already processed"`.
2. **Offline Fallback & Auto-Sync:** Disconnect network, send a table order -> verify button transitions to `Queued Offline`, amber toast appears, `UnifiedCommandBar` shows `Queued (1)`, and reconnecting drains the queue cleanly without duplicating.
3. **Bill Settlement & Failure Recovery:** Simulate a DB error on **Confirm & Settle** -> verify `BillSettlementModal` stays open, displays the inline error banner + Retry button, and does not falsely mark the table paid; then succeed and verify `✓ Settled` feedback.
4. **Universal Coverage Check:** Spot-check KDS (`Start` / `Ready` / `Hand Off`), Cash Drawer (`Cash In` / `Safe Drop`), Timeclock Kiosk (double punch), Chat send, and Admin Inventory (`Restock` / `Stocktake` / `Waste`) for identical spinner -> confirmation/dedupe feedback behavior.
