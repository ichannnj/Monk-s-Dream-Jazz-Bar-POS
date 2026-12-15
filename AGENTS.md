# Agent Operating Guidelines — Monk's Dream Jazz Bar POS

> **Detailed Specs & Full File Router:** [CONTEXT.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/CONTEXT.md) · [PHASES.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/PHASES.md) · [CONTRIBUTING.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/CONTRIBUTING.md)  
> **Golden Rule:** **NEVER read large files (`REQUIREMENTS.md`, `CONTEXT.md`, `mockData.ts`, `database.types.ts`) in full.** Use `rg -n` + targeted `read_file` (`StartLine`/`EndLine`, 250–350 LOC max).  
> **PR Size & Branching:** Target **200–400 LOC max** per PR on a dedicated branch off `dev` (`feat/*`, `refactor/*`, `fix/*`, `docs/*`). **NEVER commit, merge, or push directly to `main`** unless explicitly asked to release `dev` to `main`.  
> **Frontend Design Discipline (`impeccable`):** Always follow `frontend/DESIGN.md` and `.agents/skills/impeccable/scripts/impeccable` for UI changes.

---

## 🔑 Staff PIN & Role Matrix

| Role                | PIN / Auth                            | Responsibilities                           | Destination                                      |
| :------------------ | :------------------------------------ | :----------------------------------------- | :----------------------------------------------- |
| **Admin / Manager** | `MonksDream9999!` / `9999` (Override) | Full access, recipes, inventory, settings  | All screens                                      |
| **Accountant**      | `@Nette08` (User: `Nette`)            | Read-only Dashboard, Sales, Readings & DTR | Back-Office (`dashboard`, `sales`, `attendance`) |
| **Cashier**         | `1111`                                | Counter intake, settlement, cash drawer    | Floor POS                                        |
| **Floor Waiter**    | `2222`                                | Table ordering, FOH pass delivery, tabs    | Floor POS (Tables/FOH)                           |
| **Bartender**       | `3333`                                | Cocktails, liquor, beer, wine              | `station:bar`                                    |
| **Barista**         | `4444`                                | Espresso, coffee, teas, cold drinks        | `station:bar`                                    |
| **Kitchen Chef**    | `5555`                                | Hot food, pasta, pizza, desserts           | `station:kitchen`                                |

---

## 🛡️ Critical System Guardrails

- **Business Day (6:00 AM Asia/Manila):** All reports, checks, attendance, and exports MUST use `frontend/src/features/shared/utils/businessDay.ts` (`toBusinessDate`, `getReportBounds`, `addBusinessDays`). Never use `new Date().toISOString().split('T')[0]` for Manila dates.
- **Pricing, 12% VAT & Service Charge:** Menu prices are VAT-inclusive (`÷ 1.12`); Senior/PWD uses 2-step VAT-exempt + 20% off; Service Charge (10%) is explicitly prompted at settlement (never pre-selected); receipts are Non-BIR (`TODO(BIR)`).
- **Routing & KDS:** Category-based routing (`station:bar`, `station:kitchen`). Zero public/overhead customer KDS displays.
- **Architecture:** Role-based switching in `frontend/App.tsx` (never Expo Router). All frontend code lives under `frontend/src/features/<domain>/{presentation,application,domain,data}/`.
- **Database:** Mandatory RLS on every table (`ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`). `SECURITY DEFINER` functions must declare `SET search_path = public;`.
- **Full Domain Specs:** See [CONTEXT.md](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/CONTEXT.md) for detailed rules on Printing (57mm/80mm ESC/POS), Inventory/BOM, Door Charge splits, Inactivity Watchdog, Timeclock Kiosk, and Accounting.

---

## 🗺️ Domain Directory Router

Use `graphify query "<question>"` or `rg -n` inside these domain folders (see `CONTEXT.md` for the full file-by-file router):

| Domain                     | Path                                                                                                                                                  |
| :------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Floor POS & Tables**     | `frontend/src/features/floor/` · `frontend/src/features/table-service/`                                                                               |
| **Orders & Menu**          | `frontend/src/features/orders/` · `frontend/src/features/menu/`                                                                                       |
| **Checkout & Receipts**    | `frontend/src/features/checkout/` · `frontend/src/features/check-history/`                                                                            |
| **Takeout & Delivery**     | `frontend/src/features/takeout/` · `frontend/src/features/delivery/`                                                                                  |
| **KDS, FOH, Alerts, Chat** | `frontend/src/features/kds/` · `alerts/` · `chat/`                                                                                                    |
| **Cash Drawer & Printer**  | `frontend/src/features/cash-drawer/` · `frontend/src/features/printer/` · `packages/printing/`                                                        |
| **Events & Door Charge**   | `frontend/src/features/events/`                                                                                                                       |
| **Admin Back-Office**      | `frontend/src/features/admin/` (views: `dashboard`, `transactions-overview`, `readings`, `attendance`, `staff`, `inventory`, `stations`, `profile`)   |
| **Auth & Timeclock**       | `frontend/src/features/auth/`                                                                                                                         |
| **Shared UI & Utils**      | `frontend/src/features/shared/` (`PosDropdown`, `PosDatePickerModal`, `PosDateTriggerBar`, `PosTimePickerModal`, `ResponsiveModal`, `businessDay.ts`) |
| **DB Migrations**          | `supabase/migrations/`                                                                                                                                |

---

## 🎨 Coding & UI Standards

- **NativeWind v4 Only:** Use `className="..."` on React Native primitives (`View`, `Text`, `Pressable`, `TextInput`, `ScrollView`). Zero `StyleSheet.create`, zero web DOM tags (`<div>`, `<button>`, `<input>`), zero `bg-white` (use Velvet Ledger `#F5F3EB` surface, `#EAE6DA` canvas, `#810021` wine, `#1A1617` ink, `#D8D2C5` borders).
- **Touch & Typography:** Every interactive element `min-h-[48px] min-w-[48px]`; every on-screen text/input `≥ 16px` (`text-base`); numeric/date/currency displays use `tabular-nums`.
- **Responsive & Dropdown-First:** Support `360px` mobile to `4K` desktop; use `PosDropdown` and `ResponsiveModal` instead of crowded button walls.
- **Quiet CLI:** Use `pnpm lint:quiet`, `git status --short`, and surgical `read_file` ranges.

---

## ✅ Verification Checklist

Run before completing a feature/PR:

1. `pnpm typecheck`
2. `pnpm lint:quiet`
3. `pnpm test`
4. `pnpm sync:knowledge` (once at the end of a feature/PR)
5. `pnpm build` (automatically verified on `git push` by Husky)

---

## Agent skills

- **Issue tracker:** GitHub Issues via `gh` CLI. See `docs/agents/issue-tracker.md`.
- **Triage labels:** Canonical triage roles mapped 1:1. See `docs/agents/triage-labels.md`.
- **Domain docs:** Single-context (`GLOSSARY.md` + `docs/adr/` at repo root). See `docs/agents/domain.md`.
