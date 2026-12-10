# BIR RMO No. 24-2023 Append-Only Fiscal Ledger, Validation Seals, and Dual Pre-PTU / Accredited Mode

Status: proposed

## Context

Under BIR Revenue Memorandum Order No. 24-2023 (implementing RR No. 11-2004, RR No. 16-2018, and RR No. 6-2022), POS software generating principal Sales Invoices and supplementary documents must be accredited via the eAccReg System as a tamper-free system (including for in-house "pseudo" suppliers) and evaluated through a TWG System Demonstration prior to Permit to Use (PTU) issuance. Currently, the POS allows table/payment mutations under role policies, uses an internal `MD-xxxxxx` receipt counter without a Reset Counter or Accumulated Grand Total, lacks an immutable E-Journal and Activity Log UI, and omits mandatory taxpayer/MIN/PTU/supplier metadata.

## Decision

We will architect BIR RMO No. 24-2023 readiness around three core invariants:

1. **Append-Only Fiscal Ledger & 5–10 Year Retention Locks**: Settled invoices, E-Journal entries, activity logs, and Y/Z readings will be protected by PostgreSQL triggers rejecting `UPDATE` and `DELETE` within the configured retention window; post-settlement voids, refunds, reprints, and Manual ATP invoice replacements will be recorded exclusively as linked adjustment entries requiring Manager Override approval.
2. **Hash-Chained Validation Seals & Separate Accountable Series**: Internal Order/Bill numbers will remain strictly separate from the six-digit BIR Sales Invoice series (`SI-000001-00` + two-digit Reset Counter) and supplementary adjustment series (`ADJ-xxxxxx`, `COMP-xxxxxx`), with every fiscal document and reading stamped with a SHA-256 Validation Seal (`XXXX-XXXX-XXXX-XXXX`) chaining to the preceding record.
3. **Dual Pre-PTU / TWG Demo Mode vs. BIR-Accredited Locked Mode**: Operations can validate full BIR compliance end-to-end in a non-official Pre-PTU / TWG Demo mode (and keep `show_vat_on_receipt` working accurately in Pre-BIR Safe mode), then atomically transition once official Accreditation, MIN, and PTU numbers are activated—locking fiscal metadata and initializing clean production counters without contaminating live BIR sequences.

## Considered Options

- **Editable Void/Refund Status Flags on Existing `payments` Rows**: Rejected because mutating settled payment rows violates BIR RMO 24-2023 tamper-free requirements and complicates Accumulated Grand Total / Z-Reading audit reconciliation.
- **Hardwire BIR Official Invoice Headers Immediately Before PTU**: Rejected because issuing unpermitted invoices stamped as valid BIR Sales Invoices before TWG demo and PTU issuance creates regulatory exposure while the venue is still operating pre-BIR.

## Consequences

- Every BIR compliance feature can be built, tested, and demonstrated to the BIR TWG cleanly without risking live non-BIR receipt compliance.
- Once BIR Accreditation Mode is locked, invoice formatting, 4-line VAT breakdowns, tamper-free triggers, and sequential counters cannot be silently disabled from the UI.
- Node/daemon printing (`packages/printing`) and browser ESC/POS printing (`frontend/src/features/printer`) must stay strictly aligned on all BIR slip schemas.
