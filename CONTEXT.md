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

## 📋 Detailed Feature Invariants & Specifications

- **Sales, Estimated 12% VAT (Pre-BIR) & RA 11360 Service Charge Reconciliation (`SalesReconciliationCard.tsx`, `AccountingTerminologyModal.tsx`, `financialSummary.api.ts`, `get_financial_summary`):** Admin and Accountant (`dashboard`, `sales`, `attendance`) both view the full mobile-responsive reconciliation waterfall (`Total Collected = Net Sales (Ex-VAT) + Est. 12% VAT + Service Charge (+ Corkage)`), assuming VAT-inclusive menu pricing (`÷ 1.12` extraction on regular sales; Senior/PWD segregated as VAT-exempt) while keeping customer receipts Non-BIR (`TODO(BIR)`). Displays itemized Discounts (Senior/PWD, Promo/Custom, House Comps), Corkage & Tips, Cafe vs. Event Service Charge, SC capture rate, and RA 11360 100% Employee Pool total, mirrored in A4 Printable Reports and `exportFinancialOverviewToExcel`.
- **Unified Floor Waiter & FOH Server Integration:** The dedicated physical runner tablet is eliminated. Floor Waiters and Cashiers operate both Table POS and Front-of-House pass staging directly on their terminal via the **"FOH"** navigation tab (`WaiterCashierScreen.tsx`). The terminal automatically reports the `p_station_key: 'runner'` heartbeat to PostgreSQL while logged in, receives audio-visual buzzout chimes/toasts when dishes and drinks are ready, and manages round deliveries and handoffs. The standalone `foh_runner` role is consolidated into `waiter`.

- **Mobile & Touch Screen Virtual Keyboard Ergonomics Invariant (`useVirtualKeyboard.ts` & `TouchTextInput.tsx`):** Handheld tablets (iPads, Android tablets), mobile phones, and touch counter PCs strictly enforce native-grade touch keyboard ergonomics across all text inputs: 1. **Anti-Zoom Enforcement:** WebKit/iOS Safari auto-zooms whenever any form input has a font-size < 16px. All `input`, `textarea`, and `select` elements strictly enforce `font-size: 16px` minimum across Tailwind, StyleSheet, and global CSS (`global.css`), coupled with hardened viewport metadata (`width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover, interactive-widget=resizes-content`) and an automated blur scroll-reset listener in `App.tsx` ensuring zero page displacement or persistent zoom. 2. **Dynamic Virtual Keyboard Clearance & Auto-Scroll (`useVirtualKeyboard`):** Reactively monitors `window.visualViewport` dimensions to calculate real-time on-screen keyboard height (`keyboardHeight = window.innerHeight - visualViewport.height`). When active on touch devices, modals (`AdminModal`, `BillSettlementModal`, `OpenTableTabModal`, `TableItemTransferModal`, `OrderModifierModal`, `NewTakeoutModal`, `CashDrawerActionModal`, `OnlineDeliveryModal`) dynamically apply bottom breathing clearance (~32px buffer) and smoothly auto-scroll focused inputs into center view without obscuring form fields or primary submit buttons. 3. **Touch Ergonomics & 1-Tap Clear Affordance:** All touch inputs maintain ≥48px minimum touch targets. Single-line fields (Menu Search, Customer Names, Reference Numbers, Senior IDs) provide an inline 1-tap Clear ("✕") button when populated; multi-line textareas (Special Preparation Notes, Waste & Packaging Notes) provide a discreet top-right "✕ Clear" badge. Tapping modal backdrops automatically dismisses the software keyboard.
- **User-Centered Bill Settlement, Explicit Service Charge Prompt, Monitoring-Only Operating Mode & Receipt VAT Toggle (`taxAndDiscountCalculator.ts`, `BillServiceChargeSection.tsx`):** 1. **Cafe Mode vs. Event Mode (Monitoring Only):** `venue_settings.operating_mode` (`'CAFE' | 'EVENT'`) is strictly a revenue-tagging and monitoring dimension (with 6:00 AM auto-reset and event door charge support); it does not alter service charge rates or item eligibility. 2. **Explicit Service Charge Prompt at Settlement:** Pre-settlement screens (`OrderCartSidebar`, `TableActionModal`, `TableCard`) show Items + Corkage only without assumed SC, while `CustomerBillModal` ("View Bill") provides an optional SC preview toggle. Inside `BillSettlementModal`, staff must explicitly select **"No Service Charge (0%)"** or **"With Service Charge (10%)"** (`venue_settings.service_charge_rate`, neither pre-selected; waived on 100% House Comp) before confirming or printing. When "With Service Charge" is selected, F&B items use **pre-discount Net-of-VAT F&B (`fnbItemsGross ÷ 1.12`)** (10% of VATable Sales on regular bills) and **Event Door Charge (Non-VAT)** uses its gross face value (`500 + 50`), excluding Corkage Fee. 3. **Senior Citizen / PWD & Promo Discount Precision:** Senior/PWD retains the internal 2-step calculation (`/ 1.12` then `20%` off) on eligible F&B items, recording the full gross-to-payable statutory reduction (`seniorDiscountAmount`) so `Items Subtotal - Total Discount + Corkage + Service Charge = Total Due` reconciles to the centavo. Custom/Promo discounts (`%` or fixed `₱`) apply strictly to F&B items (excluding Door Charge & Corkage). 4. **VAT Segregation & Receipt Toggle (`show_vat_on_receipt`):** `calculateTabBilling` computes `vatableSales`, `vatAmount`, and `vatExemptSales` (including Senior/PWD payable + Non-VAT Door Charge) and stores them on `payments` and `print_jobs` (and reprints preserve stored values via `checkMapper.ts`), while thermal receipt printing is gated by `venue_settings.show_vat_on_receipt`. Receipts (`escposBuilder.ts`, `BillThermalReceiptMockup.tsx`, `CheckReceiptInspector.tsx`) show per-item `@ unitPrice`, quantity-multiplied modifier lines, Items Subtotal, named Discount, Net After Discount, Corkage, explicit Service Charge (`10%` or `None: ₱0.00`), Total Due, and Payment/Change details. 5. **Readings & Financial Reconciliation:** `get_current_x_reading` and `get_financial_summary` separate Service Charge from `net_sales` (`amount - service_charge`) and `gross_sales` (`net_sales + discount_amount`) while keeping `total_tender = SUM(amount)`. 6. **Table Item Transfer & Split Tab (`TableItemTransferModal.tsx`):** Handheld floor tablets allow 1-tap item/quantity transfers to existing table tabs or new dedicated tabs via atomic PostgreSQL RPC `transfer_order_items_to_tab`.
- **Dual-Mode Login & Cryptographic Secret Hashing (`pgcrypto` Bcrypt):** `LoginScreen.tsx` features a dual-mode toggle: 1. **Staff PIN Clock-In:** 4-digit PIN for operational staff (`cashier`, `waiter`, `station_bar`, `station_cafe`, `station_food`, `foh_runner`). Admin accounts are strictly blocked from logging in via PIN alone. 2. **Admin Portal (Password):** Secure Admin login requiring Username/Email and strong password (`authenticate_admin_credentials`). All secrets (`password_hash`, `pin_hash`) are cryptographically hashed in PostgreSQL using `pgcrypto` Blowfish bcrypt (`$2a$10# 🎷 CONTEXT.md — Monk's Dream Jazz Bar System & Business Context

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

, work factor 10) via trigger `trg_hash_user_secrets` and `SECURITY DEFINER` RPCs—never stored or transmitted in plaintext. Floor POS supervisor approvals (`ManagerModeSwitchModal`, `TableActionVoidModal`) verify the 4-digit Manager Override PIN against `pin_hash` via `verify_manager_override_pin`. Default initial admin password: `MonksDream9999!`, default manager override PIN: `9999`.

- **Admin Profile & Security Management (`AdminProfileView.tsx` on route `'profile'`):** Accessible from the Admin Sidebar, Mobile Drawer, and Header/Sidebar profile badges. Features 4 comprehensive cards: 1. **Personal Identity & Profile:** Edit Display Name, Username (`@username` with automatic sanitization stripping `@` and spaces), Job Title, Email, and Phone with live store and real-time CDC sync (`pos_sync_broadcast: 'staff_member_updated'`). 2. **Admin Password Security:** Change password requiring current password re-authentication (OWASP ASVS V2.1.6) with live 4-stage strength meter, mismatch prevention, and Blowfish bcrypt hashing (`$2a$10# 🎷 CONTEXT.md — Monk's Dream Jazz Bar System & Business Context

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

). 3. **Floor Manager Override PIN:** Rotate the 4-digit floor override PIN gated by current admin password verification, auto-broadcasting PIN updates across terminals. 4. **Security & Session Audit Snapshot:** Displays `last_login_at`, `password_updated_at`, `pin_updated_at`, encryption standard (`pgcrypto $2a$10# 🎷 CONTEXT.md — Monk's Dream Jazz Bar System & Business Context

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

), and session termination.

- **Staff Roster & Dedicated Attendance/Payroll Architecture with Admin Payroll Exemption:** Managed in Admin Back-Office under two specialized views to eliminate duplication: 1. **Staff Roster (`AdminStaffView.tsx` on route `'staff'`):** Centralized directory for POS User Accounts (`is_workflow_staff: true`), Non-User Venue Personnel (`is_workflow_staff: false` - Dishwasher, Security, Sound Tech, Musician, Cleaner, Barback), and Administrators (`role: 'admin'`). Role-aware creation and editing dynamically enforce credentials: POS users configure 4-digit PIN and standard daily shift pay (PH baseline ₱645.00); Support staff configure designation preset, timeclock PIN, and daily shift pay; Admin accounts strictly enforce **Payroll Exemption** (`base_daily_rate = 0.00`), requiring an initial portal password (≥8 chars) and 4-digit Floor Manager Override PIN without daily wage overhead. In `EditStaffModal`, Admin roles are locked with direct password reset capability (`admin_reset_user_password`). 2. **Attendance & Payroll Ledger (`AdminAttendancePayrollView.tsx` on route `'attendance'`):** Universal attendance tracking and cost accounting for all venue personnel across any selectable timeframe (Today, Yesterday, Specific Date, This Week, Select Week, This Month, Select Month, All-Time). Surfaces daily punches, worked hours, OT / Shift Bonuses (`addon_pay`), and earned wages (`total_day_pay = base_daily_pay + addon_pay`). Admin users are tracked for presence/hours but their pay is strictly ₱0.00 (`Payroll Exempt`) and completely excluded from Base Wages, Bonus, and Total Staff Payroll sums across UI cards, A4 printable documents (`AttendanceReportModal.tsx`), and Excel workbooks (`readingExcelExport.ts`). Absent/unclocked staff incur ₱0.00 payroll expense.
- **Universal Staff Timeclock Kiosk & Dedicated Attendance/Payroll Architecture with Decoupled POS Login (`TimeclockKioskScreen.tsx` on `?mode=timeclock` & `AdminAttendancePayrollView.tsx` on route `'attendance'`):** Hardware/browser-independent timeclock system running in a standalone tab, modal, or Admin view. 1. **POS Login Decoupled from Attendance:** Workstation authentication (`authenticate_staff_credentials`) and logging out / switching staff (`logout()`) are strictly workstation session operations—they update `users.last_login_at` without mutating or pausing `attendance_records`. 2. **Universal Timeclock Kiosk:** All active personnel—both POS workflow staff and non-POS support personnel (Dishwasher, Security, Sound Tech, Musician, Cleaner)—punch in/out using their Staff ID/Username and 4-digit PIN via `punch_staff_timeclock`. Supports smart toggle and same-day split-shift resume: first punch Clocks In, second punch Clocks Out (accumulating worked hours), and subsequent punches resume the shift while retaining previously accumulated hours. 3. **6:00 AM Asia/Manila Business Day Alignment:** All attendance records and queries calculate business dates based on the 6:00 AM Manila cutoff (`(now() AT TIME ZONE 'Asia/Manila' - INTERVAL '6 hours')::DATE`), keeping late-night service punches aligned across the Timeclock Kiosk, POS, and Admin Attendance Dashboard. 4. **Live Attendance Dashboard & Real-Time Sync:** Punches on the Kiosk immediately broadcast via `pos_global_sync` (`pos:sync_needed`), updating `AdminAttendancePayrollView` in realtime with dynamic elapsed shift hours (`MM:SS` / `H.Mh`) for active staff, 1-click Clock In / Clock Out / Resume Shift overrides, and Admin payroll exemption (`base_daily_pay = 0.00`).
- **Session Inactivity Watchdog, Midnight Policy & Fair Attendance Reconciliation (`useInactivityWatchdog.ts`, `InactivityWarningModal.tsx`, `inactivityPolicy.ts`):** Universal session inactivity watchdog protecting all authenticated POS workstations (Floor POS, KDS, Runners, Admin Console): 1. **Dynamic Policy Window:** 6 hours during daytime operations (6:00 AM – 11:59 PM Asia/Manila), dropping dynamically to 3 continuous hours during late-night service (12:00 AM – 6:00 AM Asia/Manila) to automatically handle abandoned closing sessions. 2. **Interactive 60-Second Warning Modal:** Displays an animated countdown overlay with Web Audio chime and a 1-tap "Stay Signed In" button (resets idle timer and updates `users.last_activity_at`). 3. **Fair Labor Accounting Attendance Auto-Closure:** Upon timeout expiration, calls `auto_clock_out_inactive_user` to mark open attendance shifts as `COMPLETED`. Staves off ghost hours by setting `clock_out_at` strictly to the timestamp of the employee's **last recorded activity** rather than the timeout trigger time, tagging with `[AUTO-OUT: Inactive since <time>]` for audit transparency. 4. **Dual-Layer Server Sweep:** `reconcile_inactive_attendance_shifts()` executes automatically inside `reconcile_operating_mode_6am()` and during background telemetry heartbeats, guaranteeing abandoned shifts are closed even if device battery died or browser was closed. Exempts headless stations (`?mode=printer`, `?mode=timeclock`, `?mode=events`).
- **Dedicated Hardware Print & Cash Drawer Station (`HardwarePrintStationScreen.tsx` on `?mode=printer`):** Dedicated background hardware terminal running in a standalone tab on the counter PC physically connected to the 57mm/80mm USB/Serial thermal receipt printer and RJ11 cash drawer. 1. **WebUSB & Serial Engine with Peripheral Isolation:** Communicates directly with the thermal printer using raw binary ESC/POS byte streams (`escposBuilder.ts`, `webSerialPrinter.ts`, `webPrinterTransport.ts`) via dual-mode WebUSB (Bulk OUT endpoints) and WebSerial (Virtual COM / CH340 / FTDI / CDC-ACM). Strictly prioritizes standard USB Printer Class (`bInterfaceClass: 7`) while skipping and isolating human interface devices (mice, keyboards: Class 03) and flash storage (Class 08). Persists specific printer hardware identifiers (`vendorId`, `productId`, `serialNumber`, and transport) in `localStorage` to ensure auto-reconnection targets exclusively the merchant's bound thermal printer. 2. **Real-Time Hotplug Watchdog & Device Management UI:** Automatically listens to browser `connect` and `disconnect` events (`navigator.usb`, `navigator.serial`) to seamlessly reconnect when the printer is powered on or plugged back in while silently ignoring hotplugging of mice, keyboards, or storage dongles. Surfaces live device management controls across `HardwareStationTelemetryCards.tsx` and `HardwareStationToggleModal.tsx`, including Transport Mode selection (Auto vs WebUSB vs WebSerial), active device hardware ID badges (VID, PID, Bulk EP, Interface), 1-tap "Change Device", and "Forget Pairing" reset. 3. **High-Contrast Bitonal Official Brand Logo Lockup & Dual-Width Paper Support (Default 57mm & 80mm):** Emits centered 1-bit monochrome raster graphic logo lockup (`GS v 0`) extracted from the official brand artwork (`monks-dream-logo-lockup.png`, stacked "MONK'S DREAM" letters + jazz emblem), with adaptive raster resolution and column layouts: **57mm/58mm Compact Roll (Default)** (360×120px logo, 32 columns) and **80mm Standard** (480×160px logo, 48 columns). Followed by business header (`JAZZ BAR AND CAFE`, `Mobile: +63 917 833 3445`), itemized line items with variant descriptors (`Hot - 12oz`), modifiers, customer prep notes, Philippine 12% VAT breakdown (VATable Sales, VAT Amount, VAT-Exempt Sales, Zero-Rated Sales), Senior/PWD statutory signature block, and official `"THIS IS NOT AN OFFICIAL RECEIPT"` / `"YET"` bottom closing with strictly printable ASCII sanitization. 4. **Automatic Cash Drawer Kick:** Fires the thermal printer's RJ11 solenoid pulse (`ESC p 0 25 250`) whenever a Cash payment is settled, or manual till operations (Cash In, Petty Out, Safe Drop, test kick) occur, keeping the drawer closed for kitchen runner chits and cashless QR payments. 5. **Universal Realtime CDC Listener, 2-Second Watchdog & Lazy Auto-Connect (`ensureConnected`):** Subscribes to `public.print_jobs` across all venue devices (waiters, floor POS, KDS, admin shift readings) and `pos_global_sync`. Incorporates a resilient 2-second background polling watchdog (`setInterval`) and lazy hardware auto-connection (`ensureConnected`): when incoming or pending jobs arrive, the print station driver silently re-claims already-plugged-in USB/Serial thermal printers without requiring staff to physically replug the cable. On multiple queued chits, automatically skips stale backlogs and prints exclusively the single most recent chit. 6. **Single-Station Leader Lock:** Uses the Web Locks API (`navigator.locks`) and atomic database locks (`printerApi.claimJob`) to ensure only one active tab drives the printer, preventing double-printing across duplicate tabs. 7. **Pre-Payment Bill Statements & Cross-Round Item Aggregation (`aggregateReceiptItems`, `buildBillStatementBytes`):** Floor POS checkouts allow staff to print an itemized pre-payment bill statement ("Guest Check") directly from `BillSettlementModal.tsx` before customer settlement. Dispatches a thermal print job (`job_type: 'BILL_STATEMENT'`) titled `*** BILL STATEMENT / GUEST CHECK ***` with `*** UNPAID - PLEASE PAY AT CASHIER ***` and total amount due, strictly leaving the cash drawer kick solenoid unpulsed. All receipt representations automatically aggregate duplicate items across rounds into incremented counts (e.g. `2x Cortado`), while preserving separate lines for items with distinct custom notes or modifiers. Thermal receipt mockup (`BillThermalReceiptMockup.tsx`) provides an interactive 1-tap paper width switcher (`57mm Compact (Default)` vs `80mm Standard`) that dynamically previews formatting and saves the preference to `usePrinterStationStore`.
- **Station KDS POS Ordering:** Barista KDS (`UnifiedKdsScreen.tsx`) includes the full shared Floor POS (`FloorWorkspaceView`), Checks History, and the dedicated Bar Cash Drawer. Kitchen KDS strictly omits cash drawer and floor ordering operations (kitchen is KDS, food prep, and checks audit only: Board, Checks, Chat, Alerts). When orders are dispatched from Bar KDS, bar beverages auto-start with `status: 'preparing'`.
- **Floor Grid Tablet Expansion & 3-Color Minimalist Modal System (`FloorWorkspaceView.tsx`, `TableCard.tsx`, Floor Modals Suite):** 1. **Tablet Card Expansion:** Handheld tablets and touch PCs (768px–1139px) enforce 2 columns with a minimum 320px card constraint, yielding ~360px–450px wide cards so table names and live timers are rendered completely without truncation or text clipping. Standard desktop (1140px-1439px) uses 3 columns, and large desktop (≥1440px) uses 4 columns. 2. **3-Color Minimalist System (#810021, Cashmere Stone, Deep Espresso):** All floor screens and modals (`FloorWorkspaceView`, `UnifiedCommandBar`, `TableCard`, `ChecksHistoryView`, `CashDrawerModalView`, `PrinterTerminalScreen`, `SharedAlertsView`, `OrderEntryModal`, `BillSettlementModal`, `TableActionModal`) strictly adhere to the 3-color palette: Cashmere Stone canvas and Warm Alabaster surfaces (`#EFECE6`/`#F7F5F2`), Deep Espresso typography (`#1A1617`), Monk's Dream Velvet Wine (`#810021`) for emphasis, active states, and primary CTAs, with Muted Stone (`#706864`) for secondary metadata. Explanatory microcopy, step wizards, and multi-color status clutter are eliminated in favor of clean, self-evident UI. 3. **Tablet Responsive Ergonomics & Seamless Inline Inspection (`width < 900`):** Checks & Settlement History adapts between small tablets and desktop without modal overlays: screens `< 900px` render an inline receipt inspection view with a prominent `< Back to Checks` header button (eliminating redundant popup modal sheets), while `>= 900px` displays a 40/60 side-by-side split view with a single primary "Reprint Receipt" button. Cash Drawer metrics adapt into a clean 2x2 grid without subtitle descriptions. Alerts feature a clean header with 1-tap "Dismiss All". All touch targets maintain ≥48px with anti-zoom 16px inputs.
- **Functional Event Mode / Cafe Mode, Confirmation & 6:00 AM Auto-Reset:** Master venue mode switch (`venue_settings.operating_mode`: `'CAFE' | 'EVENT'`, tracked via `venue_settings.mode_switched_at`) is guarded by a confirmation dialog (`ManagerModeSwitchModal.tsx`) across both Admin Back-Office (`AdminHeader`, `AdminMobileDrawer`) and Floor POS Command Bar (requiring Manager PIN `9999` for non-admin roles). **6:00 AM Daily Auto-Revert:** Event Mode automatically reverts back to Daytime Cafe Mode (`'CAFE'`) every morning at **6:00 AM** (`Asia/Manila` local time) via PostgreSQL `reconcile_operating_mode_6am()`, tab-creation trigger `trg_reconcile_tab_mode_before_insert`, optional `pg_cron`, and live client-side 6:00 AM timers + wakeup checks in `useVenueStore`. Reactively synchronized across workstations on channel `pos_venue_settings_sync`. Open customer tabs inherit mode at creation time (`tabs.operating_mode`), persisting across shifts and cascading on settlement into `payments.operating_mode`. Dual-mode financial reporting (Cafe Net Sales vs. Event Net Sales vs. Consolidated Total Net Sales) is natively computed and visible across Admin Live Dashboard, Sales & Transactions Hub, Settled Checks History, Fiscal Shift Readings (X/Y/Z), and Excel Spreadsheets (`readingExcelExport.ts`).
- **Station-Isolated Chat & Universal DMs:** Each operational role sees only their respective station channel (`#foh` for Waiter/Cashier/Runner, `#bar` for Bartender, `#cafe` for Barista, `#kitchen` for Kitchen Chef). Admin/Managers (`PIN: 9999`) have oversight across all station channels. All active staff members have universal 1-on-1 direct messaging (DM) with all colleagues regardless of role or station. Chat is universally responsive: on mobile phones (<768px), it adapts into a master-detail navigation pattern (conversations list vs. immersive active thread with `< Chats` back navigation) with full-screen KDS drawers and ≥48px quick preset chips.
- **X-Y-Z Reading Fiscal Lifecycle & Automated Closing:** Managed in Admin Back-Office under Reports & Transactions (`PIN: 9999`). Supports Consolidated Venue, Main Floor Till, and Bar Station Till. Sourced directly from PostgreSQL: 1. **X-Reading:** Interim non-destructive snapshot (`get_current_x_reading`). 2. **Y-Reading (Shift Handover):** Closes individual staff/cashier shifts (`close_shift_and_generate_y_reading`), scoped strictly since the last shift handover (`p_scope = 'shift'`) to isolate cashier accountability, prompts with 1-click "Match Expected" quick fill, bill/coin denomination calculator (`CashDenominationCounter.tsx`), open tabs safety guard (`check_unsettled_tabs`), records variance, saves permanent Y-record in `pos_y_readings`, and formats handover signature lines without resetting daily sales accumulators. 3. **Z-Reading (End of Day):** Final fiscal closeout (`close_shift_and_generate_z_reading`), locks the business day (`p_scope = 'day'`), checks open tabs guard, advances sequential `z_number`, resets daily sales accumulators, and auto-enqueues 80mm thermal print jobs with auto-cut (`printReadingSlip`). Output supports dedicated CSS `@media print` A4 document layout (`window.print()`), 80mm thermal driver, single-shift executive Excel workbooks, and full multi-row historical archive ledgers (`readingExcelExport.ts`).
- **Sales & Product Trends Analytics Suite (`AdminTrendsReportView.tsx` on subTab `'trends'`):** Integrated inside "Reports & Fiscal Hub" (`AdminTransactionsView.tsx`). 1. **Best-Selling Day of Week (`DayOfWeekTrendChart.tsx`):** Aggregates Monday–Sunday revenue velocity, orders, and daily average, crowning the #1 peak day (e.g. Saturday sets vs. weekday lunches). 2. **Multi-Granularity Timeline (`MultiGranularitySalesChart.tsx`):** Switchable between Daily (days in month crowning Best Date), Weekly breakdown (crowning Best Week), and Monthly historical trends (crowning Best Month). 3. **Ranked Best Sellers Matrix (`BestSellersRankingTable.tsx`):** Dual metric toggle (Gross Revenue ₱ vs Units Sold), category filtering, rank badges (#1 Gold Crown, #2 Silver, #3 Bronze), and percentage sales share. 4. **Print & Export Engine:** Full executive A4 printable document (`printHtmlElement` with ID `monks-trends-report-printable`) with Monk's Dream branding and manager/auditor signature blocks, along with a multi-sheet Microsoft Excel workbook generator (`exportTrendsReportToExcel`).
- **Atomic Settlement Cascade & Active Ticket Invariant:** In `settle_tab_and_record_payment`, tab settlement atomically sets `tabs.status = 'BILLED'`, cascades `orders.status = 'COMPLETED'`, and updates un-served items to `'SERVED'` (unless `p_keep_open_for_prep = true` for prepaid takeout orders still in preparation, which are completed upon handoff via `complete_off_premise_tab`). Active tickets across KDS boards and Admin Telemetry strictly require `tabs.status = 'OPEN'` and `orders.status IN ('OPEN', 'IN_PREPARATION')`. When a station preparation queue is 0, speed displays `'Idle'`.
- **Cashless QR Payment Lifecycle & 4-Digit Reference Tracking:** Managed dynamically via `venue_qr_payment_channels` (bucket: `payment-qr-codes`). Allows Admin to upload QR codes and configure Account Details for GCash, Maya, Bank Transfer, and QRPH in `AdminSettingsView.tsx` (`AdminQrPaymentManager.tsx`). Floor POS checkout (`BillSettlementModal.tsx`) presents active channel pills, in-modal scannable QR card, a 1-tap "Fullscreen Customer Scan" expander (`FullscreenQrModal.tsx`), and strictly enforces 4 numeric digits for `reference_number` before settlement. Propagates downstream to `payments` (`payment_channel`, `reference_number`), ESC/POS thermal print receipts (`packages/printing/src/daemon.ts`), and searchable Checks History (`ChecksHistoryView.tsx`).
- **Takeout & Off-Premise Payment Lifecycle:** Walk-in Takeout orders support two payment workflows persisted in PostgreSQL (`tabs.is_prepaid`, `tabs.ticket_number`, `tabs.notes`): 1. **Prepaid at Counter (`isPrepaid = true`):** Dispatches to KDS and immediately opens `BillSettlementModal` to collect Cash/Card/QR/Comp (recording `payments`, `cash_drawer_transactions`, and receipt `print_jobs` via `p_keep_open_for_prep = true` while keeping KDS items active until collected), or defers to `"Pay on Pickup (DUE)"`. 2. **Pay on Pickup (`isPrepaid = false` / `DUE`):** Dispatches to KDS as `DUE`; `TakeoutQueueCard` surfaces **Pay Now** during prep and **Pay & Collect** when ready, opening `BillSettlementModal` before completing handoff. Tapping an existing Takeout or Online Delivery card appends new round items (`addItemsToTakeoutOrder` / `addItemsToOnlineOrder`).
- **Event Logistics & Visual Calendar Hub (`AdminEventsView.tsx` on route `'events'` & `PublicEventCalendarScreen.tsx` on `?mode=events`):** Full-featured jazz club event management and stage logistics planner. 1. **Visual Multi-View Calendar:** Interactive Month Grid with hero poster cards, Week Schedule, and Agenda view. 2. **Run-of-Show Logistics:** Captures title, date, start/end time, artist/performer, genre, hero poster upload (stored in bucket `event-posters`), and backstage checklist (sound check, gear/backline, reserved VIP tables, rider requests). 3. **Public Read-Only Live Link (`?mode=events`):** Unauthenticated live view with Supabase Realtime synchronization, printable gig flyer layout (`window.print()`), and 1-click `.ics` iCalendar download for Google/Apple Calendar. 4. **Floor Awareness:** Live "Tonight at Monk's Dream" banner on Floor POS (`UnifiedCommandBar.tsx`) and Admin Dashboard (`AdminDashboardView.tsx`).
- **Real-Time Multi-User Synchronized Elapsed Time Engine:** All order, table, KDS, runner, and Admin station turnaround timers (`MM:SS` / `H:MM:SS`) are computed live every second from authoritative PostgreSQL `created_at` / `opened_at` ISO timestamps via the singleton ticker in `frontend/src/features/shared/utils/elapsedTime.ts` (`useLiveNow`, `useLiveElapsedTimer`, `getLiveStationTurnaround`). Cross-user state is synchronized in real time across all connected workstations via `RealtimeGateway`'s multi-listener `pos_global_sync` fan-out (`postgres_changes` + `pos_sync_broadcast`).
- **Authoritative Active-Tab Occupancy & Auto-Healing:** Physical table occupancy (`is_occupied`) is strictly driven by the presence of active `OPEN` tabs. Synchronized automatically in PostgreSQL via `trg_sync_table_occupancy` on `tabs`, self-healed dynamically in telemetry queries (`adminTelemetry.ts`), and backed by manager emergency overrides via `admin_force_release_table` (`adminApi.releaseTable`).
- **Event-Driven Real-Time Admin Telemetry & 3-Tier Zero-Manual-Refresh Architecture:** Floor POS and Admin Back-Office operate on a 3-tier resilient sync engine: 1. **Tier 1 (Sub-Second Push):** Multiplexed Supabase Realtime CDC (`postgres_changes`) + peer broadcasts (`pos:sync_needed` with `broadcast: { self: true }`) across `tables`, `tabs`, `orders`, `order_items`, `payments`, `cash_drawer_transactions`, `inventory_items`, `waste_logs`, `attendance_records`, `categories`, and `users` with automated channel reconnection and lifecycle monitoring. 2. **Tier 2 (Zero-Latency Tab/Screen Wake Revalidation):** `useWindowVisibilitySync` fires immediate quiet background re-hydration whenever tablets wake up or browser tabs regain focus (`visibilitychange` / `window.onfocus`). 3. **Tier 3 (10s Silent Background Self-Healing Heartbeat):** Low-overhead 10-second background polling reconciles any missed mutations or packet drops completely invisibly without page reloads or logout cycles. Table layout additions/deletions in `AdminTableLayoutView` instantly broadcast and synchronize across Floor POS (`FloorWorkspaceView`) and other admin terminals.
- **Real Station Online Heartbeat Tracking:** Station status (`Online` vs `Offline`) is strictly driven by live PostgreSQL heartbeats in `station_status` updated via `report_station_heartbeat` from active workstations (`UnifiedKdsScreen`, `FohRunnerScreen`). Stations without an active workstation or heartbeat within 5 minutes strictly display as `Offline`. Never hardcode static "Online" badges.
- **KDS Hardware Constraint:** Zero public/overhead customer displays. Tablets mounted or handheld only.
- **Thermal Printing Workflow:** 1. Order Dispatch Slip (chit) auto-prints upon "Send Order", rendering normalized station tags `[BAR]` and `[KITCHEN]` on 48-column thermal chits. 2. Customer Receipt prints upon tab settlement with bitonal logo, 12% VAT breakdown, Senior/PWD acknowledgment block, and Thelonious Monk quote.
- **Continuous Core Process Verification Suite & Offline Ambient Telemetry (`pnpm test` via Vitest & `UnifiedCommandBar.tsx`):** All mission-critical core processes (order cart merging, variant/modifier matrix pricing, 12% statutory VAT-inclusive extraction, station-aware service charge in Cafe vs Event mode, Senior/PWD 20% discount on VAT-exempt base with multi-quantity scaling and RA 11360 SC retention, Comp VIP zeroes, 80mm ESC/POS receipt & runner chit formatting with normalized `[BAR]` / `[KITCHEN]` station badges, ASCII normalizer for ESC/POS, RJ11 drawer kick, split-tender settlement balancing & cash change, session inactivity watchdog, and durable offline mutation queues) are continuously verified via `pnpm test` (`vitest run` across 6 high-speed suites in `<1s`). During live event connectivity drops, floor POS displays an ambient offline queue badge (`X Queued`) in the Command Bar (`UnifiedCommandBar.tsx`) and auto-drains pending mutations on reconnect via `drainOfflineQueue()` without data loss.
- **Real-Time Recipe Depletion & Non-Blocking Low-Stock Safeguards:** Recipe ingredient stocks in `inventory_items` are atomically decremented when orders are marked **READY** in KDS (or **SERVED**) via PostgreSQL trigger `trg_deplete_inventory_on_item_ready` (backed by `fn_deplete_inventory_on_item_ready()` on `public.order_items` with an atomic `is_depleted` boolean flag to prevent double-depletion). Initial dispatch prints kitchen chits without eager deduction, ensuring stock drops only upon actual kitchen/bar fulfillment. Non-blocking orders invariant: never sets destructive `auto_86 = true` (negative inventory is tracked and auditable). When ingredient levels fall to or below `min_alert_level` (or reach 0 / negative), the system broadcasts soft alerts to `SharedAlertsView`, floor toasts, and renders amber/red soft status pills on `OrderMenuItemGrid` while keeping cards fully orderable. Voiding/cancelling items before preparation restores recipe quantities via `cancel_order_item_with_restoral` (`CANCEL_RESTORE`). All active menu items (100%) have seeded recipe Bill of Materials (BOM) in `product_ingredients`.
- **Beverage Temperature & Size Combination Matrix Pricing & Dynamic Product Flavor Variants (`public.product_variants`, `public.product_variant_groups`, `public.product_variant_options`):** Specialty coffee, non-coffee beverages (mocktails, cocktails, teas), and food support multi-attribute matrix pricing across Temperatures (`HOT`, `COLD`) and Sizes (`8oz`, `12oz`, `16oz`, etc.) combined with single-select mutually-exclusive Flavor options and multi-select add-ons. In the Admin Back-Office (`MenuItemModal.tsx` -> `MenuItemFlavorOptionsSection.tsx`), flavor options are fully editable, customizable, and reusable across any menu item just like Add-ons: staff can customize the group title (e.g. "Flavor", "Mocktail Flavor", "Choice of Syrup"), toggle Required vs Optional selection, pick from reusable catalog suggestions, edit flavor names and price deltas inline, set pre-selected defaults, and add new custom flavor choices on the fly via a quick "+ Add Custom Flavor" bar. Flavor groups and options are dynamically persisted in `product_variant_groups`, `product_variant_options`, `product_variant_group_assignments`, and `product_variant_option_assignments`. Server-authoritative dispatch RPC `dispatch_order_with_selections` validates product, variant, option cardinality, and snapshots immutable line prices into `order_item_variant_selections`. Unified drink customizer modal (`OrderModifierModal.tsx`) dynamically renders radio option cards for single-select flavor, temperature pills (🔥 Hot / ❄️ Iced), cup size buttons, add-on checkboxes, and barista notes. Active lines format as `Drink Name (Flavor · Hot · 12oz)` across Cart, Receipts, Checks, and KDS. Granular Variant Recipe BOM with fallback plus additive flavor depletion executes upon KDS `READY` via `fn_deplete_inventory_on_item_ready()` and restores upon pre-prep cancellation via `cancel_order_item_with_restoral()`.
- **Overhauled Admin Inventory, Grocery Reference Photos & Mobile Run (`AdminInventoryView.tsx` on route `'inventory'`, `GroceryRunScreen.tsx` on `?mode=grocery`):** Velvet Ledger inventory command center adhering strictly to `DESIGN.md` (`#EFECE6`/`#F7F5F2`/`#1A1617`/`#810021`, ≥16px text/inputs, ≥48px touch targets, `tabular-nums`): 1. **4-Tab Consolidation:** `Stock`, `To Buy` (low/depleted grocery list), `Suppliers`, and `Activity & Audits` (movements ledger + `stocktake_sessions` + `waste_logs` history). 2. **Grocery Reference Photos & Target Reorder (`inventory-images` bucket):** `InventoryItemModal.tsx` supports compressed WebP photo uploads (`inventoryImage.service.ts`), `grocery_note`, and `target_stock_level`; tappable thumbnails open `PhotoLightboxModal.tsx`. 3. **PIN-Gated Mobile Grocery Run (`?mode=grocery`):** Staff can unlock with 4-digit PIN via `authenticate_staff_credentials`, view low-stock items, inspect reference photos, call suppliers (`tel:`), and track an `In Basket` checklist locally per Manila business day. 4. **Hardened Logic & Auto-86 Sync:** Pure calculation/validation helpers (`inventoryCalculations.ts`), live Weighted MAC preview (`RestockIntakeModal.tsx`), recipe-dependency delete guards + `ConfirmationModal`, mobile-first `StocktakeAuditModal.tsx`, searchable `WasteLoggerModal.tsx`, and SQL `sync_products_auto_86_for_inventory_item` across restocks, quick counts, and stocktakes.
- **Live Stations Operations & Real Turnaround Hub (`AdminStationsView.tsx` on route `'stations'` & `AdminDashboardView.tsx`):** Comprehensive multi-station performance command center monitoring Bar, Cafe, Kitchen Line, and Expediter Runner. 1. **Accurate Turnaround & Turnover Stop Engine:** Station fulfillment turnaround time (`avgTicketTime`) strictly reflects the average duration of completed/fulfilled orders during the current operating shift (or `'Idle'` when 0 fulfilled orders exist), never conflating in-flight queue wait times with historical fulfillment. When active tickets exist on an **Online** station, in-flight queue elapsed times tick live every second under the active queue (`Live: MM:SS`). When a station is **Offline** (no staff clocked in or workstation heartbeat within 5 minutes), live timers are strictly halted, queued items display as standby (`Queued (Offline)`), and `useLiveNow` avoids unnecessary CPU ticking. Stale unbilled orders and tabs from prior operating days are automatically reconciled and cancelled during the 6:00 AM operating reset via `reconcile_stale_open_orders()`, preventing prior-day tickets from polluting live shift metrics. 2. **Multi-Granularity Timeframe Filtering:** Supports Today (Daily), Yesterday, This Week, and This Month with live updates. 3. **Manager Shift Baseline Reset:** Allows Floor Managers (`ResetStationBaselineModal.tsx` gated by Manager PIN `9999` via `reset_station_turnaround_metrics`) to start turnaround and completed order counters fresh for the active service rush while permanently preserving historical records in PostgreSQL, complete with a 1-tap "Show Full Day" / "Clear Baseline" toggle. 4. **Executive Overview Header:** Displays Average Table Turnover Time, Total Tables Turned, Overall On-Time SLA %, and Total Completed Orders alongside active in-flight tickets.
- **Minimalist Admin Sales & Transactions Hub (`AdminTransactionsView.tsx`, `FinancialOverviewSubTab.tsx`, `CashlessTransactionCard.tsx`, `BestSellersRankingTable.tsx`, `TrendsFilterToolbar.tsx`):** Built with the strict 4-color Monk's Dream design palette: Cashmere Stone canvas and Warm Alabaster surfaces (`#EFECE6`/`#F7F5F2`), Deep Espresso typography (`#1A1617`), Velvet Wine highlights (`#810021`), and Warm Stone (`#E2DED6` borders, `#706864` secondary text). 1. **Complete Emoji Elimination & Crisp SVG Vectors:** All structural and decorative emojis (`☀️`, `✓`, `👑` text) across Sales, Cashless, Trends, and Readings are eliminated in favor of clean `lucide-react-native` icons (`Sun`/`Coffee`, `Check`, `CheckCircle2`, `Crown`) and semantic text. 2. **Decluttered Channel & Payment Badges:** Verbose marketing subtitles and rainbow badges (blue GCash, green Maya, purple QRPH, amber Bank) are unified into neutral stone badges with discreet Lucide icons (`QrCode`, `CreditCard`, `Building2`). 3. **Small Tablet (768px Portrait) & Mobile Ergonomics:** Adaptive toolbars group filters into compact dropdowns and minimum 44–48px icon buttons; top KPIs display in an expansive 2×2 grid; cashless transaction cards utilize a streamlined 2-line layout that prevents button wrapping and badge overlap on 768px viewports.
- **Minimalist Admin Menu Catalog & Small Tablet Ergonomics (`AdminRecipesView.tsx`, `ProductCatalogRow.tsx`, `MenuItemModal.tsx`, `CategoryListTab.tsx`, `ModifierGroupListTab.tsx`, `RecipeBomCostingTab.tsx`):** Built with a strict 4-color minimalist aesthetic: Cashmere Stone canvas and Warm Alabaster surfaces (`#EFECE6`/`#F7F5F2`), Deep Espresso typography (`#1A1617`), Velvet Wine brand accents (`#810021`), and Warm Stone (`#E2DED6` borders, `#706864` secondary text). 1. **Decluttered Item Rows:** Multi-color badges (purple, amber, green, red) are eliminated in favor of clean single-line typography (Product Name + Price on line 1, unified metadata `Category · Station · Modifiers` in muted stone on line 2). 2. **Small Tablet (768px) & Mobile Ergonomics:** Consolidates row actions to a 1-tap neutral status pill ("Available" vs "Sold Out" via `onToggleAuto86`), Recipe BOM button, and Edit button (all ≥44-48px touch targets) with zero action button wrapping on 768px portrait tablets. 3. **Safe In-Modal Deletion:** Dangerous and cluttering red Delete trash buttons are removed from item rows to prevent touch mis-taps on tablets, residing securely inside `MenuItemModal` with a confirmation dialog. 4. **Harmonized Catalog Hub:** Categories, Modifier Groups, and Recipe BOM tabs consistently follow the 4-color palette with neutral badges and streamlined pill chips.
- **Minimalist Admin Dashboard Design System & Centered Header (`AdminDashboardView.tsx` & `AdminHeader.tsx`):** Built with an aggressive minimalist design hierarchy: 1. **Strict 3-Color Palette:** Cashmere Stone canvas and Warm Alabaster (`#EFECE6`/`#F7F5F2`) for card surfaces and borders, Deep Espresso (`#1A1617`) for typography and high-contrast numbers, and Monk's Velvet Wine (`#810021`) for primary highlights, active badges, and emphasis. All rainbow and multi-colored saturated cards are eliminated. 2. **Centered Top Bar with Subtitle Stripping (`AdminHeader.tsx`):** Left-side title and subtitle clutter is removed across all admin views; a clean active view indicator is centered in the top bar, with quick action controls grouped on the right. 3. **Real-Time Network Latency & Slow Connection Telemetry (`useNetworkLatency.ts`):** Monitors Supabase roundtrip latency and online/offline events, presenting a subtle non-blocking `Slow connection` pill in the header when roundtrip exceeds 2,500ms or status is degraded. 4. **Live Event-Driven Streamlining:** Manual refresh buttons are removed; initial data hydration renders smooth skeleton pulses (`DashboardSkeleton.tsx`).
- **Event Door Charge & Artist Revenue Split Invariant (`useEventStore.ts`, `taxAndDiscountCalculator.ts`, `CreateEditEventModal.tsx`, `EventDetailModal.tsx`, `DoorChargeEditorModal.tsx`):** 1. **Category & Line Item Modeling:** Door Charge is an admission fee modeled as its own dedicated product category (`categorySlug: 'door_charge'`, ID `'c6666666-6666-6666-6666-666666666666'`) and product (`'Event Door Charge'`, ID `'d1000001-0000-0000-0000-000000000001'`). Line items under `'door_charge'` are automatically stamped `status = 'SERVED'`, strictly filtered out from Bar and Kitchen KDS prep ticket queues, runner passes, station print chits, and table preparation status calculations. 2. **Immediate Tab Persistence & Dedicated Editing (`OpenTableTabModal.tsx`, `OpenTableDirectModal.tsx`, `DoorChargeEditorModal.tsx`):** When opening tabs with Door Charge checked, the cover is immediately persisted to PostgreSQL as a `SERVED` round-0 admission line item and tracked in tab history so subsequent rounds never duplicate it. The headcount (`pax`) and price per head are fully adjustable via steppers upon opening and can be adjusted or voided at any time via `DoorChargeEditorModal.tsx` (accessible from `TableActionRoundList.tsx`). Voiding Door Charge bypasses Manager PIN 9999 and skips kitchen/bar waste spoilage logging. 3. **Non-VAT Classification, Service Charge & Discount Exemption:** Door Charge is a **Non-VAT** item (`0%` VAT, included in `vatExemptSales`), incurs 10% Service Charge directly on its gross face value (`500 + 50 = 550`) when SC is selected at settlement, and is strictly excluded from Senior Citizen / PWD statutory discounts and Promo/Custom discounts. 4. **Artist Revenue Split & Payout Settlement:** Events support flexible revenue split configurations: **Percentage Split** (e.g. 50% Artist / 50% Monk's Dream) or **Flat Amount per Ticket** (e.g. ₱200 Artist / ₱100 Venue). Live reporting in `EventDetailModal` aggregates total door charge tickets sold, gross collections, artist share, and venue net, and provides a 1-tap "Mark Artist Paid" payout settlement flow persisted in PostgreSQL via `settle_artist_door_charge_payout`. 5. **Global Event Hydration & 6:00 AM Business Day Lifecycle (`getTodayActiveEvent`, `App.tsx`):** Events and door charge pricing are universally hydrated at app launch (`App.tsx`) with a ref-counted Realtime CDC subscription on `pos_venue_events_sync`. `getTodayActiveEvent` aligns with the Philippine 6:00 AM business day cutoff (`toBusinessDate()`) with automatic self-healing background loading, ensuring jazz night shows running past midnight (12:00 AM - 6:00 AM) retain their configured door charges across idle tablet wakeups, screen sleeps, and ordering modals without manual re-entry.
- **Per-Stage Live Stopwatch Timers & Duration Breakdown Engine (`elapsedTime.ts`, `TableCard.tsx`, `BaristaTicketCard.tsx`, `RunnerTicketCard.tsx`, `TableActionRoundList.tsx`):** Live elapsed stopwatches across Table Cards, KDS tickets, Runner chits, and Round views track duration per operational state (`pending/new` → `preparing` → `ready` → `served`). Each state transition resets the live timer to `00:00` (derived from `preparing_at`, `ready_at`, `delivered_at`, or `state_changed_at`), while `formatStageBreakdown` provides an itemized summary (`Queue: MM:SS · Prep: MM:SS · Pass: MM:SS · Total: MM:SS`) for service auditing and guest waiting tracking.
- **KDS Real-Time Item Voiding, Station Alerts & Auto-Dismiss Invariant (`UnifiedKdsScreen.tsx`, `BaristaTicketCard.tsx`, `KdsVoidModal.tsx`, `kdsTicketMapper.ts`):** 1. **Zero Silent Drops:** When an item or ticket is cancelled from Floor POS or station KDS, the ticket does not vanish silently from the kitchen/barista screen. Instead, it transitions to `stage: 'cancelled'` and renders a high-visibility crimson red warning card (`CANCELLED / VOIDED — DO NOT PREPARE`) with the specific cancellation reason (e.g. 'Spill / Waste', 'Out of Stock / 86', 'Customer Walked Away', 'Order Mistake'). 2. **Realtime Audio-Visual Urgency Chime:** Cancellation broadcasts via `pos_sync_broadcast: 'item_voided'` across all terminals. Active KDS screens play a distinctive descending urgency chime (`playCancellationChime`) and display high-priority error toasts. 3. **Station In-Line Voiding & Restoral:** Baristas and chefs can void individual items (via inline `✕`) or entire tickets directly from their screen using `KdsVoidModal`, selecting preset reasons or custom notes. Voiding calls `cancel_order_item_with_restoral` / `voidOrderItem` to release inventory hold. 4. **Timed Alert Dismissal:** Cancelled alert cards auto-dismiss after 30 seconds or can be dismissed immediately via a 1-tap "Dismiss Cancelled Alert" button.
- **Code-Splitting, Lazy-Loading & Scoped Realtime Subscriptions (`App.tsx`, `realtimeSubscriptionScope.ts`, `ScreenLoadingFallback.tsx`):** 1. **Lazy Route Code-Splitting:** Heavy Back-Office screens (`AdminBackOfficeScreen`), public flyers (`PublicEventCalendarScreen`), hardware print stations (`HardwarePrintStationScreen`), and standalone timeclock kiosks (`TimeclockKioskScreen`) are lazily evaluated via `React.lazy()` with `<Suspense fallback={<ScreenLoadingFallback />}>`. Barrel export leakage is eliminated from feature barrels, isolating ~651KB of admin JS and heavy sub-systems from cold-boot floor tablet downloads. 2. **Dynamic Spreadsheet Exporter Imports:** SpreadsheetML generators (`readingExcelExport.ts`, `exportFinancialAndChecks`, `exportTrendsReport`, `exportEventsSchedule`) are dynamically loaded via `await import(...)` inside export action buttons (`handleExportChecksExcel`, `handleExportExcel`), keeping floor POS and KDS check histories decoupled from XML workbook generation until download is initiated. 3. **Scoped Realtime Channel Subscriptions (`getRealtimeSubscriptionPlan`):** Unauthenticated login screens and dedicated headless kiosks (`?mode=printer`, `?mode=timeclock`) never open orders CDC, team chat, or presence subscriptions. Public flyer mode (`?mode=events`) subscribes exclusively to public `venue_events`, preventing orders and financial publications from leaking to public devices. Full order CDC, chat channels, venue settings, and presence tracking initialize strictly when `currentUser && !isHeadlessMode` is evaluated.
- **Domain Vocabulary Anchors:** _Chit_ (dispatch slip), _Tab_ (named table bill), _Auto-86_ (inventory stockout), _BOM_ (bill of materials recipe), _HLC_ (hybrid logical clock).
- **App-Wide Async Action Locking, Debounce Cooldown & Loading UX Invariant (`PosActionButton.tsx`, `useAsyncAction.ts`, `useKeyedCooldown.ts`, `inFlightDedupe.ts`, `AdminModal.tsx`):** 1. **Ref-Lock & In-Flight Deduplication:** Heavy async operations (network mutations, database saves, thermal print jobs, Excel exports, voids, attendance adjustments) use `useAsyncAction` and `dedupeInFlight(key, fn)`. Synchronous `useRef(false)` locks prevent double-invocation before React re-renders, and concurrent triggers share the existing in-flight promise. 2. **Standard Button Loading UX (`PosActionButton`):** Enforces 48px minimum touch targets, 16px minimum font size (anti-zoom), Velvet Ledger palette (`primary`, `secondary`, `danger`, `ghost`), inline `ActivityIndicator` (wine or cream), tactile press feedback, and optional contextual `loadingLabel` (e.g. `'Saving…'`, `'Recording…'`, `'Voiding…'`). 3. **Modal Busy Lockdown (`isBusy` / `isSubmitting`):** Modals (`AdminModal`, `ConfirmationModal`, `CashDrawerActionModal`, `NewTakeoutModal`, `OnlineDeliveryModal`, `OpenTableTabModal`, `OpenTableDirectModal`, `TableActionVoidModal`, `CreateEditEventModal`, `EventDetailModal`) lock out backdrop pressable dismiss, top-right `✕` buttons, and Android `onRequestClose` while operations are in flight. 4. **Optimistic Action Cooldown (`useKeyedCooldown`):** Fast ticket/board interactions (KDS start/ready/recall/dismiss, runner handoffs, takeout/delivery queue actions) enforce a 500ms synchronous cooldown per item/ticket ID to eliminate double-tap race conditions without blocking snappy optimistic UI. 5. **Event Hydration & Race Elimination (`useEventStore`, `EventCalendarShell.tsx`, `TodaysEventBanner.tsx`):** Initial event queries display Velvet Ledger skeleton pulses and indicators. Table opening modals verify `hasLoadedOnce` before reading active events, eliminating zero cover-charge race conditions.
- **Dynamic Menu Categories, Smart Lucide Icon Resolution & Realtime Floor POS Synchronization (`OrderCategoryBar.tsx`, `orderCategoryResolution.ts`, `useOrderEntryController.ts`, `OrderMenuItemGrid.tsx`):** 1. **Dynamic Database Categories:** All custom categories created in Admin Back-Office (`categories` table) are dynamically loaded via `menuApi.getCategories()` (ordered by `sort_order` ASC then `name` ASC) and synthesized with menu products via `buildDynamicCategories()`, eliminating static category lock-in. 2. **Smart Lucide Icon Mapping (`resolveCategoryIcon`):** Automatically maps keywords across category names/slugs to semantic Lucide icons (Coffee for espresso/teas, Beer for ales/drafts/ciders, Wine for cocktails/spirits/liquor, GlassWater for sodas/juices/mocktails, Pizza for pasta/pizza/mains, Cake for desserts/pastries/bakery, Ticket for door charges/admissions, UtensilsCrossed for small bites/plates/tapas, and Utensils as standard fallback). 3. **Live Realtime CDC Sync:** `useOrderEntryController` registers real-time Supabase subscriptions (`onCategoryChange`, `onProductChange`, `onPosSyncNeeded`) while the order modal is open, instantly reflecting newly created or updated categories and menu items without modal closing or browser reloads. 4. **Informative Empty State UX:** When a category contains no menu items or a search query yields no matches, `OrderMenuItemGrid` renders a branded, clean empty state with clear guidance ("No menu items in this category yet" / "No dishes or drinks match...") and a 1-tap "Clear Search" button instead of a blank screen.

---

| If your task is...                      | Read THIS file first                                                                                                         | DO NOT read in full         |
| :-------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------- | :-------------------------- |
| **Floor POS Main Screen**               | `frontend/src/features/floor/presentation/WaiterCashierScreen.tsx`                                                           | Full screen files           |
| **Floor POS Workspace (Shared)**        | `frontend/src/features/floor/presentation/FloorWorkspaceView.tsx`                                                            | Monolithic views            |
| **Floor & Waiter Workflows**            | `frontend/src/features/floor/application/useWaiterWorkflows.ts`                                                              | Monolithic stores           |
| **Floor Grid & Tables**                 | `frontend/src/features/floor/presentation/FloorGridView.tsx`                                                                 | `WaiterCashierScreen.tsx`   |
| **Table Actions & Tabs**                | `frontend/src/features/table-service/presentation/TableActionModal.tsx`                                                      | Monolithic modals           |
| **Table Transfer / Move**               | `frontend/src/features/table-service/presentation/table-transfer/TableTransferModal.tsx`                                     | `REQUIREMENTS.md`           |
| **Order Entry & Cart**                  | `frontend/src/features/orders/presentation/order-entry/OrderEntryModal.tsx`                                                  | Monolithic modals           |
| **Order Store / State**                 | `frontend/src/features/orders/application/useOrderStore.ts`                                                                  | All slice files             |
| **Orders API & Dispatch**               | `frontend/src/features/orders/data/dispatch.api.ts` (delegates to `tabLifecycle.api.ts`)                                     | Monolithic APIs             |
| **Takeout & Delivery Order Actions**    | `frontend/src/features/orders/application/takeoutOrderActions.ts`                                                            | Monolithic slice files      |
| **Tables API & Tabs API**               | `frontend/src/features/table-service/data/tables.api.ts`                                                                     | Monolithic files            |
| **Table Tab Slices & Transfers**        | `frontend/src/features/table-service/application/tableTab.slice.ts` (delegates to transfer actions)                          | Monolithic slices           |
| **Checkout & Settlement**               | `frontend/src/features/checkout/presentation/bill-settlement/BillSettlementModal.tsx`                                        | Monolithic store            |
| **Customer Bill Presenter (Tableside)** | `frontend/src/features/checkout/presentation/components/CustomerBillModal.tsx`                                               | Monolithic modals           |
| **Tax, VAT & Discount Calculator**      | `frontend/src/features/checkout/utils/taxAndDiscountCalculator.ts`                                                           | Monolithic utils            |
| **Table Item Transfer / Split Tab**     | `frontend/src/features/table-service/presentation/TableItemTransferModal.tsx`                                                | Monolithic modals           |
| **Fullscreen Guest QR Modal**           | `frontend/src/features/checkout/presentation/components/FullscreenQrModal.tsx`                                               | Monolithic modals           |
| **QR Payment Channels API**             | `frontend/src/features/checkout/data/qrPaymentChannels.api.ts`                                                               | Monolithic APIs             |
| **Admin QR Payment Manager**            | `frontend/src/features/admin/presentation/components/AdminQrPaymentManager.tsx`                                              | Monolithic components       |
| **Sales & Product Trends Report**       | `frontend/src/features/admin/presentation/views/trends/AdminTrendsReportView.tsx`                                            | Monolithic views            |
| **Sales Trends API & Domain**           | `frontend/src/features/admin/data/trends.api.ts`                                                                             | Monolithic APIs             |
| **Trends Visual Graphs**                | `frontend/src/features/admin/presentation/views/trends/DayOfWeekTrendChart.tsx`                                              | Monolithic charts           |
| **Check History / Audit**               | `frontend/src/features/check-history/presentation/ChecksHistoryView.tsx`                                                     | Full history view           |
| **Checks API & Database**               | `frontend/src/features/check-history/data/checks.api.ts` (with `checkMapper.ts`)                                             | Monolithic files            |
| **Checks Domain Types**                 | `frontend/src/features/check-history/domain/check.types.ts`                                                                  | Full types files            |
| **Takeout Orders**                      | `frontend/src/features/takeout/presentation/NewTakeoutModal.tsx`                                                             | Monolithic waiter view      |
| **Delivery Orders**                     | `frontend/src/features/delivery/presentation/OnlineDeliveryModal.tsx`                                                        | Full screen files           |
| **Cash Drawer Operations**              | `frontend/src/features/cash-drawer/presentation/CashDrawerModalView.tsx`                                                     | Monolithic views            |
| **Menu & Auto-86 Catalog**              | `frontend/src/features/menu/data/menu.api.ts` (with `menuMapper.ts`)                                                         | Monolithic mock files       |
| **Menu Image Upload & Storage**         | `frontend/src/features/menu/data/imageUpload.service.ts`                                                                     | Monolithic services         |
| **Menu Image Field & Live Preview**     | `frontend/src/features/admin/presentation/components/MenuImageUploadField.tsx`                                               | Monolithic components       |
| **Station KDS (Bar/Kitchen)**           | `frontend/src/features/kds/presentation/common/UnifiedKdsScreen.tsx`                                                         | Entire KDS folder           |
| **KDS Voids & Alert Cards**             | `frontend/src/features/kds/presentation/common/components/KdsVoidModal.tsx` (`BaristaTicketCard.tsx`)                        | Monolithic modals           |
| **FOH Runner Expediter**                | `frontend/src/features/kds/presentation/foh-runner/screens/FohRunnerScreen.tsx`                                              | Full runner views           |
| **Alerts & Call Bells**                 | `frontend/src/features/alerts/presentation/SharedAlertsView.tsx`                                                             | Large modal trees           |
| **Inter-station Chat**                  | `frontend/src/features/chat/presentation/SharedChatView.tsx`                                                                 | Full chat view              |
| **Team Chat State / Store**             | `frontend/src/features/chat/application/useChatStore.ts`                                                                     | Monolithic store files      |
| **Team Chat API & Database**            | `frontend/src/features/chat/data/chat.api.ts`                                                                                | Monolithic mock files       |
| **Staff Auth & PINs**                   | `frontend/src/features/auth/application/useAuthStore.ts`                                                                     | Full login views            |
| **Staff Login Screen & Subcomponents**  | `frontend/src/features/auth/presentation/screens/LoginScreen.tsx` (`StaffPinLoginForm`, etc.)                                | Full login views            |
| **Staff Identity & Name Helpers**       | `frontend/src/features/shared/utils/staffHelpers.ts`                                                                         | Monolithic utils            |
| **Real-Time Elapsed Timer Engine**      | `frontend/src/features/shared/utils/elapsedTime.ts`                                                                          | Monolithic utils            |
| **Realtime Gateway & Multi-Sync**       | `frontend/src/features/shared/infrastructure/realtime.ts` (with `realtimeChatChannel`, `realtimePosGlobalChannel`)           | Full client trees           |
| **Shared Infrastructure**               | `frontend/src/features/shared/infrastructure/api.ts`                                                                         | Full client trees           |
| **Toast Notifications**                 | `frontend/src/features/shared/toast/useToastStore.ts`                                                                        | Toast container trees       |
| **Thermal Printing Daemon**             | `packages/printing/src/daemon.ts`                                                                                            | `REQUIREMENTS.md` Section 6 |
| **Hardware Print & Drawer Station**     | `frontend/src/features/printer/presentation/HardwarePrintStationScreen.tsx`                                                  | Full screen files           |
| **Printer Web Serial Driver**           | `frontend/src/features/printer/services/webSerialPrinter.ts`                                                                 | Monolithic files            |
| **ESC/POS Binary Builder**              | `frontend/src/features/printer/services/escposBuilder.ts` (with `escposSpecialSlips.ts`)                                     | Monolithic files            |
| **Printer Station Store**               | `frontend/src/features/printer/application/usePrinterStationStore.ts`                                                        | Monolithic stores           |
| **Thermal Printing Monitor UI**         | `frontend/src/features/printer/presentation/PrinterTerminalScreen.tsx`                                                       | Full screen files           |
| **Admin Console & Dashboard**           | `frontend/src/features/admin/presentation/views/AdminDashboardView.tsx`                                                      | Full screen files           |
| **Admin Back-Office Hub**               | `frontend/src/features/admin/presentation/AdminBackOfficeScreen.tsx`                                                         | Monolithic views            |
| **Cashless & Online Payments Ledger**   | `frontend/src/features/admin/presentation/views/transactions/AdminCashlessTransactionsView.tsx`                              | Full screen files           |
| **Admin Mobile Drawer**                 | `frontend/src/features/admin/presentation/components/AdminMobileDrawer.tsx`                                                  | Full screen files           |
| **Admin Bottom Navigation**             | `frontend/src/features/admin/presentation/components/AdminBottomNav.tsx`                                                     | Full screen files           |
| **Responsive Layout Hook**              | `frontend/src/features/shared/hooks/useResponsive.ts`                                                                        | Monolithic hooks            |
| **Universal POS Dropdown UI**           | `frontend/src/features/shared/ui/PosDropdown.tsx`                                                                            | Monolithic UI trees         |
| **Operational Sidebar / Top Bar**       | `frontend/src/features/shared/navigation/Sidebar.tsx`                                                                        | Full screen files           |
| **Admin Modals & Styled Inputs**        | `frontend/src/features/admin/presentation/components/index.ts`                                                               | Monolithic components       |
| **Admin Menu Catalog & BOM**            | `frontend/src/features/admin/presentation/views/AdminRecipesView.tsx` (with BOM sub-components)                              | Monolithic views            |
| **Admin Inventory Hub & Ledger**        | `frontend/src/features/admin/presentation/views/AdminInventoryView.tsx`                                                      | Monolithic views            |
| **Event Logistics & Calendar View**     | `frontend/src/features/events/presentation/views/AdminEventsView.tsx`                                                        | Monolithic views            |
| **Door Charge & Artist Split**          | `frontend/src/features/events/presentation/components/CreateEditEventModal.tsx` (`EventDetailModal.tsx`)                     | Monolithic modals           |
| **Public Live Event Calendar**          | `frontend/src/features/events/presentation/screens/PublicEventCalendarScreen.tsx`                                            | Full screen files           |
| **Event State & Realtime Store**        | `frontend/src/features/events/application/useEventStore.ts`                                                                  | Monolithic stores           |
| **Event API & Poster Storage**          | `frontend/src/features/events/data/events.api.ts`                                                                            | Monolithic APIs             |
| **Venue Store & Mode State**            | `frontend/src/features/shared/stores/useVenueStore.ts`                                                                       | Full store files            |
| **Floor Manager Mode Modal**            | `frontend/src/features/floor/presentation/ManagerModeSwitchModal.tsx`                                                        | Monolithic modals           |
| **Admin Venue Settings & Routing**      | `frontend/src/features/admin/presentation/views/AdminSettingsView.tsx`                                                       | Full screen files           |
| **Admin Profile & Security View**       | `frontend/src/features/admin/presentation/views/AdminProfileView.tsx` (with `profile/` cards)                                | Full screen files           |
| **Admin Staff Directory & Roster**      | `frontend/src/features/admin/presentation/views/AdminStaffView.tsx`                                                          | Monolithic views            |
| **Admin Attendance & Payroll Ledger**   | `frontend/src/features/admin/presentation/views/AdminAttendancePayrollView.tsx`                                              | Monolithic views            |
| **Universal Staff Timeclock Kiosk**     | `frontend/src/features/auth/presentation/screens/TimeclockKioskScreen.tsx`                                                   | Full screen files           |
| **Session Inactivity & Auto-Logout**    | `frontend/src/features/auth/application/useInactivityWatchdog.ts` (with `InactivityWarningModal.tsx`, `inactivityPolicy.ts`) | Full screen files           |
| **Admin Staff Creation Modals**         | `frontend/src/features/admin/presentation/views/staff/`                                                                      | Full modal trees            |
| **Admin Table Layout Config**           | `frontend/src/features/admin/presentation/views/AdminTableLayoutView.tsx`                                                    | Full screen files           |
| **Live Stations Operations Hub**        | `frontend/src/features/admin/presentation/views/AdminStationsView.tsx`                                                       | Monolithic views            |
| **Reset Baseline Modal**                | `frontend/src/features/admin/presentation/views/stations/ResetStationBaselineModal.tsx`                                      | Monolithic modals           |
| **Sales & Transactions View**           | `frontend/src/features/admin/presentation/views/AdminTransactionsView.tsx`                                                   | Monolithic views            |
| **Admin Telemetry & Live DB Data**      | `frontend/src/features/admin/data/adminTelemetry.ts`                                                                         | Monolithic files            |
| **X-Y-Z Shift Readings**                | `frontend/src/features/admin/presentation/views/readings/AdminReadingsView.tsx`                                              | Monolithic files            |
| **Cash Denomination Counter**           | `frontend/src/features/admin/presentation/views/readings/CashDenominationCounter.tsx`                                        | Monolithic views            |
| **Excel Spreadsheet Generator**         | `frontend/src/features/admin/utils/readingExcelExport.ts`                                                                    | Monolithic utils            |
| **Visual Graphs & Analytics**           | `frontend/src/features/admin/presentation/views/analytics/`                                                                  | Full screen files           |
| **Readings API & DB Calculations**      | `frontend/src/features/admin/data/readings.api.ts` (with `readings.types.ts`)                                                | Monolithic APIs             |
| **Database Migrations**                 | `supabase/migrations/` (check latest migration)                                                                              | Full `database.types.ts`    |

| **Unified Calendar, Date Range & Time Pickers** | `frontend/src/features/shared/ui/PosDatePickerModal.tsx` (`PosDateTriggerBar.tsx`, `PosTimePickerModal.tsx`) | Monolithic views |

---

## 📚 Related Documentation

- Architecture & File Tree Map: [AGENTS.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/AGENTS.md)
- Implementation Roadmap: [PHASES.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/PHASES.md)
- Developer Onboarding & Commands: [CONTRIBUTING.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/CONTRIBUTING.md)
