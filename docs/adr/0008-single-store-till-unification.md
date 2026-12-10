# Unify Cash Operations and Fiscal Readings Around a Single Store Till

Status: accepted

## Context

The POS originally modeled two separate physical cash drawers (`Main Floor Till` with a hardcoded ₱200 float and `Bar Station Till` with a hardcoded ₱150 float) alongside a `Consolidated` rollup across checkout routing, the cash drawer screen, and X/Y/Z fiscal readings. In actual operations, Monk's Dream operates **one physical Store Till** shared across floor and bar service, so split drawer routing caused cash movements, expected drawer balances, and shift handovers to diverge from the real cash box.

## Decision

We will retire multi-till splitting (`main` vs. `bar` vs. `consolidated`) across checkout settlement, cash drawer operations, door-charge cash payouts, and X/Y/Z fiscal readings, consolidating all cash accountability onto a single **Store Till** (`drawer_target = 'main'`) backed by a configurable **Opening Cash Float** in Venue Settings. Historical `'bar'` and `'consolidated'` payment, drawer, and reading records will be folded into the single Store Till ledger and archive queries without data loss, while both Floor POS and Bar KDS retain access to the same shared Store Till screen. Floor-zone and order-channel analytics (`Cafe Area`, `Music Lounge`, `Takeout Counter`, `GrabFood`) remain preserved in financial reports as sales-origin dimensions rather than cash drawers.

## Considered Options

- **Keep Logical Main vs. Bar Tills Rolled Up in Consolidated View**: Rejected because cashiers still had to pick a till during cash-in/out/drop and settlements silently routed into `'bar'` by staff role or table area, leaving expected cash balances inaccurate against the single physical drawer.
- **Rename `drawer_target` Column or Drop `'main'` Value**: Rejected because keeping `'main'` as the canonical database identifier avoids destructive enum/constraint rewrites on historical rows while eliminating multi-till UI and routing branches cleanly.

## Consequences

- Floor POS and Bar KDS share one unified drawer balance, ledger, and X/Y/Z reading stream with zero till-selector dropdowns.
- Hardcoded ₱200/₱150 default floats are replaced by a single Venue Settings configuration.
- Sales reports continue segmenting revenue by physical seating zone and order channel (`Cafe Area` vs. `Music Lounge` vs. off-premise) independently of cash drawer custody.
