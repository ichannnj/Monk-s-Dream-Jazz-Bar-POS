# Inventory & Auditing Overhaul — Architecture & Phased PR Plan

> **Baseline Branch:** `dev`  
> **Reference Spreadsheet:** `WIP_NOV_A-Z_Ingredient_Costing (1).xlsx`  
> **Scope:** Bar & Cafe inventory live today; extensible data model for Kitchen and Shared departments.

---

## 1. Approved Requirements & Architectural Decisions

All requirements below were verified against the codebase and resolved during the `/grill-me` design interview:

### 1.1 Department & Category Scoping (`BAR` Today, `KITCHEN` Ready)

- Add a first-class **`department`** scope (`'BAR' | 'KITCHEN' | 'CAFE' | 'SHARED'`) on inventory categories, inventory items, and stocktake sessions.
- Replace the hardcoded 9-value PostgreSQL `inventory_category` enum with a dynamic **`public.inventory_categories`** table (`id`, `slug`, `name`, `department`, `sort_order`, `is_active`), seeded with the spreadsheet's 15 categories and mapped cleanly to departments while preserving legacy category codes during migration.

### 1.2 Costing Formula, VAT Basis & Yield %

- Mirror the spreadsheet's costing structure on every inventory SKU:
  - `purchase_price_gross` (`Price`)
  - `is_vat_exempt` (boolean; e.g., VAT-exempt agricultural/raw items like Dried Hibiscus where `Price NON VAT = Price`)
  - `purchase_price_net_vat` (`= purchase_price_gross / 1.12` when taxable, or `= purchase_price_gross` when exempt)
  - `pack_size` (`Weight` in base UOM, e.g., `750` ml, `1000` g, `3` pcs)
  - `yield_percent` (`Yield` decimal `0.0001..1.0000`, e.g., `0.97` for 97% usable yield)
  - `effective_yield_qty` (`= pack_size * yield_percent`, i.e., `Yield in UOM`)
  - `cost_per_uom` / `unit_cost` (`NUMERIC(12, 4)` precision so sub-peso per-ml costs like `₱0.0604/ml` never round to zero)
- **Costing Formula:** Compute `Price per UOM = purchase_price_gross / (pack_size * yield_percent)` (matching the spreadsheet's `Price / Yield in UOM`), while storing `purchase_price_net_vat` and supporting a future venue-level Non-VAT costing toggle.
- **Yield Application:** Apply `yield_percent` strictly to **usable unit cost** (`cost_per_uom`) while tracking physical shelf stock and KDS order-ready recipe depletion at **net recipe quantities** (`ml`, `g`, `pcs`) so shelf counts match physical bottles/grams without double-penalizing stock.

### 1.3 Multi-Brand SKUs & Purchase-vs-Pour UOM Conversions

- Keep each **Brand + Pack-Size SKU** as a distinct `inventory_items` row, storing structured metadata: `item_name` (base ingredient), `description` (spec/style, e.g., `1800 Blanco`, `Red Bitter`), `brand` (`1800`, `Monin`, `Orchid`), `supplier_id`, `purchase_unit` (`bottle`, `can`, `pack`, `bag`, `box`, `unit`), `pack_size`, and standardized `base_uom` (`ml`, `g`, `pcs`).
- Normalize inconsistent spreadsheet UOM synonyms (`grams` → `g`, `L`/`kg` → base units where appropriate).
- Provide an automatic **UOM conversion engine** (`bottle`/`pack` ↔ `base_uom`, `L` ↔ `ml`, `kg` ↔ `g`, `oz`/`cl`/`dash`/`tsp`/`tbsp` ↔ `ml`) across Restock Intake, Stocktake Counting, Waste Logging, and Recipe BOMs.

### 1.4 Costing Updates on Restock & Catalog Edits

- Widen `unit_cost` / `cost_per_uom` to `NUMERIC(12, 4)`.
- Store both **Weighted Moving Average Cost (`unit_cost`)** and **Latest Pack Price (`purchase_price_gross`, `purchase_price_net_vat`, `last_purchase_cost`)**.
- On **Restock Intake**, accept quantity in either Purchase Pack Units (`bottles`/`packs`) or Base UOM (`ml`/`g`/`pcs`), convert to Base UOM, compute the incoming yield-adjusted cost per UOM (`pack_price / (pack_size * yield_percent)`), and update Weighted MAC automatically.
- Direct catalog edits to `purchase_price_gross`, `pack_size`, `yield_percent`, or `is_vat_exempt` immediately recalculate `purchase_price_net_vat`, `effective_yield_qty`, `unit_cost`, and downstream Recipe BOM COGS & margins.

### 1.5 Period-Based Stocktake Audits & Variance Workflow

- Support department-scoped Stocktake Sessions with lifecycle **`DRAFT` → `IN_REVIEW` → `COMPLETED`** (so mid-shift interruptions on tablets never lose partial counts).
- Support **Pack + Open-Remainder counting** (e.g., `2 bottles + 350 ml` → `1850 ml`) for physical bar bottle counts.
- Compute full **Period Variance Reconciliation** per item since the last completed department audit (or configured window):
  - `Opening Stock + Restocks - Theoretical Recipe Usage - Logged Waste = Expected Closing`
  - `Variance Qty = Actual Physical Count - Expected Closing`
  - `Variance Cost = Variance Qty * Unit Cost`
  - `Variance % = (Variance Qty / Expected Closing) * 100` (guarded for zero expected)
- Enforce **±2% default variance tolerance** (configurable per session/category): any discrepancy exceeding tolerance (`|variance %| > tolerance`) requires a **Variance Reason** tag (`OVER_POUR`, `SPILLAGE_BREAKAGE`, `UNLOGGED_COMP`, `SPOILAGE_EXPIRED`, `COUNT_ERROR`, `SHRINKAGE_THEFT`, `OTHER`).
- Add a **Stocktake Session Detail Drill-Down** modal/view to inspect historical `stocktake_items` line-by-line.

### 1.6 Shrinkage, Wastage & Auto-86 Parity

- Allow Waste/Spillage logging in **Purchase Pack Units or Base UOM** (e.g., `1 broken bottle` or `60 ml spilled`) with optional notes, usable in both Admin Inventory and KDS (`AdjustStockModal`).
- Ensure both `log_inventory_waste` and stocktake commits invoke `sync_products_auto_86_for_inventory_item` so menu item availability stays consistent.

### 1.7 Spreadsheet Seeding & Excel Parity

- Seed the 15 categories, suppliers, and `BAR & CAFE` master items from `WIP_NOV_A-Z_Ingredient_Costing (1).xlsx` via an idempotent migration/seed pipeline while preserving any existing `product_ingredients` links.
- Upgrade `exportInventoryValuationToExcel` to emit the full costing columns (`Department`, `Category`, `Item`, `Description`, `Brand`, `Supplier`, `Price Gross`, `Price NON VAT`, `Base UOM`, `Pack Weight`, `Yield %`, `Yield in UOM`, `Price per UOM`, `Current Stock`, `Valuation`, `Par Level`), add a **Stocktake Variance Report** Excel export, and provide an in-app CSV/XLSX bulk importer for ongoing Kitchen/Bar onboarding.

---

## 2. Multi-Branch Sequential PR Breakdown

Each PR below branches off `dev`, targets **200–400 LOC** (excluding generated types and SQL seed data), leaves `dev` compiling and passing checks cleanly after merge, and must be completed one PR at a time.

---

### PR 1 — Pure Domain Engine: UOM Conversions, Yield Costing & Variance Math

- **Branch:** `refactor/inv-1-domain-uom-and-costing`
- **Estimated LOC:** ~280–340 LOC
- **Allowed Folders / Files:**
  - `frontend/src/features/admin/presentation/views/inventory/utils/uomConversion.ts` _(NEW)_
  - `frontend/src/features/admin/presentation/views/inventory/utils/inventoryCalculations.ts`
  - `frontend/src/features/admin/__tests__/uomConversion.test.ts` _(NEW)_
  - `frontend/src/features/admin/__tests__/inventoryCalculations.test.ts`
- **Forbidden Folders / Files:**
  - `supabase/migrations/**`
  - `packages/shared/**`
  - `frontend/src/features/admin/data/**`
  - `frontend/src/features/admin/presentation/views/inventory/*.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/components/**`
  - `frontend/src/features/admin/presentation/views/menu/**`
  - `frontend/src/features/kds/**`
- **Scope & Verification:**
  - UOM normalization (`grams` → `g`), pack-to-base (`bottle/pack` ↔ `ml`/`g`/`pcs`), metric/bar conversions (`L` ↔ `ml`, `kg` ↔ `g`, `oz`/`cl`/`dash`/`tsp`/`tbsp` ↔ `ml`), pack+remainder calculator, VAT-exempt/gross/non-VAT & yield-adjusted cost per UOM (`Price / (Weight * Yield)`), 4-decimal MAC, and period variance % + tolerance evaluator.
  - Verify with `pnpm --filter @monks/frontend test`, `pnpm typecheck`, `pnpm lint:quiet`.

---

### PR 2 — Database Schema: Departments, Dynamic Categories & High-Precision Costing

- **Branch:** `feat/inv-2-schema-departments-and-costing`
- **Estimated LOC:** ~300–360 LOC _(excluding generated `database.types.ts`)_
- **Allowed Folders / Files:**
  - `supabase/migrations/20261129000001_inventory_departments_categories_and_costing.sql` _(NEW)_
  - `packages/shared/src/database.types.ts` _(regenerated)_
  - `frontend/src/features/admin/data/admin.types.ts`
- **Forbidden Folders / Files:**
  - `frontend/src/features/admin/data/api/**`
  - `frontend/src/features/admin/presentation/**`
  - `frontend/src/features/admin/utils/excel/**`
  - `frontend/src/features/kds/**`
- **Scope & Verification:**
  - Create `inventory_departments` / department constraint (`BAR`, `KITCHEN`, `CAFE`, `SHARED`) and `inventory_categories` table with RLS policies and realtime publication; migrate legacy `inventory_items.category` enum values cleanly to `category_id` + `department`.
  - Extend `inventory_items` with `item_name`, `description`, `brand`, `department`, `category_id`, `purchase_unit`, `pack_size`, `yield_percent`, `is_vat_exempt`, `purchase_price_gross`, `purchase_price_net_vat`, `last_purchase_cost`, widen `unit_cost` to `NUMERIC(12, 4)`, and add `non_vat_costing_enabled` toggle to `venue_settings`.
  - Verify with `pnpm db:lint`, `pnpm typecheck`.

---

### PR 3 — Database RPCs: Pack-Aware Restock/Waste & Period Stocktake Audit Lifecycle

- **Branch:** `feat/inv-3-rpcs-restock-waste-and-audit-periods`
- **Estimated LOC:** ~330–390 LOC _(excluding generated `database.types.ts`)_
- **Allowed Folders / Files:**
  - `supabase/migrations/20261129000002_inventory_audit_periods_and_rpcs.sql` _(NEW)_
  - `packages/shared/src/database.types.ts` _(regenerated)_
  - `frontend/src/features/admin/data/admin.types.ts`
- **Forbidden Folders / Files:**
  - `frontend/src/features/admin/presentation/**`
  - `frontend/src/features/admin/utils/excel/**`
  - `frontend/src/features/kds/**`
- **Scope & Verification:**
  - Extend `waste_logs` (`notes`, `entry_unit`, `entry_quantity`) and harden `log_inventory_waste` to accept pack or base UOM and call `sync_products_auto_86_for_inventory_item`.
  - Upgrade `intake_inventory_restock` to support pack-or-base entry, yield-adjusted 4-decimal MAC, and gross/non-VAT purchase price tracking.
  - Extend `stocktake_sessions` & `stocktake_items` (`department`, `status` `'DRAFT' | 'IN_REVIEW' | 'COMPLETED'`, `period_start_at`, `period_end_at`, `variance_tolerance_percent`, `opening_quantity`, `restock_quantity`, `theoretical_usage_quantity`, `waste_quantity`, `pack_count`, `remainder_quantity`, `variance_percent`, `variance_reason`, `notes`) + `SECURITY DEFINER` RPCs (`get_stocktake_period_snapshot`, `save_stocktake_draft`, `commit_stocktake_session`).
  - Verify with `pnpm db:lint`, `pnpm typecheck`.

---

### PR 4 — Master Costing Seed Pipeline (`BAR & CAFE` Spreadsheet Parity)

- **Branch:** `feat/inv-4-bar-cafe-master-seed`
- **Estimated LOC:** ~240–320 LOC _(script + migration DDL; seed rows generated cleanly)_
- **Allowed Folders / Files:**
  - `supabase/migrations/20261129000003_seed_bar_cafe_master_costing.sql` _(NEW)_
  - `scripts/generate-bar-seed-sql.mjs` _(NEW, optional generator/validator)_
- **Forbidden Folders / Files:**
  - `frontend/src/**`
  - `packages/shared/**`
- **Scope & Verification:**
  - Idempotent upsert RPC `upsert_inventory_master_batch` + seed of the 15 categories, spreadsheet suppliers, and `BAR & CAFE` master SKUs (`Alcoholic Beverages`, `Beverage Syrups & Mixers`, `Garnish`, `Coffee Beans`, `Cheese & Dairy`, `Mixers / Sodas`, `Non alcoholic Beverages`, etc.) with `grams` normalized to `g` and existing `product_ingredients` links preserved.
  - Verify with `pnpm db:lint`.

---

### PR 5 — Frontend API Services & Inventory Controller Hooks

- **Branch:** `feat/inv-5-api-and-inventory-hooks`
- **Estimated LOC:** ~280–350 LOC
- **Allowed Folders / Files:**
  - `frontend/src/features/admin/data/api/inventoryStock.api.ts`
  - `frontend/src/features/admin/data/api/inventoryAudit.api.ts` _(NEW)_
  - `frontend/src/features/admin/data/admin.api.ts`
  - `frontend/src/features/admin/presentation/views/inventory/components/inventory.types.ts`
  - `frontend/src/features/admin/presentation/views/inventory/components/useInventoryViewController.ts`
- **Forbidden Folders / Files:**
  - `supabase/migrations/**`
  - `frontend/src/features/admin/presentation/views/inventory/*.tsx`
  - `frontend/src/features/admin/presentation/views/menu/**`
  - `frontend/src/features/kds/**`
  - `frontend/src/features/admin/utils/excel/**`
- **Scope & Verification:**
  - Fetch dynamic `inventory_categories`, add department filter state (`ALL | BAR | CAFE | KITCHEN | SHARED`), support pack-aware restock/waste calls, draft/review/commit stocktake RPCs, and session detail queries (`getStocktakeSessionDetail`).
  - Verify with `pnpm typecheck`, `pnpm lint:quiet`.

---

### PR 6 — Costing Item Form, Pack-Aware Restock & Waste Entry UI

- **Branch:** `feat/inv-6-item-and-restock-costing-ui`
- **Estimated LOC:** ~320–380 LOC
- **Allowed Folders / Files:**
  - `frontend/src/features/admin/presentation/views/inventory/InventoryItemModal.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/RestockIntakeModal.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/components/InventoryActionModals.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/components/CostingPreviewCard.tsx` _(NEW)_
- **Forbidden Folders / Files:**
  - `supabase/migrations/**`
  - `frontend/src/features/admin/data/**`
  - `frontend/src/features/admin/presentation/views/inventory/StocktakeAuditModal.tsx`
  - `frontend/src/features/admin/presentation/views/menu/**`
  - `frontend/src/features/kds/**`
- **Scope & Verification:**
  - Add Department + dynamic Category `PosDropdown`s, Brand/Description/Pack Size/Purchase Unit fields, VAT-Exempt toggle, and live `CostingPreviewCard` (`Price NON VAT`, `Yield in UOM`, `Price per UOM`) in `InventoryItemModal`.
  - Add Pack-vs-Base unit toggle in `RestockIntakeModal` and Waste Modal (with notes), maintaining NativeWind v4 (`≥16px` text, `≥48px` touch targets).
  - Verify with `pnpm typecheck`, `pnpm lint:quiet`.

---

### PR 7 — Department Stocktake Audit Modal (`DRAFT → COMPLETED`) & Drill-Down UI

- **Branch:** `feat/inv-7-stocktake-audit-and-drilldown-ui`
- **Estimated LOC:** ~340–395 LOC
- **Allowed Folders / Files:**
  - `frontend/src/features/admin/presentation/views/inventory/StocktakeAuditModal.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/components/StocktakeSessionDetailModal.tsx` _(NEW)_
  - `frontend/src/features/admin/presentation/views/inventory/components/InventoryMovementsAndAuditSection.tsx`
- **Forbidden Folders / Files:**
  - `supabase/migrations/**`
  - `frontend/src/features/admin/data/**`
  - `frontend/src/features/admin/presentation/views/inventory/InventoryItemModal.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/RestockIntakeModal.tsx`
  - `frontend/src/features/admin/presentation/views/menu/**`
  - `frontend/src/features/kds/**`
- **Scope & Verification:**
  - Refactor `StocktakeAuditModal` with Department selector, `Save Draft` / `Submit for Review` / `Commit Audit`, Pack + Open-Remainder inputs (`bottles + ml`), Period Movement columns (`Opening`, `Restocks`, `Sales`, `Waste`, `Expected`), and mandatory Variance Reason `PosDropdown` when `|variance %| > tolerance`.
  - Make historical sessions in `InventoryMovementsAndAuditSection` tappable to open `StocktakeSessionDetailModal`.
  - Verify with `pnpm typecheck`, `pnpm lint:quiet`.

---

### PR 8 — Stock Table, Recipe BOM UOM Conversion & KDS Quick-Waste Parity

- **Branch:** `feat/inv-8-stock-table-recipe-bom-and-kds-parity`
- **Estimated LOC:** ~300–380 LOC
- **Allowed Folders / Files:**
  - `frontend/src/features/admin/presentation/views/inventory/components/InventoryStockKpiAndFilters.tsx`
  - `frontend/src/features/admin/presentation/views/inventory/components/InventoryStockTable.tsx`
  - `frontend/src/features/admin/presentation/views/AdminInventoryView.tsx`
  - `frontend/src/features/admin/presentation/views/menu/RecipeBomModal.tsx`
  - `frontend/src/features/admin/presentation/views/menu/RecipeBomCostingTab.tsx`
  - `frontend/src/features/kds/presentation/barista/modals/AdjustStockModal.tsx`
- **Forbidden Folders / Files:**
  - `supabase/migrations/**`
  - `frontend/src/features/admin/data/**`
  - `frontend/src/features/admin/utils/excel/**`
- **Scope & Verification:**
  - Wire department filter pills/dropdown and Pack/Yield/Price-per-UOM badges into `InventoryStockKpiAndFilters`, `InventoryStockTable`, and `AdminInventoryView`.
  - Upgrade `RecipeBomModal` & `RecipeBomCostingTab` to auto-compute `conversionFactor` via `uomConversion.ts` and display 4-decimal yield-adjusted COGS.
  - Add Pack-or-Base waste logging toggle to KDS `AdjustStockModal`.
  - Verify with `pnpm typecheck`, `pnpm lint:quiet`, `pnpm build`.

---

### PR 9 — Full Costing Excel Export, Audit Variance Export & Spreadsheet Importer

- **Branch:** `feat/inv-9-excel-costing-export-and-audit-report`
- **Estimated LOC:** ~260–350 LOC
- **Allowed Folders / Files:**
  - `frontend/src/features/admin/utils/excel/exportCatalogAndInventory.ts`
  - `frontend/src/features/admin/utils/excel/importCostingSpreadsheet.ts` _(NEW)_
  - `frontend/src/features/admin/presentation/views/inventory/components/InventoryBulkImportModal.tsx` _(NEW)_
  - `frontend/src/features/admin/presentation/views/inventory/components/InventoryHeaderAndTabs.tsx`
  - `frontend/src/features/admin/__tests__/importCostingSpreadsheet.test.ts` _(NEW)_
- **Forbidden Folders / Files:**
  - `supabase/migrations/**`
  - `frontend/src/features/admin/presentation/views/menu/**`
  - `frontend/src/features/kds/**`
- **Scope & Verification:**
  - Upgrade `exportInventoryValuationToExcel` with all `WIP_NOV_A-Z_Ingredient_Costing` columns (`Department`, `Category`, `Item`, `Description`, `Brand`, `Supplier`, `Price Gross`, `Price NON VAT`, `UOM`, `Pack Weight`, `Yield %`, `Yield in UOM`, `Price per UOM`, `Current Stock`, `Valuation`).
  - Add Stocktake Variance Audit Report Excel export and an in-app CSV/XLSX costing importer modal (`InventoryBulkImportModal`) for onboarding Kitchen & Bar SKUs.
  - Verify with `pnpm --filter @monks/frontend test`, `pnpm typecheck`, `pnpm lint:quiet`, `pnpm build`.
