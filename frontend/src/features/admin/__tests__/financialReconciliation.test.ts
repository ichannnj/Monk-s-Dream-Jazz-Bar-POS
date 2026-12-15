import { describe, it, expect } from 'vitest';
import {
  aggregatePaymentsIntoSummary,
  buildSalesTaxAndScBreakdown,
  computeRowVatSegregation,
  EMPTY_FINANCIAL_SUMMARY,
  getActiveOperationalHours,
  stationMatches,
} from '../data/api/financialSummary.api';
import { isRouteAllowedForRole } from '../domain/admin.types';
import { getReportBounds } from '@/features/shared/utils/businessDay';
import { filterCashlessTransactions } from '../presentation/views/transactions/cashless/cashlessUtils';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';

describe('Financial, VAT & Service Charge Reconciliation', () => {
  it('extracts 12% VAT from VAT-inclusive regular F&B sales', () => {
    const res = computeRowVatSegregation({
      fnbNet: 1120,
      discountAmount: 0,
      discountType: 'NONE',
      paymentMethod: 'CASH',
    });

    expect(res.vatableSales).toBe(1000);
    expect(res.vatAmount).toBe(120);
    expect(res.vatExemptSales).toBe(0);
    expect(res.hasStoredBir).toBe(false);
    expect(res.vatableSales + res.vatAmount).toBe(1120);
  });

  it('segregates 100% Senior Citizen / PWD sales as VAT-Exempt', () => {
    // Gross ₱1,120 -> VAT-Exempt Base ₱1,000 -> 20% off ₱200 -> Payable ₱800, Discount ₱320
    const res = computeRowVatSegregation({
      fnbNet: 800,
      discountAmount: 320,
      discountType: 'SENIOR_CITIZEN',
      paymentMethod: 'CASH',
    });

    expect(res.vatExemptSales).toBe(800);
    expect(res.vatableSales).toBe(0);
    expect(res.vatAmount).toBe(0);
  });

  it('segregates mixed table (1 Senior + 1 Regular) to the exact centavo', () => {
    // Senior ₱1,120 (pays ₱800, disc ₱320) + Regular ₱1,120 (pays ₱1,120) = ₱1,920 F&B Net
    const res = computeRowVatSegregation({
      fnbNet: 1920,
      discountAmount: 320,
      discountType: 'PWD',
      paymentMethod: 'CARD',
    });

    expect(res.vatExemptSales).toBe(800);
    expect(res.vatableSales).toBe(1000);
    expect(res.vatAmount).toBe(120);
    expect(res.vatExemptSales + res.vatableSales + res.vatAmount).toBe(1920);
  });

  it('zeros tax figures on 100% House Comp checks', () => {
    const res = computeRowVatSegregation({
      fnbNet: 0,
      discountAmount: 1120,
      discountType: 'COMP',
      paymentMethod: 'COMP',
    });

    expect(res.vatableSales).toBe(0);
    expect(res.vatAmount).toBe(0);
    expect(res.vatExemptSales).toBe(0);
  });

  it('reconciles Total Amount Due = Net of VAT + VAT + Corkage + Service Charge', () => {
    const breakdown = buildSalesTaxAndScBreakdown({
      ...EMPTY_FINANCIAL_SUMMARY,
      grossSales: 2740, // 2240 F&B + 500 Corkage
      discountTotal: 320,
      discountSeniorPwd: 320,
      netSales: 2420, // 1920 F&B Net + 500 Corkage
      fnbNetSales: 1920,
      corkageTotal: 500,
      estimatedVatableSales: 1000,
      estimatedVatAmount: 120,
      estimatedVatExemptSales: 800,
      netSalesExVat: 1800,
      isVatEstimated: true,
      serviceCharge: 224,
      cafeServiceCharge: 112,
      eventServiceCharge: 112,
      scAppliedOrderCount: 2,
      scWaivedOrderCount: 1,
      totalTender: 2644,
    });

    expect(
      breakdown.netSalesExVat +
        breakdown.vatAmount +
        breakdown.corkageTotal +
        breakdown.serviceChargeTotal
    ).toBe(breakdown.totalCollected);
    expect(breakdown.totalCollected).toBe(2644);
  });

  it('handles split-tender checks where Tender 1 < SC and Senior/PWD split tenders without drift', () => {
    const rows = [
      // Tab 1: ₱1,120 F&B + ₱112 SC = ₱1,232 split into ₱50 Cash (holds SC) + ₱1,182 Card
      {
        id: 'p1',
        tab_id: 'tab-split-sc',
        receipt_number: 'MD-000100',
        amount: 50,
        service_charge: 112,
        corkage_amount: 0,
        discount_amount: 0,
        discount_type: 'NONE',
        payment_method: 'CASH',
        operating_mode: 'CAFE',
        tabs: { order_channel: 'CAFE_AREA', operating_mode: 'CAFE' },
      },
      {
        id: 'p2',
        tab_id: 'tab-split-sc',
        receipt_number: 'MD-000100',
        amount: 1182,
        service_charge: 0,
        corkage_amount: 0,
        discount_amount: 0,
        discount_type: null,
        payment_method: 'CARD',
        operating_mode: 'CAFE',
        tabs: { order_channel: 'CAFE_AREA', operating_mode: 'CAFE' },
      },
      // Tab 2: Senior Citizen ₱1,120 -> ₱800 payable + ₱112 SC = ₱912 split into ₱300 Cash + ₱612 Digital
      {
        id: 'p3',
        tab_id: 'tab-split-sr',
        receipt_number: 'MD-000101',
        amount: 300,
        service_charge: 112,
        corkage_amount: 0,
        discount_amount: 320,
        discount_type: 'SENIOR_CITIZEN',
        payment_method: 'CASH',
        operating_mode: 'EVENT',
        tabs: { order_channel: 'BAR_AREA', operating_mode: 'EVENT' },
      },
      {
        id: 'p4',
        tab_id: 'tab-split-sr',
        receipt_number: 'MD-000101',
        amount: 612,
        service_charge: 0,
        corkage_amount: 0,
        discount_amount: 0,
        discount_type: null,
        payment_method: 'DIGITAL_WALLET',
        operating_mode: 'EVENT',
        tabs: { order_channel: 'BAR_AREA', operating_mode: 'EVENT' },
      },
    ];

    const summary = aggregatePaymentsIntoSummary(rows, 'ALL', 'ALL');
    const breakdown = buildSalesTaxAndScBreakdown(summary);

    expect(summary.orderCount).toBe(2);
    expect(summary.transactionCount).toBe(4);
    expect(breakdown.grossSales).toBe(2240);
    expect(breakdown.discountSeniorPwd).toBe(320);
    expect(breakdown.netSalesVatInc).toBe(1920);
    expect(breakdown.vatableSales).toBe(1000);
    expect(breakdown.vatAmount).toBe(120);
    expect(breakdown.vatExemptSales).toBe(800);
    expect(breakdown.netSalesExVat).toBe(1800);
    expect(breakdown.serviceChargeTotal).toBe(224);
    expect(breakdown.totalCollected).toBe(2144);
    expect(breakdown.netSalesExVat + breakdown.vatAmount + breakdown.serviceChargeTotal).toBe(
      breakdown.totalCollected
    );
  });

  it('reconciles mixed stored-BIR rows, pre-BIR rows, zero-SC rows, and COMP rows', () => {
    const rows = [
      // Historical stored BIR row
      {
        id: 'old-1',
        tab_id: 't-old-1',
        amount: 3630,
        service_charge: 330,
        discount_amount: 0,
        discount_type: 'NONE',
        vatable_sales: 2946.43,
        vat_amount: 353.57,
        vat_exempt_sales: 0,
        payment_method: 'CASH',
        operating_mode: 'EVENT',
        tabs: { order_channel: 'BAR_AREA', operating_mode: 'EVENT' },
      },
      // Non-SC pre-BIR row
      {
        id: 'new-no-sc',
        tab_id: 't-no-sc',
        amount: 120,
        service_charge: 0,
        discount_amount: 0,
        discount_type: 'NONE',
        vatable_sales: 0,
        vat_amount: 0,
        vat_exempt_sales: 0,
        payment_method: 'DIGITAL_WALLET',
        operating_mode: 'CAFE',
        tabs: { order_channel: 'CAFE_AREA', operating_mode: 'CAFE' },
      },
      // 100% House Comp row
      {
        id: 'comp-1',
        tab_id: 't-comp',
        amount: 0,
        service_charge: 0,
        discount_amount: 990,
        discount_type: 'COMP',
        vatable_sales: 0,
        vat_amount: 0,
        vat_exempt_sales: 0,
        payment_method: 'COMP',
        operating_mode: 'EVENT',
        tabs: { order_channel: 'BAR_AREA', operating_mode: 'EVENT' },
      },
    ];

    const summary = aggregatePaymentsIntoSummary(rows, 'ALL', 'ALL');
    const breakdown = buildSalesTaxAndScBreakdown(summary);

    expect(breakdown.isVatEstimated).toBe(true);
    expect(breakdown.grossSales).toBe(4410);
    expect(breakdown.discountComp).toBe(990);
    expect(breakdown.netSalesVatInc).toBe(3420);
    expect(breakdown.scAppliedOrderCount).toBe(1);
    expect(breakdown.scWaivedOrderCount).toBe(1);
    expect(breakdown.netSalesExVat + breakdown.vatAmount + breakdown.serviceChargeTotal).toBe(
      breakdown.totalCollected
    );
    expect(breakdown.totalCollected).toBe(3750);
  });

  it('prevents CAFE_AREA station filter from matching TAKEOUT_COUNTER orders', () => {
    expect(stationMatches('CAFE_AREA', 'TAKEOUT_COUNTER', 'MAIN')).toBe(false);
    expect(stationMatches('CAFE_AREA', 'CAFE_AREA', 'MAIN')).toBe(true);
    expect(stationMatches('TAKEOUT_COUNTER', 'TAKEOUT_COUNTER', 'MAIN')).toBe(true);
  });

  it('grants Accountant read-only access to dashboard, sales, and attendance only', () => {
    expect(isRouteAllowedForRole('dashboard', 'accountant')).toBe(true);
    expect(isRouteAllowedForRole('sales', 'accountant')).toBe(true);
    expect(isRouteAllowedForRole('attendance', 'accountant')).toBe(true);
    expect(isRouteAllowedForRole('staff', 'accountant')).toBe(false);
    expect(isRouteAllowedForRole('settings', 'accountant')).toBe(false);
    expect(isRouteAllowedForRole('inventory', 'accountant')).toBe(false);
    expect(isRouteAllowedForRole('settings', 'admin')).toBe(true);
  });

  it('separates itemized corkage (already VAT-inclusive) from legacy corkage so waterfall never double-counts', () => {
    const breakdown = buildSalesTaxAndScBreakdown({
      ...EMPTY_FINANCIAL_SUMMARY,
      grossSales: 1680,
      netSales: 1680,
      fnbNetSales: 1120,
      corkageTotal: 560,
      legacyCorkageTotal: 0,
      itemizedCorkageTotal: 560,
      estimatedVatableSales: 1500,
      estimatedVatAmount: 180,
      estimatedVatExemptSales: 0,
      netSalesExVat: 1500,
      serviceCharge: 0,
      totalTender: 1680,
    });

    expect(breakdown.legacyCorkageTotal).toBe(0);
    expect(breakdown.itemizedCorkageTotal).toBe(560);
    expect(
      breakdown.netSalesExVat +
        breakdown.vatAmount +
        (breakdown.legacyCorkageTotal ?? 0) +
        breakdown.serviceChargeTotal
    ).toBe(breakdown.totalCollected);
  });

  it('appends post-midnight jazz hours (00:00–05:00) dynamically when after-midnight sales exist', () => {
    const daytimeOnly = new Map<number, number>([[14, 500]]);
    expect(getActiveOperationalHours(daytimeOnly)).toEqual([
      8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
    ]);

    const lateNightJazz = new Map<number, number>([
      [22, 4200],
      [1, 1850],
    ]);
    expect(getActiveOperationalHours(lateNightJazz)).toEqual([
      8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 0, 1,
    ]);
  });

  it('keeps Select Week (Mon–Sun) strictly at 7 Manila business days without shifting Monday into Sunday', () => {
    const bounds = getReportBounds(
      'select_week',
      '2026-12-07',
      { startStr: '2026-12-07', endStr: '2026-12-13' },
      '2026-12'
    );

    // 2026-12-07 06:00 Manila = 2026-12-06T22:00:00.000Z
    // 2026-12-14 06:00 Manila = 2026-12-13T22:00:00.000Z (exact 7-day span)
    expect(bounds.startDate).toBe('2026-12-06T22:00:00.000Z');
    expect(bounds.endDate).toBe('2026-12-13T22:00:00.000Z');
    const spanDays =
      (new Date(bounds.endDate!).getTime() - new Date(bounds.startDate!).getTime()) / 86_400_000;
    expect(spanDays).toBe(7);
  });

  it('filters split-tender cashless transactions by tender leg channel and 4-digit reference number', () => {
    const splitGcash: SettledCheckItem = {
      id: 'chk-split-1',
      paymentId: 'pay-split-1',
      tabId: 'tab-split-1',
      checkNumber: 'MD-000201',
      orderType: 'dine_in',
      tableOrRef: 'Table 4',
      guestName: 'Nina Simone',
      orderChannel: 'BAR_AREA',
      operatingMode: 'EVENT',
      drawerTarget: 'main',
      cashierName: 'Cashier 1',
      settledAt: '2026-12-12T15:00:00.000Z',
      timestamp: '11:00 PM',
      subtotal: 1000,
      discountAmount: 0,
      corkageFee: 0,
      serviceCharge: 0,
      vatableSales: 892.86,
      vatAmount: 107.14,
      total: 1000,
      paymentMethod: 'SPLIT',
      itemsCount: 2,
      items: [],
      tenders: [
        { method: 'CASH', amount: 400 },
        { method: 'DIGITAL', channel: 'GCash', referenceNumber: '8921', amount: 600 },
      ],
    };

    const splitBank: SettledCheckItem = {
      ...splitGcash,
      id: 'chk-split-2',
      paymentId: 'pay-split-2',
      tabId: 'tab-split-2',
      checkNumber: 'MD-000202',
      tenders: [
        { method: 'CASH', amount: 200 },
        {
          method: 'DIGITAL',
          channel: 'Bank Transfer (QR)',
          referenceNumber: '4421',
          amount: 800,
        },
      ],
    };

    const list = [splitGcash, splitBank];

    expect(filterCashlessTransactions(list, 'GCash', '').map((x) => x.id)).toEqual(['chk-split-1']);
    expect(filterCashlessTransactions(list, 'Bank Transfer', '').map((x) => x.id)).toEqual([
      'chk-split-2',
    ]);
    expect(filterCashlessTransactions(list, 'ALL', '8921').map((x) => x.id)).toEqual([
      'chk-split-1',
    ]);
    expect(filterCashlessTransactions(list, 'ALL', '4421').map((x) => x.id)).toEqual([
      'chk-split-2',
    ]);
  });
});
