import { describe, it, expect } from 'vitest';
import {
  calculateTabBilling,
  CORKAGE_PRODUCT_UUID,
  DOOR_CHARGE_PRODUCT_UUID,
  roundPhp,
} from '../utils/taxAndDiscountCalculator';
import { appendOrIncrementCartItem } from '../../orders/presentation/order-entry/orderEntryHelpers';
import type { MenuItem } from '@/types/floor';

describe('Itemized Open-Price Corkage Billing & Cart Merging', () => {
  it('computes VAT-inclusive Corkage with 10% Service Charge on Net-of-VAT', () => {
    const result = calculateTabBilling(
      [
        {
          id: 'item-1',
          productId: 'prod-latte',
          productName: 'Cafe Latte',
          unitPrice: 180,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'coffee',
        },
        {
          id: 'item-2',
          productId: CORKAGE_PRODUCT_UUID,
          productName: 'Corkage Fee',
          unitPrice: 500,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'fees_charges',
          isOpenPrice: true,
        },
      ],
      {
        serviceChargeEnabled: true,
        serviceChargeRate: 10,
      }
    );

    // 180 + 500 = 680 VAT-Inc
    // Net-of-VAT = 680 / 1.12 = 607.14
    // SC = 607.14 * 0.10 = 60.71
    expect(result.grossSubtotal).toBe(680);
    expect(result.vatableSales).toBe(607.14);
    expect(result.vatAmount).toBe(72.86);
    expect(result.serviceChargeBase).toBe(607.14);
    expect(result.serviceCharge).toBe(60.71);
    expect(result.totalAmountDue).toBe(740.71);
  });

  it('excludes Corkage and Door Charge from Senior/PWD and Promo discounts while keeping SC on Net-of-VAT Corkage', () => {
    const seniorResult = calculateTabBilling(
      [
        {
          id: 'item-1',
          productId: 'prod-latte',
          productName: 'Cafe Latte',
          unitPrice: 180,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'coffee',
          isSeniorDiscounted: true,
        },
        {
          id: 'item-2',
          productId: CORKAGE_PRODUCT_UUID,
          productName: 'Corkage Fee',
          unitPrice: 500,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'fees_charges',
          isSeniorDiscounted: true, // even if flagged, must be ignored
        },
      ],
      {
        discountType: 'SENIOR_CITIZEN',
        serviceChargeEnabled: true,
        serviceChargeRate: 10,
      }
    );

    // Senior Latte: 180 / 1.12 = 160.71 -> 20% off = 32.14 -> payable 128.57 (discount 51.43)
    // Corkage: 500 stays VAT-inclusive (446.43 + 53.57 VAT)
    // SC base = (180 + 500) / 1.12 = 607.14 -> SC = 60.71
    expect(seniorResult.seniorDiscountAmount).toBe(51.43);
    expect(seniorResult.vatableSales).toBe(446.43);
    expect(seniorResult.vatAmount).toBe(53.57);
    expect(seniorResult.vatExemptSales).toBe(128.57);
    expect(seniorResult.serviceCharge).toBe(60.71);
    expect(
      roundPhp(
        seniorResult.vatableSales +
          seniorResult.vatAmount +
          seniorResult.vatExemptSales +
          seniorResult.serviceCharge
      )
    ).toBe(seniorResult.totalAmountDue);

    const promoResult = calculateTabBilling(
      [
        {
          id: 'item-1',
          productId: 'prod-latte',
          productName: 'Cafe Latte',
          unitPrice: 200,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'coffee',
        },
        {
          id: 'item-2',
          productId: DOOR_CHARGE_PRODUCT_UUID,
          productName: 'Event Door Charge',
          unitPrice: 300,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'fees_charges',
        },
        {
          id: 'item-3',
          productId: CORKAGE_PRODUCT_UUID,
          productName: 'Corkage Fee',
          unitPrice: 500,
          quantity: 1,
          stationTarget: 'bar',
          categorySlug: 'fees_charges',
        },
      ],
      {
        discountType: 'PROMO',
        customDiscountPercent: 50,
        serviceChargeEnabled: false,
      }
    );

    // 50% promo applies only to ₱200 Latte = ₱100 discount
    expect(promoResult.totalDiscountAmount).toBe(100);
    expect(promoResult.totalAmountDue).toBe(900);
  });

  it('keeps distinct custom Corkage prices as separate cart lines and merges identical price + note', () => {
    const corkageItem: MenuItem = {
      id: CORKAGE_PRODUCT_UUID,
      name: 'Corkage Fee',
      category: 'fees_charges' as any,
      price: 500,
      stationTarget: 'bar',
      description: 'Outside bottle or food corkage',
      allergens: [],
      dietary: [],
      isAvailable: true,
      auto86: false,
      isOpenPrice: true,
    };

    let cart = appendOrIncrementCartItem([], corkageItem, undefined, [], 'Red Wine', [], 500, 1);
    cart = appendOrIncrementCartItem(cart, corkageItem, undefined, [], 'Red Wine', [], 500, 2);
    cart = appendOrIncrementCartItem(cart, corkageItem, undefined, [], 'Birthday Cake', [], 300, 1);

    expect(cart).toHaveLength(2);
    expect(cart[0].unitPrice).toBe(500);
    expect(cart[0].quantity).toBe(3);
    expect(cart[1].unitPrice).toBe(300);
    expect(cart[1].quantity).toBe(1);
  });
});
