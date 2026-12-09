---
name: Monk's Dream Jazz Bar POS
description: Flat "Velvet Ledger" hospitality POS pairing Velvet Wine authority, Cashmere Stone/Warm Alabaster surfaces, and multi-resolution 48px/16px ergonomics (ADR-0005, ADR-0006).
colors:
  velvet-wine: '#810021'
  velvet-wine-strong: '#630019'
  velvet-wine-subtle: '#F5EBEF'
  canvas: '#EFECE6'
  surface: '#F7F5F2'
  card: '#FFFFFF'
  border: '#E2DED6'
  border-strong: '#D4CEC4'
  ink: '#1A1617'
  muted: '#706864'
  subtle: '#8C857E'
  ready: '#1F7A4C'
  ready-subtle: '#EBF5F0'
  prep: '#B86B12'
  prep-subtle: '#FAF3E8'
  error: '#9F1239'
  error-subtle: '#FBEBED'
typography:
  display:
    fontFamily: '"Raconteur NF", Fraunces, "Playfair Display", Georgia, serif'
    fontSize: '1.75rem'
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: '0.01em'
  headline:
    fontFamily: '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: '1.5rem'
    fontWeight: 800
    lineHeight: 1.33
    letterSpacing: '-0.02em'
  title:
    fontFamily: '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: '1.125rem'
    fontWeight: 700
    lineHeight: 1.44
    letterSpacing: '-0.01em'
  body:
    fontFamily: '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: '1rem'
    fontWeight: 500
    lineHeight: 1.5
    letterSpacing: '0em'
  label:
    fontFamily: '"Plus Jakarta Sans", Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
    fontSize: '1rem'
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: '0.01em'
rounded:
  md: '12px'
  lg: '14px'
  xl: '20px'
  full: '9999px'
spacing:
  sm: '8px'
  md: '12px'
  lg: '16px'
  xl: '24px'
components:
  button-primary:
    backgroundColor: '{colors.velvet-wine}'
    textColor: '{colors.surface}'
    typography: '{typography.label}'
    rounded: '{rounded.md}'
    padding: '12px 16px'
    height: '48px'
  button-secondary:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    typography: '{typography.label}'
    rounded: '{rounded.lg}'
    padding: '10px 14px'
    height: '48px'
  input-touch:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    typography: '{typography.body}'
    rounded: '{rounded.md}'
    padding: '10px 14px'
    height: '48px'
  card-table:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.ink}'
    rounded: '{rounded.xl}'
    padding: '16px'
    border: '1px solid {colors.border}'
  chip-status:
    backgroundColor: '{colors.canvas}'
    textColor: '{colors.muted}'
    rounded: '{rounded.md}'
    padding: '9px 12px'
    height: '48px'
---

# Design System: Monk's Dream Jazz Bar POS

<!-- impeccable:design-map -->

Name: Monk's Dream Jazz Bar POS
Colors: canvas #EFECE6; surface #F7F5F2; card #FFFFFF; border #E2DED6; ink #1A1617; muted #706864; velvet-wine #810021; ready #1F7A4C; prep #B86B12; error #9F1239
Fonts: Raconteur NF (display); Plus Jakarta Sans (headline, title, body, label)
Spacing: sm 8px, md 12px, lg 16px, xl 24px
Radius: md 12px, lg 14px, xl 20px, full 9999px
Breakpoints: xs 320px+, sm 640px+, md 768px+, lg 1024px+, xl 1280px+, 2xl 1536px+ (plus compact-height landscape < 520px)
North Star: "The Velvet Ledger"
Rules:

- The Three-Color Velvet Ledger Rule (ADR-0005). All active surfaces rely solely on Cashmere Stone/Warm Alabaster/White (#EFECE6/#F7F5F2/#FFFFFF), Deep Espresso typography (#1A1617), and Velvet Wine emphasis (#810021); semantic Ready (#1F7A4C), Prep (#B86B12), and Error (#9F1239) appear strictly for live prep status, errors, or offline warnings.
- Flat 1px Elevation Rule. Declare elevation once via 1px borders (#E2DED6) — zero drop shadows or heavy elevation.
- The 16px Anti-Zoom Floor Rule. Every on-screen text element and form input must be at least `16px` (`text-base` / `text-pos-base`); sub-16px text is exempted solely inside A4/thermal print templates.
- The Tabular Numerals Rule. All timers, currency amounts (`₱`), table counts, and receipt lines inherit `font-variant-numeric: tabular-nums` so numbers never jitter during live updates.
- The Tactile Press Rule. Interactive cards and buttons confirm touch through subtle scale (`scale(0.98–0.985)`) and opacity (`0.85–0.92`) rather than heavy hover elevation.
  Don't:
- Don't use `StyleSheet.create`, `*.styles.ts` files, `vh` units, or drop shadows in active UI components (ADR-0005, ADR-0006).
- Don't use web DOM tags (`<div>`, `<span>`, `<button>`, `<input>`) in `frontend` TSX files.
- Don't use `text-xs`, `text-sm`, `text-pos-xs`, or `text-pos-sm` in on-screen views.
- Don't introduce purple/cyan gradients, glowing neon dark-mode clutter, nested card stacks, or public customer-facing KDS screens.
  Do:
- Do enforce `min-h-[48px] min-w-[48px]` on every interactive `Pressable`, button, chip, tab, and input.
- Do keep every on-screen text element and all form inputs at `≥ 16px` (`text-base` / `text-pos-base`).
- Do use React Native primitives (`View`, `Text`, `Pressable`, `TextInput`, `ScrollView`) with pure NativeWind v4 `className` utilities and CSS Grid (`grid-cols-*`) / responsive breakpoints (`320px`–`4K`) per ADR-0006.
- Do keep floor and modal UI strictly within Velvet Wine (`#810021`), Cashmere Stone/Warm Alabaster (`#EFECE6`/`#F7F5F2`), and Deep Espresso (`#1A1617`), reserving Ready/Prep/Error strictly for live status or alerts.
- (+1 more)
  Full: .impeccable/design-full.md (read a section when you need its detail)
