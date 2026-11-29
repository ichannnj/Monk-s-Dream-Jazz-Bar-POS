# BIR POS Accreditation & Compliance Master Guide

**Venue:** Monk's Dream Jazz Bar  
**Legal Framework:** BIR RMO No. 24-2023, RR No. 8-2022, RR No. 9-2022  
**Generated PDF Ready for Print/Reading:** [BIR_Accreditation_Master_Guide.pdf](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/docs/bir_compliance/BIR_Accreditation_Master_Guide.pdf)

---

## Executive Summary: How BIR Accreditation Actually Works

The Bureau of Internal Revenue (BIR) regulates Point-of-Sale (POS) machines to ensure that revenue cannot be hidden, deleted, altered, or wiped. To be legally accredited, a sales software must prove to a BIR Technical Working Group (TWG) inspector that it complies with the 13 mandatory functional criteria set forth in **RMO No. 24-2023**.

Once accredited, the BIR issues a **Permit to Use (PTU)** and a **Machine Identification Number (MIN)**. Your terminal then transmits daily closing data or individual invoices to the BIR's Electronic Invoicing System (EIS).

---

## 1. What You Need to Prepare (The Practical Checklist)

Before scheduling your BIR accreditation demo, gather and prepare the following:

1. **BIR Certificate of Registration (BIR Form 2303):**
   - Shows your 9-digit TIN, Branch Code (e.g. `00000`), registered trade name (_Monk's Dream Jazz Bar_), and VAT-registered status.
2. **Notarized Sworn Statement:**
   - A formal declaration signed by the venue owner/manager declaring that the software complies with all 13 specifications of RMO 24-2023 without any hidden reset buttons or backdoors.
3. **Hardware Information:**
   - Terminal brand, model, and physical serial number (e.g., from the back of your touch POS counter PC or tablet).
4. **Sample Accountable Forms (Thermal Printouts):**
   - Printed samples from the Monk's Dream thermal printer:
     - Sample **Sales Invoice** (with TIN, MIN, VATable Sales, 12% VAT, and Validation Seal)
     - Sample **Void / Adjustment Slip**
     - Sample **Reprint Slip** (showing `*** REPRINT ***` watermark and reprint reason)
     - Sample **X-Reading** (mid-day snapshot)
     - Sample **Z-Reading** (end-of-day closing showing Reset Counter and Grand Total)
5. **One Booklet of Manual Printed Receipts (ATP Backup):**
   - Printed by a BIR-accredited print shop, kept in the drawer in case of long blackouts or hardware failure.

---

## 2. Step-by-Step Accreditation & API Key Roadmap

### Step A: Submit Machine Application on BIR eAccReg

1. Log into the BIR eAccReg online portal (`https://reg.bir.gov.ph` or eServices).
2. Register the terminal hardware serial and POS software name: `Monk's Dream Jazz Bar POS v1.0.0`.
3. Submit the notarized Sworn Statement and technical documentation.

### Step B: Obtain Sandbox API Credentials for Demo

1. Apply on the **BIR EIS Taxpayer Portal** for electronic data transmission.
2. The BIR Information Systems Operations Group (ISOG) or your TWG evaluator issues:
   - **Sandbox URL:** (e.g., `https://eis-cert.bir.gov.ph/api/v1/sales`)
   - **Sandbox API Key / Secret Token**

### Step C: Conduct the Live TWG Inspector Evaluation

The BIR inspector will ask you to demonstrate the 13 specifications on your screen. You will show:

- How a table order is settled and prints a compliant Sales Invoice.
- How reprinting an invoice automatically watermarks `*** REPRINT (Copy 1) ***`.
- How voiding an item issues an adjustment slip without deleting the original transaction.
- How the end-of-day Z-Reading increments the Reset Counter while the Accumulated Grand Total never resets.
- How the Push Outbox automatically stages and transmits sales payloads to the BIR EIS (or uses the built-in TWG Demo Sandbox if offline).

### Step D: Receive Permit to Use (PTU) & Production API Key

1. The TWG approves the application and issues the **Certificate of Accreditation** and **MIN sticker** to stick onto the terminal.
2. The BIR administrators issue your **Production Live API Key**.
3. You open **Admin Back-Office → BIR Compliance → Settings**, paste your Production API Key, turn Demo Mode **OFF**, and click Save.

---

## 3. How the 13 BIR Specifications Are Implemented in Monk's Dream POS

| #     | RMO 24-2023 Specification         | What BIR Demands                                                                                                                              | How Monk's Dream POS Solves It                                                                                             |
| ----- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **a** | **Accumulated Grand Total Sales** | Continuous lifetime sales total that _never resets to 0.00_, even across daily Z-readings.                                                    | Atomic table `bir_fiscal_accumulators`. Triggers forbid decreasing this value under any circumstance.                      |
| **b** | **Tamper-Free Architecture**      | Sales records, invoices, and logs cannot be deleted or modified in the database.                                                              | PostgreSQL triggers block `UPDATE` and `DELETE` on all fiscal tables. Every row is cryptographically chained with SHA-256. |
| **c** | **Activity / Transaction Log**    | Permanent chronological log of all operator actions, logins, voids, and supervisor overrides.                                                 | Captured in `activity_logs` with employee ID, terminal, station, and ISO timestamp.                                        |
| **d** | **Non-Volatile Memory**           | Data survives power cuts and reboots without corruption or data loss.                                                                         | Authoritative PostgreSQL engine with Write-Ahead Logging (WAL) and automated local disk backup scripts.                    |
| **e** | **E-Journal (Audit Journal)**     | Exact digital replica of every printed receipt and document issued by the terminal.                                                           | Stored in `fiscal_audit_journal` with full raw text, line items, and cryptographic validation seal.                        |
| **f** | **Sales Readings (X, Y, Z)**      | Distinct non-resetting mid-day readings (X), daily closing readings that advance the reset counter (Z), and historical date-range audits (Y). | Automated RPCs (`generate_pos_z_reading`, `get_current_x_reading`) with thermal and document print views.                  |
| **g** | **Backend Reports (Sales Book)**  | Official daily/monthly sales book reports for tax filing.                                                                                     | Exportable directly in Excel (`.xlsx`) and CSV from the Admin Compliance Hub.                                              |
| **h** | **Sequential Numbering**          | Unbroken, sequential series of Sales Invoices (e.g. `SI-000001-00`).                                                                          | Managed by atomic database sequences preventing any gaps or duplicate invoice numbers.                                     |
| **i** | **Reprint Functionality**         | Duplicate receipts must be marked `*** REPRINT ***` with count and reason.                                                                    | Tracked in `fiscal_reprint_logs`. ESC/POS thermal builder automatically prints reprint watermarks.                         |
| **j** | **"Push" Functionality**          | Sales records packaged and staged automatically without manual cashier intervention.                                                          | Database outbox triggers enqueue transactions automatically upon payment settlement.                                       |
| **k** | **Validation Seal**               | Cryptographic verification code printed on receipts.                                                                                          | 16-character SHA-256 validation seal (`SEAL: xxxx-xxxx-xxxx-xxxx`) printed at the bottom of every receipt.                 |
| **l** | **Data Retention (10-Year Lock)** | Tax records preserved for a minimum of 10 years.                                                                                              | PostgreSQL retention constraints block any purge of records less than 10 years old.                                        |
| **m** | **Sales Data Transmission**       | Secure transmission of sales data to BIR EIS.                                                                                                 | Automatic HTTPS POST engine with exponential backoff retry and TWG Demo Sandbox.                                           |

---

## 4. Full Guide Access

- Printable PDF Document: [BIR_Accreditation_Master_Guide.pdf](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/docs/bir_compliance/BIR_Accreditation_Master_Guide.pdf)
- Source HTML: [BIR_Accreditation_Master_Guide.html](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/docs/bir_compliance/BIR_Accreditation_Master_Guide.html)
- Source ADR Architecture: [docs/adr/](file:///home/ichannnj/orca/Monk-s-Dream-Jazz-Bar-POS/docs/adr/)
