# Retire Isolated Hybrid Freeze and Standardize All Active UI on NativeWind v4

Status: accepted

## Context

Previously, `frontend/DESIGN.md`, `frontend/PRODUCT.md`, and `.agents/rules/nativewind-tablet-standards.md` enforced an "Isolated Hybrid" rule prohibiting conversion or removal of existing `StyleSheet.create` declarations and `*.styles.ts` files. Over time, this split left 46 active `.tsx`/`.styles.ts` files (including Order Entry, Bill Settlement, Customer Bill, Login, KDS boards/cards, and table/takeout modals) locked into fixed-pixel dimensions and sub-16px typography, alongside 72+ NativeWind files mixing inline `style={{...}}`, 106 files with sub-16px text classes, and conflicting dark-neon `jazz-*`/`wine-*` color tokens.

## Decision

We will retire the Isolated Hybrid freeze and standardize all active frontend screens, modals, and stations onto pure NativeWind v4 utility classes using the flat, quiet "Velvet Ledger" design system (`#EFECE6` canvas, `#F7F5F2`/`#FFFFFF` 1px-bordered surfaces, `#1A1617` ink, `#810021` Velvet Wine strictly for primary actions and active state), strict `>= 16px` on-screen typography (`<= 14px` exempted solely inside A4/thermal print templates), `>= 48px` interactive touch targets, and unified multi-resolution breakpoints from `320px` phones through `4K` displays.

## Considered Options

- **Keep Isolated Hybrid and restyle only Dashboards + Floor View**: Rejected because core daily floor workflows (Order Entry, Bill Settlement, Table Actions, KDS, Login) would remain brittle on phones/4K displays and perpetuate dual styling systems and sub-16px typography drift.
- **Gradual uncoordinated migration without retiring the rule**: Rejected because contradictory `DESIGN.md` rules cause automated agents and contributors to preserve obsolete `StyleSheet.create` patterns instead of converging on one system.

## Consequences

- Existing `StyleSheet.create` / `*.styles.ts` files will be migrated systematically per vertical-slice issue (prioritizing Dashboards and Floor View first) and removed alongside dead legacy UI wrappers.
- `frontend/DESIGN.md`, `frontend/PRODUCT.md`, `.agents/rules/nativewind-tablet-standards.md`, and `eslint.config.mjs` will be updated to enforce NativeWind v4 and Velvet Ledger tokens without `StyleSheet.create` or sub-16px screen text.
