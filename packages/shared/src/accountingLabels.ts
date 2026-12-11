/**
 * Canonical venue brand constants.
 * Single source of truth consumed by `frontend` UI, Excel exports, and `@monks/printing`.
 */
export const VENUE_BRAND = {
  venueName: "Monk's Dream Jazz Bar & Cafe",
  venueNameUpper: "MONK'S DREAM JAZZ BAR & CAFE",
  thermalHeaderLines: ["MONK'S DREAM", 'JAZZ BAR & CAFE'] as const,
} as const;

/**
 * Centralized Philippine BIR-aligned accounting & financial breakdown labels.
 * Single source of truth consumed by `frontend` UI, Excel exports, and `@monks/printing`.
 */
export const ACCOUNTING_LABELS = {
  // Breakdown card header & badges
  breakdownTitle: 'Sales, VAT & Service Charge Breakdown',
  vatBadge12: '12% VAT',
  vatInclusiveMenu: 'VAT-Inclusive Menu',

  // Waterfall rows (Sales, VAT & Service Charge)
  grossSalesVatInc: 'Gross Sales (VAT-Inclusive)',
  grossSalesSubtitle: 'Total menu value before discounts',
  lessDiscounts: 'Less: Senior/PWD/Promo Discounts',
  lessSeniorPwdDiscount: 'Less: Senior Citizen / PWD Discount',
  lessPromoCustomDiscount: 'Less: Promo / Custom Discount',
  lessOtherDiscount: 'Less: Other Discounts',
  lessHouseComps: 'Less: Complimentary (House Comps)',
  totalSalesVatInc: 'Total Sales (VAT-Inclusive)',
  totalSalesVatIncShort: 'Total Sales (VAT-Inc)',
  totalSalesSubtitle: 'Gross Sales − Discounts − Comps (before Service Charge)',
  lessVat: 'Less: VAT',
  netSalesVatableNetOfVat: 'Net Sales / VATable Sales (Net of VAT)',
  netSalesNetOfVat: 'Net Sales (Net of VAT)',
  addVat12: 'Add: VAT (12%)',
  vatLabel: 'VAT (12%)',
  vatShort: 'VAT',
  addCorkage: 'Add: Corkage Fees (Non-SC)',
  corkageSubtitle: 'Excluded from Service Charge & Discounts',
  addServiceCharge10: 'Add: Service Charge (10%)',
  serviceCharge10: 'Service Charge (10%)',
  serviceChargeSubtitle: '100% to staff pool (RA 11360)',
  totalAmountDue: 'Total Amount Due',
  totalAmountDueFormula: 'Net of VAT + VAT + Service Charge + Venue DC',

  // 4-Line BIR Tax Breakdown
  birBreakdownHeader: 'BIR VAT Breakdown (Recorded)',
  birVatableSales: '(V) VATable Sales',
  birVatAmount: '12% VAT Amount',
  birVatExemptSales: '(E) VAT-Exempt Sales',
  birZeroRatedSales: '(Z) Zero-Rated Sales',

  // Dashboard & Tender Mix
  paymentsIncludeScNote: 'Payments include service charge (SC)',
  tenderTotalsIncludeScNote: 'Tender totals include service charge (SC)',
  tenderIncludesBandDcNote:
    'Includes Band Door Charge pass-through (excluded from Total Amount Due)',

  // Door Charge (DC) & Band Split
  doorChargeTitle: 'Door Charge (DC)',
  doorChargeGross: 'Door Charge Collected (Paid)',
  addVenueDoorChargeShare: 'Add: Venue Door Charge Share',
  doorChargeVenueShare: 'Venue Door Charge Share',
  doorChargeBandShare: 'Band Door Charge Share (Owed)',
  doorChargeBandExcludedNote: 'Band share excluded from Total Amount Due & Venue Sales',
  doorChargePendingOpen: 'Pending Door Charge (Open Tabs)',

  // X/Y/Z Readings & Reports
  discountsAndComps: 'Discounts & Comps',
  cafeModeSalesVatInc: 'Cafe Mode Sales (VAT-Inc)',
  eventModeSalesVatInc: 'Event Mode Sales (VAT-Inc)',

  // 57mm / 80mm Thermal Reading Slips
  thermal: {
    grossSalesVatInc: 'GROSS SALES (VAT-INC):',
    discountsAndComps: 'DISCOUNTS & COMPS:',
    totalSalesVatInc: 'TOTAL SALES (VAT-INC):',
    cafeSalesVatInc: '  Cafe Sales (VAT-Inc):',
    eventSalesVatInc: '  Event Sales (VAT-Inc):',
    serviceCharge10: 'SERVICE CHARGE (10%):',
    serviceCharge10Title: 'Service Charge (10%):',
    grossSalesTitle: 'Gross Sales (VAT-Inc):',
    totalSalesTitle: 'Total Sales (VAT-Inc):',
    doorChargeBandShare: '  Band DC (Pass-Thru):',
    doorChargeVenueShare: '  Venue DC Share:',
  },
} as const;
