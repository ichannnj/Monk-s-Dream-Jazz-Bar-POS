import { describe, it, expect } from 'vitest';
import { calculateTabBilling, type PricingLineItem } from '../utils/taxAndDiscountCalculator';

describe('User-Centered Billing, Service Charge & Discount Engine (Non-BIR VAT Mode)', () => {
  it('defaults service charge to 0 when not explicitly enabled and keeps VAT outputs at 0', () => {
    const items: PricingLineItem[] = [
      {
        id: 'item-1',
        productName: 'Americano',
        unitPrice: 150,
        quantity: 1,
        stationTarget: 'bar',
      },
    ];

    const result = calculateTabBilling(items, {
      operatingMode: 'CAFE',
      orderType: 'DINE_IN',
    });

    expect(result.grossSubtotal).toBe(150.0);
    expect(result.vatableSales).toBe(133.93);
    expect(result.vatAmount).toBe(16.07);
    expect(result.vatExemptSales).toBe(0.0);
    expect(result.serviceCharge).toBe(0.0);
    expect(result.serviceChargeRate).toBe(0);
    expect(result.totalAmountDue).toBe(150.0);
    expect(result.totalItemCount).toBe(1);
  });

  it('applies Service Charge uniformly to ALL F&B items (Bar + Kitchen) regardless of Cafe vs Event Mode', () => {
    const items: PricingLineItem[] = [
      {
        id: 'item-4a',
        productName: 'Cold Brew',
        unitPrice: 200,
        quantity: 1,
        stationTarget: 'bar',
      },
      {
        id: 'item-4b',
        productName: 'Burger',
        unitPrice: 400,
        quantity: 1,
        stationTarget: 'kitchen',
      },
    ];

    const cafeResult = calculateTabBilling(items, {
      operatingMode: 'CAFE',
      orderType: 'DINE_IN',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    const eventResult = calculateTabBilling(items, {
      operatingMode: 'EVENT',
      orderType: 'DINE_IN',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    expect(cafeResult.grossSubtotal).toBe(600.0);
    // 600 / 1.12 = 535.71; 10% = 53.57
    expect(cafeResult.serviceCharge).toBe(53.57);
    expect(cafeResult.totalAmountDue).toBe(653.57);
    expect(eventResult.serviceCharge).toBe(cafeResult.serviceCharge);
    expect(eventResult.totalAmountDue).toBe(cafeResult.totalAmountDue);
  });

  it('allows Service Charge on Takeout orders when explicitly enabled at settlement', () => {
    const items: PricingLineItem[] = [
      {
        id: 'item-5',
        productName: 'Burger',
        unitPrice: 400,
        quantity: 1,
        stationTarget: 'kitchen',
      },
    ];

    const withoutSc = calculateTabBilling(items, {
      operatingMode: 'CAFE',
      orderType: 'TAKEOUT',
      serviceChargeEnabled: false,
      serviceChargeRate: 10,
    });
    expect(withoutSc.serviceCharge).toBe(0.0);
    expect(withoutSc.totalAmountDue).toBe(400.0);

    const withSc = calculateTabBilling(items, {
      operatingMode: 'CAFE',
      orderType: 'TAKEOUT',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });
    // 400 / 1.12 = 357.14; 10% = 35.71
    expect(withSc.serviceCharge).toBe(35.71);
    expect(withSc.totalAmountDue).toBe(435.71);
  });

  it('retains internal Senior/PWD 2-step (/1.12 + 20%) math and computes SC on original gross before discount', () => {
    const items: PricingLineItem[] = [
      {
        id: 'item-3',
        productName: 'Club Sandwich',
        unitPrice: 150,
        quantity: 1,
        stationTarget: 'kitchen',
        isSeniorDiscounted: true,
      },
    ];

    const result = calculateTabBilling(items, {
      operatingMode: 'CAFE',
      orderType: 'DINE_IN',
      discountType: 'SENIOR_CITIZEN',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    // 150 / 1.12 = 133.93; 20% = 26.79; payable = 107.14; full deduction = 42.86
    expect(result.grossSubtotal).toBe(150.0);
    expect(result.seniorTwentyPercentDiscount).toBe(26.79);
    expect(result.seniorVatReliefAmount).toBe(16.07);
    expect(result.seniorDiscountAmount).toBe(42.86);
    expect(result.totalDiscountAmount).toBe(42.86);
    expect(result.netAfterDiscount).toBe(107.14);
    expect(result.serviceCharge).toBe(13.39); // 10% of 133.93 Net-of-VAT
    expect(result.totalAmountDue).toBe(120.53);
    expect(result.vatableSales).toBe(0);
    expect(result.vatAmount).toBe(0);
    expect(result.vatExemptSales).toBe(107.14);
  });

  it('handles partial table discount with mixed Senior and Regular items cleanly', () => {
    const items: PricingLineItem[] = [
      {
        id: 'item-6a',
        productName: 'Senior Pasta',
        unitPrice: 300,
        quantity: 1,
        stationTarget: 'kitchen',
        isSeniorDiscounted: true,
      },
      {
        id: 'item-6b',
        productName: 'Regular Pasta',
        unitPrice: 300,
        quantity: 1,
        stationTarget: 'kitchen',
        isSeniorDiscounted: false,
      },
    ];

    const result = calculateTabBilling(items, {
      operatingMode: 'CAFE',
      orderType: 'DINE_IN',
      discountType: 'SENIOR_CITIZEN',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    expect(result.grossSubtotal).toBe(600.0);
    expect(result.seniorItemsGross).toBe(300.0);
    expect(result.regularItemsGross).toBe(300.0);
    // 300 / 1.12 = 267.86; 20% = 53.57; payable = 214.29; deduction = 85.71
    // SC = 10% of (600 / 1.12 = 535.71) = 53.57
    expect(result.seniorDiscountAmount).toBe(85.71);
    expect(result.netAfterDiscount).toBe(514.29);
    expect(result.serviceCharge).toBe(53.57);
    expect(result.totalAmountDue).toBe(567.86);
  });

  it('excludes Door Charge from Service Charge, Senior/PWD discount, AND Custom/Promo discounts', () => {
    const items: PricingLineItem[] = [
      {
        id: 'dc-1',
        productName: 'Event Door Charge',
        unitPrice: 300,
        quantity: 2,
        stationTarget: 'bar',
        categorySlug: 'door_charge',
        isSeniorDiscounted: true,
      },
      {
        id: 'bev-1',
        productName: 'Beer Bucket',
        unitPrice: 500,
        quantity: 1,
        stationTarget: 'bar',
        isSeniorDiscounted: false,
      },
    ];

    const seniorResult = calculateTabBilling(items, {
      operatingMode: 'EVENT',
      orderType: 'DINE_IN',
      discountType: 'SENIOR_CITIZEN',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    expect(seniorResult.grossSubtotal).toBe(1100.0);
    expect(seniorResult.fnbItemsGross).toBe(500.0);
    expect(seniorResult.doorChargeGross).toBe(600.0);
    expect(seniorResult.vatableSales).toBe(446.43); // 500 / 1.12
    expect(seniorResult.vatAmount).toBe(53.57);
    expect(seniorResult.vatExemptSales).toBe(600.0); // Door Charge is Non-VAT
    expect(seniorResult.serviceChargeBase).toBe(1046.43); // (500 / 1.12) + 600
    expect(seniorResult.serviceCharge).toBe(104.64);
    expect(seniorResult.seniorDiscountAmount).toBe(0.0);
    expect(seniorResult.totalAmountDue).toBe(1204.64);

    const promoResult = calculateTabBilling(items, {
      operatingMode: 'EVENT',
      orderType: 'DINE_IN',
      discountType: 'PROMO',
      customDiscountPercent: 20,
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    // 20% promo applies ONLY to 500 Beer Bucket (-100), SC = 10% of ((500 / 1.12) + 600) (+104.64)
    expect(promoResult.customDiscountAmount).toBe(100.0);
    expect(promoResult.netAfterDiscount).toBe(1000.0);
    expect(promoResult.vatableSales).toBe(357.14); // 400 / 1.12
    expect(promoResult.vatAmount).toBe(42.86);
    expect(promoResult.vatExemptSales).toBe(600.0);
    expect(promoResult.serviceCharge).toBe(104.64);
    expect(promoResult.totalAmountDue).toBe(1104.64);
  });

  it('treats standalone Door Charge as Non-VAT (500 + 50 (10%) = 550)', () => {
    const items: PricingLineItem[] = [
      {
        id: 'dc-only',
        productName: 'Door Charge',
        unitPrice: 500,
        quantity: 1,
        stationTarget: 'bar',
        categorySlug: 'door_charge',
      },
    ];

    const result = calculateTabBilling(items, {
      operatingMode: 'EVENT',
      orderType: 'DINE_IN',
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    expect(result.grossSubtotal).toBe(500.0);
    expect(result.doorChargeGross).toBe(500.0);
    expect(result.vatableSales).toBe(0);
    expect(result.vatAmount).toBe(0);
    expect(result.vatExemptSales).toBe(500.0);
    expect(result.serviceChargeBase).toBe(500.0);
    expect(result.serviceCharge).toBe(50.0);
    expect(result.totalAmountDue).toBe(550.0);
  });

  it('matches the reference PH hospitality receipt (Subtotal 13,882.50 -> VATable 12,395.09, VAT 1,487.41, SC 1,239.51, Total 15,122.01)', () => {
    const items: PricingLineItem[] = [
      { id: '1', productName: 'Cod Fish', unitPrice: 350, quantity: 1, stationTarget: 'kitchen' },
      { id: '2', productName: 'Pino Noir Tast', unitPrice: 0, quantity: 1, stationTarget: 'bar' },
      {
        id: '3',
        productName: 'Group Banquet Items',
        unitPrice: 13532.5,
        quantity: 21,
        stationTarget: 'kitchen',
      },
    ];
    // Adjust unitPrice so sum = 13882.50 (13532.50 * 1 + 350 = 13882.50)
    items[2].quantity = 1;

    const result = calculateTabBilling(items, {
      serviceChargeEnabled: true,
      serviceChargeRate: 10,
    });

    expect(result.grossSubtotal).toBe(13882.5);
    expect(result.vatableSales).toBe(12395.09);
    expect(result.vatAmount).toBe(1487.41);
    expect(result.vatExemptSales).toBe(0);
    expect(result.serviceChargeBase).toBe(12395.09);
    expect(result.serviceCharge).toBe(1239.51);
    expect(result.totalAmountDue).toBe(15122.01);
  });
});
