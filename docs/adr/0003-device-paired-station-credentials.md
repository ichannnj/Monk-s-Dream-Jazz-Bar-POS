# Device-Paired Station Credentials for Unattended Terminals

Status: accepted

## Context

The counter thermal print station (`?mode=printer`) and standalone attendance kiosk (`?mode=timeclock`) run unattended without an individual staff member signing into the POS floor UI, while the public event calendar (`?mode=events`) must remain open to guests without exposing internal venue operations.

## Decision

We will introduce Admin-generated 1-time (10-minute) pairing codes in Admin Settings that an unattended terminal exchanges once at the Edge Auth Gateway for a revocable, device-scoped **Station Credential** (`PRINTER_STATION` or `TIMECLOCK_KIOSK`). Unauthenticated `anon` access to `venue_events` is replaced with a strict public projection excluding backstage logistics and door-charge revenue.

## Considered Options

- **Static Station Keys Embedded in Frontend Environment Variables**: Rejected because `EXPO_PUBLIC_*` environment variables are bundled into public web and APK assets and can be extracted by anyone.
- **Keep Unattended Terminals on `anon` Role**: Rejected because `anon` cannot distinguish an authorized counter PC from any external internet client hitting PostgREST directly.

## Consequences

- Counter PCs and dedicated timeclock tablets require a one-time pairing step by an Administrator, and compromised or replaced hardware can be revoked instantly without rotating staff passwords.
- Dedicated `PRINTER_STATION` sessions are locked by RLS solely to `print_jobs`, `station_status`, and cash-drawer kick/status operations; `TIMECLOCK_KIOSK` sessions are locked strictly to timeclock status/punch RPCs.
