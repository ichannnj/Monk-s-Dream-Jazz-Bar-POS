# Append-Only Fiscal Tables with SHA-256 Hash Chaining

Status: accepted

To satisfy BIR RMO No. 24-2023 item **b (Tamper-free)**, all fiscal and compliance tables (`payments`, `pos_z_readings`, `e_journal_entries`, `activity_logs`, and invoice adjustment records) enforce database-level append-only triggers blocking `UPDATE` and `DELETE`, require mutations through `SECURITY DEFINER` RPCs rather than permissive client RLS writes, and chain every record with a sequential SHA-256 hash (`prev_hash` + `record_hash`).

## Considered Options

- **Application-level soft locks with permissive RLS**: Insufficient under BIR audit because direct API calls with the anon key or database edits would leave no cryptographic proof of tampering.
- **DB immutability triggers + tightened RLS + SHA-256 hash chain**: Selected so post-settlement corrections can only occur via offsetting supplementary adjustment records and any out-of-band SQL modification breaks the verifiable chain.

## Consequences

- Post-settlement corrections must be modeled as linked adjustment/void/refund documents rather than mutating settled payment rows.
- Every fiscal insert must serialize cleanly (via advisory/sequence locking) to preserve an unbroken hash chain.
