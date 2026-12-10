# Monk's Dream Jazz Bar POS

Domain language for staff identity, terminal access, authorization, and counter hardware boundaries across the Monk's Dream Jazz Bar POS.

## Language

### Identities & Actors

**Back-Office Account**:
A named, password-authenticated account (`admin` or `accountant`) used exclusively for management or financial audit views, prohibited from floor PIN login.
_Avoid_: Admin user, Portal user, Manager login

**Operational Staff**:
Venue personnel authorized to sign into floor POS terminals, bar/kitchen display stations, or the grocery list during live service.
_Avoid_: Workflow staff, POS user, Employee

**Support Personnel**:
Venue staff (such as dishwashers, security, musicians, or sound technicians) who record shifts only at the Timeclock Kiosk and never access POS workstations.
_Avoid_: Non-workflow staff, Non-user staff, External staff

### Credentials & Sessions

**Staff Login PIN**:
A personal 4-digit secret paired with a staff username to start an operational POS session or record a Timeclock Kiosk punch.
_Avoid_: PIN, Passcode, Floor PIN

**Manager Override PIN**:
A supervisor authorization code entered to approve restricted floor actions such as post-prep voids or operating mode changes.
_Avoid_: Admin PIN, Override code, 9999

**Override Approval Token**:
A short-lived, single-use server authorization proof granted after validating a Manager Override PIN and consumed atomically by a restricted action.
_Avoid_: Override flag, Manager check, PIN pass

**Station Credential**:
A revocable, device-scoped credential provisioned by an administrator to bind an unattended counter terminal exclusively to its assigned station duty.
_Avoid_: Device token, Terminal key, Headless session

**Auth Session**:
A server-verified authenticated session bound to a single actor or paired station, authoritative for every data read and action.
_Avoid_: Login state, Client session, Local auth

### Terminals & Hardware

**Local Print Bridge**:
The counter-PC service that relays formatted receipts and cash-drawer kick pulses from the POS interface to locally attached thermal printer hardware.
_Avoid_: Print daemon, Local server, USB bridge

**Store Till**:
The single shared physical cash drawer and its accountability ledger across the entire venue, consolidating all floor, bar, and counter cash settlements and cash movements.
_Avoid_: Main Floor Till, Bar Station Till, Consolidated Till, Bar Drawer

### Reporting & Attendance

**Daily Time Record (DTR)**:
A chronological log of staff clock-in, break, and clock-out punches, total worked hours, tardiness, undertime, and shift status per business day, used strictly for timekeeping without wage or payroll calculations.
_Avoid_: Payroll, Wage ledger, Attendance payroll

**Store Shift**:
The venue's single standardized daily operating shift defining expected start time, standard shift duration, and late/overtime grace periods.
_Avoid_: Shift template, Rotating schedule, Roster slot

**Break Punch**:
An explicit unpaid meal or rest interval recorded on the Timeclock Kiosk (`BREAK_OUT` and `BREAK_IN`), excluded from worked and overtime hours.
_Avoid_: Split shift gap, Pause punch

**Tardiness**:
Minutes arrived after the Store Shift start time beyond the configured late grace period for staff subject to fixed shift tracking.
_Avoid_: Late penalty, Attendance deduction

**Undertime**:
Minutes short of the configured standard shift duration upon shift completion.
_Avoid_: Early out penalty, Short hours

**Fiscal Reading**:
A structured point-of-sale revenue, tax, and cash-drawer accountability report—classified as an **X-Reading** (interim non-destructive snapshot), **Y-Reading** (cashier shift handover closeout), or **Z-Reading** (end-of-day fiscal closeout that locks the business day and advances cumulative counters).
_Avoid_: Sales dump, Shift report, Register summary

### BIR Fiscal Compliance

**Sales Invoice (SI)**:
The BIR-governed principal accountable document issued upon settlement by a VAT or Non-VAT taxpayer, bearing a sequential six-digit serial number and two-digit Reset Counter.
_Avoid_: Official Receipt (post-EOPT), Transaction slip, Order number

**E-Journal**:
An append-only chronological electronic audit journal preserving every issued Sales Invoice, supplementary document, adjustment, reprint, and fiscal reading.
_Avoid_: Print queue, Print jobs, Transaction log

**Validation Seal**:
A tamper-evident cryptographic digest printed and persisted on fiscal documents and readings to verify record integrity.
_Avoid_: Hash code, Checksum, Digital signature

**Accumulated Grand Total**:
The non-resettable cumulative lifetime total of net sales across all business days, advanced monotonically at each Z-Reading.
_Avoid_: Daily total, Running drawer balance, Gross sales

**Reset Counter**:
A two-digit counter (`00`–`99`) appended to the six-digit Sales Invoice serial and fiscal reading headers that increments only upon sequence rollover or authorized counter reset.
_Avoid_: Z-number, Batch number

**Manual ATP Replacement**:
An accounting adjustment recording a manual Authority to Print (ATP) invoice issued to a buyer, linking and deducting the corresponding POS slip from backend reports and eSales to prevent double take-up.
_Avoid_: Manual receipt, Offline slip

### Floor Operations & Venue Modes

**Floor View**:
The operational dining-room and counter order workspace displaying live seating zones, takeout tickets, and delivery orders.
_Avoid_: Table board, Waiter screen, Floor grid

**Cafe Area**:
The daytime espresso, coffee, and pastry seating zone inside the venue.
_Avoid_: Main floor, Coffee zone

**Music Lounge**:
The evening cocktail, wine, and live-jazz stage seating zone inside the venue.
_Avoid_: Bar zone, Stage area

**Cafe Mode**:
Daytime venue operating mode for regular cafe and counter service, automatically restored at 6:00 AM Asia/Manila.
_Avoid_: Day mode, Normal mode

**Event Mode**:
Evening live-jazz operating mode tagging orders for event analytics and door-charge tracking.
_Avoid_: Night mode, Gig mode, Jazz mode

**Expediter Pass (FOH)**:
The front-of-house staging queue where prepared drinks and dishes await table delivery or courier handoff.
_Avoid_: Runner screen, Ready queue, Pass counter

**Customer Tab**:
An open, itemized dine-in guest check attached to a table, supporting multi-tab splits and multi-round ordering prior to settlement.
_Avoid_: Bill folder, Table order, Open invoice

**Order Round**:
A single batch of items dispatched together from a Customer Tab to bar or kitchen stations; once sent, its line items are locked in-flight and later additions open a new round.
_Avoid_: Batch, Wave, Previous Rounds (when displaying item count)

**Guest Check**:
A supplementary pre-payment bill statement or non-BIR itemized slip bearing `"THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX."`, distinct from a BIR Sales Invoice.
_Avoid_: Ticket stub, Official Receipt, Sales Invoice
