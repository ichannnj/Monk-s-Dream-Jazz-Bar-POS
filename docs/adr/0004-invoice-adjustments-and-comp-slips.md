# Separate Invoice Adjustments and Comp Slips from the Sales Invoice Series

Status: accepted

Post-settlement cancellations/refunds are modeled as linked immutable `invoice_adjustments` (`ADJ-xxxxxx`), and 100% House Comp settlements (`₱0.00` due) are modeled as sequential `Comp Slips` (`COMP-xxxxxx`), leaving the original Sales Invoice (`SI-xxxxxx-00`) series unbroken and strictly reserved for revenue-bearing settlements.

## Considered Options

- **Mutate `payments` on void and consume `SI` serials for ₱0.00 comps**: Rejected because mutating settled rows violates BIR tamper-free rules and ₱0.00 comps pollute Sales Invoice totals and eSales reconciliation.
- **Offsetting `ADJ-` and `COMP-` Supplementary Documents**: Selected so every adjustment is explicitly auditable and stamped `"THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX."`

## Consequences

- `ChecksHistoryView` must surface a Manager-PIN-gated Void/Refund workflow rather than an edit/delete action.
- X/Y/Z-Readings must subtract `Invoice Adjustments` explicitly via a `Less: Voids / Refunds` line and track `Comp Slips` in a separate informational section.
