# 🎷 Monk's Dream Jazz Bar — Cloud POS, KDS & Venue Intelligence Platform

<p align="center">
  <img src="packages/printing/src/assets/monks-dream-logo-lockup.png" alt="Monk's Dream Jazz Bar Logo" width="380" />
</p>

<p align="center">
  <strong>A full-stack, cloud-native Point of Sale (POS), Kitchen Display System (KDS), and Recipe Inventory Platform engineered for Monk's Dream Jazz Bar.</strong><br />
  Tailored for specialty coffee and bistro dining by day, and an atmospheric live jazz lounge and craft cocktail bar by night.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-Expo_SDK_57-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 57" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL_15+-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase PostgreSQL" />
  <img src="https://img.shields.io/badge/NativeWind_v4-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="NativeWind v4" />
  <img src="https://img.shields.io/badge/Turborepo-Monorepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white" alt="Turborepo" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vitest-154_Tests_Passing-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="Vitest Passing" />
  <img src="https://img.shields.io/badge/Hardware-WebUSB_%7C_WebSerial_ESC%2FPOS-810021?style=for-the-badge" alt="WebUSB ESC/POS" />
</p>

---

## 📋 Table of Contents

- [Executive Summary & Concept](#-executive-summary--concept)
- [System Documentation & Authoritative Specs](#-system-documentation--authoritative-specs)
- [System Architecture & Supabase BaaS Topology](#-system-architecture--supabase-baas-topology)
- [Dedicated Workstation Modes (URL Route Matrix)](#-dedicated-workstation-modes-url-route-matrix)
- [Core Functional Modules](#-core-functional-modules)
  - [1. Multi-Channel Floor POS & Table Tabs](#1-multi-channel-floor-pos--table-tabs)
  - [2. Station KDS (Zero Public Screen Policy)](#2-station-kds-zero-public-screen-policy)
  - [3. Unified FOH Expediting & Pass Staging](#3-unified-foh-expediting--pass-staging)
  - [4. Atomic Recipe BOM Depletion & Velvet Ledger Inventory](#4-atomic-recipe-bom-depletion--velvet-ledger-inventory)
  - [5. Philippine Fiscal Calculations & Non-BIR VAT Suppression](#5-philippine-fiscal-calculations--non-bir-vat-suppression)
  - [6. Dedicated Hardware Thermal Print Station & Cash Drawer](#6-dedicated-hardware-thermal-print-station--cash-drawer)
  - [7. Universal Staff Timeclock & Fair Attendance Ledger](#7-universal-staff-timeclock--fair-attendance-ledger)
  - [8. Live Jazz Event Logistics & Door Charge Splits](#8-live-jazz-event-logistics--door-charge-splits)
  - [9. Inter-Station Real-Time Chat & Direct Messaging](#9-inter-station-real-time-chat--direct-messaging)
- [Design System & Hardware Ergonomics](#-design-system--hardware-ergonomics)
- [Monorepo Layout & Feature-First Taxonomy](#-monorepo-layout--feature-first-taxonomy)
- [Staff Roles & Default Credentials Matrix](#-staff-roles--default-credentials-matrix)
- [Quickstart & Local Development](#-quickstart--local-development)
  - [Prerequisites](#prerequisites)
  - [1. Monorepo Installation & Package Build](#1-monorepo-installation--package-build)
  - [2. Environment Configuration](#2-environment-configuration)
  - [3. Supabase Database Operations](#3-supabase-database-operations)
  - [4. Running Development Servers](#4-running-development-servers)
  - [5. Testing & Code Quality Assurance](#5-testing--code-quality-assurance)
- [Production Deployment](#-production-deployment)
- [Implementation Roadmap](#-implementation-roadmap)
- [License & Credits](#-license--credits)

---

## 🎷 Executive Summary & Concept

**Monk's Dream Jazz Bar** operates as a dual-concept hospitality venue in the Philippines:

1. **☀️ Normal Cafe Mode (Daytime):** High-throughput artisan espresso bar, pour-overs, cold drinks, pastries, and brunch dining with fast counter intake, quick table turns, and takeout/delivery logistics.
2. **🎷 Event Mode (Nighttime Live Lounge):** Intimate seated cocktail lounge, craft spirits, wine, kitchen dining, and live jazz performances with tagged session revenue, table-side waiter service, tab transfers, and door charge splits.

The platform eliminates cumbersome legacy server middleware by adopting a high-performance **Supabase Backend-as-a-Service (BaaS)** architecture. Client tablets stream updates directly to and from PostgreSQL via WebSocket Change Data Capture (CDC), while ACID-compliant stored procedures (`SECURITY DEFINER` PL/pgSQL) orchestrate real-time inventory depletion, split billing, cash drawer tracking, and staff attendance.

---

## 📖 System Documentation & Authoritative Specs

Detailed domain invariants, multi-channel intake rules, BOM calculations, database schemas, and architectural runbooks are maintained across dedicated documentation:

| Document                                    | Description                                                                                                               |
| :------------------------------------------ | :------------------------------------------------------------------------------------------------------------------------ |
| 👉 **[CONTEXT.md](./CONTEXT.md)**           | **Authoritative venue domain invariants**, operating modes, pricing formulas, hardware topology, and system architecture. |
| 👉 **[PHASES.md](./PHASES.md)**             | Step-by-step master progress board, phase milestones, and architectural verification runbooks.                            |
| 👉 **[AGENTS.md](./AGENTS.md)**             | Task-to-File Fast Router, token-efficient slicing rules, and AI developer operating standards.                            |
| 👉 **[CONTRIBUTING.md](./CONTRIBUTING.md)** | Human developer setup, coding standards, ESLint/Prettier guardrails, and pull request workflows.                          |
| 👉 **[REQUIREMENTS.md](./REQUIREMENTS.md)** | Comprehensive original venue functional specification and thermal receipt formatting blueprints.                          |

---

## 🏛️ System Architecture & Supabase BaaS Topology

```
                              ┌─────────────────────────────────────────────────────────────┐
                              │             Multi-Channel Order Intake (POS)                │
                              │  [Dine-In Tables]  [Takeout / To-Go]  [GrabFood / Foodpanda]│
                              │                   Cashier / Waiter Tablets                  │
                              └──────────────────────────────┬──────────────────────────────┘
                                                             │
                                                             ▼
                              ┌─────────────────────────────────────────────────────────────┐
                              │                  Supabase Cloud BaaS                        │
                              │  • PostgreSQL 15+ with Declarative SQL Migrations           │
                              │  • Realtime Engine (Change Data Capture & WebSockets)       │
                              │  • Atomic PL/pgSQL Functions (BOM Depletion, Restoral, Auth)│
                              │  • Storage Buckets: 'menu-images', 'inventory-images'       │
                              └───────┬─────────────────────────────────────────────┬───────┘
                                      │                                             │
                       Beverage Items │                                             │ Food Items
                       (Coffee, Teas, │                                             │ (Pasta, Pizza,
                       Bar Cocktails) │                                             │ Kitchen Bites)
                                      ▼                                             ▼
                        ┌───────────────────────────┐                 ┌───────────────────────────┐
                        │    Barista / Bartender    │                 │      Kitchen Station      │
                        │    Station Tablet KDS     │                 │    Station Tablet KDS     │
                        │  (NO TVs / Public Views)  │                 │  (NO TVs / Public Views)  │
                        └─────────────┬─────────────┘                 └─────────────┬─────────────┘
                                      │                                             │
                                      └──────────────────────┬──────────────────────┘
                                                             │ All items marked READY
                                                             ▼
                                               ┌───────────────────────────┐
                                               │  FOH Runner / Expediter   │
                                               │   Tablet (Buzzout View)   │
                                               │(Table / Takeout / Delivery)│
                                               └─────────────┬─────────────┘
                                                             │ Auto-print dispatch event
                                                             ▼
                                               ┌───────────────────────────┐
                                               │ Dedicated Hardware Print  │
                                               │ & Drawer Terminal (?mode) │
                                               │ WebUSB / WebSerial ESC/POS│
                                               └───────────────────────────┘
```

> [!IMPORTANT]
> **Zero Public Screen Policy:**
> Monk's Dream is an intimate, atmospheric jazz cafe and cocktail lounge. Overhead TV screens, public queue boards, customer-facing buzzing displays, or ordering kiosks are **strictly forbidden**. All POS, KDS, and expediting interfaces run exclusively on staff-facing handheld tablets or counter touchscreens.

---

## 🖥️ Dedicated Workstation Modes (URL Route Matrix)

The application supports dedicated headless and station modes via query parameters, allowing counter PCs, kitchen tablets, and mobile devices to run specialized interfaces without interfering with POS authentication:

| URL Endpoint / Query   | Workstation / Role Destination       | Hardware & Behavioral Specifications                                                                                                                                                                                                                            |
| :--------------------- | :----------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`/`**                | **Dynamic Role-Based POS Router**    | Authenticated staff router. Directs Admins to the Back-Office Hub (with 1-tap floor toggle), Waiters/Cashiers to Floor POS, Baristas to Bar KDS, and Kitchen Chefs to Kitchen KDS.                                                                              |
| **`/?mode=printer`**   | **Dedicated Hardware Print Station** | Background terminal physically connected to 57mm/80mm USB thermal printers and RJ11 cash drawer. Listens to `public.print_jobs` via Realtime CDC, Web Locks single-station leader election, auto-kicks drawer on cash settlements, and hotplug auto-reconnects. |
| **`/?mode=timeclock`** | **Universal Staff Timeclock Kiosk**  | Hardware/browser-independent kiosk for all venue personnel (POS staff + support: Dishwasher, Security, Cleaner, Sound Tech, Musician). Supports 4-digit PIN punch-in/out, split shifts, and 6:00 AM Manila cutoff.                                              |
| **`/?mode=events`**    | **Public Live Jazz Event Calendar**  | Read-only public guest view and backstage roster. Realtime live gig listings, hero posters, soundcheck schedules, door charge details, .ics export, and printable A4 gig sheets.                                                                                |
| **`/?mode=grocery`**   | **Mobile Grocery Run Checklist**     | Handheld mobile-optimized shopping checklist for Chef and Barista grocery restocking. Surfaces real-time ingredient deficits, target PAR units, unit costs, running budget totals, and receipt uploads.                                                         |

---

## ⚙️ Core Functional Modules

### 1. Multi-Channel Floor POS & Table Tabs

- **Floor Grid Architecture:** 25 physical tables divided into Cafe (Tables 1–15) and Bar (Tables 1–10), plus Takeout and Delivery queue counters.
- **Named Customer Tabs:** Multi-tab support per table (`Tab: Alice`, `Tab: Bob`) allowing independent ordering, split checks, and personalized service.
- **1-Tap Tab Transfers (`transfer_order_items_to_tab`):** Floor waitstaff can transfer entire tables or split selected items and quantities to existing or new dedicated tabs (e.g. isolating Senior Citizen items).
- **Multi-Channel Intake:** Unifies Dine-In, Takeout / To-Go (virtual queue tabs `#T-100`), and Third-Party Delivery intake (GrabFood & Foodpanda manual intake) into unified kitchen routing and stock depletion.

### 2. Station KDS (Zero Public Screen Policy)

- **Barista & Bartender KDS (`station:bar`):** Artisan espresso, pour-overs, teas, cold drinks, cocktails, and wine queues. Features integrated access to the full shared Floor POS, Checks History, and dedicated Bar Cash Drawer. Orders dispatched from Bar KDS automatically start beverage preparation in `preparing` status.
- **Kitchen Chef KDS (`station:kitchen`):** Ticket queues for appetizers, pizzas, pastas, and kitchen items with live cook timers, allergen flags, modifier lists, and pass staging. Strictly omits floor POS and cash drawer clutter.
- **Urgency Alert & Cancellation Handling:** Item voids or order cancellations trigger high-visibility crimson cards (`CANCELLED / VOIDED — DO NOT PREPARE`) with descending audio chimes to eliminate wasted preparation.

### 3. Unified FOH Expediting & Pass Staging

- **Pass Delivery & Multi-Station Assembly:** Consolidates prepared items from Bar and Kitchen onto a unified staging pass.
- **Audio-Visual Buzzouts:** Floor tablets receive subtle chimes and toast alerts when orders are ready for table dispatch, takeout pickup, or courier handoff.
- **Order Dispatch Runner Slips:** Auto-prints thermal runner slips at the print terminal with destination table tags, item checklists, and guest names.

### 4. Atomic Recipe BOM Depletion & Velvet Ledger Inventory

- **Atomic PL/pgSQL Depletion:** Inventory decrements according to exact Bill of Materials (BOM) formulas inside PostgreSQL transactions upon KDS `READY` (`fn_deplete_inventory_on_item_ready`), strictly preventing race conditions or double-depletion.
- **Auto-86 Item Safeguard:** Soft alerts appear on POS cards when raw stocks reach or breach par levels (`min_alert_level`), preventing stockouts while permitting negative-stock logging during busy services.
- **Void Restoral:** Items cancelled prior to preparation automatically restore raw materials to inventory ledgers (`cancel_order_item_with_restoral`).
- **Velvet Ledger Hub & Costing Integration:** Supports stock balances, Moving Average Cost (MAC), pack-unit restocks, cycle stocktaking, waste/spoilage tracking, and seamless synchronization with master Excel ingredient costing (`WIP_NOV_A-Z_Ingredient_Costing.xlsx`).

### 5. Philippine Fiscal Calculations & Non-BIR VAT Suppression

- **Pre-BIR VAT Suppression:** While the venue is not yet BIR-registered, all VAT extractions (`VATable Sales`, `12% VAT`, `VAT-Exempt Sales`) are commented out (`TODO(BIR)`) across UI, thermal slips, bill statements, X/Y/Z readings, and Excel reports while storing `0.00` in database columns.
- **Explicit Service Charge Prompt:** Cafe Mode and Event Mode are strictly monitoring tags. At Bill Settlement, staff must explicitly select **"No Service Charge (0%)"** or **"With Service Charge (10%)"** (`venue_settings.service_charge_rate`). When active, SC applies uniformly to all Food & Beverage items on original gross prices before discounts (excluding Door Charges and Corkage Fees).
- **Senior Citizen & PWD Statutory Precision:** Preserves the statutory 2-step formula ($\text{Base} = \text{Gross} / 1.12$, $\text{Discount} = \text{Base} \times 0.20$, $\text{Payable} = \text{Base} - \text{Discount}$) on eligible F&B items, recording full gross-to-payable reductions so totals reconcile to the exact centavo.
- **Fiscal Shift Readings (X/Y/Z):** Interim mid-shift non-destructive audits (X-Reading), cashier shift handovers with denomination counters (Y-Reading), and official end-of-day Z-Readings with sequential Z-numbers, drawer waterfall analysis, and publication-ready Excel workbooks.

### 6. Dedicated Hardware Thermal Print Station & Cash Drawer

- **Dual-Mode WebUSB & WebSerial Engine:** Connects directly from modern browsers to 57mm/80mm ESC/POS thermal printers via WebUSB (prioritizing Printer Class 07) and WebSerial (Virtual COM / CH340 / FTDI), isolating mice, keyboards, and flash drives.
- **High-Contrast Bitonal Logo Lockup:** Emits centered 1-bit monochrome raster graphics (`GS v 0`) extracted from the official brand artwork (`monks-dream-logo-lockup.png`), with adaptive 57mm (32 cols, 360px) and 80mm (48 cols, 480px) paper layouts.
- **Automatic Cash Drawer Kick:** Fires the thermal printer's RJ11 solenoid pulse (`ESC p 0 25 250`) on cash settlements and till events (Cash In, Petty Out, Safe Drop), keeping the drawer firmly locked for card/QR payments and runner slips.
- **Single-Station Leader Lock:** Leverages Web Locks API (`navigator.locks`) and atomic database claims (`printerApi.claimJob`) to prevent duplicate printing across multiple open tabs.
- **Pre-Payment Bill Statements ("Guest Checks"):** Dispatches itemized pre-settlement statements (`*** BILL STATEMENT ***` / `*** PLEASE PAY AT CASHIER ***`) without pulsing the cash drawer.

### 7. Universal Staff Timeclock & Fair Attendance Ledger

- **Decoupled POS Login vs. Timeclock:** Workstation authentication is decoupled from attendance. All personnel punch in and out using their Staff ID and 4-digit PIN via the standalone Timeclock Kiosk (`?mode=timeclock`).
- **Support Staff Integration:** Non-POS personnel (Dishwasher, Security, Sound Tech, Musician, Cleaner) log attendance without requiring POS terminal privileges.
- **Admin Payroll Exemption:** Admin accounts are strictly **Payroll Exempt** (`base_daily_rate = 0.00`). Their presence and hours are tracked for operational oversight, but their wages are strictly ₱0.00 and excluded from payroll expense sums.
- **6:00 AM Manila Business Day Alignment:** All shifts and attendance calculations align to the 6:00 AM Asia/Manila cutoff, ensuring late-night jazz sets record cleanly under the appropriate business date.
- **Session Inactivity Watchdog:** Dynamic idle timeout (6h daytime / 3h late night) with an interactive 60-second warning countdown modal. Inactive sessions auto-close attendance records stamped strictly to the employee's **last recorded transaction** (`[AUTO-OUT: Inactive since <time>]`), preventing ghost hour payroll inflation.

### 8. Live Jazz Event Logistics & Door Charge Splits

- **Visual Event Hub:** Multi-view calendar (Month Grid, Week Schedule, Agenda) for scheduling performances, soundchecks, artist lineups, and hero poster uploads.
- **Door Charge & Artist Revenue Splits:** Configurable admission fees with Percentage Splits (e.g. 50/50) or Flat Amount Splits (e.g. ₱200 Artist / ₱100 Venue), integrated POS cart pre-fill (`[✓] Add Door Charge`), and 1-tap payout reconciliation (`settle_artist_door_charge_payout`).
- **Public Read-Only Kiosk (`?mode=events`):** Real-time gig schedule for guests and musicians featuring 1-click `.ics` calendar downloads and print-ready gig sheets.

### 9. Inter-Station Real-Time Chat & Direct Messaging

- **Station-Isolated Channels:** Role-specific channels (`#foh`, `#bar`, `#cafe`, `#kitchen`) ensure prep teams only receive relevant operational traffic. Admin PIN `9999` provides cross-station oversight.
- **Universal 1-on-1 DMs:** Any active staff member can message any colleague regardless of station or role.
- **Real-Time CDC Streaming:** Instant message delivery via Supabase Realtime, unread badges, presence tracking, and sound chimes.

---

## 🎨 Design System & Hardware Ergonomics

- **3-Color Minimalist Palette:**
  - **Monk's Dream Velvet Wine (`#810021`):** Active states, primary action buttons, brand badges, and live timers.
  - **Cashmere Stone & Warm Alabaster (`#EFECE6` / `#F7F5F2`):** Calm, non-glare canvas and card surfaces engineered for dimly-lit jazz club environments.
  - **Deep Espresso (`#1A1617`):** High-contrast typography and iconography.
  - **Muted Stone (`#706864`):** Secondary metadata, timestamps, and subtle borders.
- **Native Touch Ergonomics & Anti-Zoom:**
  - Strict **16px minimum font size** on all form inputs, textareas, and selects (`global.css`), coupled with hardened viewport metadata to prevent iOS/Android browser auto-zoom.
  - Dynamic virtual keyboard clearance (`useVirtualKeyboard.ts`) monitoring `window.visualViewport` to smoothly scroll focused inputs above the software keyboard.
  - ≥48px minimum touch targets across buttons, table cards, and dropdown triggers.
  - 1-tap clear ("✕") affordance on search fields and numeric inputs.

---

## 📁 Monorepo Layout & Feature-First Taxonomy

```
Monk-s-Dream-Jazz-Bar-POS/
├── frontend/                       # React Native (Expo SDK 57) Workstation App
│   ├── App.tsx                     # Station mode switcher, role navigation & inactivity watchdog
│   └── src/
│       ├── features/               # Feature-First 4-Layer Taxonomy (Presentation/App/Domain/Data)
│       │   ├── admin/              # Back-office views (Dashboard, Inventory, Recipes, Readings, Staff)
│       │   ├── auth/               # PIN/Password auth, useAuthStore, Timeclock Kiosk (?mode=timeclock)
│       │   ├── floor/              # 25-table layout grid, WaiterCashierScreen, TableCard
│       │   ├── table-service/      # OpenTabModal, TableItemTransferModal, table move handlers
│       │   ├── orders/             # OrderEntryModal, useOrderStore, order round dispatch
│       │   ├── checkout/           # BillSettlementModal, split-tender, service charge & Senior/PWD
│       │   ├── check-history/      # Settled checks register, receipt reprint queue, Excel exports
│       │   ├── takeout/            # Virtual takeout queue tabs (#T-100), packaging labels
│       │   ├── delivery/           # GrabFood & Foodpanda intake, courier reference mapping
│       │   ├── kds/                # BaristaKdsScreen, KitchenKdsScreen, buzzout pass staging
│       │   ├── inventory/          # Velvet Ledger, stock audits, GroceryRunScreen (?mode=grocery)
│       │   ├── events/             # Visual calendar, PublicEventCalendarScreen (?mode=events)
│       │   ├── printer/            # HardwarePrintStationScreen (?mode=printer), WebUSB/Serial
│       │   ├── cash-drawer/        # Drawer float metrics, cash-in/out, safe drops, Z-readings
│       │   ├── chat/               # Inter-station channels, universal 1-on-1 DMs, presence
│       │   ├── alerts/             # System alerts, auto-86 warnings, cancellation chimes
│       │   └── shared/             # RealtimeGateway, Supabase client, PosDropdown, ErrorBoundary
│       └── global.css              # NativeWind Tailwind styles & touch-action declarations
│
├── packages/
│   ├── shared/                     # Canonical TypeScript models, database.types.ts, Zod schemas
│   ├── printing/                   # ESC/POS byte generator, bitonal logo converter, raw USB drivers
│   └── desktop/                    # Desktop workstation packaging & utilities
│
├── supabase/                       # Supabase BaaS (Database, Migrations, Storage)
│   ├── config.toml                 # Local Supabase ports & service definitions
│   ├── migrations/                 # PostgreSQL declarative DDL migrations & PL/pgSQL stored procedures
│   └── seed.sql                    # Initial venue settings, table layout, recipes & menu photography
│
├── docs/                           # Architectural plans, research documents, and design mockups
├── phases/                         # Step-by-step modular implementation blueprints
└── scripts/                        # Development scripts, Supabase setup, knowledge sync, render build
```

---

## 👥 Staff Roles & Default Credentials Matrix

Operational floor and KDS stations authenticate via **4-digit PINs**, while Admin Back-Office access requires **Username/Password** authentication (protected by a separate 4-digit Floor Manager Override PIN):

| Role                | Username           | Display Name           | Station / Screen Destination    | Default Credential | Floor Override PIN | Core Responsibilities                                                                     |
| :------------------ | :----------------- | :--------------------- | :------------------------------ | :----------------- | :----------------: | :---------------------------------------------------------------------------------------- |
| **Admin / Manager** | `miles_manager`    | Miles (Manager)        | Admin Hub & Floor POS Toggle    | `MonksDream9999!`  |       `9999`       | Full venue control, recipe BOM builder, inventory audit, shift payroll, venue mode switch |
| **Cashier**         | `coltrane_cashier` | Coltrane (Cashier)     | Handheld POS Tablet & FOH       | `1111`             |         —          | Floor table intake, takeout queue, delivery intake, split billing, cash drawer settlement |
| **Floor Waiter**    | `ella_waiter`      | Ella (Floor Waiter)    | Handheld POS Tablet & FOH       | `2222`             |         —          | Table ordering, named tabs, table moves, item transfers, FOH pass delivery, billing       |
| **Bartender**       | `monk_bar`         | Thelonious (Bartender) | Bar KDS (`station:bar`)         | `3333`             |         —          | Cocktails, liquor, beer, wine prep queue, shared Floor POS, and bar cash drawer           |
| **Barista**         | `bill_cafe`        | Bill (Barista)         | Bar KDS (`station:bar`)         | `4444`             |         —          | Artisan espresso, pour-overs, teas, cold drinks prep queue, shared Floor POS, bar drawer  |
| **Kitchen Chef**    | `chet_kitchen`     | Chet (Head Chef)       | Kitchen KDS (`station:kitchen`) | `5555`             |         —          | Hot food, pasta, pizza, appetizers, and dessert prep queue with allergen alerts           |
| **Dishwasher**      | `rosa_dish`        | Rosa (Dishwasher)      | Timeclock Kiosk Only            | `7777`             |         —          | Support staff daily attendance and shift clock-in/out                                     |
| **Sound Tech**      | `marcus_sound`     | Marcus (Sound Tech)    | Timeclock Kiosk Only            | `8888`             |         —          | Audio/visual and acoustic shift attendance clock-in/out                                   |

> [!NOTE]
> All passwords and PINs are cryptographically hashed in PostgreSQL using `pgcrypto` Blowfish bcrypt (`$2a$10$`). Plaintext credentials are never transmitted or stored at rest.

---

## ⚡ Quickstart & Local Development

### Prerequisites

- **Node.js:** $\ge$ 20.0.0
- **pnpm:** $\ge$ 12.0.0 (`corepack enable pnpm` or `npm install -g pnpm`)
- **Docker:** _(Optional, only if running local Supabase CLI containers)_

### 1. Monorepo Installation & Package Build

```bash
# Clone the repository
git clone https://github.com/ichannnj/Monk-s-Dream-Jazz-Bar-POS.git
cd Monk-s-Dream-Jazz-Bar-POS

# Install all monorepo dependencies
pnpm install

# Build shared packages (@monks/shared, @monks/printing)
pnpm run build
```

### 2. Environment Configuration

Ensure `frontend/.env` is configured with your Supabase credentials:

```bash
# Switch to Cloud Supabase configuration
pnpm env:cloud

# Or manually create frontend/.env
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

_(Optional)_ If using **Doppler** for secret orchestration:

```bash
pnpm doppler:login
pnpm doppler:setup
pnpm doppler:pull:dev
```

### 3. Supabase Database Operations

```bash
# Start local Supabase Docker containers
pnpm supabase:start

# Reset local database (applies migrations and runs seed.sql)
pnpm supabase:reset

# Push declarative migrations to linked Cloud Supabase project
pnpm supabase:push

# Regenerate TypeScript definitions from database schema
pnpm supabase:types
```

### 4. Running Development Servers

```bash
# Start Frontend in Expo Web mode (Default Port: 8081)
pnpm --filter @monks/frontend run web

# Start entire Turborepo dev pipeline
pnpm dev

# Start background Linux printer bridge daemon (if using local USB printer)
pnpm printer:daemon
```

### 5. Testing & Code Quality Assurance

The codebase enforces strict unit testing, type safety, linting, and database security guardrails:

```bash
# Run complete Vitest suite (154 tests across packages and frontend)
pnpm test

# Verify TypeScript compilation across all workspaces
pnpm typecheck

# Execute ESLint 9 Flat Config
pnpm lint

# Verify SQL migration security (RLS and search_path enforcement)
pnpm db:lint

# Verify Prettier code formatting
pnpm format:check
```

---

## 🚀 Production Deployment

Monk's Dream POS is optimized for static hosting via **Render**, **Vercel**, or **Cloudflare Pages** backed by **Supabase Cloud BaaS**:

```bash
# Production export build
pnpm build:render
# Compiles packages/shared, packages/printing, and runs:
# expo export --platform web -> outputs static bundle to frontend/dist
```

The production deployment specification is defined in [`render.yaml`](./render.yaml) with SPA client rewrite rules and 1-year immutable caching on static assets (`/_expo/static/*`).

---

## 🗺️ Implementation Roadmap

- [x] **Monorepo Foundation:** Turborepo, Expo SDK 57, NativeWind v4, Zustand 5, and `@monks/shared`.
- [x] **Phase 01: [Data Models, BOM & Seeding](./phases/phase-1-data-models-and-seeding.md):** PostgreSQL migrations, artisan photography seed catalog, `pgcrypto` authentication.
- [x] **Phase 02: [Real-Time Gateway & Depletion Engine](./phases/phase-2-realtime-gateway-depletion.md):** Atomic PL/pgSQL BOM depletion, void restoral, tab settlement, and table moves.
- [x] **Phase 03: [Station KDS Tablets & FOH Workflow](./phases/phase-3-station-kds-tablets.md):** Barista KDS, Kitchen Chef KDS, and FOH pass staging with buzzout chimes.
- [x] **Phase 04: [Full-Stack POS Integration](./phases/phase-4-pos-integration.md):** Feature-first modular architecture, table hydration, and multi-channel order intake.
- [x] **Phase 05: [Hardware Thermal Printing Terminal](./phases/phase-5-thermal-printing.md):** WebUSB & WebSerial ESC/POS printing, bitonal logo lockups, runner slips, and RJ11 drawer kicks.
- [x] **Phase 06: [Admin Console, Inventory Hub & Venue Expense Suite](./phases/phase-6-admin-and-analytics.md):** Operating mode switcher, recipe BOM builder, inventory hub, Timeclock Kiosk, attendance ledger, and Excel exports.
- [x] **Continuous Refinement:** Mobile Grocery Run (`?mode=grocery`), Public Event Calendar (`?mode=events`), anti-zoom virtual keyboard ergonomics, and session inactivity auto-clock-out.

---

## 📄 License & Credits

Engineered exclusively for **Monk's Dream Jazz Bar and Cafe** (Philippines).  
Distributed under the **ISC License**. See [LICENSE](./LICENSE) for details.
