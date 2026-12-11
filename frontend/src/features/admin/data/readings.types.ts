export interface DepartmentBreakdownItem {
  category: string;
  station: string;
  item_count: number;
  gross_sales: number;
}

export interface CashMovementItem {
  id: string;
  action_type: string;
  amount: number;
  reason: string;
  drawer_target: string;
  performed_by_name: string;
  created_at: string;
}

export interface EnrichedReadingTelemetry {
  discount_senior_pwd?: number;
  discount_promo_custom?: number;
  discount_comp?: number;
  discount_other?: number;
  corkage_total?: number;
  tip_total?: number;
  void_count?: number;
  void_amount?: number;
  department_breakdown?: DepartmentBreakdownItem[];
  cash_movements?: CashMovementItem[];
  door_charge_gross?: number;
  door_charge_band_share?: number;
  door_charge_venue_share?: number;
  door_charge_tickets?: number;
  tender_gcash?: number;
  tender_bank_transfer?: number;
  tender_digital_other?: number;
}

export interface ReadingData extends EnrichedReadingTelemetry {
  reading_type: 'X_READING' | 'Y_READING' | 'Z_READING';
  z_number?: number;
  y_number?: number;
  drawer_target: 'consolidated' | 'main' | 'bar';
  opened_at: string;
  generated_at?: string;
  closed_at?: string;
  performed_by_name?: string;
  outgoing_staff_name?: string;
  incoming_staff_name?: string;
  gross_sales: number;
  discount_total: number;
  net_sales: number;
  cafe_sales?: number;
  event_sales?: number;
  cafe_tx_count?: number;
  event_tx_count?: number;
  vatable_sales: number;
  vat_amount: number;
  vat_exempt_sales: number;
  service_charge: number;
  tender_cash: number;
  tender_card: number;
  tender_digital: number;
  tender_gcash?: number;
  tender_bank_transfer?: number;
  tender_digital_other?: number;
  tender_delivery: number;
  total_tender: number;
  opening_float: number;
  cash_in: number;
  cash_out: number;
  safe_drops: number;
  expected_cash: number;
  counted_cash?: number;
  variance?: number;
  transaction_count: number;
  first_payment_id?: string;
  last_payment_id?: string;
  first_receipt_no: string;
  last_receipt_no: string;
  notes?: string;
}

export interface ZReadingRecord extends EnrichedReadingTelemetry {
  id: string;
  z_number: number;
  drawer_target: 'consolidated' | 'main' | 'bar';
  opened_at: string;
  closed_at: string;
  performed_by: string | null;
  performed_by_name: string;
  gross_sales: number;
  net_sales: number;
  cafe_net_sales?: number;
  event_net_sales?: number;
  cafe_tx_count?: number;
  event_tx_count?: number;
  discount_total: number;
  vatable_sales: number;
  vat_amount: number;
  vat_exempt_sales: number;
  service_charge: number;
  tender_cash: number;
  tender_card: number;
  tender_digital: number;
  tender_gcash?: number;
  tender_bank_transfer?: number;
  tender_digital_other?: number;
  tender_delivery: number;
  total_tender: number;
  opening_float: number;
  cash_in: number;
  cash_out: number;
  safe_drops: number;
  expected_cash: number;
  counted_cash: number;
  variance: number;
  transaction_count: number;
  first_receipt_no: string | null;
  last_receipt_no: string | null;
  notes: string | null;
  metadata?: Record<string, any> | null;
  created_at: string;
}

export interface YReadingRecord extends EnrichedReadingTelemetry {
  id: string;
  y_number: number;
  drawer_target: 'consolidated' | 'main' | 'bar';
  opened_at: string;
  closed_at: string;
  outgoing_staff_id: string | null;
  outgoing_staff_name: string;
  incoming_staff_name: string;
  gross_sales: number;
  net_sales: number;
  cafe_net_sales?: number;
  event_net_sales?: number;
  cafe_tx_count?: number;
  event_tx_count?: number;
  discount_total: number;
  vatable_sales: number;
  vat_amount: number;
  vat_exempt_sales: number;
  service_charge: number;
  tender_cash: number;
  tender_card: number;
  tender_digital: number;
  tender_gcash?: number;
  tender_bank_transfer?: number;
  tender_digital_other?: number;
  tender_delivery: number;
  total_tender: number;
  opening_float: number;
  cash_in: number;
  cash_out: number;
  safe_drops: number;
  expected_cash: number;
  counted_cash: number;
  variance: number;
  transaction_count: number;
  first_receipt_no: string | null;
  last_receipt_no: string | null;
  notes: string | null;
  metadata?: Record<string, any> | null;
  created_at: string;
}

export interface ShiftVariancePoint {
  id: string;
  type: 'Y' | 'Z';
  number: number;
  date: string;
  timestamp: string;
  expected: number;
  counted: number;
  variance: number;
  drawer: string;
  staffName: string;
}
