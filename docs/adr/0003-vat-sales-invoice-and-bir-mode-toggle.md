# VAT-Registered Sales Invoice with Runtime BIR Compliance Toggle

Status: accepted

To align with BIR RMO No. 24-2023 and the Ease of Paying Taxes Act (RA 11976), the POS adopts **Sales Invoice (`SI`)** under a **VAT-Registered (`VAT REG TIN`, 12% VAT)** profile as the principal accountable document, controlled by runtime settings (`bir_accreditation_mode` and `tax_regime`) rather than compile-time `TODO(BIR)` comments.

## Considered Options

- **Uncomment BIR VAT logic permanently in code**: Rejected because the venue still operates pre-PTU staging until BIR accreditation and Permit to Use are granted.
- **Runtime `bir_accreditation_mode` + `tax_regime` toggle**: Selected so the exact same build supports pre-PTU non-VAT operations today and full BIR-compliant mode for TWG demonstrations and post-PTU production without code forks.

## Consequences

- All `TODO(BIR)` tax extraction, statutory receipt headers/footers, and report VAT columns become driven by `venue_settings` / `bir_compliance_settings` instead of commented-out code.
- Pre-BIR transactions must remain cleanly isolated from official BIR Accumulated Grand Total and SI serial counters once BIR mode is activated.
