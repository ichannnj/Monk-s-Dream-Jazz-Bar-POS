import { describe, expect, it } from 'vitest';
import {
  mapReadingData,
  mapYReadingRecord,
  mapZReadingRecord,
  yRecordToReadingData,
  zRecordToReadingData,
} from '../data/readingMappers';

describe('readingMappers enriched telemetry & metadata hydration', () => {
  const sampleMetadata = {
    discount_senior_pwd: 120.5,
    discount_promo_custom: 50,
    discount_comp: 200,
    discount_other: 15,
    corkage_total: 300,
    tip_total: 150,
    void_count: 2,
    void_amount: 450,
    door_charge_gross: 2500,
    door_charge_band_share: 1500,
    door_charge_venue_share: 1000,
    door_charge_tickets: 5,
    department_breakdown: [
      { category: 'Cocktails', station: 'bar', item_count: 10, gross_sales: 3500 },
      { category: 'Mains', station: 'kitchen', item_count: 4, gross_sales: 2200 },
    ],
    cash_movements: [
      {
        id: 'cm-1',
        action_type: 'FLOAT',
        amount: 200,
        reason: 'Opening Float',
        drawer_target: 'main',
        performed_by_name: 'Cashier',
        created_at: '2026-12-09T06:00:00Z',
      },
    ],
  };

  it('hydrates enriched fields in mapReadingData', () => {
    const mapped = mapReadingData({
      reading_type: 'X_READING',
      drawer_target: 'consolidated',
      opened_at: '2026-12-09T06:00:00Z',
      gross_sales: '5000.00',
      discount_total: '385.50',
      net_sales: '4614.50',
      ...sampleMetadata,
    });

    expect(mapped.discount_senior_pwd).toBe(120.5);
    expect(mapped.discount_promo_custom).toBe(50);
    expect(mapped.discount_comp).toBe(200);
    expect(mapped.discount_other).toBe(15);
    expect(mapped.corkage_total).toBe(300);
    expect(mapped.tip_total).toBe(150);
    expect(mapped.void_count).toBe(2);
    expect(mapped.void_amount).toBe(450);
    expect(mapped.door_charge_gross).toBe(2500);
    expect(mapped.door_charge_band_share).toBe(1500);
    expect(mapped.door_charge_venue_share).toBe(1000);
    expect(mapped.door_charge_tickets).toBe(5);
    expect(mapped.department_breakdown).toHaveLength(2);
    expect(mapped.cash_movements).toHaveLength(1);
  });

  it('hydrates historical Z-reading metadata via mapZReadingRecord & zRecordToReadingData', () => {
    const zRecord = mapZReadingRecord({
      id: 'z-1',
      z_number: 42,
      drawer_target: 'consolidated',
      opened_at: '2026-12-09T06:00:00Z',
      closed_at: '2026-12-09T23:59:00Z',
      performed_by: 'user-1',
      performed_by_name: 'Admin',
      gross_sales: 5000,
      net_sales: 4614.5,
      cafe_net_sales: 2614.5,
      event_net_sales: 2000,
      cafe_tx_count: 5,
      event_tx_count: 3,
      discount_total: 385.5,
      vatable_sales: 4120.09,
      vat_amount: 494.41,
      vat_exempt_sales: 0,
      service_charge: 412.01,
      tender_cash: 3000,
      tender_card: 2026.51,
      tender_digital: 0,
      tender_delivery: 0,
      total_tender: 5026.51,
      opening_float: 350,
      cash_in: 0,
      cash_out: 0,
      safe_drops: 0,
      expected_cash: 3350,
      counted_cash: 3350,
      variance: 0,
      transaction_count: 8,
      first_receipt_no: 'MD-000100',
      last_receipt_no: 'MD-000107',
      notes: 'Clean close',
      metadata: sampleMetadata,
      created_at: '2026-12-09T23:59:00Z',
    });

    const readingData = zRecordToReadingData(zRecord);

    expect(readingData.reading_type).toBe('Z_READING');
    expect(readingData.z_number).toBe(42);
    expect(readingData.performed_by_name).toBe('Admin');
    expect(readingData.door_charge_gross).toBe(2500);
    expect(readingData.discount_senior_pwd).toBe(120.5);
    expect(readingData.corkage_total).toBe(300);
    expect(readingData.void_count).toBe(2);
    expect(readingData.void_amount).toBe(450);
    expect(readingData.department_breakdown).toEqual(sampleMetadata.department_breakdown);
    expect(readingData.cash_movements).toEqual(sampleMetadata.cash_movements);
  });

  it('hydrates historical Y-reading metadata via mapYReadingRecord & yRecordToReadingData', () => {
    const yRecord = mapYReadingRecord({
      id: 'y-1',
      y_number: 17,
      drawer_target: 'main',
      opened_at: '2026-12-09T06:00:00Z',
      closed_at: '2026-12-09T15:00:00Z',
      outgoing_staff_id: 'staff-1',
      outgoing_staff_name: 'Alice',
      incoming_staff_name: 'Bob',
      gross_sales: 2000,
      net_sales: 1800,
      discount_total: 200,
      vatable_sales: 1607.14,
      vat_amount: 192.86,
      vat_exempt_sales: 0,
      service_charge: 160.71,
      tender_cash: 1960.71,
      tender_card: 0,
      tender_digital: 0,
      tender_delivery: 0,
      total_tender: 1960.71,
      opening_float: 200,
      cash_in: 0,
      cash_out: 0,
      safe_drops: 0,
      expected_cash: 2160.71,
      counted_cash: 2160.71,
      variance: 0,
      transaction_count: 4,
      first_receipt_no: null,
      last_receipt_no: null,
      notes: null,
      metadata: sampleMetadata,
      created_at: '2026-12-09T15:00:00Z',
    });

    const readingData = yRecordToReadingData(yRecord);

    expect(readingData.reading_type).toBe('Y_READING');
    expect(readingData.y_number).toBe(17);
    expect(readingData.outgoing_staff_name).toBe('Alice');
    expect(readingData.incoming_staff_name).toBe('Bob');
    expect(readingData.first_receipt_no).toBe('N/A');
    expect(readingData.last_receipt_no).toBe('N/A');
    expect(readingData.door_charge_tickets).toBe(5);
    expect(readingData.tip_total).toBe(150);
    expect(readingData.department_breakdown).toHaveLength(2);
  });
});
