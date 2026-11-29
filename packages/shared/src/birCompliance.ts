import { z } from 'zod';

export const SUPPLEMENTARY_INPUT_TAX_DISCLAIMER =
  'THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX.';

export const TaxRegimeEnum = z.enum(['VAT', 'NON_VAT']);
export type TaxRegime = z.infer<typeof TaxRegimeEnum>;

export const PrincipalDocTypeEnum = z.enum(['SI', 'OR']);
export type PrincipalDocType = z.infer<typeof PrincipalDocTypeEnum>;

export const FiscalDocumentTypeEnum = z.enum(['SI', 'OR', 'COMP', 'RECEIPT']);
export type FiscalDocumentType = z.infer<typeof FiscalDocumentTypeEnum>;

export const InvoiceAdjustmentTypeEnum = z.enum(['VOID', 'REFUND', 'MANUAL_ATP_REPLACEMENT']);
export type InvoiceAdjustmentType = z.infer<typeof InvoiceAdjustmentTypeEnum>;

export const EJournalEntryTypeEnum = z.enum([
  'SALES_INVOICE',
  'BILL_STATEMENT',
  'ORDER_SLIP',
  'COMP_SLIP',
  'VOID_REFUND',
  'MANUAL_ATP',
  'REPRINT',
  'X_READING',
  'Y_READING',
  'Z_READING',
]);
export type EJournalEntryType = z.infer<typeof EJournalEntryTypeEnum>;

export const ActivityLogCategoryEnum = z.enum([
  'AUTH',
  'VOID',
  'DISCOUNT',
  'MENU_PRICE',
  'SETTINGS',
  'CASH_DRAWER',
  'READING',
  'REPRINT',
  'TRANSMISSION',
  'SECURITY',
]);
export type ActivityLogCategory = z.infer<typeof ActivityLogCategoryEnum>;

export const BirComplianceSettingsSchema = z.object({
  id: z.string(),
  bir_accreditation_mode: z.boolean(),
  bir_activated_at: z.string().nullable(),
  bir_counter_locked: z.boolean(),
  tax_regime: TaxRegimeEnum,
  principal_doc_type: PrincipalDocTypeEnum,
  service_charge_vat_inclusive: z.boolean(),
  registered_name: z.string(),
  business_style: z.string(),
  business_address: z.string(),
  tin: z.string(),
  branch_code: z.string(),
  min_number: z.string(),
  machine_serial_no: z.string(),
  hdd_serial_no: z.string(),
  software_license_no: z.string(),
  terminal_id: z.string(),
  software_version: z.string(),
  supplier_name: z.string(),
  supplier_address: z.string(),
  supplier_tin: z.string(),
  supplier_branch_code: z.string(),
  accreditation_no: z.string(),
  accreditation_date_issued: z.string().nullable(),
  accreditation_valid_until: z.string().nullable(),
  ptu_no: z.string(),
  ptu_date_issued: z.string().nullable(),
  retention_years: z.number().int().min(5).max(10),
  eis_endpoint_url: z.string().nullable(),
  eis_api_key: z.string().nullable(),
  eis_auto_push: z.boolean(),
  eis_demo_mode: z.boolean(),
  updated_at: z.string(),
});
export type BirComplianceSettings = z.infer<typeof BirComplianceSettingsSchema>;

export interface BirTerminalCounters {
  terminal_id: string;
  si_seq: number;
  reset_counter: number;
  adj_seq: number;
  comp_seq: number;
  accumulated_grand_total: number;
  accumulated_gross_sales: number;
  accumulated_discounts: number;
  accumulated_voids_refunds: number;
  accumulated_vatable_sales: number;
  accumulated_vat_amount: number;
  accumulated_vat_exempt_sales: number;
  accumulated_service_charge: number;
  last_z_number: number;
  updated_at: string;
}

export interface BuyerVatDetails {
  buyerName?: string | null;
  buyerAddress?: string | null;
  buyerTin?: string | null;
  buyerBusinessStyle?: string | null;
  beneficiaryTin?: string | null;
}

export interface HashChainVerificationResult {
  valid: boolean;
  checked_count: number;
  broken_tables: string[];
  details: Array<{ table: string; id: string }>;
  verified_at: string;
}

export const SI_MAX_SEQUENCE = 999_999;

/** Formats the 2-digit Reset Counter (e.g. 0 -> "00", 1 -> "01"). */
export function formatResetCounter(resetCounter: number): string {
  const safe = Math.max(0, Math.floor(resetCounter || 0));
  return String(safe).padStart(2, '0');
}

/** Computes the next Sales Invoice sequence number and reset counter with 6-digit rollover. */
export function computeNextSalesInvoiceCounter(
  currentSeq: number,
  currentResetCounter: number
): { siSeq: number; resetCounter: number } {
  const safeSeq = Math.max(0, Math.floor(currentSeq || 0));
  const safeReset = Math.max(0, Math.floor(currentResetCounter || 0));
  if (safeSeq >= SI_MAX_SEQUENCE) {
    return { siSeq: 1, resetCounter: safeReset + 1 };
  }
  return { siSeq: safeSeq + 1, resetCounter: safeReset };
}

/** Formats a BIR Sales Invoice / Official Receipt serial (e.g. "SI-000001-00"). */
export function formatSalesInvoiceNumber(
  siSeq: number,
  resetCounter: number = 0,
  docPrefix: PrincipalDocType = 'SI'
): string {
  const safeSeq = Math.max(1, Math.floor(siSeq || 1));
  return `${docPrefix}-${String(safeSeq).padStart(6, '0')}-${formatResetCounter(resetCounter)}`;
}

/** Formats a post-settlement Adjustment slip serial ("ADJ-000001"). */
export function formatAdjustmentNumber(adjSeq: number): string {
  const safeSeq = Math.max(1, Math.floor(adjSeq || 1));
  return `ADJ-${String(safeSeq).padStart(6, '0')}`;
}

/** Formats a 100% House Comp supplementary slip serial ("COMP-000001"). */
export function formatCompNumber(compSeq: number): string {
  const safeSeq = Math.max(1, Math.floor(compSeq || 1));
  return `COMP-${String(safeSeq).padStart(6, '0')}`;
}

/** Formats a 64-char SHA-256 hex digest into the 16-char Validation Seal ("XXXX-XXXX-XXXX-XXXX"). */
export function formatValidationSeal(recordHash: string): string {
  const clean = (recordHash || '').replace(/[^a-fA-F0-9]/g, '').toUpperCase();
  if (clean.length < 16) return '0000-0000-0000-0000';
  return `${clean.slice(0, 4)}-${clean.slice(4, 8)}-${clean.slice(8, 12)}-${clean.slice(12, 16)}`;
}

/** Checks whether a record created at `createdAtIso` is still locked under the BIR retention window. */
export function isWithinRetentionPeriod(
  createdAtIso: string,
  retentionYears: number = 10,
  now: Date = new Date()
): boolean {
  const created = new Date(createdAtIso);
  if (Number.isNaN(created.getTime())) return true;
  const clampedYears = Math.min(10, Math.max(5, Math.floor(retentionYears || 10)));
  const unlockDate = new Date(created);
  unlockDate.setUTCFullYear(unlockDate.getUTCFullYear() + clampedYears);
  return now.getTime() < unlockDate.getTime();
}
