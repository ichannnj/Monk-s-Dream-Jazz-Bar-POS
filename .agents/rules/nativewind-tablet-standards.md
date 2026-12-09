# NativeWind v4 & Multi-Resolution POS Standards (Velvet Ledger)

> **Scope:** Applies to all frontend components, screens, modals, cards, and UI additions or modifications in `@monks/frontend` (ADR-0005, ADR-0006).
> **Primary Rule:** All active UI must use **pure NativeWind v4** utility classes on React Native primitives (`react-native-web`) with **Velvet Ledger** tokens, **≥ 16px on-screen typography**, and **≥ 48px touch targets**.

---

## 1. Pure NativeWind v4 Mandate (ADR-0005 & ADR-0006)

- **100% NativeWind v4:** All active views, modals, cards, drawers, and shared UI primitives must use NativeWind utility classes (`className="..."`).
- **No `StyleSheet.create` or `*.styles.ts`:** Never create new `StyleSheet.create` declarations or `*.styles.ts` files. Migrate remaining legacy `StyleSheet.create` files systematically per vertical-slice issue.
- **No `vh` Hacks or Drop Shadows:** Never use viewport `vh` strings, fixed pixel modal heights, or drop shadows (`shadow-*`, `elevation-*`). Drive modal bounds dynamically via `useResponsive()`, `useDeviceSafeArea()`, and `useVirtualKeyboard()`, and declare surface elevation once via flat `1px` borders (`border border-admin-border`).
- **React Native Primitives + CSS Grid:** Strictly use React Native primitives (`View`, `Text`, `Pressable`, `TextInput`, `ScrollView`). Web DOM elements (`<div>`, `<span>`, `<button>`, `<input>`) are forbidden. Tailwind CSS Grid (`grid-cols-*`) and `max-w-*` containers are permitted inside React Native primitives for multi-resolution layouts (`320px` to `4K`).

---

## 2. Velvet Ledger Palette

- **Surfaces:** Cashmere Stone canvas (`#EFECE6` / `bg-admin-canvas`), Warm Alabaster surface (`#F7F5F2` / `bg-admin-surface`), pure card (`#FFFFFF`), `1px` border (`#E2DED6` / `border-admin-border`).
- **Typography:** Deep Espresso ink (`#1A1617` / `text-admin-text`), Muted Stone (`#706864` / `text-admin-text-muted`).
- **Primary Emphasis:** Velvet Wine (`#810021` / `bg-admin-primary`, pressed `#630019` / `bg-admin-primary-strong`).
- **Semantic Status (Strictly for Live Prep, Errors & Alerts):** Ready (`#1F7A4C`), Prep (`#B86B12`), Error (`#9F1239`).
- **Legacy Dark-Neon Retired:** Never use `jazz-*`, `wine-*`, or `stage-*` classes.

---

## 3. Strict Minimum Font Size Floor (≥ 16px)

POS terminals and handheld tablets are operated at arm's length under fast-paced ambient bar lighting.

- **Universal 16px On-Screen Floor:** **EVERY** on-screen text element—including body copy, button labels, input text, placeholder text, status badges, tags, chips, and timestamps—must be **at least 16px** (`text-base` or `text-pos-base`). Sub-16px typography is exempted solely inside A4/thermal print templates.
- **Tabular Numerals:** Apply `tabular-nums` on all timers, currency amounts (`₱`), counts, and numeric telemetry.
- **Forbidden On-Screen Classes:** `text-xs`, `text-sm`, `text-pos-xs`, `text-pos-sm`, or inline `fontSize < 16`.
- **Approved Typography Scale:**
  - `text-base` / `text-pos-base`: **16px** (Standard body, badges, timestamps, helper labels)
  - `text-pos-md`: **18px** (Subheadings, table numbers, card titles, secondary buttons)
  - `text-pos-lg`: **20px** (Primary button labels, section headers, key pricing)
  - `text-pos-xl`: **24px** (Order totals, drawer balance, modal titles)
  - `text-pos-2xl`: **28px** (Hero metrics, station header titles)
  - `text-pos-3xl`: **36px** (Large totals, PIN code display)

---

## 4. Touch Targets (≥ 48px)

- **Mandatory Touch Targets:** Every interactive element (`Pressable`, button, card, tab, keypad key, chip, icon button) must have a minimum touch dimension of **48px** (`min-h-[48px] min-w-[48px]` or `min-h-touch min-w-touch`) with `hitSlop={8}` where helpful.
- **Spacious Layouts:** Use adequate spacing between interactive controls (`gap-3`, `gap-4`, `p-3`, `p-4`) to eliminate accidental miss-taps.

---

## 5. Unified Multi-Resolution Breakpoints (`320px` – `4K`)

- `xs:` (`320px+`) — Small phones: single-column stacked layout, full-width inputs, bottom-sheet or fullscreen modals (`< 640px`).
- `sm:` (`640px+`) — Large phones / small portrait tablets: centered bounded dialogs, 2-column compact grids.
- `md:` (`768px+`) — Tablets: 2–3 column grids, touch-friendly split cards.
- `lg:` (`1024px+`) — Large tablets / POS counter terminals: persistent navigation rail/sidebar, split-pane master-detail views.
- `xl:` (`1280px+`) — Desktop / wide POS monitors: 3–4 column grids, command bars.
- `2xl:` (`1536px+` to `4K`) — High-resolution displays: `max-w-*` bounded containers to prevent over-stretched lines.
- **Compact-Height Landscape (`height < 520px`):** Detected via `useResponsive().isCompactHeight` / `isCompactLandscape` to tighten modal padding and header density on short landscape terminals.

---

## 6. Reference Implementation Pattern (Pure NativeWind)

```tsx
import React from 'react';
import { View, Text, Pressable } from 'react-native';

export function OrderSummaryCard({ orderId, total, onAction }: Props) {
  return (
    <View className="bg-admin-surface border border-admin-border rounded-xl p-4 gap-3 w-full">
      <View className="flex-row items-center justify-between">
        <Text className="text-pos-lg font-bold text-admin-text tabular-nums">Order #{orderId}</Text>
        <View className="bg-admin-canvas border border-admin-border px-3 min-h-[48px] rounded-full justify-center items-center">
          <Text className="text-base text-admin-text-muted font-semibold">Pending</Text>
        </View>
      </View>

      <Text className="text-pos-xl font-bold text-admin-text tabular-nums">
        ₱{total.toFixed(2)}
      </Text>

      <Pressable
        onPress={onAction}
        className="bg-admin-primary active:bg-admin-primary-strong min-h-[48px] rounded-xl justify-center items-center active:scale-[0.985]"
      >
        <Text className="text-base font-bold text-admin-surface">Confirm Order</Text>
      </Pressable>
    </View>
  );
}
```
