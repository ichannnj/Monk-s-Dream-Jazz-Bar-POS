import type {
  ReadingData,
  ZReadingRecord,
  YReadingRecord,
  EnrichedReadingTelemetry,
  DepartmentBreakdownItem,
  CashMovementItem,
} from './readings.types';

const toNum = (val: unknown, fallback = 0): number => {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
};

const parseDepartmentBreakdown = (raw: unknown): DepartmentBreakdownItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: any) => ({
    category: String(item?.category ?? 'Uncategorized'),
    station: String(item?.station ?? 'floor'),
    item_count: toNum(item?.item_count),
    gross_sales: toNum(item?.gross_sales),
  }));
};

const parseCashMovements = (raw: unknown): CashMovementItem[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: any) => ({
    id: String(item?.id ?? ''),
    action_type: String(item?.action_type ?? ''),
    amount: toNum(item?.amount),
    reason: String(item?.reason ?? ''),
    drawer_target: String(item?.drawer_target ?? 'main'),
    performed_by_name: String(item?.performed_by_name ?? 'Staff'),
    created_at: String(item?.created_at ?? ''),
  }));
};

/**
 * Hydrates enriched audit telemetry from either direct record fields or
 * persisted `metadata` JSONB snapshots on `pos_z_readings` / `pos_y_readings`.
 */
export const extractEnrichedReadingTelemetry = (
  source: any,
  metadata?: Record<string, any> | null
): EnrichedReadingTelemetry => {
  const meta = metadata && typeof metadata === 'object' ? metadata : {};
  const pick = (key: string) => source?.[key] ?? meta[key];

  return {
    discount_senior_pwd: toNum(pick('discount_senior_pwd')),
    discount_promo_custom: toNum(pick('discount_promo_custom')),
    discount_comp: toNum(pick('discount_comp')),
    discount_other: toNum(pick('discount_other')),
    corkage_total: toNum(pick('corkage_total')),
    tip_total: toNum(pick('tip_total')),
    void_count: toNum(pick('void_count')),
    void_amount: toNum(pick('void_amount')),
    department_breakdown: parseDepartmentBreakdown(pick('department_breakdown')),
    cash_movements: parseCashMovements(pick('cash_movements')),
    door_charge_gross: toNum(pick('door_charge_gross')),
    door_charge_band_share: toNum(pick('door_charge_band_share')),
    door_charge_venue_share: toNum(pick('door_charge_venue_share')),
    door_charge_tickets: toNum(pick('door_charge_tickets')),
    tender_gcash: toNum(pick('tender_gcash')),
    tender_bank_transfer: toNum(pick('tender_bank_transfer')),
    tender_digital_other: toNum(pick('tender_digital_other')),
  };
};

export const mapReadingData = (data: any): ReadingData => ({
  ...data,
  gross_sales: toNum(data?.gross_sales),
  discount_total: toNum(data?.discount_total),
  net_sales: toNum(data?.net_sales),
  vatable_sales: toNum(data?.vatable_sales),
  vat_amount: toNum(data?.vat_amount),
  vat_exempt_sales: toNum(data?.vat_exempt_sales),
  service_charge: toNum(data?.service_charge),
  tender_cash: toNum(data?.tender_cash),
  tender_card: toNum(data?.tender_card),
  tender_digital: toNum(data?.tender_digital),
  tender_delivery: toNum(data?.tender_delivery),
  total_tender: toNum(data?.total_tender),
  opening_float: toNum(data?.opening_float),
  cash_in: toNum(data?.cash_in),
  cash_out: toNum(data?.cash_out),
  safe_drops: toNum(data?.safe_drops),
  expected_cash: toNum(data?.expected_cash),
  transaction_count: toNum(data?.transaction_count),
  cafe_sales: toNum(data?.cafe_net_sales ?? data?.cafe_sales),
  event_sales: toNum(data?.event_net_sales ?? data?.event_sales),
  cafe_tx_count: toNum(data?.cafe_tx_count),
  event_tx_count: toNum(data?.event_tx_count),
  ...extractEnrichedReadingTelemetry(data),
});

export const mapZReadingRecord = (row: any): ZReadingRecord => ({
  ...row,
  z_number: toNum(row?.z_number),
  gross_sales: toNum(row?.gross_sales),
  net_sales: toNum(row?.net_sales),
  discount_total: toNum(row?.discount_total),
  vatable_sales: toNum(row?.vatable_sales),
  vat_amount: toNum(row?.vat_amount),
  vat_exempt_sales: toNum(row?.vat_exempt_sales),
  service_charge: toNum(row?.service_charge),
  tender_cash: toNum(row?.tender_cash),
  tender_card: toNum(row?.tender_card),
  tender_digital: toNum(row?.tender_digital),
  tender_delivery: toNum(row?.tender_delivery),
  total_tender: toNum(row?.total_tender),
  opening_float: toNum(row?.opening_float),
  cash_in: toNum(row?.cash_in),
  cash_out: toNum(row?.cash_out),
  safe_drops: toNum(row?.safe_drops),
  expected_cash: toNum(row?.expected_cash),
  counted_cash: toNum(row?.counted_cash),
  variance: toNum(row?.variance),
  transaction_count: toNum(row?.transaction_count),
  cafe_net_sales: toNum(row?.cafe_net_sales ?? row?.cafe_sales),
  event_net_sales: toNum(row?.event_net_sales ?? row?.event_sales),
  cafe_sales: toNum(row?.cafe_net_sales ?? row?.cafe_sales),
  event_sales: toNum(row?.event_net_sales ?? row?.event_sales),
  cafe_tx_count: toNum(row?.cafe_tx_count),
  event_tx_count: toNum(row?.event_tx_count),
  ...extractEnrichedReadingTelemetry(row, row?.metadata),
});

export const mapYReadingRecord = (row: any): YReadingRecord => ({
  ...row,
  y_number: toNum(row?.y_number),
  gross_sales: toNum(row?.gross_sales),
  net_sales: toNum(row?.net_sales),
  discount_total: toNum(row?.discount_total),
  vatable_sales: toNum(row?.vatable_sales),
  vat_amount: toNum(row?.vat_amount),
  vat_exempt_sales: toNum(row?.vat_exempt_sales),
  service_charge: toNum(row?.service_charge),
  tender_cash: toNum(row?.tender_cash),
  tender_card: toNum(row?.tender_card),
  tender_digital: toNum(row?.tender_digital),
  tender_delivery: toNum(row?.tender_delivery),
  total_tender: toNum(row?.total_tender),
  opening_float: toNum(row?.opening_float),
  cash_in: toNum(row?.cash_in),
  cash_out: toNum(row?.cash_out),
  safe_drops: toNum(row?.safe_drops),
  expected_cash: toNum(row?.expected_cash),
  counted_cash: toNum(row?.counted_cash),
  variance: toNum(row?.variance),
  transaction_count: toNum(row?.transaction_count),
  cafe_net_sales: toNum(row?.cafe_net_sales ?? row?.cafe_sales),
  event_net_sales: toNum(row?.event_net_sales ?? row?.event_sales),
  cafe_sales: toNum(row?.cafe_net_sales ?? row?.cafe_sales),
  event_sales: toNum(row?.event_net_sales ?? row?.event_sales),
  cafe_tx_count: toNum(row?.cafe_tx_count),
  event_tx_count: toNum(row?.event_tx_count),
  ...extractEnrichedReadingTelemetry(row, row?.metadata),
});

const baseRecordToReadingData = (
  rec: ZReadingRecord | YReadingRecord,
  readingType: 'Z_READING' | 'Y_READING'
): ReadingData => ({
  reading_type: readingType,
  drawer_target: rec.drawer_target,
  opened_at: rec.opened_at,
  closed_at: rec.closed_at,
  gross_sales: rec.gross_sales,
  discount_total: rec.discount_total,
  net_sales: rec.net_sales,
  cafe_sales: rec.cafe_net_sales ?? 0,
  event_sales: rec.event_net_sales ?? 0,
  cafe_tx_count: rec.cafe_tx_count ?? 0,
  event_tx_count: rec.event_tx_count ?? 0,
  vatable_sales: rec.vatable_sales,
  vat_amount: rec.vat_amount,
  vat_exempt_sales: rec.vat_exempt_sales || 0,
  service_charge: rec.service_charge,
  tender_cash: rec.tender_cash,
  tender_card: rec.tender_card,
  tender_digital: rec.tender_digital,
  tender_delivery: rec.tender_delivery,
  total_tender: rec.total_tender,
  opening_float: rec.opening_float,
  cash_in: rec.cash_in,
  cash_out: rec.cash_out,
  safe_drops: rec.safe_drops,
  expected_cash: rec.expected_cash,
  counted_cash: rec.counted_cash,
  variance: rec.variance,
  transaction_count: rec.transaction_count,
  first_receipt_no: rec.first_receipt_no || 'N/A',
  last_receipt_no: rec.last_receipt_no || 'N/A',
  notes: rec.notes || undefined,
  ...extractEnrichedReadingTelemetry(rec, rec.metadata),
});

export const zRecordToReadingData = (rec: ZReadingRecord): ReadingData => ({
  ...baseRecordToReadingData(rec, 'Z_READING'),
  z_number: rec.z_number,
  performed_by_name: rec.performed_by_name,
});

export const yRecordToReadingData = (rec: YReadingRecord): ReadingData => ({
  ...baseRecordToReadingData(rec, 'Y_READING'),
  y_number: rec.y_number,
  outgoing_staff_name: rec.outgoing_staff_name,
  incoming_staff_name: rec.incoming_staff_name,
  performed_by_name: rec.outgoing_staff_name,
});
