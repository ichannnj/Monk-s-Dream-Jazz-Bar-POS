# 🎷 CONTEXT.md — Monk's Dream Jazz Bar System & Business Context

> **Audience:** Developers, Architects, AI Agents, and Product Stakeholders  
> **Purpose:** Authoritative reference for domain invariants, business models, hardware topology, and system architecture.

---

## 🏛️ Venue Concept & Operating Modes

**Monk's Dream Jazz Bar** operates as a dual-concept hospitality venue:

1. **☀️ Normal Cafe Mode (Daytime):**
   - High-throughput artisan espresso bar, pour-overs, pastries, and brunch.
   - Fast counter ordering, quick table turns, and takeout/delivery flow.
2. **🎷 Event Mode (Nighttime Live Jazz Lounge):**
   - Intimate seated cocktail lounge, craft spirits, wine, kitchen dining, and live musical performances.
   - Tagged event revenue sessions, table-side waiter service, tab transfers, and corkage management.

### Operating Mode Architecture & Revenue Segregation Invariant:

- **Master Venue Switch & Confirmation Dialog:** Managed via `venue_settings.operating_mode` (`'CAFE' | 'EVENT'`) and `venue_settings.mode_switched_at`. Switching modes from either Admin Back-Office (`AdminHeader`, `AdminMobileDrawer`) or Floor POS Command Bar always prompts a confirmation modal (`ManagerModeSwitchModal.tsx`, requiring Manager PIN `9999` for non-admin roles).
- **6:00 AM Daily Automatic Revert to Cafe Mode:** Event Mode automatically reverts to Daytime Cafe Mode (`'CAFE'`) every morning at **6:00 AM** via PostgreSQL `reconcile_operating_mode_6am()`, tab-creation trigger `trg_reconcile_tab_mode_before_insert`, `pg_cron`, and live `useVenueStore` 6:00 AM timers + wakeup checks.
- **Reactive Synchronization:** Client state is synchronized reactively across all workstations via `useVenueStore` listening on Supabase Realtime channel `pos_venue_settings_sync`.
- **Creation-Time Tagging:** New customer tabs inherit the active operating mode at creation time (`tabs.operating_mode`). Open tabs maintain their tagged mode across shift transitions to prevent artificial mid-service revenue reallocations.
- **Settlement Cascade:** When settled, `settle_tab_and_record_payment` atomically writes the tab's `operating_mode` into `payments.operating_mode`.
- **Three-Way Revenue Reporting:** Dashboards, Sales Overview, Settled Checks, Shift Readings (X/Y/Z), and Excel workbooks compute and display three distinct financial dimensions:
  1. **Cafe Mode Sales & Transactions**
  2. **Event Mode Sales & Transactions**
  3. **Consolidated Venue Total (Cafe + Event)**

---

## 🔑 Crucial Domain Rules & Invariants

### 1. Staff Roles & Credentials Matrix

| Role                | Login Credential / Floor Override                          | Primary Responsibilities                                                    |
| ------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------- |
| **Admin / Manager** | `MonksDream9999!` (Password) / `9999` (Floor Override PIN) | Full access: recipe builder, stock audit, shift payroll, system settings    |
| **Accountant**      | `@Nette08` (Password, Username: `Nette`)                   | Read-only Dashboard, Sales, Receipts, X/Y/Z Readings & DTR Attendance Audit |
| **Cashier**         | `1111` (PIN)                                               | Register, takeout queue, third-party delivery intake, bill settlement       |
| **Floor Waiter**    | `2222` (PIN)                                               | Floor table ordering, customer named tabs, table moves & transfers          |
| **Bartender**       | `3333` (PIN)                                               | Bar KDS tablet (`station_bar`): cocktails, liquor, wine prep                |
| **Barista**         | `4444` (PIN)                                               | Bar KDS tablet (`station_bar`): coffee, espresso, teas, daytime drinks      |
| **Kitchen Chef**    | `5555` (PIN)                                               | Kitchen KDS tablet (`station_kitchen`): hot food, pasta, pizza, prep        |
| **FOH Runner**      | `6666` (PIN)                                               | Expediter Buzzout tablet (`foh_runner`): tray dispatch & delivery packaging |

> **Dual-Mode Login & Cryptographic Secret Hashing (`pgcrypto` Bcrypt):**
>
> - **Admin Password Portal:** Administrator console sign-in strictly requires Username/Email and a secure password (`authenticate_admin_credentials`). Admin accounts are forbidden from signing in via PIN alone.
> - **Floor Manager Override PIN:** In high-speed service, floor supervisors use their 4-digit Manager Override PIN (`verify_manager_override_pin`) for rapid on-floor approvals (item voids after prep and Cafe/Event mode switches) without exposing the master back-office password.
> - **Zero Plaintext Secrets at Rest:** All passwords (`password_hash`) and staff PINs (`pin_hash`) are cryptographically hashed using PostgreSQL `pgcrypto` Blowfish bcrypt (`$2a$10$`). Plaintext PINs are automatically masked (`'****'`) upon creation.
> - **Admin Profile & Security Management (`AdminProfileView.tsx`):** Dedicated back-office view allowing managers to update their personal identity, rotate passwords (gated by current password verification and live complexity meters), rotate Floor Override PINs, and audit security timestamps (`last_login_at`, `password_updated_at`, `pin_updated_at`).

> **Unified Floor & Counter Intake Role:** Floor staff perform both table ordering and checkout/billing on handheld tablets without needing role-switching or manager overrides. Counter staff (Baristas/Bartenders on `station_bar`) also have access to the full shared Floor POS (`FloorWorkspaceView`), Checks History, and Cash Drawer directly from their KDS tablet for customers ordering walk-up at the bar.
>
> **Dual Staff Identity Model & Universal Timeclock Kiosk:**
>
> - **POS App Users (`is_workflow_staff: true`):** Operational staff who log into POS tablets with a `username` and a 4-digit numeric `pin`, assigned to one of the system terminal roles (`admin`, `cashier`, `waiter`, `station_bar`, `station_cafe`, `station_food`, `foh_runner`). Logging into a POS terminal automatically registers their daily timeclock clock-in if not yet punched.
> - **Non-User Venue Personnel (`is_workflow_staff: false`):** Venue support staff who do not use POS terminals (e.g., Dishwashers, Security, Cleaners, Sound Techs, Musicians, Barbacks, Kitchen Prep). Registered with custom `job_title`, base daily shift pay, and a 4-digit numeric PIN strictly used to clock in and out on the **Staff Timeclock Kiosk** (`?mode=timeclock` or modal). `authenticate_staff_credentials` strictly enforces `is_workflow_staff = true` to prevent non-POS staff from accessing floor or KDS ordering.
> - **Admin Accounts & Strict Payroll Exemption:** Administrators (`role: 'admin'`) hold privileged back-office access authenticated via username/email and strong password (`authenticate_admin_credentials`), with a 4-digit Floor Manager Override PIN for floor voids. Admin accounts are management/salary roles and strictly **Payroll Exempt** (`base_daily_rate = 0.00`). Their presence and shift hours are tracked in attendance ledgers for operational oversight, but their pay is strictly ₱0.00 and excluded from all staff payroll expense sums.
> - **Dedicated Attendance & Payroll Ledger (`AdminAttendancePayrollView.tsx`):** Eliminates duplication with Staff Roster. Enables managers to audit attendance and calculate payroll expenses across any arbitrary date or period (Today, Yesterday, Specific Date, This Week, Select Week, This Month, Select Month, All-Time). Payroll is authoritatively derived from actual attendance records: clocked-in staff receive their fixed daily rate (`base_daily_pay`, minimum wage baseline ₱645.00) plus any supervisor-granted OT / Shift Bonus (`addon_pay`), while unclocked staff incur ₱0.00 and Admin accounts remain Payroll Exempt. Integrates directly into Admin Dashboard executive telemetry (Total Payroll, Labor Cost %, Net Profit).
> - **Inactivity Session Watchdog & Fair Attendance Auto-Closure (`useInactivityWatchdog.ts`):** Monitors user session activity across all authenticated workstations. Dynamically adjusts timeout policy between 6 continuous hours during daytime operations (6:00 AM – 11:59 PM Manila time) and 3 continuous hours during late-night closing service (12:00 AM – 6:00 AM Manila time). Features an interactive 60-second warning countdown modal with Web Audio chime and "Stay Signed In" button. To ensure fair accounting for both employer and employees, auto-logged out shifts are automatically marked `COMPLETED` in `attendance_records` with `clock_out_at` strictly stamped to the employee's last recorded active transaction (preventing ghost hour overpayment), tagged with `[AUTO-OUT: Inactive since <time>]`, backed by server-side PostgreSQL sweeps in `reconcile_inactive_attendance_shifts()`.

### 2. Category-Based Station Routing (Not Location-Based)

Item preparation destination is determined solely by product category, **never** by physical seating area:

- **Beverages & Bar:** Coffee, tea, soft drinks, cocktails, beer, wine $\rightarrow$ routes to **Bar Tablet KDS** (`station:bar`).
- **Food & Kitchen:** Pasta, pizza, appetizers, desserts $\rightarrow$ routes to **Kitchen Tablet KDS** (`station:kitchen`).
- **Station Auto-Start Invariant:** When an order is entered and dispatched directly from the Bar KDS (`station:bar`), the barista's own drink items automatically start in `preparing` status on the Bar KDS board, while food items route to Kitchen KDS in `new` (`pending`) status.
- _Note:_ Table Grid Filters (e.g., "Cafe Area" vs. "Bar Area") organize physical floor tables and never alter kitchen/bar station routing.

### 3. KDS Hardware Constraint (Strict Architectural Rule)

- **Zero Public Screens:** Overhead TV displays, public queue monitors, and customer-facing buzz screens are **strictly forbidden**.
- **Tablet Workstations:** All KDS interfaces run on authenticated staff tablets mounted at counters (`station:bar`, `station:kitchen`) or handheld (`foh_runner`).

### 4. Financial & Pricing Calculations

- **Pre-BIR VAT Status & Configurable Receipt Display (`venue_settings.show_vat_on_receipt`):**  
  `calculateTabBilling` computes VAT segregation (`vatableSales`, `vatAmount`, `vatExemptSales`) and persists it to `payments` and `print_jobs`. Thermal receipts respect the Admin-controlled `show_vat_on_receipt` toggle (default `false` pre-BIR), while Admin & Accountant reconciliation and internal check breakdowns display estimated/stored 12% VAT extraction.
- **User-Centered Service Charge (`BillServiceChargeSection.tsx`):**  
  Cafe Mode and Event Mode are strictly **monitoring-only** tags and never force Service Charge. At Bill Settlement, staff must explicitly choose **"No Service Charge (0%)"** or **"With Service Charge (10%)"** (configured via `venue_settings.service_charge_rate`, neither pre-selected; waived on 100% House Comp). When "With Service Charge" is selected:
  - Applies to **all Food & Beverage items** (Kitchen + Bar/Coffee, both Dine-In and Takeout) on **pre-discount Net-of-VAT F&B** ($\text{F\&B Gross} \div 1.12 \times \text{Rate}$, i.e., **10% of VATable Sales** on regular bills).
  - Applies to **Event Door Charge** as a **Non-VAT item** directly on its gross face value ($\text{Door Gross} \times \text{Rate}$, e.g. ₱500 + ₱50 = ₱550).
  - Strictly excludes **Corkage Fee**.
- **Senior Citizen, PWD & Custom/Promo Discounts:**
  - **Senior/PWD:** Retains the internal 2-step statutory formula ($\text{Base} = \text{Gross} / 1.12$, $\text{20\% Disc} = \text{Base} \times 0.20$, $\text{Payable} = \text{Base} - \text{20\% Disc}$) on eligible F&B items (excluding Door Charge) and records the full gross-to-payable reduction (`Gross - Payable`) so `Items Subtotal - Total Discount + Corkage + Service Charge = Total Due` reconciles to the exact centavo. Requires OSCA/PWD ID and Cardholder Name in `BillSettlementModal`.
  - **Custom / Promo (`%` or fixed `₱`):** Applies strictly to Food & Beverage items (excluding Door Charge and Corkage Fee).
  - **Receipt & Preview Breakdown:** Receipts (`escposBuilder.ts`, `BillThermalReceiptMockup.tsx`, `CheckReceiptInspector.tsx`) print per-item `@ unitPrice`, quantity-multiplied modifier totals, `Items Subtotal`, named `Discount`, `Net After Discount`, `Corkage`, explicit `Service Charge (10% / None)`, `Total Amount Due`, and Payment/Change breakdown.
- **Tab Item Transfer & Split Tab Architecture (`TableItemTransferModal.tsx`):**  
  To handle tables where only certain diners are Senior Citizens / PWDs, waitstaff can either:
  1. **Transfer Items to a Dedicated Tab:** Open `TableActionModal` $\rightarrow$ "Move Items", select lines and quantities, and transfer them in 1 tap to an existing tab or create a new dedicated tab (e.g. "Senior Citizen Tab") via atomic PostgreSQL RPC `transfer_order_items_to_tab`.
  2. **In-Modal Settlement Item Checklist:** In `BillSettlementModal`, toggle "Select specific items for discount" to check off only the senior guest's items, automatically computing the statutory discount on the selected lines while keeping remaining lines at standard VAT-inclusive pricing.
- **Beverage Temperature & Size Combination Matrix Pricing & Dynamic Product Flavor Variants (`public.product_variants`, `public.product_variant_groups`, `public.product_variant_options`):**  
  Specialty coffee, non-coffee beverages (mocktails, cocktails, teas), and food support multi-attribute matrix pricing across Temperatures (`HOT`, `COLD`) and Sizes (`8oz`, `12oz`, `16oz`, `Regular`, `Large`, `Single`, `Double`, or custom labels) combined with single-select mutually-exclusive Flavor options and multi-select add-ons. In the Admin Back-Office (`MenuItemModal.tsx` -> `MenuItemFlavorOptionsSection.tsx`), flavor choices are fully editable, customizable, and reusable across any menu item just like Add-ons: staff can customize the group title (e.g. "Flavor", "Mocktail Flavor", "Choice of Syrup"), toggle Required vs Optional selection, pick from reusable catalog suggestions, edit flavor names and price deltas inline, set pre-selected defaults, and add new custom flavor choices on the fly via a quick "+ Add Custom Flavor" bar. Active lines format as `Drink Name (Flavor · Hot · 12oz)` across Cart, Receipts, Checks, and KDS. Granular Variant Recipe BOM with fallback plus additive flavor depletion executes upon KDS `READY` via `fn_deplete_inventory_on_item_ready()` and restores upon pre-prep cancellation via `cancel_order_item_with_restoral()`.
- **Resold Outside Food Rule:**  
  $$\text{Base Price} = \text{Original Cost} \times 1.20 \quad (\text{fixed locked } +20\% \text{ margin})$$
- **Corkage Fee Rule:**  
  Fixed 20% surcharge toggle applied to customer tabs when outside wine/liquor is consumed.
- **Split Billing by Customer Name:**  
  Tables support multiple independent customer tabs (e.g., Table 4 $\rightarrow$ `Tab: Alice`, `Tab: Bob`). Guests can transfer or settle their own tabs independently.
- **Accountant Back-Office Reconciliation, Multi-Tab Door Charge & Single Store Till Invariant:**
  - **Multi-Tab & Corkage Precision:** PostgreSQL reporting RPCs (`get_financial_summary`, `get_door_charge_ledger`, `get_current_x_reading`, `get_event_door_charge_summary`) expand `ARRAY[tab_id] || COALESCE(group_tab_ids, '{}')` so grouped table settlements attribute Event Door Charges (Band vs. Venue share) and itemized corkage (`c0000001-...`) accurately. Itemized corkage is already inside VATable sales (displayed as a memo line), while only legacy ex-VAT `payments.corkage_amount` adds to the reconciliation waterfall—preventing corkage double-counting in UI and Excel.
  - **Single Store Till & Cutoffs:** Floor checkout, Floor Cash Drawer, and Admin X/Y/Z Readings operate on a unified Store Till (`'main'`), sourcing `opening_float` from `venue_settings.opening_cash_float` and aligning `'main'`/`'consolidated'` Z and Y cutoffs.
  - **Digital Tender Split & Post-Midnight Velocity:** GCash vs. Bank Transfer (QR) are tracked distinctly across PostgreSQL, Dashboard, Financial Overview, Readings, and Excel; `get_channel_and_hourly_sales` emits 24-hour Manila velocity (dynamically rendering `00:00–05:00` jazz service hours) and excludes Door Charge pass-throughs.
  - **Read-Only Accountant Enforcement & Full-Scale Bookkeeping Exports:** Accountant (`Nette`, `role = 'accountant'`) has strictly read-only access to `dashboard`, `sales` (all 5 sub-tabs including `Cashless & QR` and date-scoped `Checks & Reprints`), and `attendance`, enforced at both UI (A4/PDF print and `.xlsx` export only, hiding thermal `print_jobs` writes and Band Payout buttons) and PostgreSQL (`security.assert_pos_admin()` on band payout RPCs). All historical check, trend, and cashless queries paginate past PostgREST's 1,000-row cap and chunk `.in('tab_id', ...)` into 100-UUID batches.

### 5. Inventory Depletion, Supply Chain & Recipe BOM Engine

- **Trigger Point:** Depletion occurs when an item is marked **READY** in KDS (or **SERVED**) via PostgreSQL trigger `trg_deplete_inventory_on_item_ready` on `public.order_items`. This ensures stock drops precisely when kitchen/bar stations fulfill preparation rather than at initial dispatch, guarded by `is_depleted = false` to strictly prevent double-depletion.
- **Cancellation Restoral:** If an order item is cancelled before preparation starts, depleted stock is automatically restored to the active inventory ledger (`CANCEL_RESTORE`).
- **Non-Blocking Orders Invariant & Soft Alerts:** When required raw ingredient stocks drop to or below minimum par alert levels (`min_alert_level`) or reach 0/negative, the system displays soft visual warnings (amber for low stock, red for depleted) on POS cards and fires real-time alerts across terminals and the Buzzout feed without blocking server orders (allowing negative inventory tracking until shipments are checked in).
- **Velvet Ledger Inventory Hub & Grocery Run (`?mode=grocery`):** Consolidated 4-tab hub (`Stock`, `To Buy`, `Suppliers`, `Activity & Audits`) with compressed WebP grocery reference photos (`inventory-images` bucket), `grocery_note`, `target_stock_level` reorder math, live Weighted MAC previews, recipe-dependency delete guards, Auto-86 sync on counts/stocktakes, and a staff PIN-gated mobile `?mode=grocery` shopping view.
- **Recipe BOM Units:** Precise measurements (`g`, `ml`, `pcs`, `shots`) defined per menu item in `product_ingredients` with conversion factors to stocking units.
- **Hierarchical Modifier Groups:** Reusable and product-level modifier groups enforce `min_selections`, `max_selections`, and `is_required` constraints. Modifiers declare explicit inventory deltas (e.g., Oat Milk Swap deducts +200ml oat milk).
- **Dual Packaging Depletion:** Packaging goods (`PACKAGING` inventory category) can be bound to item recipes or automatically decremented on Takeout/Online Delivery orders.
- **Suppliers & Moving Average Cost (MAC):** Shipments update item stock and recalculate unit cost via the Weighted Moving Average Cost formula.
- **Physical Stocktake & Variance Auditing:** Cycle counts record Expected vs Actual quantities, calculate financial loss, and post atomic adjustments (`STOCKTAKE_ADJUST`) to the immutable ledger.
- **Waste & Spillage Logging:** Losses due to drops, expired ingredients, prep errors, or customer returns are logged to overhead expenses with standard reason codes.

### 6. Two-Print Thermal Printing Workflow

Printing is handled via a dedicated Linux PC running ESC/POS USB drivers:

1. **Order Dispatch Slip (Runner Chit):** Auto-prints upon tapping "Send Order" (checklist, customer name, destination table/tag, clean normalized [BAR] / [KITCHEN] station badges) to clip to the serving tray.
2. **Customer Payment Receipt:** Prints upon payment settlement (itemized breakdown, taxes, payment method).
3. **Sales & Transactions Executive Reporting Suite:**
   - **Tab 1 (Financial Overview):** Real database analytics filtered by dynamic timeframe (Daily/Today, WTD, MTD, YTD, Specific Day) and fulfillment station (`ALL`, `CAFE_AREA`, `BAR_AREA`, `TAKEOUT_COUNTER`, `GRAB_FOOD`), powered by live `HourlySalesVelocityChart` (day-part revenue pacing & peak hour tracking), `PaymentTenderMixBar` (Cash, Card, Digital Wallet, Delivery mix), multi-channel revenue distribution, and 1-click executive Excel workbook generation (`exportFinancialOverviewToExcel`) & publication-grade A4 document printing.
   - **Tab 2 (Checks & Reprints):** Live database audit trail (`checksApi.fetchSettledChecks`) joining `payments`, `tabs`, `tables`, and `order_items`, with channel filter pills (All, Dine-In, Takeout, Online Delivery), instant search query, itemized check inspector with full line-item tax/service charge breakdown, dual-mode reprint (ESC/POS thermal print queue + browser print/PDF receipt), and full checks register spreadsheet export (`exportChecksRegisterToExcel`).
   - **Tab 3 (X-Y-Z Shift Readings):** Interim mid-shift non-destructive audit (X-Reading), cashier shift handover with denomination counter & staff signature blocks (Y-Reading), and official end-of-day fiscal settlement with sequential Z-number counter (Z-Reading) in Admin Back-Office (`PIN: 9999`), supported by drawer waterfall, variance trend graphs, searchable & till-filtered historical archives, 80mm ESC/POS thermal printing, and publication-ready A4 document layout.
   - **Tab 4 (Online & Cashless Payments):** Dedicated digital tender reconciliation ledger (`AdminCashlessTransactionsView.tsx`) tracking GCash, Maya, QRPH, Card, and Bank Transfers. Surfaces 4-digit reference numbers with 1-tap clipboard copying, channel breakdown KPIs, live Supabase Realtime synchronization, line-item order inspector, thermal receipt reprint triggers, and 1-click executive Excel workbook export (`exportCashlessRegisterToExcel`).
4. **Dedicated Hardware Print & Cash Drawer Station (`?mode=printer`):** Standalone browser tab running on the counter PC physically connected to the 57mm/80mm USB thermal printer and RJ11 cash drawer. Listens to all venue print jobs in real-time via Supabase Realtime CDC, translates payloads to raw binary ESC/POS streams (`escposBuilder.ts`) with high-contrast bitonal official brand logo lockup raster graphics (`GS v 0` from `monks-dream-logo-lockup.png`, stacked brand letters + jazz emblem), full business header (`JAZZ BAR AND CAFE`, `Mobile: +63 917 833 3445`), dual-width paper support (**57mm Compact Roll (Default)** at 32 columns with 360×120px logo, and **80mm Standard** at 48 columns with 480×160px logo), rich item lines with beverage variant specs (`Hot - 12oz`), modifiers, prep notes, Philippine 12% VAT breakdown (VATable Sales, VAT Amount, VAT-Exempt Sales), Senior/PWD acknowledgment block, and statutory `"THIS IS NOT AN OFFICIAL RECEIPT"` / `"YET"` notice with strictly printable ASCII sanitization. Communicates via dual-mode direct WebUSB (Bulk OUT endpoints with Printer Class 07 prioritization) and WebSerial (Virtual COM / CH340 / FTDI / CDC-ACM) with hardware binding persistence (`vendorId`, `productId`, `serialNumber`), peripheral isolation protecting mice, keyboards, and flash drives, and real-time hotplug reconnection watchdog (`webSerialPrinter.ts`, `webPrinterTransport.ts`). Automatically pops the physical cash drawer solenoid on cash payments and till operations, and uses Web Locks leader election to prevent duplicate printing across duplicate tabs. Includes pre-payment bill statement printing ("Guest Check", `job_type: 'BILL_STATEMENT'`, `*** UNPAID — PLEASE PAY AT CASHIER ***`) from the Bill Settlement Modal without cash drawer kicks, interactive 1-tap paper width switcher (`57mm Compact (Default)` vs `80mm Standard`) in both `BillThermalReceiptMockup.tsx` and `HardwareStationTelemetryCards.tsx`, and universal cross-round item aggregation (`aggregateReceiptItems`) across all receipt outputs (mockup preview, settled receipts, pre-bills, and reprints).

---

### 7. Feature-First Modular Architecture (250–350 LOC Invariant)

To ensure token efficiency and prevent maintenance degradation:

- **Feature-First Organization:** Capabilities are organized under `frontend/src/features/<capability>/` with explicit folder responsibilities (`presentation/`, `application/`, `domain/`, `data/`).
- **Feature-Owned Application Stores:** State stores and API clients are directly owned and exported by their respective feature modules (e.g., `frontend/src/features/orders/application/useOrderStore.ts`), eliminating redundant facade layers.
- **250–350 LOC Standard:** Maintain a target ceiling of 250–350 physical lines per file, separating views, state, and domain logic cleanly.
- **Admin Console & Operations Command Center:** Manager console (`role: 'admin'`, PIN `9999`) provides real-time telemetry (sales in ₱, hourly curve, best sellers, station ticket turnarounds, and needs-attention alerts) with full sidebar access to Inventory MAC Hub & restock intake, Recipe BOM (+20% outside food rule), Staff attendance & bonuses, Station KDS monitoring, Checks history, and interactive slide-over Team Chat.
- **Tablet Team Chats & Inter-Station Comms:** Unified 2-column communication workspace (`features/chat`) directly persisted to Supabase PostgreSQL (`chat_conversations`, `chat_participants`, `chat_messages`), featuring zero mock data at runtime, Supabase Realtime synchronization across all stations, Messenger-style auto-scrolling with smart bottom anchoring and jump pills, 1-on-1 staff Direct Messages, pinned shift announcements (allergies/briefings), and POS system alert card streaming across Floor POS, KDS tablets, and Admin.
- **Dropdown-First Visual Declutter & Phone-to-Desktop Responsiveness:** Every operational screen (`WaiterCashierScreen`, `FloorWorkspaceView`, `UnifiedKdsScreen`, `FohRunnerScreen`), modal (`OrderEntryModal`, `TableActionModal`, `BillSettlementModal`), and Admin Back-Office view uses the shared `PosDropdown` primitive (`features/shared/ui/PosDropdown.tsx`) to consolidate sub-tab bars, category/channel/status filter pill walls, and multi-button action bars into clean 48px+ dropdown triggers, scaling smoothly down to ~360px mobile viewports.

---

### 8. Zero-Contradiction SSOT Architecture & Atomic Settlement Cascade

To guarantee that Floor POS, Station KDS, Cashier Settlement, and Admin Dashboard never show contradictory states or ghost tickets:

- **Single Source of Truth (SSOT):** PostgreSQL is the authoritative record. Active tickets across KDS boards and Admin Telemetry strictly require `tabs.status = 'OPEN'` and `orders.status IN ('OPEN', 'IN_PREPARATION')`.
- **Gapless Transactional Receipt & Bill Serials & Deletion Protection (`public.serial_counters`):** `next_receipt_serial()` (`MD-xxxxxx`) and `next_bill_serial()` (`BILL-xxxxxx`) increment a row-locked transactional table (`public.serial_counters`) instead of non-transactional sequences, ensuring failed/rolled-back checkouts never leave skipped receipt numbers. `payments.tab_id` uses `ON DELETE RESTRICT` alongside `BEFORE DELETE` triggers (`trg_prevent_payment_delete`, `trg_prevent_settled_tab_delete`) so settled tabs and payment rows cannot be deleted without explicit maintenance override (`app.allow_financial_maintenance = 'true'`).
- **Atomic Settlement Cascade & Off-Premise Handoff:** In PostgreSQL RPC `settle_tab_and_record_payment`, settling a dine-in tab atomically sets `tabs.status = 'BILLED'`, cascades `orders.status = 'COMPLETED'`, and sets un-served `order_items.status = 'SERVED'`. For prepaid Takeout orders settled at the counter before preparation finishes, `p_keep_open_for_prep = true` records the payment, cash drawer ledger entry, and receipt print job while keeping `tabs.status = 'OPEN'` and KDS items active until collected (`complete_off_premise_tab`). Unpaid (`DUE`) takeout orders enforce payment collection via `BillSettlementModal` (`Pay Now` / `Pay & Collect`) before collection.
- **Authoritative Table Occupancy & Auto-Healing:** Physical tables are occupied if and only if they have an active `OPEN` tab. The database trigger `trg_sync_table_occupancy` continuously reconciles `tables.is_occupied`, the Admin Telemetry engine auto-heals desynced tables, and managers have an emergency `admin_force_release_table` action in Floor Layout View.
- **Event-Driven Real-Time Multi-Subscriber Sync & 3-Tier Zero-Manual-Refresh Engine:** `RealtimeGateway` (`features/shared/infrastructure/realtime.ts`) multiplexes `pos_global_sync` (`postgres_changes` + `pos_sync_broadcast` with `broadcast: { self: true }`) across `useOrderStore`, Floor POS (`FloorWorkspaceView`), and all Admin Back-Office hubs (`AdminBackOfficeScreen`, `AdminTableLayoutView`, `AdminStaffView`, `AdminAttendancePayrollView`, `AdminRecipesView`, `AdminInventoryView`). Supported by a 3-tier resilient sync engine: 1. Sub-second WebSocket CDC push; 2. Instant tab wake / focus revalidation (`useWindowVisibilitySync`); 3. Silent 10-second background self-healing heartbeat polling loop. All order, table, KDS ticket, runner card, and Admin station turnaround timers (`MM:SS` / `H:MM:SS`) tick live every second from server `created_at` / `opened_at` ISO timestamps via `features/shared/utils/elapsedTime.ts`.
- **Station Telemetry Metrics & Offline Station Invariants:** Station fulfillment turnaround time (`avgTicketTime`) strictly reflects the average duration of completed/fulfilled orders during the current operating shift (or `'Idle'` when 0 fulfilled orders exist), never conflating in-flight queue wait times with historical fulfillment. When active tickets exist on an **Online** station, in-flight queue elapsed times tick live every second under the active queue (`Live: MM:SS`). When a station is **Offline** (no staff clocked in or workstation heartbeat within 5 minutes), live timers are strictly halted, queued items display as standby (`Queued (Offline)`), and `useLiveNow` avoids unnecessary CPU ticking. Stale unbilled orders and tabs from prior operating days are automatically reconciled and cancelled during the 6:00 AM operating reset via `reconcile_stale_open_orders()`, preventing prior-day tickets from polluting live shift metrics.

### 8. Event Logistics, Visual Calendar Hub & Door Charge Split

- **Visual Multi-View Calendar:** Administrators can schedule and manage live performances, guest musicians, and tasting events across Month Grid (with visual hero poster thumbnail cards and showtimes inside day cells), Week Schedule (with hourly timeslots, sound check blocks, and performance banners), and chronological Agenda list view.
- **Stage Run-of-Show & Logistics Checklist:** Captures event title, date, start/end time, artist/band lineup, genre, hero poster upload (stored in bucket `event-posters`), and backstage checklist (sound check schedule, backline/audio gear requirements, reserved VIP tables, and hospitality rider requests).
- **Event Door Charge & Artist Revenue Split:** Events support configurable cover admission fees (`door_charge_amount`) with revenue splitting:
  - **Split Modes:** **Percentage Split** (e.g. 50% Artist / 50% Venue) or **Flat Amount per Ticket** (e.g. ₱200 Artist / ₱100 Venue).
  - **Automatic Calculation & Cart Pre-fill:** When opening table tabs during an active event (`OpenTableTabModal.tsx`, `OpenTableDirectModal.tsx`), POS displays a 1-tap `[✓] Add Door Charge (₱{amount} × {guests})` toggle that prepopulates the order cart.
  - **Admission Fee Tax Rules:** Legal 12% VAT inclusive, 0% service charge, and strictly exempt from Senior Citizen / PWD discounts.
  - **Payout Settlement:** `EventDetailModal` tracks live door charge tickets sold, gross collections, artist share, and venue net, backed by a 1-tap "Mark Artist Paid" payout settlement flow in PostgreSQL (`settle_artist_door_charge_payout`).
- **Public Read-Only Live Link (`?mode=events`):** Standalone web route for musicians, staff, and guests allowing real-time calendar viewing without POS login. Synchronized reactively via Supabase Realtime (`venue_events`), with 1-click `.ics` iCalendar download and dedicated `@media print` layout for high-contrast printable gig sheets.
- **Floor & Back-Office Awareness:** Floor POS command bar (`UnifiedCommandBar.tsx`) and Admin Dashboard (`AdminDashboardView.tsx`) render a live "Tonight at Monk's Dream" banner with artist details, showtime, and sound check status when an event is scheduled today.

### 9. Station KDS Real-Time Item Voiding, Alerts & Auto-Dismissal

- **Zero Silent Drops:** When an item or ticket is voided/cancelled from the Floor POS or KDS, the ticket transitions to `stage: 'cancelled'` and renders a high-visibility crimson card (`CANCELLED / VOIDED — DO NOT PREPARE`) with the cancellation reason (Spill, 86, Walked Away, Mistake).
- **Audio-Visual Urgency Chime:** Cancellation broadcasts via `pos_sync_broadcast: 'item_voided'`. Active KDS screens play a descending urgency chime (`playCancellationChime`) and display high-priority error toasts.
- **Station In-Line Voiding & Restoral:** Baristas and chefs can void items (via inline `✕`) or entire tickets using `KdsVoidModal`, triggering recipe inventory restoral (`cancel_order_item_with_restoral`).
- **Timed Alert Dismissal:** Cancelled alert cards auto-dismiss after 30 seconds or via immediate "Dismiss Cancelled Alert" tap.

### 10. Cashless QR Payment Lifecycle & 4-Digit Reference Tracking

- **Dynamic Multi-Channel QR Management:** Managed in Admin Back-Office (`AdminSettingsView.tsx` -> `AdminQrPaymentManager.tsx`) backed by `public.venue_qr_payment_channels` and Supabase Storage bucket `payment-qr-codes`. Administrators can upload custom QR codes, enter Account Name and Account/Mobile Number, and toggle channels active/inactive for GCash, Maya, Bank Transfer (BPI, BDO, UnionBank), and QRPH.
- **Tablet Floor Checkout UX (`BillSettlementModal.tsx` & `FullscreenQrModal.tsx`):** When selecting "GCash / Maya QR Wallet", the modal renders horizontal channel selector pills, a high-contrast scannable QR card, and a 1-tap **"Show to Guest (Full Screen)"** expander that opens a dedicated, high-contrast modal displaying the exact amount due and scannable QR code for guest phones.
- **Strict 4-Digit Reference Verification:** Settlement requires inputting the last 4 digits of the payment confirmation reference number (`/^\d{4}$/`). The "Confirm Payment" button remains strictly disabled until exactly 4 digits are entered.
- **End-to-End Downstream Audit & Receipts:** The payment channel and reference number are saved in `payments` (`payment_channel`, `reference_number`), printed on ESC/POS thermal chits (`GCash (Ref: #8921)`), and indexed in Checks History (`ChecksHistoryView.tsx`) with instant reference search.

---

## 🗺️ System Topology

```
                  ┌──────────────────────────────────────────────────┐
                  │       Multi-Channel POS Intake (Tablets)         │
                  │  [Dine-In Tables]  [Takeout]  [Grab/Foodpanda]   │
                  └─────────────────────────┬────────────────────────┘
                                            │
                                            ▼
                  ┌──────────────────────────────────────────────────┐
                  │            Supabase BaaS / Postgres              │
                  │   Realtime WebSockets, Row-Level Security, Auth  │
                  └─────────────┬──────────────────────┬─────────────┘
                                │                      │
                 Beverages / Bar│                      │Food / Kitchen
                                ▼                      ▼
                    ┌──────────────────────┐┌──────────────────────┐
                    │  Barista / Bartender ││ Kitchen Chef Station │
                    │   Station KDS (Tab)  ││   Station KDS (Tab)  │
                    └───────────┬──────────┘└──────────┬───────────┘
                                │                      │
                                └───────────┬──────────┘
                                            │ Items Marked READY
                                            ▼
                                ┌──────────────────────┐
                                │  FOH Runner / Buzzout │
                                │   Tablet Expediter   │
                                │   (station:foh_runner)
                                └───────────┬──────────┘
                                            │ Auto-print dispatch
                                            ▼
                                ┌──────────────────────┐
                                │ ESC/POS USB Printer  │
                                │   Thermal Station    │
                                └──────────────────────┘
```

---

### 8. Real Station Turnaround & Table Turnover Hub (`AdminStationsView.tsx`)

- **Authoritative Turnaround Timing:** Station fulfillment turnaround time is tracked from order placement (`created_at`) until items are marked delivered to the table (`order_items.delivered_at` set via `trg_set_order_item_delivered_at` upon runner handoff / "Deliver to Table"). If unserved at billing, tab settlement (`settle_tab_and_record_payment`) atomically freezes timing via `delivered_at = now()`.
- **Table Turnover Dwell Tracking:** Measures guest table dwell duration from tab opening (`tabs.created_at`) to settlement (`tabs.updated_at` / `payments.created_at`).
- **Timeframe Filtering:** Switchable between **Today (Daily)**, **Yesterday**, **This Week**, and **This Month**.
- **Manager Shift Baseline Reset:** Gated by 4-digit Manager PIN `9999` (`reset_station_turnaround_metrics`). Stores `station_metrics_reset_at` in `venue_settings` so counters restart fresh for the active service rush while preserving all historical data in PostgreSQL, complete with a "Show Full Day" / "Clear Baseline" toggle.
- **Executive Overview Header:** Displays Average Table Turnover Time, Total Tables Turned, Overall On-Time Fulfillment SLA %, and Total Completed Orders alongside active in-flight tickets.

---

### 10. Minimalist Admin Dashboard & Centered Header System (`AdminDashboardView.tsx` & `AdminHeader.tsx`)

- **Strict 3-Color Hierarchy:** Decluttered visual design anchored by Cashmere Stone canvas and Warm Alabaster surfaces (`#EFECE6`/`#F7F5F2`), Deep Espresso (`#1A1617`) for high-contrast typography, and Monk's Velvet Wine (`#810021`) for emphasis, primary metrics, active pills, and progress meters. Saturated rainbow cards (clashing blues, emeralds, and purples) are eliminated.
- **Centered Top Bar with Subtitle Stripping (`AdminHeader.tsx`):** Header eliminates left-side title/subtitle text clutter across all admin screens, centering a sleek active view breadcrumb while right-aligning clock, mode toggle, floor switch, profile, and logout actions.
- **Non-Blocking Slow Connection Telemetry (`useNetworkLatency.ts`):** Monitors roundtrip latency and online events, gracefully displaying a non-intrusive `Slow connection` pill in the header when roundtrip exceeds 2,500ms or connection degrades.
- **Event-Driven Zero-Manual-Refresh:** Eliminates manual refresh buttons in favor of continuous real-time CDC updates, backed by an initial skeleton pulse loading state (`DashboardSkeleton.tsx`).

---

### 11. Mobile & Touch Screen Virtual Keyboard Ergonomics Invariant (`useVirtualKeyboard.ts` & `TouchTextInput.tsx`)

- **Anti-Zoom Safeguards:** Handheld devices (iPads, Android tablets, iPhones) auto-zoom when tapping inputs with font-size < 16px. The application strictly enforces `font-size: 16px` across all inputs, paired with hardened viewport metadata (`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content`) and an automated `focusout` scroll-reset listener in `App.tsx` ensuring zero page displacement or persistent zoom.
- **Dynamic Virtual Keyboard Clearance & Auto-Scroll (`useVirtualKeyboard`):** Reactively monitors `window.visualViewport` dimensions to calculate real-time on-screen keyboard height (`keyboardHeight = window.innerHeight - visualViewport.height`). When active on touch devices, modals (`AdminModal`, `BillSettlementModal`, `OpenTableTabModal`, `TableItemTransferModal`, `OrderModifierModal`, `NewTakeoutModal`, `CashDrawerActionModal`, `OnlineDeliveryModal`) dynamically apply bottom breathing clearance (~32px buffer) and smoothly auto-scroll focused inputs into center view without obscuring form fields or primary submit buttons.
- **Touch Ergonomics & 1-Tap Clear Affordance:** All touch inputs maintain ≥48px minimum touch targets. Single-line fields (Menu Search, Customer Names, Reference Numbers, Senior IDs) provide an inline 1-tap Clear ("✕") button when populated; multi-line textareas (Special Preparation Notes, Waste & Packaging Notes) provide a discreet top-right "✕ Clear" badge. Tapping modal backdrops automatically dismisses the software keyboard.

---

### 12. Floor Grid Tablet Expansion & 3-Color Minimalist Modal System (`FloorWorkspaceView.tsx`, `TableCard.tsx`, Floor Modals Suite)

- **Tablet Table Card Expansion:** Handheld tablets and touch terminals (768px–1139px) enforce 2 columns with a minimum 320px card constraint, expanding cards to ~360px–450px width. Table names (`displayName`) and live timers render completely with zero truncation or text clipping. Laptops/desktops scale to 3–4 columns with ample card width.
- **3-Color Minimalist System (#810021, Cashmere Stone, Deep Espresso):** All floor modals (`OrderEntryModal`, `OrderModifierModal`, `OrderCartSidebar`, `BillSettlementModal`, `TableActionModal`, `OpenTableDirectModal`, `OpenTableTabModal`, `TableItemTransferModal`, `TableTransferModal`, `NewTakeoutModal`, `OnlineDeliveryModal`, `DoorChargeEditorModal`, `TableActionVoidModal`, `CustomerBillModal`) strictly adhere to the 3-color palette: Cashmere Stone canvas and Warm Alabaster surfaces (`#EFECE6`/`#F7F5F2`), Deep Espresso typography (`#1A1617`), and Monk's Dream Velvet Wine (`#810021`) for emphasis, active states, and primary CTAs. Explanatory microcopy, step wizards, and multi-color status clutter are eliminated in favor of clean, self-evident UI.
- **Tablet Responsive Ergonomics & Compact Screen Support (`height < 520`, e.g. 768×425):** Checkout modals adaptively stack on portrait tablets (<900px width) while expanding into 2 columns on landscape tablets (≥900px); table transfers operate on a rapid single-screen grid; and all touch targets maintain ≥48px with anti-zoom 16px inputs. On compact viewports (`height < 520` or `width < 900`), `BillSettlementModal` switches the total card into a 36px sleek banner and hides the thermal preview to give 100% width to payment forms. Split-tender digital wallets feature inline channel pills and a 1-tap "Show QR" button driving `FullscreenQrModal`. Waiters can present a dedicated full-screen bill modal (`CustomerBillModal.tsx`) directly to guests tableside before settlement or from the checkout dialog.

---

### 13. Code-Splitting, Lazy-Loading & Scoped Realtime Subscriptions (`App.tsx`, `realtimeSubscriptionScope.ts`, `ScreenLoadingFallback.tsx`)

- **Route-Level Code-Splitting & Cold-Boot Bundle Optimization:** Heavy Back-Office consoles (`AdminBackOfficeScreen`), public flyers (`PublicEventCalendarScreen`), hardware print stations (`HardwarePrintStationScreen`), and standalone timeclock kiosks (`TimeclockKioskScreen`) are lazily evaluated via `React.lazy()` with `<Suspense fallback={<ScreenLoadingFallback />}>`. Eager barrel re-exports from `features/printer`, `features/events`, and `features/auth` are eliminated, decoupling ~651KB of administrative UI and specialized hardware drivers from floor tablets and handheld terminals.
- **Dynamic SpreadsheetML Exporter Imports:** Spreadsheet generation engines (`readingExcelExport.ts`, `exportFinancialAndChecks`, `exportTrendsReport`, `exportEventsSchedule`) are dynamically loaded via `await import(...)` inside export trigger functions (`handleExportChecksExcel`, `handleExportExcel`), ensuring floor terminals and KDS check histories do not load XML generators into memory until the user taps export.
- **Scoped Realtime Channel Subscriptions (`getRealtimeSubscriptionPlan`):** Unauthenticated login screens and dedicated headless kiosks (`?mode=printer`, `?mode=timeclock`) never open orders CDC, team chat, or presence subscriptions. Public flyer mode (`?mode=events`) subscribes exclusively to public `venue_events`, preventing orders and financial publications from leaking to public devices. Full order CDC, chat channels, venue settings, and presence tracking initialize strictly when `currentUser && !isHeadlessMode` is evaluated.

---

### 14. Dynamic Menu Categories, Smart Lucide Icon Resolution & Realtime Floor POS Synchronization (`OrderCategoryBar.tsx`, `orderCategoryResolution.ts`, `useOrderEntryController.ts`, `OrderMenuItemGrid.tsx`)

- **Universal Dynamic Categories:** Floor POS Order Entry modal (`OrderEntryModal.tsx`) dynamically loads all custom categories created in Admin Back-Office (`categories` PostgreSQL table) via `menuApi.getCategories()` (sorted by `sort_order` ASC then `name` ASC). Merges seamlessly with active products via `buildDynamicCategories()`, preventing custom category lock-in.
- **Smart Lucide Icon Mapping (`resolveCategoryIcon`):** Automatically maps category keywords across name and slug to appropriate Lucide SVG icons (Coffee for espresso/teas, Beer for ales/drafts/ciders, Wine for cocktails/spirits/liquor, GlassWater for sodas/juices/mocktails, Pizza for pasta/pizza/mains, Cake for desserts/pastries/bakery, Ticket for door charges/admissions, UtensilsCrossed for small bites/plates/tapas, and Utensils as fallback).
- **Live Realtime CDC Sync:** Order entry registers real-time Supabase subscriptions (`onCategoryChange`, `onProductChange`, `onPosSyncNeeded`) while open, instantly synchronizing category and menu modifications from other terminals without requiring modal reloads or page refreshes.
- **Informative Empty State UX:** When a category contains no items or search returns 0 results, `OrderMenuItemGrid` renders an informative branded empty state with clear guidance ("No menu items in this category yet" / "No dishes or drinks match...") and a 1-tap "Clear Search" button instead of a blank screen.

---

### 15. Async Action Protection, Debounce Cooldown & Loading UX Invariant (`PosActionButton.tsx`, `useAsyncAction.ts`, `useKeyedCooldown.ts`, `inFlightDedupe.ts`, `AdminModal.tsx`)

- **Ref-Lock & In-Flight Deduplication:** Heavy async operations (network mutations, database saves, thermal print jobs, Excel exports, voids, attendance adjustments) use `useAsyncAction` and `dedupeInFlight(key, fn)`. Synchronous `useRef(false)` locks prevent double-invocation before React re-renders, and concurrent triggers share the existing in-flight promise.
- **Standard Button Loading UX (`PosActionButton`):** Enforces 48px minimum touch targets, 16px minimum font size (anti-zoom), Velvet Ledger palette (`primary`, `secondary`, `danger`, `ghost`), inline `ActivityIndicator` (wine or cream), tactile press feedback, and optional contextual `loadingLabel` (e.g. `'Saving…'`, `'Recording…'`, `'Voiding…'`).
- **Modal Busy Lockdown (`isBusy` / `isSubmitting`):** Modals (`AdminModal`, `ConfirmationModal`, `CashDrawerActionModal`, `NewTakeoutModal`, `OnlineDeliveryModal`, `OpenTableTabModal`, `OpenTableDirectModal`, `TableActionVoidModal`, `CreateEditEventModal`, `EventDetailModal`) lock out backdrop pressable dismiss, top-right `✕` buttons, and Android `onRequestClose` while operations are in flight.
- **Optimistic Action Cooldown (`useKeyedCooldown`):** Fast ticket/board interactions (KDS start/ready/recall/dismiss, runner handoffs, takeout/delivery queue actions) enforce a 500ms synchronous cooldown per item/ticket ID to eliminate double-tap race conditions without blocking snappy optimistic UI.
- **Event Hydration & Race Elimination (`useEventStore`, `EventCalendarShell.tsx`, `TodaysEventBanner.tsx`):** Initial event queries display Velvet Ledger skeleton pulses and indicators. Table opening modals verify `hasLoadedOnce` before reading active events, eliminating zero cover-charge race conditions.

---

## 📚 Related Documentation

- Architecture & File Tree Map: [AGENTS.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/AGENTS.md)
- Implementation Roadmap: [PHASES.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/PHASES.md)
- Developer Onboarding & Commands: [CONTRIBUTING.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/CONTRIBUTING.md)
