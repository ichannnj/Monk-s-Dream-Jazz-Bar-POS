# Retire Pure White (#FFFFFF) Surfaces in Favor of Warm Parchment (#F5F3EB), Velvet Sidebars (#810021), and Roboto

Status: accepted

Amends: [ADR-0005](./0005-retire-isolated-hybrid-nativewind-migration.md)

## Context

In production bar and cafe lighting, pure `#FFFFFF` (`bg-white`) cards, headers, and modals created visual glare, while the subtle split between `#EFECE6` / `#F7F5F2` / `#FFFFFF` introduced a third neutral shade without clear contrast. Meanwhile, the Back-Office desktop sidebar (`288px`) and POS/KDS rail (`92px`) used pale neutral surfaces, `AdminHeader` duplicated page headings already shown inside view bodies alongside right-aligned controls, and phones (`< 768px`) displayed a redundant top-left hamburger button despite already having `AdminBottomNav`.

## Decision

We will standardize the UI on a glare-free **two-neutral + one-emphasis** palette (`#F5F3EB` Warm Parchment primary surfaces/cards/headers, `#EAE6DA` Warm Linen canvas/recessed wells with `#D8D2C5` 1px borders and `#1A1617` ink, and `#810021` Velvet Wine for navigation sidebars, primary CTAs, and active states) paired with `Roboto` as the UI `sans` font (keeping `Raconteur NF` for brand/display headings and `JetBrains Mono` for monospace). Pure `#FFFFFF` (`bg-white`) is retired from all active on-screen UI and permitted solely inside A4/thermal print templates and QR canvases.

Concurrently, navigation chrome is tightened:

- Both `AdminSidebar` (`288px` -> `240px`), `AdminMobileDrawer`, and the shared POS/KDS `Sidebar` rail (`92px` -> `80px`) adopt `#810021` backgrounds with `#F5F3EB` text/icons and inverted `#F5F3EB` active pills/badges; mobile bottom bars (`< 768px`) remain `#F5F3EB` with `#810021` active tabs.
- `AdminHeader` removes route headings across all `admin` and `accountant` views, centers the operational controls cluster (`flex-wrap justify-center`), and hides the drawer hamburger button below `768px` (`hidden md:flex lg:hidden`), while `AdminBottomNav` replaces Admin's `Menu` hamburger icon with a `More` (`MoreHorizontal`) tab.

## Considered Options

- **Keep `#FFFFFF` cards on `#EFECE6` canvas**: Rejected because pure white backgrounds cause eye strain during long evening shifts and add an unnecessary third neutral surface.
- **Keep `#F7F5F2` sidebars and top-left mobile hamburger**: Rejected because `#810021` sidebars establish unmistakable spatial anchoring, narrower widths recover horizontal workspace, and removing the phone hamburger eliminates duplicate mobile navigation chrome.

## Consequences

- `frontend/DESIGN.md`, `frontend/tailwind.config.js`, and `frontend/src/global.css` become the single source of truth for `#F5F3EB` / `#EAE6DA` / `#810021` tokens and `Roboto` + `Raconteur NF` typography.
- Existing `bg-white` / `#FFFFFF` usages across Back-Office, Events, Floor View, KDS, Auth, and Inventory views must be migrated systematically in PR-sized slices.
- Primary `#810021` buttons, badges, and sidebar text use `#F5F3EB` foregrounds rather than `#FFFFFF`.
