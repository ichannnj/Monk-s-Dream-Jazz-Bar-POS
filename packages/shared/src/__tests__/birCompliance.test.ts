import { describe, expect, it } from 'vitest';
import {
  BirComplianceSettingsSchema,
  SI_MAX_SEQUENCE,
  SUPPLEMENTARY_INPUT_TAX_DISCLAIMER,
  computeNextSalesInvoiceCounter,
  formatAdjustmentNumber,
  formatCompNumber,
  formatResetCounter,
  formatSalesInvoiceNumber,
  formatValidationSeal,
  isWithinRetentionPeriod,
} from '../birCompliance.js';

describe('birCompliance domain helpers', () => {
  it('formats 6-digit Sales Invoice serials with 2-digit reset counter', () => {
    expect(formatSalesInvoiceNumber(1, 0, 'SI')).toBe('SI-000001-00');
    expect(formatSalesInvoiceNumber(42, 3, 'OR')).toBe('OR-000042-03');
    expect(formatResetCounter(0)).toBe('00');
    expect(formatResetCounter(12)).toBe('12');
  });

  it('rolls over SI sequence cleanly after 999,999 and increments reset counter', () => {
    expect(computeNextSalesInvoiceCounter(0, 0)).toEqual({ siSeq: 1, resetCounter: 0 });
    expect(computeNextSalesInvoiceCounter(SI_MAX_SEQUENCE - 1, 0)).toEqual({
      siSeq: SI_MAX_SEQUENCE,
      resetCounter: 0,
    });
    expect(computeNextSalesInvoiceCounter(SI_MAX_SEQUENCE, 0)).toEqual({
      siSeq: 1,
      resetCounter: 1,
    });
  });

  it('formats ADJ and COMP supplementary document serials and validation seals', () => {
    expect(formatAdjustmentNumber(7)).toBe('ADJ-000007');
    expect(formatCompNumber(15)).toBe('COMP-000015');
    expect(
      formatValidationSeal('a1b2c3d4e5f607189999aaaa1111222233334444555566667777888899990000')
    ).toBe('A1B2-C3D4-E5F6-0718');
    expect(SUPPLEMENTARY_INPUT_TAX_DISCLAIMER).toBe(
      'THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX.'
    );
  });

  it('enforces 10-year default BIR retention period', () => {
    const created = '2026-11-29T00:00:00.000Z';
    expect(isWithinRetentionPeriod(created, 10, new Date('2036-11-28T23:59:59.000Z'))).toBe(true);
    expect(isWithinRetentionPeriod(created, 10, new Date('2036-11-29T00:00:01.000Z'))).toBe(false);
    expect(isWithinRetentionPeriod(created, 5, new Date('2031-11-29T00:00:01.000Z'))).toBe(false);
  });

  it('validates BIR compliance settings schema', () => {
    const parsed = BirComplianceSettingsSchema.parse({
      id: '00000000-0000-0000-0000-000000000001',
      bir_accreditation_mode: true,
      bir_activated_at: null,
      bir_counter_locked: false,
      tax_regime: 'VAT',
      principal_doc_type: 'SI',
      service_charge_vat_inclusive: true,
      registered_name: "Monk's Dream Jazz Bar & Cafe Corp.",
      business_style: "Monk's Dream Jazz Bar",
      business_address: 'Metro Manila, Philippines',
      tin: '123-456-789',
      branch_code: '00000',
      min_number: 'MIN-2026-0001',
      machine_serial_no: 'SN-001',
      hdd_serial_no: 'HDD-001',
      software_license_no: 'LIC-001',
      terminal_id: 'TILL-1',
      software_version: '1.0.0',
      supplier_name: "Monk's Dream POS Systems",
      supplier_address: 'Metro Manila',
      supplier_tin: '123-456-789',
      supplier_branch_code: '00000',
      accreditation_no: 'ACC-001',
      accreditation_date_issued: null,
      accreditation_valid_until: null,
      ptu_no: 'PTU-001',
      ptu_date_issued: null,
      retention_years: 10,
      eis_endpoint_url: null,
      eis_api_key: null,
      eis_auto_push: true,
      eis_demo_mode: true,
      updated_at: '2026-11-29T00:00:00.000Z',
    });
    expect(parsed.retention_years).toBe(10);
  });
});
