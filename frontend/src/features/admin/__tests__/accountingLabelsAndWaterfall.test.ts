import { describe, it, expect } from 'vitest';
import { ACCOUNTING_LABELS } from '@monks/shared';
import {
  buildSalesTaxAndScBreakdown,
  EMPTY_FINANCIAL_SUMMARY,
} from '../data/api/financialSummary.api';

describe('BIR Accounting Labels & Waterfall Reconciliation', () => {
  it('centralizes BIR-aligned labels without Est. VAT or ambiguous Door wording', () => {
    const allStrings = [
      ...Object.values(ACCOUNTING_LABELS).filter((v): v is string => typeof v === 'string'),
      ...Object.values(ACCOUNTING_LABELS.thermal),
    ];

    for (const label of allStrings) {
      expect(label).not.toMatch(/Est\.\s*VAT/i);
      expect(label).not.toMatch(/Pre-BIR/i);
      expect(label).not.toMatch(/VATable\s*\+\s*Door/i);
    }

    expect(ACCOUNTING_LABELS.grossSalesVatInc).toBe('Gross Sales (VAT-Inclusive)');
    expect(ACCOUNTING_LABELS.lessDiscounts).toBe('Less: Senior/PWD/Promo Discounts');
    expect(ACCOUNTING_LABELS.lessHouseComps).toBe('Less: Complimentary (House Comps)');
    expect(ACCOUNTING_LABELS.totalSalesVatInc).toBe('Total Sales (VAT-Inclusive)');
    expect(ACCOUNTING_LABELS.lessVat).toBe('Less: VAT');
    expect(ACCOUNTING_LABELS.netSalesVatableNetOfVat).toBe(
      'Net Sales / VATable Sales (Net of VAT)'
    );
    expect(ACCOUNTING_LABELS.addVat12).toBe('Add: VAT (12%)');
    expect(ACCOUNTING_LABELS.addServiceCharge10).toBe('Add: Service Charge (10%)');
    expect(ACCOUNTING_LABELS.serviceChargeSubtitle).toBe('100% to staff pool (RA 11360)');
    expect(ACCOUNTING_LABELS.totalAmountDue).toBe('Total Amount Due');
  });

  it('reconciles the reference sample dataset (gross 2,640 -> comps 1,050 -> total 1,590 -> net 1,419.65 -> VAT 170.35 -> SC 141.96 -> due 1,731.96)', () => {
    const breakdown = buildSalesTaxAndScBreakdown({
      ...EMPTY_FINANCIAL_SUMMARY,
      grossSales: 2640.0,
      discountTotal: 1050.0,
      discountSeniorPwd: 0,
      discountPromoCustom: 0,
      discountComp: 1050.0,
      netSales: 1590.0,
      fnbNetSales: 1590.0,
      estimatedVatableSales: 1419.65,
      estimatedVatAmount: 170.35,
      estimatedVatExemptSales: 0,
      netSalesExVat: 1419.65,
      serviceCharge: 141.96,
      totalTender: 1731.96,
    });

    expect(breakdown.grossSales - breakdown.discountTotal).toBe(breakdown.netSalesVatInc);
    expect(breakdown.netSalesVatInc).toBe(1590.0);
    expect(Number((breakdown.netSalesVatInc - breakdown.vatAmount).toFixed(2))).toBe(
      breakdown.netSalesExVat
    );
    expect(breakdown.netSalesExVat).toBe(1419.65);
    expect(
      Number(
        (breakdown.netSalesExVat + breakdown.vatAmount + breakdown.serviceChargeTotal).toFixed(2)
      )
    ).toBe(breakdown.totalCollected);
    expect(breakdown.totalCollected).toBe(1731.96);
  });

  it('reconciles Senior/PWD VAT-exempt sales alongside VATable sales', () => {
    const breakdown = buildSalesTaxAndScBreakdown({
      ...EMPTY_FINANCIAL_SUMMARY,
      grossSales: 2240.0,
      discountTotal: 320.0,
      discountSeniorPwd: 320.0,
      netSales: 1920.0,
      fnbNetSales: 1920.0,
      estimatedVatableSales: 1000.0,
      estimatedVatAmount: 120.0,
      estimatedVatExemptSales: 800.0,
      netSalesExVat: 1800.0,
      serviceCharge: 224.0,
      totalTender: 2144.0,
    });

    expect(breakdown.vatableSales).toBe(1000.0);
    expect(breakdown.vatAmount).toBe(120.0);
    expect(breakdown.vatExemptSales).toBe(800.0);
    expect(breakdown.netSalesExVat).toBe(1800.0);
    expect(breakdown.netSalesExVat + breakdown.vatAmount + breakdown.serviceChargeTotal).toBe(
      breakdown.totalCollected
    );
  });

  it('reconciles zero-discount and zero-comp sales cleanly', () => {
    const breakdown = buildSalesTaxAndScBreakdown({
      ...EMPTY_FINANCIAL_SUMMARY,
      grossSales: 1120.0,
      discountTotal: 0,
      netSales: 1120.0,
      fnbNetSales: 1120.0,
      estimatedVatableSales: 1000.0,
      estimatedVatAmount: 120.0,
      estimatedVatExemptSales: 0,
      netSalesExVat: 1000.0,
      serviceCharge: 100.0,
      totalTender: 1220.0,
    });

    expect(breakdown.discountTotal).toBe(0);
    expect(breakdown.discountComp).toBe(0);
    expect(breakdown.netSalesVatInc).toBe(1120.0);
    expect(breakdown.netSalesExVat + breakdown.vatAmount + breakdown.serviceChargeTotal).toBe(
      breakdown.totalCollected
    );
  });

  it('reconciles Door Charge with 70/30 Band/Venue split excluding Band Share from Venue Sales', () => {
    const breakdown = buildSalesTaxAndScBreakdown({
      ...EMPTY_FINANCIAL_SUMMARY,
      grossSales: 1270.0, // 1120 F&B + 150 Venue DC Share
      discountTotal: 0,
      netSales: 1270.0,
      fnbNetSales: 1120.0,
      estimatedVatableSales: 1000.0,
      estimatedVatAmount: 120.0,
      estimatedVatExemptSales: 500.0, // Full receipt Non-VAT DC
      netSalesExVat: 1150.0, // 1000 VATable + 150 Venue DC Share
      serviceCharge: 150.0,
      doorChargeGross: 500.0,
      doorChargeBandShare: 350.0,
      doorChargeVenueShare: 150.0,
      doorChargeTickets: 1,
      totalTender: 1770.0,
    });

    expect(breakdown.doorChargeBandShare).toBe(350.0);
    expect(breakdown.doorChargeVenueShare).toBe(150.0);
    expect(
      breakdown.netSalesExVat +
        breakdown.vatAmount +
        breakdown.serviceChargeTotal +
        (breakdown.doorChargeBandShare ?? 0)
    ).toBe(breakdown.totalCollected);
  });
});
