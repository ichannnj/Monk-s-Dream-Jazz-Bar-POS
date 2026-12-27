<p align="center">
  <img src="packages/printing/src/assets/monks-dream-logo-lockup.png" alt="Monk's Dream Jazz Bar" width="380" />
</p>

<p align="center">
  <strong>Full-stack POS, Kitchen Display, Inventory, and Shift-Reporting Platform for Monk's Dream Jazz Bar.</strong><br />
  Single Expo / React Native Web codebase for floor tablets, back-office browsers, Windows Electron, and Android APK—built on Supabase with direct ESC/POS thermal printing.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React_Native-Expo_SDK_57-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo SDK 57" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase PostgreSQL" />
  <img src="https://img.shields.io/badge/NativeWind_v4-Tailwind_CSS-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="NativeWind v4" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.7" /><br />
  <img src="https://img.shields.io/badge/Turborepo-Monorepo-EF4444?style=for-the-badge&logo=turborepo&logoColor=white" alt="Turborepo" />
  <img src="https://img.shields.io/badge/Vitest-56_Test_Files-6E9F18?style=for-the-badge&logo=vitest&logoColor=white" alt="56 Vitest Test Files" />
  <img src="https://img.shields.io/badge/Hardware-WebUSB_%7C_WebSerial_ESC%2FPOS-810021?style=for-the-badge" alt="WebUSB and WebSerial ESC/POS" />
</p>

---

The venue operates two modes inside one system: daytime specialty coffee and bistro service (**Cafe Mode**), and evening seated cocktail service with live jazz gigs and door-charge splits (**Event Mode**). Because it serves an intimate lounge, the app follows a strict **zero public screen** rule—no overhead TVs, queue boards, or customer-facing kiosks.

## Architecture

Clients talk directly to Supabase over HTTPS and WebSocket Realtime channels, with credential exchange handled by a dedicated Edge Function and state mutations executed inside transactional PL/pgSQL RPCs.

```mermaid
flowchart LR
  subgraph Clients["Workstation Clients (Expo / RN Web, Electron, Android APK)"]
    POS["Floor POS\nWaiter / Cashier"]
    KDS["Bar & Kitchen KDS\nStation Tablets"]
    Admin["Back-Office\nAdmin / Accountant / Owner"]
    Modes["Dedicated Modes\n?mode=printer · timeclock · events · grocery"]
  end

  subgraph Supabase["Supabase Backend"]
    Auth["Edge Function\nauth-gateway"]
    DB["PostgreSQL + RLS\n114 migrations · PL/pgSQL RPCs"]
    RT["Realtime CDC\nScoped per role & mode"]
    Storage["Storage\nMenu & inventory assets"]
  end

  subgraph Hardware["Counter Hardware"]
    Printer["57mm / 80mm ESC/POS Printer\nWebUSB / WebSerial / Local Bridge"]
    Drawer["Single Store Till\nRJ11 solenoid kick"]
  end

  Clients --> Auth
  Auth --> DB
  Clients --> DB
  DB --> RT
  RT --> Clients
  Clients --> Storage
  Modes -- "Web Locks leader\nclaim print_jobs" --> Printer
  Printer -- "cash events only" --> Drawer
```

## Key Engineering Decisions

Rather than hiding behind a generic CRUD template, the codebase tackles several real operational problems documented in [`docs/adr/`](./docs/adr/) and enforced in migrations and tests:

- **Fast shared-tablet login without sacrificing RLS ([ADR-0001](./docs/adr/0001-edge-auth-jwt-gateway.md), [ADR-0002](./docs/adr/0002-shadow-auth-users-and-override-tokens.md)):** Floor staff sign in with a username and 4-digit PIN instead of typing emails on shared tablets. A Supabase Edge Function (`supabase/functions/auth-gateway`) verifies bcrypt hashes with sliding-window rate limiting and lockouts, maps each account to a shadow `auth.users` identity, and returns a standard refreshable Supabase JWT with role claims. Restricted actions (post-prep voids, venue mode switches) require a 60-second single-use Override Approval Token consumed atomically by the target PostgreSQL RPC—there is no client-side PIN check or offline `'9999'` bypass.
- **Device-paired credentials for unattended terminals ([ADR-0003](./docs/adr/0003-device-paired-station-credentials.md)):** Print stations (`?mode=printer`) and timeclock kiosks (`?mode=timeclock`) do not rely on `anon` access or static keys bundled into `EXPO_PUBLIC_*` env vars. Admins generate one-time 10-minute pairing codes exchanged for revocable, device-scoped Station Credentials locked by RLS to only their station tables and RPCs.
- **Gapless receipt serials & deletion guards:** Non-transactional PostgreSQL `SEQUENCE` objects burn serial numbers whenever a checkout rolls back. Migration [`20261213000002`](./supabase/migrations/20261213000002_gapless_receipt_serials_and_comp_backfill.sql) replaces them with a row-locked `serial_counters` table, switches `payments.tab_id` from `ON DELETE CASCADE` to `ON DELETE RESTRICT`, and adds `BEFORE DELETE` guard triggers on settled tabs and payments.
- **6:00 AM Asia/Manila business day:** A drink closed at 1:30 AM belongs to the previous night's close. All dashboards, readings, DTR logs, and exports route date boundaries through [`businessDay.ts`](./frontend/src/features/shared/utils/businessDay.ts) (fixed UTC+08:00, 06:00 cutoff) rather than relying on browser timezone or `toISOString().split('T')[0]`.
- **Single Store Till unification ([ADR-0008](./docs/adr/0008-single-store-till-unification.md)):** Early iterations split cash tracking into separate Floor and Bar drawers, which drifted from the venue's single physical cash box. Cash settlements, drops, payouts, and X/Y/Z readings now reconcile against one shared Store Till (`drawer_target = 'main'`), while zone analytics (`Cafe Area`, `Music Lounge`, `Takeout`, `GrabFood` / `Foodpanda`) stay independent reporting dimensions.
- **Direct-to-hardware ESC/POS printing without duplicate tickets:** `@monks/printing` encodes raw 57mm (32-col) and 80mm (48-col) ESC/POS commands, converts the brand logo into 1-bit `GS v 0` raster bytes, and pulses the RJ11 cash drawer (`ESC p 0 25 250`) only on cash settlements and till movements. The print station supports WebUSB, WebSerial, a Windows/Linux local bridge, and Electron auto-selection, using the Web Locks API plus atomic job claims to prevent two open browser tabs from double-printing.
- **Scoped Realtime subscriptions:** [`realtimeSubscriptionScope.ts`](./frontend/src/features/shared/utils/realtimeSubscriptionScope.ts) isolates WebSocket channels by authenticated role and URL mode—public event views subscribe only to public event rows, and read-only audit roles never open staff chat or presence channels.
- **Atomic inventory & Philippine fiscal math:** Recipe BOM depletion runs inside PostgreSQL transactions when KDS items move to `READY`, with automatic raw-material restoral on pre-prep voids. Checkout handles split-tender payments, multi-tab item transfers, explicit service-charge prompts (never pre-selected), and the two-step Senior Citizen / PWD calculation (VAT-exempt base + 20% discount). Pre-BIR VAT suppression is currently active (`TODO(BIR)`), while [`ADR-0009`](./docs/adr/0009-bir-rmo-24-2023-append-only-fiscal-ledger.md) outlines the proposed append-only ledger and hash-chained Validation Seal design for future accreditation.
- **Genuine Excel & print reports ([ADR-0004](./docs/adr/0004-xlsx-workbooks-and-semantic-print-reports.md)):** Exports use `exceljs` for real OpenXML `.xlsx` workbooks (not renamed CSVs/HTML) and semantic `@media print` layouts for A4 reports and DTR sheets.
- **Automated SQL security guardrails:** Every PR runs [`scripts/lint-migrations.sh`](./scripts/lint-migrations.sh) to verify that every created table enables RLS, every `SECURITY DEFINER` function pins `search_path` (including `pg_temp` on newer migrations), and no permissive `USING (true)` policy or `anon` grant slips in undocumented.

## Workstation Modes & Roles

The app switches screens by role and query parameter inside [`frontend/App.tsx`](./frontend/App.tsx), lazy-loading heavy back-office and standalone screens to keep floor tablet startup fast.

### Dedicated URL Modes

| Route              | Purpose                                                                                                           |
| :----------------- | :---------------------------------------------------------------------------------------------------------------- |
| `/`                | Authenticated POS router for Floor POS, Bar KDS, Kitchen KDS, and Back-Office                                     |
| `/?mode=printer`   | Unattended thermal print & cash drawer station (paired via Station Credential; Web Locks single-leader execution) |
| `/?mode=timeclock` | Standalone Daily Time Record (DTR) kiosk for clock-in/out and unpaid break punches across all staff               |
| `/?mode=events`    | Public read-only live jazz schedule with poster view, `.ics` export, and printable gig sheets (no backstage data) |
| `/?mode=grocery`   | Mobile restocking checklist surfacing ingredient deficits, PAR targets, unit costs, and receipt uploads           |

### Role Access Matrix

| Role                        | Auth Method                          | Access Scope                                                                                     |
| :-------------------------- | :----------------------------------- | :----------------------------------------------------------------------------------------------- |
| `admin` / `manager`         | Username + password (+ override PIN) | Full back-office console, recipe BOM, inventory, staff, stations, settings, and floor POS toggle |
| `accountant`                | Username + password                  | Read-only back-office: `dashboard`, `sales`, and `attendance` (no floor POS or mutations)        |
| `owner`                     | Username + password                  | Read-only back-office: `dashboard`, `sales`, and `attendance` (no chat, presence, or mutations)  |
| `cashier` / `waiter`        | Username + 4-digit PIN               | 25-table floor layout (15 Cafe Area, 10 Music Lounge), named tabs, takeout/delivery, checkout    |
| `bartender` / `barista`     | Username + 4-digit PIN               | Bar KDS (`station:bar`), beverage prep queue, shared Floor POS, Store Till, and checks history   |
| `kitchen`                   | Username + 4-digit PIN               | Kitchen KDS (`station:kitchen`) ticket queue with timers, modifiers, allergens, and void alerts  |
| Support staff (no POS role) | Username + 4-digit PIN (kiosk only)  | Timeclock Kiosk punches only (dishwashers, security, cleaners, sound techs, musicians)           |

## Tech Stack

- **Frontend:** Expo SDK 57, React 19, React Native 0.86 (`react-native-web`), NativeWind v4, Zustand 5, TanStack Query 5, Zod 4, ExcelJS
- **Backend:** Supabase (PostgreSQL, `pgcrypto` bcrypt hashing, PL/pgSQL RPCs, Deno Edge Functions, Realtime CDC, Storage)
- **Hardware & Packaging:** Custom ESC/POS driver (`@monks/printing`), WebUSB / WebSerial, Electron 33 (`@monks/desktop`), Capacitor 7 Android APK (`@monks/tablet-apk`)
- **Tooling & QA:** Turborepo, pnpm 12, TypeScript, Vitest 5 (56 test files covering pricing math, split tender, multi-tab settlement, ESC/POS encoding, offline queue durability, realtime scoping, RBAC, and a 100-guest multi-round stress test), ESLint 9 flat config, Prettier, Husky, GitHub Actions

## Monorepo Layout

```text
├── frontend/                  # Expo / React Native Web app (feature-first architecture)
│   ├── App.tsx                # Role-based router, URL modes, inactivity watchdog, hardware hotplug
│   └── src/features/          # admin, alerts, auth, cash-drawer, chat, check-history, checkout,
│                              # delivery, events, floor, inventory, kds, menu, orders, printer,
│                              # shared, table-service, takeout
├── packages/
│   ├── shared/                # Shared domain types, Zod schemas, generated database.types.ts
│   ├── printing/              # ESC/POS command builder, bitonal logo rasterizer, CLI print daemon
│   ├── desktop/               # Electron wrapper (auto-grants WebUSB/WebSerial printer permissions)
│   └── tablet-apk/            # Capacitor Android project for floor tablets (cloud-only, no USB)
├── supabase/
│   ├── functions/auth-gateway # Edge Function for login, pairing, overrides, and rate limiting
│   ├── migrations/            # 114 SQL migrations with RLS and SECURITY DEFINER invariants
│   ├── rollbacks/             # Manual rollback scripts for select schema changes
│   └── seed.sql               # Venue settings, 25 tables, initial menu, recipes, and dev data
├── docs/
│   ├── adr/                   # 9 Architecture Decision Records (0001–0009)
│   ├── agents/                # Issue tracker, triage, and domain documentation conventions
│   └── research/              # Domain notes (thermal receipts, PH tax math, DTR, storage)
├── scripts/                   # DB migration linter, type-sync check, Render build, APK/printer tools
├── GLOSSARY.md                # Canonical domain vocabulary
├── CONTRIBUTING.md            # Development conventions and PR workflow
└── render.yaml                # Static hosting config with CSP, security headers, and caching
```

## Local Development

### Prerequisites

- Node.js >= 20 (CI and Render builds use Node 22)
- `pnpm` 12.11.2 (`corepack enable pnpm` or `npm install -g pnpm@12.11.2`)
- Docker (only needed for local Supabase containers)

### Setup

```bash
git clone https://github.com/ichannnj/Monk-s-Dream-Jazz-Bar-POS.git
cd Monk-s-Dream-Jazz-Bar-POS

pnpm install
pnpm build
```

Configure `frontend/.env` using your Supabase project values (see [`frontend/.env.example`](./frontend/.env.example)):

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<your-project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
```

If running against a local Supabase stack:

```bash
pnpm supabase:start
pnpm supabase:reset          # applies migrations and seed.sql
```

Or run `pnpm supabase:setup:local` to start Docker Supabase and configure `frontend/.env` automatically.

Start the web dev server (or the full Turborepo pipeline):

```bash
pnpm --filter @monks/frontend web
# or
pnpm dev
```

For local USB thermal printing on Linux, run `pnpm printer:daemon` once `@monks/printing` is built.

### Checks & Verification

These are the same checks enforced in [`.github/workflows/ci.yml`](./.github/workflows/ci.yml):

```bash
pnpm lint                    # ESLint 9 flat config across workspaces
pnpm typecheck               # Build @monks/shared and typecheck all packages
pnpm build                   # Build shared, printing, and Expo web export
pnpm test                    # Run Vitest unit & stress suite (56 test files)
pnpm db:lint                 # Validate RLS, search_path, and anon grant rules in migrations
pnpm db:types:check          # Verify generated Supabase types are in sync
pnpm format:check            # Prettier check
```

To run the optional Supabase security contract integration tests against a configured environment:

```bash
pnpm test:integration
```

## Deployment & Packaging

- **Web (Render):** `pnpm build:render` builds `@monks/shared`, `@monks/printing`, and exports `frontend/dist`. [`render.yaml`](./render.yaml) configures SPA rewrites, `Content-Security-Policy` (restricting `usb` and `serial` permissions to `self` and allowing local print bridge loopback), `X-Frame-Options: DENY`, and immutable caching for `/_expo/static/*` and `/assets/*`.
- **Windows Counter Terminal:** `pnpm --filter @monks/desktop build:win` packages an NSIS installer and portable build that auto-authorizes attached USB serial/WebUSB thermal printers inside a sandboxed Electron window (`nodeIntegration: false`, `contextIsolation: true`, `sandbox: true`).
- **Android Floor Tablets:** `pnpm apk:debug` / `pnpm apk:release` builds the Capacitor Android wrapper (also wired into [`.github/workflows/build-tablet-apk.yml`](./.github/workflows/build-tablet-apk.yml)).

## Current Status & Roadmap

**Implemented**

- Multi-channel Floor POS (Cafe Area, Music Lounge, Takeout, GrabFood/Foodpanda intake), named customer tabs, multi-round ordering, and item transfers
- Bar & Kitchen KDS with cook timers, allergen/modifier display, cancellation alerts, and FOH expediter pass staging
- Atomic BOM inventory depletion, void restoral, PAR alerts, Moving Average Cost tracking, waste/stocktake logs, and mobile grocery checklist
- Single Store Till accountability, split-tender checkout, Senior/PWD two-step discount math, explicit service charge prompt, and X/Y/Z fiscal readings
- Direct ESC/POS printing (57mm/80mm, raster logo, drawer kick, Web Locks leader) with WebUSB, WebSerial, Electron, and daemon bridges
- Edge Auth Gateway with shadow `auth.users`, rate limiting, single-use Manager Override tokens, device-paired station credentials, and read-only `accountant`/`owner` roles
- Standalone DTR Timeclock Kiosk (with break punches, tardiness/undertime tracking, and inactivity auto-clock-out aligned to the 6:00 AM Manila cutoff)
- Event calendar, door-charge artist split payouts, public `?mode=events` view, and station-scoped real-time staff chat

**Planned / Proposed**

- **BIR RMO No. 24-2023 accreditation mode ([ADR-0009](./docs/adr/0009-bir-rmo-24-2023-append-only-fiscal-ledger.md)):** Status is `proposed`—adding append-only retention-locked fiscal tables, hash-chained SHA-256 Validation Seals, separate Sales Invoice (`SI-000001-00`) and adjustment series, and a Pre-PTU / Accredited mode toggle once permit issuance begins.

## Documentation

- [`GLOSSARY.md`](./GLOSSARY.md) — Canonical domain language (actors, credentials, hardware, fiscal readings, venue modes)
- [`docs/adr/`](./docs/adr/) — Architecture Decision Records explaining key trade-offs
- [`frontend/DESIGN.md`](./frontend/DESIGN.md) — Velvet Ledger palette, typography, and 48px/16px touch ergonomics
- [`CONTRIBUTING.md`](./CONTRIBUTING.md) — Branching, commit, lint, and PR guidelines
- [`PHASES.md`](./PHASES.md) · [`CONTEXT.md`](./CONTEXT.md) · [`REQUIREMENTS.md`](./REQUIREMENTS.md) — Detailed operational specs and build history

## License

ISC (see [`package.json`](./package.json)).
