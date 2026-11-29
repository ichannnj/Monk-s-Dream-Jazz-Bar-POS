# Use On-Premise PostgreSQL as Authoritative Non-Volatile Store

Status: accepted

To satisfy BIR RMO No. 24-2023 item **d (Non-volatile memory)**, the counter PC runs an on-premise PostgreSQL instance as the authoritative database for floor ordering, Sales Invoice serial allocation, settlements, X/Y/Z-Readings, E-Journal, and Activity Logs, with automated encrypted backup/sync to cloud when internet is available.

## Considered Options

- **Cloud Supabase primary + browser IndexedDB queue**: Rejected as primary because browser storage is vulnerable to clearing/profile loss and complicates gap-free sequential Sales Invoice numbering when multiple tablets settle offline.
- **Local counter-PC PostgreSQL + cloud backup**: Selected because LAN tablets retain ACID transactions, unbroken SI sequences, and uninterrupted cash settlement during internet outages or BIR TWG unplug tests.

## Consequences

- Floor tablets and KDS stations on the venue LAN must point to the counter PC's local Supabase/PostgreSQL address during live service.
- Cloud connectivity is only required for off-site backup and external Sales Data Transmission, both of which drain asynchronously without blocking checkout.
