# Commit to `react-native-web` as the Canonical Layout Engine Within React Native Primitives

Status: accepted

## Context

All production runtimes of the POS—browser workstations, the Electron desktop bundle (`packages/desktop`), and the Android tablet APK (`packages/tablet-apk` via Capacitor WebView)—execute the `expo export --platform web` (`react-native-web`) bundle inside a Chromium or WebKit engine. Meanwhile, `eslint.config.mjs` prohibits HTML DOM JSX tags (`<div>`, `<span>`, `<button>`) in favor of React Native primitives (`View`, `Text`, `Pressable`, `ScrollView`), and 30 components already rely on Tailwind CSS Grid (`grid-cols-*`) while legacy modals use brittle CSS `vh` heights.

## Decision

We will treat `react-native-web` (Web, Electron, and Capacitor WebView) as the canonical rendering target: all UI components continue using React Native primitives (`View`, `Text`, `Pressable`, `TextInput`, `ScrollView`) per ESLint, while NativeWind v4 / Tailwind CSS Grid (`grid-cols-*`), responsive CSS breakpoints, and `max-w-*` containers are officially permitted for multi-resolution layouts (`320px` to `4K`). Viewport-relative `vh` strings and fixed pixel modal dimensions are prohibited in favor of `useWindowDimensions`, `useDeviceSafeArea`, and flex scrolling.

## Considered Options

- **Strict Flexbox-Only React Native Subset**: Rejected because multi-column Floor grids, responsive 4K container bounds, and uniform KPI/card grids degrade or require fragile manual percentage math without CSS Grid and `max-w-*` support.
- **Migrate JSX to Raw HTML Elements (`<div>`, `<button>`)**: Rejected because retaining React Native primitives preserves shared gesture/accessibility abstractions (`Pressable`, `hitSlop`, `SafeAreaProvider`) and avoids rewriting component trees across 258 TSX files.

## Consequences

- Multi-resolution layouts across `320px` phones, portrait/landscape tablets, POS terminals, and `4K` monitors can rely cleanly on Tailwind CSS Grid and responsive utility breakpoints.
- Bare non-WebView React Native (`expo start --android`/`--ios` without Capacitor) is explicitly out of scope unless a CSS Grid layout adapter is added later.
