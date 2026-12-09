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

### Reporting & Attendance

**Daily Time Record (DTR)**:
A chronological log of staff clock-in and clock-out punches, total worked hours, and shift status per business day, used strictly for timekeeping without wage or payroll calculations.
_Avoid_: Payroll, Wage ledger, Attendance payroll

**Fiscal Reading**:
A structured point-of-sale revenue, tax, and cash-drawer accountability report—classified as an **X-Reading** (interim non-destructive snapshot), **Y-Reading** (cashier shift handover closeout), or **Z-Reading** (end-of-day fiscal closeout that resets daily accumulators).
_Avoid_: Sales dump, Shift report, Register summary
