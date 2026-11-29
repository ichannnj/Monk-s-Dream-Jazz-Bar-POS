# Monk's Dream Jazz Bar POS

Domain language for Monk's Dream Jazz Bar hospitality operations, billing, fiscal readings, and BIR RMO No. 24-2023 POS compliance.

## Language

### Accountable Documents & Billing

**Sales Invoice**:
The principal accountable fiscal document issued upon payment settlement, identified by a minimum 6-digit sequential serial and Reset Counter.
_Avoid_: Official Receipt, Receipt, Check (when referring to the BIR principal document)

**Supplementary Document**:
A non-VAT-claimable operational or adjustment slip—such as an Order Slip, Bill Statement, Void Slip, or Refund Slip—bearing the mandatory notice `"THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX."`
_Avoid_: Temporary Receipt, Pro-forma Receipt, Non-Official Receipt

**Bill Statement**:
The pre-payment itemized guest check generated before settlement, classified as a Supplementary Document.
_Avoid_: Pre-Bill, Guest Invoice, Check

**Buyer VAT Details**:
The customer Name, Address, TIN, and Business Style recorded on a VAT Sales Invoice when requested, defaulting to `"CASH CUSTOMER"` for walk-in guests.
_Avoid_: Guest Info

**Invoice Adjustment**:
An immutable post-settlement Void, Refund, or Manual ATP Replacement record (`ADJ-xxxxxx`) linked to an existing Sales Invoice, issued as a Supplementary Document rather than mutating the original payment.
_Avoid_: Payment Void, Delete Check

**Manual ATP Replacement**:
An Invoice Adjustment recording that a machine-issued Sales Invoice was superseded by a BIR-approved manual ATP invoice so it is deducted from eSales reporting.
_Avoid_: Manual Receipt Override

**Comp Slip**:
A sequential Supplementary Document (`COMP-xxxxxx`) issued for 100% complimentary settlements (`₱0.00` due) without consuming a Sales Invoice serial.
_Avoid_: Zero Invoice

**Transaction Number**:
An internal operational order or checkout identifier (`TXN-` or `BILL-`) kept strictly separate from the Sales Invoice serial series.
_Avoid_: Invoice Number, Receipt Number

**Reprint**:
A duplicate printout of a previously issued Sales Invoice or Reading, explicitly marked `REPRINT` with its sequential reprint count and excluded from triggering a cash drawer kick.
_Avoid_: Copy, Duplicate Receipt

### Readings & Fiscal Counters

**Accumulated Grand Total**:
The non-resettable cumulative lifetime sales figure carried forward across every Z-Reading from `Old GT` to `New GT`.
_Avoid_: Shift Total, Running Total

**Reset Counter**:
The 2-digit counter (`00`, `01`, ...) recording how many times the Sales Invoice serial sequence rolled over upon reaching its maximum digit capacity.
_Avoid_: Z-Counter, Batch Number

**Z-Reading**:
The official end-of-day fiscal settlement reading that advances the fiscal cutoff, updates the Accumulated Grand Total, and cannot be deleted or reset.
_Avoid_: Shift Handover, End-of-Shift Report

**Y-Reading**:
A mid-day cashier shift handover reading with cash denomination counts and variance that leaves the Z-Reading fiscal day open.
_Avoid_: Shift Closeout, Z-Reading

**X-Reading**:
A non-destructive interim sales and cash drawer inspection snapshot within the active fiscal shift.
_Avoid_: Mid-Day Z-Reading

### Compliance, Audit & Transmission

**E-Journal**:
The immutable append-only electronic audit journal storing the exact rendered text and structured snapshot of every Sales Invoice, Supplementary Document, Void, Refund, Reprint, X-Reading, and Z-Reading.
_Avoid_: Print Queue, Print Jobs

**Activity Log**:
The immutable chronological trail of system, security, and operational events including logins, failed PINs, voids, discounts, menu/price edits, settings changes, cash drawer actions, and readings.
_Avoid_: Audit Log, Event Log

**Validation Seal**:
The cryptographic verification digest (and scannable QR code) printed alongside the BIR Accreditation, PTU, and MIN footer on every Sales Invoice and Reading.
_Avoid_: Checksum, Receipt Hash

**Sales Data Outbox**:
The persistent queue and delivery log responsible for automatically pushing finalized Sales Invoices, Adjustments, and Z-Readings to the configured BIR EIS or backend endpoint.
_Avoid_: Offline Queue, Sync Queue

**BIR Accreditation Profile**:
The venue's statutory registration metadata—Registered Name, Business Style, Address, TIN with 5-digit Branch Code, MIN, Machine/HDD Serial, Accreditation Number and dates, PTU Number and issue date, and Accredited Supplier details.
_Avoid_: Venue Settings

**BIR Sales Book**:
The backend fiscal summary report listing per-Z-Reading beginning/ending Sales Invoice numbers, Reset Counter, Gross Sales, Adjustments, Discounts, VAT breakdowns, and Accumulated Grand Totals.
_Avoid_: Sales Ledger
