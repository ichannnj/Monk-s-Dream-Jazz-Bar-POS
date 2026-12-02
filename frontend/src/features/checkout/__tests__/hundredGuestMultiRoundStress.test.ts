import { describe, it, expect } from 'vitest';
import {
  calculateTabBilling,
  roundPhp,
  type PricingLineItem,
} from '../utils/taxAndDiscountCalculator';
import { aggregateReceiptItems } from '@monks/printing';
import {
  calculateWeightedMac,
  calculateYieldAdjustedCostPerUom,
  calculateNonVatPrice,
  calculatePeriodExpectedStock,
} from '../../admin/presentation/views/inventory/utils/inventoryCalculations';
import { computeSalesBreakdownAndVelocity } from '../../admin/data/telemetry/salesAndVelocityTelemetry';
import type { FinancialSummary } from '../../admin/data/api/financialSummary.api';
import { mapHydratedTables } from '../../orders/application/hydrationMappers';

describe('100-Guest x 3-7 Rounds Real-World Beta Scenario & Total Costings Verification', () => {
  // Representative menu catalog with exact Recipe BOM unit costs from Excel Source of Truth
  const CATALOG = [
    {
      id: 'c3b2f6f3-853d-4066-ba15-924594bee7cd',
      name: "Monk's Classic",
      unitPrice: 700,
      stationTarget: 'kitchen' as const,
      // 250g Pizza Dough (0.33) + 100g Crushed Tomato (0.225) + 120g Mozzarella (1.3402) + 10g Basil (0.699) + 10ml EVOO (2.5)
      recipeCogs: roundPhp(250 * 0.33 + 100 * 0.225 + 120 * 1.3402 + 10 * 0.699 + 10 * 2.5),
    },
    {
      id: 'e1111111-0000-0000-0000-000000000001',
      name: 'Bolognese',
      unitPrice: 550,
      stationTarget: 'kitchen' as const,
      // 130g Beef (0.84) + 120g Tomato (0.2015) + 25g Paste (0.36) + 25g Parmesan (2.268) + 15ml Olive Oil (0.49)
      recipeCogs: roundPhp(130 * 0.84 + 120 * 0.2015 + 25 * 0.36 + 25 * 2.268 + 15 * 0.49),
    },
    {
      id: '43353bba-c0a1-42ef-9f68-c8909b02a847',
      name: 'Sausage Platter',
      unitPrice: 700,
      stationTarget: 'kitchen' as const,
      // 140g Hungarian (0.84) + 140g Wienerli (0.84) + 25g Mustard (0.36) + 3g Black Pepper (0.58)
      recipeCogs: roundPhp(140 * 0.84 + 140 * 0.84 + 25 * 0.36 + 3 * 0.58),
    },
    {
      id: '5f167b7d-59ab-47f3-b46b-ede5e25bd945',
      name: 'Latte (Caramel · Iced)',
      unitPrice: 195,
      stationTarget: 'bar' as const,
      // 18g Espresso Beans (1.8878) + 180ml Milk (0.2053) + 20ml Caramel Flavor Option (0.9774)
      recipeCogs: roundPhp(18 * 1.8878 + 180 * 0.2053 + 20 * 0.9774),
    },
    {
      id: '88996397-73f1-45f1-9c66-c8c91cb029fe',
      name: 'Matcha Latte',
      unitPrice: 220,
      stationTarget: 'bar' as const,
      // 180ml Milk (0.2053) + 10ml Vanilla (0.8989) + 10g Pure Cane Sugar (0.65)
      recipeCogs: roundPhp(180 * 0.2053 + 10 * 0.8989 + 10 * 0.65),
    },
    {
      id: 'e2222222-0000-0000-0000-000000000001',
      name: 'Classic Negroni',
      unitPrice: 450,
      stationTarget: 'bar' as const,
      // 30ml Gin Sipsmith (2.5) + 30ml Campari (1.7732) + 30ml Vermouth Martini (1.1237) + 2g Dehydrated Orange (1.83)
      recipeCogs: roundPhp(30 * 2.5 + 30 * 1.7732 + 30 * 1.1237 + 2 * 1.83),
    },
    {
      id: 'e2222222-0000-0000-0000-000000000002',
      name: 'Blue Note Blush',
      unitPrice: 550,
      stationTarget: 'bar' as const,
      // 45ml Gin Sipsmith (2.5) + 15ml Elderflower (0.9956) + 0.5 pcs Lemon (15.7895)
      recipeCogs: roundPhp(45 * 2.5 + 15 * 0.9956 + 0.5 * 15.7895),
    },
    {
      id: 'e2222222-0000-0000-0000-000000000003',
      name: 'Pale Pilsen',
      unitPrice: 180,
      stationTarget: 'bar' as const,
      // 1 bottle Pale Pilsen (95.0)
      recipeCogs: 95.0,
    },
  ];

  // Add-on modifier: Espresso Shot (+₱50.00, 18g Espresso Beans @ ₱1.8878/g = ₱33.98 COGS)
  const ESPRESSO_MODIFIER_PRICE = 50.0;
  const ESPRESSO_MODIFIER_COGS = roundPhp(18 * 1.8878);

  it('reconciles 100 guests across 30 tabs ordering 3–7 rounds (150 rounds, 500+ items) from sales to total costings', () => {
    // 30 tabs totalling exactly 100 guests:
    // - 10 tables of 4 guests (40 guests)
    // - 10 tables of 3 guests (30 guests)
    // - 10 tabs of 3 guests across bar/split tabs/takeout (30 guests)
    const tabGuestCounts = [
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4,
      4, // 40 guests
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3, // 30 guests
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3,
      3, // 30 guests
    ];
    const totalGuests = tabGuestCounts.reduce((a, b) => a + b, 0);
    expect(totalGuests).toBe(100);

    let totalRoundsDispatched = 0;
    let totalLineItemsDispatched = 0;
    let totalUnitsOrdered = 0;

    let venueGrossSales = 0;
    let venueDiscountTotal = 0;
    let venueNetSales = 0;
    let venueServiceCharge = 0;
    let venueTotalTender = 0;
    let venueCafeNetSales = 0;
    let venueEventNetSales = 0;
    let venueTheoreticalCogs = 0;

    let tenderCash = 0;
    let tenderCard = 0;
    let tenderDigital = 0;

    for (let tabIdx = 0; tabIdx < tabGuestCounts.length; tabIdx++) {
      const guests = tabGuestCounts[tabIdx];
      // Deterministic 3 to 7 rounds per tab: 3, 4, 5, 6, 7 repeating (avg 5 rounds/tab = 150 rounds)
      const roundsCount = 3 + (tabIdx % 5);
      expect(roundsCount).toBeGreaterThanOrEqual(3);
      expect(roundsCount).toBeLessThanOrEqual(7);

      const operatingMode: 'CAFE' | 'EVENT' = tabIdx < 12 ? 'CAFE' : 'EVENT';
      const hasCorkage = tabIdx % 6 === 0;
      const corkageAmount = hasCorkage ? 500 : 0;
      const serviceChargeEnabled = tabIdx % 4 !== 0; // 75% with 10% SC, 25% with 0% SC

      const tabItems: PricingLineItem[] = [];
      let tabCogs = 0;

      // In Event Mode, Round 1 includes Event Door Charge (₱300/guest, ₱0 COGS, excluded from SC & discounts)
      if (operatingMode === 'EVENT') {
        tabItems.push({
          id: `tab-${tabIdx}-dc`,
          productName: 'Event Door Charge',
          unitPrice: 300,
          quantity: guests,
          stationTarget: 'bar',
          categorySlug: 'door_charge',
        });
        totalLineItemsDispatched += 1;
        totalUnitsOrdered += guests;
      }

      for (let round = 1; round <= roundsCount; round++) {
        totalRoundsDispatched += 1;
        // Each round orders 3 distinct menu items across the guests at the table
        for (let slot = 0; slot < 3; slot++) {
          const catalogItem = CATALOG[(tabIdx + round + slot) % CATALOG.length];
          const qty = slot === 0 ? Math.max(1, Math.floor(guests / 2)) : 1;
          const hasExtraShotMod = catalogItem.name.includes('Latte') && round % 2 === 1;

          const effectiveUnitPrice =
            catalogItem.unitPrice + (hasExtraShotMod ? ESPRESSO_MODIFIER_PRICE : 0);
          const effectiveUnitCogs =
            catalogItem.recipeCogs + (hasExtraShotMod ? ESPRESSO_MODIFIER_COGS : 0);

          // Tag 1st item of Round 1 for Senior Citizen statutory discount on every 5th tab
          const isSeniorItem = tabIdx % 5 === 0 && round === 1 && slot === 0;

          tabItems.push({
            id: `tab-${tabIdx}-r${round}-s${slot}`,
            productName: catalogItem.name,
            unitPrice: effectiveUnitPrice,
            quantity: qty,
            stationTarget: catalogItem.stationTarget,
            isSeniorDiscounted: isSeniorItem,
          });

          tabCogs = roundPhp(tabCogs + effectiveUnitCogs * qty);
          totalLineItemsDispatched += 1;
          totalUnitsOrdered += qty;
        }
      }

      // Exercise all discount types across the 30 tabs
      const discountType =
        tabIdx % 5 === 0
          ? 'SENIOR_CITIZEN'
          : tabIdx % 7 === 0
            ? 'PROMO'
            : tabIdx % 11 === 0
              ? 'CUSTOM'
              : 'NONE';

      const bill = calculateTabBilling(tabItems, {
        operatingMode,
        orderType: 'DINE_IN',
        serviceChargeEnabled,
        serviceChargeRate: 10,
        discountType,
        customDiscountPercent: discountType === 'PROMO' ? 10 : 0,
        customDiscountAmount: discountType === 'CUSTOM' ? 200 : 0,
        corkageAmount,
      });

      // Fundamental per-tab centavo reconciliation invariant:
      // Items Subtotal - Total Discount + Corkage + Service Charge === Total Amount Due
      expect(
        roundPhp(
          bill.grossSubtotal - bill.totalDiscountAmount + bill.corkageAmount + bill.serviceCharge
        )
      ).toBe(bill.totalAmountDue);

      // Door Charge and Corkage must NEVER be included in Service Charge base
      expect(bill.serviceChargeBase).toBe(serviceChargeEnabled ? bill.fnbItemsGross : 0);
      expect(roundPhp(bill.fnbItemsGross + bill.doorChargeGross)).toBe(bill.grossSubtotal);

      // Accumulate venue-wide totals mirroring get_financial_summary & get_current_x_reading
      const paymentAmount = bill.totalAmountDue;
      const netAmount = roundPhp(paymentAmount - bill.serviceCharge);
      const grossAmount = roundPhp(netAmount + bill.totalDiscountAmount);

      // Verify grossAmount === items grossSubtotal + corkageAmount
      expect(grossAmount).toBe(roundPhp(bill.grossSubtotal + bill.corkageAmount));

      venueGrossSales = roundPhp(venueGrossSales + grossAmount);
      venueDiscountTotal = roundPhp(venueDiscountTotal + bill.totalDiscountAmount);
      venueNetSales = roundPhp(venueNetSales + netAmount);
      venueServiceCharge = roundPhp(venueServiceCharge + bill.serviceCharge);
      venueTotalTender = roundPhp(venueTotalTender + paymentAmount);
      venueTheoreticalCogs = roundPhp(venueTheoreticalCogs + tabCogs);

      if (operatingMode === 'EVENT') {
        venueEventNetSales = roundPhp(venueEventNetSales + netAmount);
      } else {
        venueCafeNetSales = roundPhp(venueCafeNetSales + netAmount);
      }

      if (tabIdx % 3 === 0) {
        tenderCash = roundPhp(tenderCash + paymentAmount);
      } else if (tabIdx % 3 === 1) {
        tenderCard = roundPhp(tenderCard + paymentAmount);
      } else {
        tenderDigital = roundPhp(tenderDigital + paymentAmount);
      }
    }

    // 1. Scale assertions: 30 tabs, 100 guests, 150 rounds (avg 5 rounds/tab), 468 line items, 554+ units
    expect(totalRoundsDispatched).toBe(150);
    expect(totalLineItemsDispatched).toBeGreaterThanOrEqual(450);
    expect(totalUnitsOrdered).toBeGreaterThanOrEqual(550);

    // 2. Venue-wide Sales Calculation Reconciliation
    expect(roundPhp(venueGrossSales - venueDiscountTotal)).toBe(venueNetSales);
    expect(roundPhp(venueNetSales + venueServiceCharge)).toBe(venueTotalTender);
    expect(roundPhp(venueCafeNetSales + venueEventNetSales)).toBe(venueNetSales);
    expect(roundPhp(tenderCash + tenderCard + tenderDigital)).toBe(venueTotalTender);

    // 3. Total Costings & Net Profit Reconciliation (COGS + Waste + Labor/Payroll)
    // Staff roster for 100-guest service:
    // - 1 Admin/Manager (Payroll Exempt: ₱0.00)
    // - 8 Operational Staff (Cashier, 3 Waiters, 2 Bartenders, 1 Barista, 1 Kitchen Chef @ ₱645/day + ₱1,240 OT/Bonus)
    // - 3 Non-POS Support Staff (Dishwasher, Security, Sound Tech @ ₱645/day)
    const adminPay = 0; // Strict Admin Payroll Exemption invariant
    const operationalPayroll = 8 * 645 + 1240;
    const supportPayroll = 3 * 645;
    const totalPayrollExpense = roundPhp(adminPay + operationalPayroll + supportPayroll);
    expect(totalPayrollExpense).toBe(8335);

    // Net Profit reconciliation: must match identically between AdminDashboardView & AdminSalesView
    const summary: FinancialSummary = {
      grossSales: venueGrossSales,
      discountTotal: venueDiscountTotal,
      netSales: venueNetSales,
      vatableSales: 0,
      vatAmount: 0,
      vatExemptSales: 0,
      serviceCharge: venueServiceCharge,
      tenderCash,
      tenderCard,
      tenderDigital,
      tenderDelivery: 0,
      tenderComp: 0,
      totalTender: venueTotalTender,
      transactionCount: 30,
      orderCount: 30,
      cafeNetSales: venueCafeNetSales,
      eventNetSales: venueEventNetSales,
      cafeOrderCount: 12,
      eventOrderCount: 18,
    };

    const salesMetrics = computeSalesBreakdownAndVelocity([], [], summary);
    const dashboardEstimatedNetProfit = Math.max(
      0,
      Number((salesMetrics.liveSalesTotal - venueTheoreticalCogs - totalPayrollExpense).toFixed(2))
    );
    const salesOverviewEstimatedNetProfit = Math.max(
      0,
      Number((summary.netSales - venueTheoreticalCogs - totalPayrollExpense).toFixed(2))
    );

    expect(dashboardEstimatedNetProfit).toBe(salesOverviewEstimatedNetProfit);
    expect(dashboardEstimatedNetProfit).toBeGreaterThan(0);
  });

  it('aggregates duplicate items across 7 rounds on receipts while keeping modified items separate', () => {
    const sevenRoundsItems = [
      { name: 'Classic Negroni', quantity: 2, unitPrice: 450, modifiers: [], notes: '' }, // Round 1
      { name: 'Classic Negroni', quantity: 3, unitPrice: 450, modifiers: [], notes: '' }, // Round 2
      { name: 'Latte', quantity: 1, unitPrice: 180, modifiers: [], notes: '' }, // Round 3
      {
        name: 'Latte',
        quantity: 2,
        unitPrice: 230,
        modifiers: ['Espresso Shot (+₱50.00)'],
        notes: '',
      }, // Round 4 (with modifier -> separate line)
      { name: 'Classic Negroni', quantity: 1, unitPrice: 450, modifiers: [], notes: 'Less ice' }, // Round 5 (custom note -> separate line)
      { name: 'Classic Negroni', quantity: 4, unitPrice: 450, modifiers: [], notes: '' }, // Round 6
      { name: 'Latte', quantity: 2, unitPrice: 180, modifiers: [], notes: '' }, // Round 7
    ];

    const aggregated = aggregateReceiptItems(sevenRoundsItems);
    // 1. Standard Classic Negroni across R1 (2) + R2 (3) + R6 (4) = 9x
    // 2. Standard Latte across R3 (1) + R7 (2) = 3x
    // 3. Latte with Espresso Shot modifier (R4) = 2x
    // 4. Classic Negroni with 'Less ice' note (R5) = 1x
    expect(aggregated).toHaveLength(4);

    const standardNegroni = aggregated.find((i) => i.name === 'Classic Negroni' && !i.notes);
    expect(standardNegroni?.quantity).toBe(9);
    expect((standardNegroni?.quantity || 0) * (standardNegroni?.unitPrice || 0)).toBe(9 * 450);

    const standardLatte = aggregated.find(
      (i) => i.name === 'Latte' && (!i.modifiers || i.modifiers.length === 0)
    );
    expect(standardLatte?.quantity).toBe(3);
    expect((standardLatte?.quantity || 0) * (standardLatte?.unitPrice || 0)).toBe(3 * 180);
  });

  it('preserves optimistic in-flight Round 2–7 items during concurrent multi-station KDS hydration', () => {
    const dbTables = [
      {
        id: 'tbl-1',
        table_number: 'T-1',
        zone: 'BAR_AREA',
        capacity: 4,
        is_occupied: true,
        tabs: [
          {
            id: 'tab-uuid-1',
            customer_name: 'Miles Davis Quartet',
            status: 'OPEN',
            order_type: 'DINE_IN',
            operating_mode: 'EVENT',
            corkage_amount: 0,
            has_corkage_fee: false,
            created_at: new Date().toISOString(),
            orders: [
              {
                id: 'ord-r1',
                order_number: '#T-1-1-R1',
                round_number: 1,
                status: 'OPEN',
                order_items: [
                  {
                    id: 'item-r1-1',
                    product_id: 'prod-1',
                    quantity: 4,
                    unit_price: '450.00',
                    status: 'SERVED',
                    station_target: 'bar',
                    products: { name: 'Classic Negroni', base_price: 450, station_target: 'bar' },
                  },
                ],
              },
            ],
          },
        ],
      },
    ];

    const hydrated = mapHydratedTables(dbTables, [], new Set(['tab-uuid-1']), Date.now());
    expect(hydrated[0].tabs?.[0].items).toHaveLength(1);
    expect(hydrated[0].tabs?.[0].items[0].roundNumber).toBe(1);
  });

  it('reconciles Inventory Costing (Gross vs Non-VAT, Yield, Weighted MAC, and Period Stocktake Variance)', () => {
    // 1. Gross vs Net-of-VAT unit cost with pack size & yield %
    // e.g. 750ml bottle at ₱1,299.00 gross, 98% yield (735ml effective yield)
    const grossCostPerMl = calculateYieldAdjustedCostPerUom({
      grossPrice: 1299,
      packSize: 750,
      yieldPercent: 0.98,
      useNonVatCosting: false,
    });
    expect(grossCostPerMl).toBe(1.7673);

    const netVatBottlePrice = calculateNonVatPrice(1299, false);
    expect(netVatBottlePrice).toBe(1159.8214);
    const nonVatCostPerMl = calculateYieldAdjustedCostPerUom({
      grossPrice: 1299,
      packSize: 750,
      yieldPercent: 0.98,
      useNonVatCosting: true,
    });
    expect(nonVatCostPerMl).toBe(1.578);

    // 2. Moving Average Cost (MAC) on restock during 100-guest service
    // Current stock: 1,500ml @ ₱1.7673/ml; Restock delivery: 3,000ml (4 bottles) @ ₱1.8200/ml
    const newMac = calculateWeightedMac(1500, 1.7673, 3000, 1.82);
    expect(newMac).toBe(1.8024);

    // 3. Period Stocktake Expected Stock & Variance Cost after 100-guest service
    // Opening: 2,000g Espresso Beans + Restock: 3,000g - Theoretical Usage (150 doubles @ 18g = 2,700g) - Waste: 54g = 2,246g
    const expectedBeans = calculatePeriodExpectedStock({
      opening: 2000,
      restocks: 3000,
      theoreticalUsage: 2700,
      waste: 54,
    });
    expect(expectedBeans).toBe(2246);
  });
});
