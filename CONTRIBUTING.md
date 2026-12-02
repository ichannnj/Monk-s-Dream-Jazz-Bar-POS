# 🤝 CONTRIBUTING.md — Developer Setup & Collaboration Guide

> **Audience:** Human Engineers, Contributors & Code Reviewers  
> **Mission:** Clean setup, reliable local development, and uniform code quality standards across the Monk's Dream POS monorepo.

---

## 🏗️ Monorepo Structure

```
Monk-s-Dream-Jazz-Bar-POS/
├── docs/                           # Architecture specs, research notes & design mockups
├── phases/                         # Modular implementation blueprints & specs
│   ├── phase-1-data-models-and-seeding.md
│   ├── phase-2-realtime-gateway-depletion.md
│   ├── phase-3-station-kds-tablets.md
│   ├── phase-4-pos-integration.md
│   ├── phase-5-thermal-printing.md
│   └── phase-6-admin-and-analytics.md
│
├── supabase/                       # Supabase BaaS (Database, Auth, Realtime)
│   ├── config.toml                 # Local Supabase ports & service definitions
│   ├── migrations/                 # PostgreSQL schema DDL, RLS policies & RPCs
│   └── seed.sql                    # Initial staff credentials, table layout, recipes & menu
│
├── frontend/                       # React Native (Expo SDK 57 / React 19) POS Application
│   ├── App.tsx                     # Entry point, URL mode router (?mode=printer|timeclock|events) & role switcher
│   └── src/
│       ├── features/               # Feature-first domain modules (4 layers each)
│       │   ├── admin/              # Back-office: Dashboard, Sales, Readings (X/Y/Z), Staff, Attendance/Payroll, Profile
│       │   ├── alerts/             # SharedAlertsView, station notification bells
│       │   ├── auth/               # LoginScreen (Staff PIN / Admin Password), TimeclockKioskScreen, Inactivity Watchdog
│       │   ├── cash-drawer/        # CashDrawerModalView, ledger, drawer metrics
│       │   ├── chat/               # SharedChatView, station-isolated channels & universal DMs
│       │   ├── check-history/      # ChecksHistoryView, inline/split check inspection
│       │   ├── checkout/           # BillSettlementModal, BillServiceChargeSection, settlement.slice
│       │   ├── delivery/           # OnlineDeliveryModal, OnlineDeliveryCard
│       │   ├── events/             # Cafe/Event mode, door charges & event terminal
│       │   ├── floor/              # FloorWorkspaceView, TableCard, TableFilterBar, data/resolver
│       │   ├── inventory/          # Stock audit, recipe depletion & waste tracking
│       │   ├── kds/                # UnifiedKdsScreen, barista/, kitchen/, foh-runner/
│       │   ├── menu/               # data/menu.api, domain/menu.types, data/menu.mock
│       │   ├── orders/             # OrderEntryModal, OrderModifierModal, useOrderStore, data/orders.api
│       │   ├── printer/            # HardwarePrintStationScreen, WebUSB/WebSerial ESC/POS engine
│       │   ├── shared/             # ConfirmationModal, Sidebar, toast/, virtual keyboard hooks, supabase.ts
│       │   ├── table-service/      # TableActionModal, TableItemTransferModal, OpenTableTabModal
│       │   └── takeout/            # NewTakeoutModal, TakeoutQueueCard
│       ├── test/                   # Vitest React Native / SVG test shims
│       └── types/                  # Shared floor domain contracts & legacy type aliases
│
├── packages/                       # Shared Monorepo Packages
│   ├── shared/src/                 # @monks/shared — Zod schemas, database.types.ts, HLC clocks, tax/discount calculators
│   ├── printing/src/               # @monks/printing — Linux USB ESC/POS driver & receipt byte generator
│   └── desktop/                    # @monks/desktop — Electron Windows desktop wrapper with native hardware drivers
│
└── scripts/                        # Automation, DB lint, printer daemon, test runners & Graphify sync
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js:** v20.x or higher (CI uses Node 22)
- **Package Manager:** `pnpm` (repo pinned to `pnpm@12.11.2`)
- **Supabase CLI:** `npx supabase`
- **Optional:** [Doppler CLI](https://docs.doppler.com/) for synced environment secrets (`doppler.yaml`)

### Installation

```bash
# Clone the repository
git clone <repo-url>
cd Monk-s-Dream-Jazz-Bar-POS

# Install dependencies across all workspaces
pnpm install
```

---

## 🛠️ Essential Terminal Commands

### 1. Database, Environments & Secrets

```bash
# Set up local Supabase development environment & Docker containers
pnpm supabase:setup:local

# Start / stop local Supabase containers
pnpm supabase:start
pnpm supabase:stop

# Reset database: wipe test orders/transactions and restore fresh baseline seed
pnpm supabase:reset

# Switch frontend between Local and Cloud environments
pnpm env:local
pnpm env:cloud

# Or pull environment secrets via Doppler
pnpm doppler:login
pnpm doppler:setup
pnpm doppler:pull:dev

# Push migrations to Supabase Cloud Postgres
pnpm supabase:push

# Auto-generate TypeScript definitions from the linked database schema
pnpm supabase:types
```

### 2. Frontend, Desktop & Hardware Printing

```bash
# Start the Expo web preview
pnpm --filter @monks/frontend web

# Run Expo for tablet/native development builds
pnpm --filter @monks/frontend start

# Run all workspace dev tasks via Turborepo (or with Doppler secrets)
pnpm dev
pnpm doppler:run

# Run the Electron Windows desktop wrapper
pnpm --filter @monks/desktop start

# Start the Linux thermal printer daemon (see scripts/start-windows-printer-bridge.bat on Windows)
pnpm printer:daemon
```

> **Standalone Station Modes:** In the web app, append `?mode=printer` for the Hardware Print & Cash Drawer Station, `?mode=timeclock` for the Universal Staff Timeclock Kiosk, or `?mode=events` for the Event Door Terminal.

### 3. Testing, Build & Quality Verification Guardrails

```bash
# 1. Unit Tests (Vitest)
pnpm test                    # Run Vitest suite across frontend and packages

# 2. Static Analysis & Linting (ESLint 9 Flat Config)
pnpm lint                    # Check entire monorepo
pnpm lint:quiet              # Errors only
pnpm lint:fix                # Auto-fix linting issues

# 3. Type Checking (Turborepo / Workspace)
pnpm typecheck               # Build @monks/shared and verify TypeScript types across all workspaces

# 4. Code Formatting (Prettier)
pnpm format:check            # Verify formatting
pnpm format                  # Auto-format all code and markdown

# 5. Supabase BaaS & Database Guardrails
pnpm db:lint                 # Validate SQL migrations (mandatory RLS & search_path)
pnpm db:types:check          # Ensure database.types.ts matches migrations

# 6. Monorepo Build & Knowledge Graph Sync
pnpm build                   # Build @monks/shared, @monks/printing, and @monks/frontend
pnpm build:render            # Production web build script (Render / static hosting)
pnpm sync:knowledge          # Regenerate graphify-out/ after code changes
```

---

## 📐 Architecture Invariants & Standards

1. **Strict TypeScript Types & Feature-First Imports:**
   - Always import domain models and schemas directly from canonical `features/<domain>` or `@monks/shared`.
   - Never re-create barrel facade layers outside of `src/features/`.
2. **React Native & NativeWind v4 Mandate:**
   - The frontend is built for touchscreen tablets and touch PCs using React Native primitives (`View`, `Text`, `Pressable`, `TextInput`, `ScrollView`).
   - Web DOM elements (`<div>`, `<span>`, `<button>`, `<input>`) are **strictly prohibited** in `frontend/` and blocked by ESLint.
   - Styling uses NativeWind v4 (`className="..."`). Touch & anti-zoom floor: all text inputs must enforce `font-size >= 16px` (`text-base` or larger) and touch targets must be at least `48px` (`min-h-[48px] min-w-[48px]`).
3. **Role-Based Conditional Navigation:**
   - Navigation is handled through role-based conditional switching and standalone `?mode=` routing inside [frontend/App.tsx](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/App.tsx) based on `currentUser.role` in `useAuthStore`.
   - **DO NOT** introduce Expo Router or create a `src/app/` directory.
4. **Supabase BaaS & Database Guardrails:**
   - Every `CREATE TABLE` migration must include `ENABLE ROW LEVEL SECURITY;`.
   - Every `SECURITY DEFINER` function must explicitly set `SET search_path = public;`.
   - Client credentials in [supabase.ts](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/frontend/src/features/shared/infrastructure/supabase.ts) are validated at startup with Zod.
5. **Git Hooks & CI Automation:**
   - **Pre-commit:** Husky runs `lint-staged` (Prettier + ESLint fix on staged `.ts/.tsx/.js/.jsx`, Prettier on `.json/.md`).
   - **Pre-push:** Runs `pnpm typecheck`, `pnpm build`, and `pnpm db:lint`.
   - **CI:** GitHub Actions (`.github/workflows/ci.yml`) runs `lint`, `typecheck`, `build`, `db:lint`, `db:types:check`, and `format:check` via manual `workflow_dispatch`.
6. **Preserve Documentation & Comments:**
   - Maintain all existing comments, docstrings, and documentation structure across commits.
   - Keep `graphify-out/` updated via `pnpm sync:knowledge` whenever code files are added, modified, or refactored.
7. **Feature-First 4-Layer Taxonomy & 250–350 LOC Standard:**
   - To preserve token efficiency and ensure clean separation of concerns, all logic under `frontend/src/features/<domain>/` is organized into 4 explicit layers:
     - `presentation/`: React Native screens, modals, components, and local UI state hooks.
     - `application/`: Workflow coordinators, Zustand store slices (`*.slice.ts`), and optimistic updates.
     - `domain/`: Business rules, formulas, calculations, and local domain types.
     - `data/`: Supabase queries/RPCs (`*.api.ts`), database resolvers, and realtime handlers.
   - All source files strictly target **250–350 lines of code max**.
   - Refer to [AGENTS.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/AGENTS.md) for the active Repository Architecture, Staff PIN Matrix, and Task-to-File Fast Router.

---

## 🌿 Git & Pull Request Guidelines

- **Branching & Merge Flow:**
  - Create every PR on a dedicated branch off `dev` (`git checkout -b <type>/<name>`), merge into `dev`, and then merge `dev` into `main`.
  - **PR Size Invariant:** Target **200–400 LOC max** per PR (excluding lockfiles and generated types); split larger features into sequential, self-contained PR branches off `dev`.
- **Branch Naming:** `feat/<phase-or-feature>`, `fix/<issue-name>`, `refactor/<scope>`, `docs/<topic>`.
- **Commit Messages:** Follow conventional commits:
  - `feat(kds): add station buzzout timer badge`
  - `fix(depletion): prevent double decrement on order update`
  - `docs(contributing): update setup and architecture guide`
- **Pre-PR / Pre-Commit Verification Steps:**
  - [ ] `pnpm test` passes all Vitest unit tests.
  - [ ] `pnpm typecheck` passes with zero errors across all workspaces.
  - [ ] `pnpm lint:quiet` passes with zero errors.
  - [ ] `pnpm db:lint` passes all migration security checks.
  - [ ] `pnpm build` completes successfully.
  - [ ] `pnpm format:check` reports all files formatted.

---

## 📚 Cross References

- Business Domain & Venue Rules: [CONTEXT.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/CONTEXT.md)
- Agent Operating Guidelines & Router: [AGENTS.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/AGENTS.md)
- Phased Implementation Blueprint: [PHASES.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/PHASES.md)
- Master Venue Requirements: [REQUIREMENTS.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/REQUIREMENTS.md)
