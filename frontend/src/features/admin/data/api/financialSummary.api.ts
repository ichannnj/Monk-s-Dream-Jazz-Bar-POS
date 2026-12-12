import { classifyDigitalChannel } from '@monks/shared';
import { supabase } from '@/features/shared/infrastructure/supabase';
import type { DateBounds } from '@/features/shared/utils/businessDay';
import type { SalesTaxAndScBreakdown } from '../../domain/admin.types';

/**
 * Financial Summary API
 *
 * Single source of truth for Admin & Accountant money figures. Delegates to
 * the `get_financial_summary` Postgres RPC, which mirrors `get_current_x_reading`
 * and adds itemized discounts, corkage/tips, pre-BIR estimated 12% VAT
 * extraction (from VAT-inclusive menu prices), and Service Charge splits.
 */

export interface FinancialSummary {
  grossSales: number;
  discountTotal: number;
  discountSeniorPwd: number;
  discountPromoCustom: number;
  discountComp: number;
  discountOther: number;
  netSales: number;
  fnbNetSales: number;
  corkageTotal: number;
  legacyCorkageTotal?: number;
  itemizedCorkageTotal?: number;
  tipTotal: number;
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  estimatedVatableSales: number;
  estimatedVatAmount: number;
  estimatedVatExemptSales: number;
  netSalesExVat: number;
  isVatEstimated: boolean;
  serviceCharge: number;
  cafeServiceCharge: number;
  eventServiceCharge: number;
  scAppliedOrderCount: number;
  scWaivedOrderCount: number;
  tenderCash: number;
  tenderCard: number;
  tenderDigital: number;
  tenderGcash: number;
  tenderBankTransfer: number;
  tenderDigitalOther: number;
  tenderDelivery: number;
  tenderComp: number;
  totalTender: number;
  transactionCount: number;
  orderCount: number;
  cafeNetSales: number;
  eventNetSales: number;
  cafeOrderCount: number;
  eventOrderCount: number;
  doorChargeGross?: number;
  doorChargeBandShare?: number;
  doorChargeVenueShare?: number;
  doorChargeTickets?: number;
  doorChargeBandPaid?: number;
  doorChargeBandUnsettled?: number;
  pendingDoorChargeGross?: number;
  pendingDoorChargeBandShare?: number;
  pendingDoorChargeVenueShare?: number;
  pendingDoorChargeTickets?: number;
}

export interface ActualCogsSummary {
  actualCogs: number;
  costedLineCount: number;
  uncostedLineCount: number;
  isComplete: boolean;
}

export interface ChannelAndHourlySales {
  channels: Record<string, { sales: number; count: number }>;
  hourly: Array<{ hour: number; sales: number; count: number }>;
}

/**
 * Builds the ordered list of Manila hours to plot on Hourly Sales Velocity charts.
 * Always includes daytime/evening service (08:00–23:00), and appends late-night
 * jazz hours (00:00 through the latest active pre-6 AM hour) whenever after-midnight
 * sales exist so post-midnight checks are never dropped.
 */
export function getActiveOperationalHours(hourlySalesByHour: Map<number, number>): number[] {
  const hours = Array.from({ length: 16 }, (_, i) => i + 8); // 08..23
  let latestLateNightHour = -1;
  for (let h = 0; h <= 5; h++) {
    if ((hourlySalesByHour.get(h) || 0) > 0) {
      latestLateNightHour = h;
    }
  }
  for (let h = 0; h <= latestLateNightHour; h++) {
    hours.push(h);
  }
  return hours;
}

export const EMPTY_FINANCIAL_SUMMARY: FinancialSummary = {
  grossSales: 0,
  discountTotal: 0,
  discountSeniorPwd: 0,
  discountPromoCustom: 0,
  discountComp: 0,
  discountOther: 0,
  netSales: 0,
  fnbNetSales: 0,
  corkageTotal: 0,
  legacyCorkageTotal: undefined,
  itemizedCorkageTotal: 0,
  tipTotal: 0,
  vatableSales: 0,
  vatAmount: 0,
  vatExemptSales: 0,
  estimatedVatableSales: 0,
  estimatedVatAmount: 0,
  estimatedVatExemptSales: 0,
  netSalesExVat: 0,
  isVatEstimated: true,
  serviceCharge: 0,
  cafeServiceCharge: 0,
  eventServiceCharge: 0,
  scAppliedOrderCount: 0,
  scWaivedOrderCount: 0,
  tenderCash: 0,
  tenderCard: 0,
  tenderDigital: 0,
  tenderGcash: 0,
  tenderBankTransfer: 0,
  tenderDigitalOther: 0,
  tenderDelivery: 0,
  tenderComp: 0,
  totalTender: 0,
  transactionCount: 0,
  orderCount: 0,
  cafeNetSales: 0,
  eventNetSales: 0,
  cafeOrderCount: 0,
  eventOrderCount: 0,
  doorChargeGross: 0,
  doorChargeBandShare: 0,
  doorChargeVenueShare: 0,
  doorChargeTickets: 0,
  doorChargeBandPaid: 0,
  doorChargeBandUnsettled: 0,
  pendingDoorChargeGross: 0,
  pendingDoorChargeBandShare: 0,
  pendingDoorChargeVenueShare: 0,
  pendingDoorChargeTickets: 0,
};

function num(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeRowVatSegregation(params: {
  fnbNet: number;
  discountAmount: number;
  discountType?: string | null;
  paymentMethod?: string | null;
  storedVatableSales?: number;
  storedVatAmount?: number;
  storedVatExemptSales?: number;
}): {
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  hasStoredBir: boolean;
} {
  const storedVatable = num(params.storedVatableSales);
  const storedVat = num(params.storedVatAmount);
  const storedExempt = num(params.storedVatExemptSales);
  const hasStoredBir = storedVatable > 0 || storedVat > 0 || storedExempt > 0;

  if (hasStoredBir) {
    return {
      vatableSales: storedVatable,
      vatAmount: storedVat,
      vatExemptSales: storedExempt,
      hasStoredBir: true,
    };
  }

  const fnbNet = Math.max(0, num(params.fnbNet));
  const method = String(params.paymentMethod || '').toUpperCase();
  if (method === 'COMP' || fnbNet <= 0) {
    return { vatableSales: 0, vatAmount: 0, vatExemptSales: 0, hasStoredBir: false };
  }

  const dType = String(params.discountType || '').toUpperCase();
  const dAmt = Math.max(0, num(params.discountAmount));

  if ((dType === 'SENIOR_CITIZEN' || dType === 'PWD') && dAmt > 0) {
    // Senior/PWD payable = Gross * (0.80 / 1.12), discount = Gross * (0.32 / 1.12) => payable = 2.5 * discount
    const vatExemptSales = Math.min(fnbNet, round2(dAmt * 2.5));
    const regularPortion = Math.max(0, round2(fnbNet - vatExemptSales));
    const vatableSales = round2(regularPortion / 1.12);
    const vatAmount = Math.max(0, round2(regularPortion - vatableSales));
    return { vatableSales, vatAmount, vatExemptSales, hasStoredBir: false };
  }

  const vatableSales = round2(fnbNet / 1.12);
  const vatAmount = Math.max(0, round2(fnbNet - vatableSales));
  return { vatableSales, vatAmount, vatExemptSales: 0, hasStoredBir: false };
}

export function buildSalesTaxAndScBreakdown(summary: FinancialSummary): SalesTaxAndScBreakdown {
  const fnbNet =
    summary.fnbNetSales > 0
      ? summary.fnbNetSales
      : Math.max(0, round2(summary.netSales - summary.corkageTotal));
  const hasEstimatedFields =
    summary.estimatedVatableSales > 0 ||
    summary.estimatedVatAmount > 0 ||
    summary.estimatedVatExemptSales > 0 ||
    summary.netSalesExVat > 0;

  // Backward-compatible safeguard if an older RPC response omits estimated_* keys
  let vatableSales = summary.estimatedVatableSales;
  let vatAmount = summary.estimatedVatAmount;
  let vatExemptSales = summary.estimatedVatExemptSales;
  let netSalesExVat = summary.netSalesExVat;

  if (!hasEstimatedFields && fnbNet > 0) {
    const derived = computeRowVatSegregation({
      fnbNet,
      discountAmount: summary.discountSeniorPwd,
      discountType: summary.discountSeniorPwd > 0 ? 'SENIOR_CITIZEN' : 'NONE',
      storedVatableSales: summary.vatableSales,
      storedVatAmount: summary.vatAmount,
      storedVatExemptSales: summary.vatExemptSales,
    });
    vatableSales = derived.vatableSales;
    vatAmount = derived.vatAmount;
    vatExemptSales = derived.vatExemptSales;
    netSalesExVat = round2(vatableSales + vatExemptSales);
  }

  const itemizedCorkage = round2(summary.itemizedCorkageTotal ?? 0);
  const hasExplicitLegacy =
    summary.legacyCorkageTotal !== undefined &&
    (summary.legacyCorkageTotal > 0 || itemizedCorkage > 0 || summary.corkageTotal === 0);
  const legacyCorkage = hasExplicitLegacy
    ? round2(summary.legacyCorkageTotal!)
    : round2(Math.max(0, summary.corkageTotal - itemizedCorkage));

  return {
    grossSales: round2(summary.grossSales),
    discountTotal: round2(summary.discountTotal),
    discountSeniorPwd: round2(summary.discountSeniorPwd),
    discountPromoCustom: round2(summary.discountPromoCustom),
    discountComp: round2(summary.discountComp),
    discountOther: round2(summary.discountOther),
    netSalesVatInc: round2(summary.netSales),
    fnbNetSales: round2(fnbNet),
    corkageTotal: round2(summary.corkageTotal),
    legacyCorkageTotal: legacyCorkage,
    itemizedCorkageTotal: itemizedCorkage,
    tipTotal: round2(summary.tipTotal),
    vatableSales: round2(vatableSales),
    vatAmount: round2(vatAmount),
    vatExemptSales: round2(vatExemptSales),
    netSalesExVat: round2(netSalesExVat),
    isVatEstimated: summary.isVatEstimated,
    serviceChargeTotal: round2(summary.serviceCharge),
    cafeServiceCharge: round2(summary.cafeServiceCharge),
    eventServiceCharge: round2(summary.eventServiceCharge),
    scAppliedOrderCount: summary.scAppliedOrderCount,
    scWaivedOrderCount: summary.scWaivedOrderCount,
    totalCollected: Math.max(0, round2(summary.totalTender - (summary.doorChargeBandShare ?? 0))),
    doorChargeGross: round2(summary.doorChargeGross ?? 0),
    doorChargeBandShare: round2(summary.doorChargeBandShare ?? 0),
    doorChargeVenueShare: round2(summary.doorChargeVenueShare ?? 0),
    doorChargeTickets: summary.doorChargeTickets ?? 0,
    doorChargeBandPaid: round2(summary.doorChargeBandPaid ?? 0),
    doorChargeBandUnsettled: round2(summary.doorChargeBandUnsettled ?? 0),
    pendingDoorChargeGross: round2(summary.pendingDoorChargeGross ?? 0),
    pendingDoorChargeBandShare: round2(summary.pendingDoorChargeBandShare ?? 0),
    pendingDoorChargeVenueShare: round2(summary.pendingDoorChargeVenueShare ?? 0),
    pendingDoorChargeTickets: summary.pendingDoorChargeTickets ?? 0,
  };
}

function mapFinancialSummary(raw: Record<string, unknown> | null): FinancialSummary {
  if (!raw) return { ...EMPTY_FINANCIAL_SUMMARY };
  const netSales = num(raw.net_sales);
  const corkageTotal = num(raw.corkage_total);
  const fnbNetSales =
    raw.fnb_net_sales !== undefined
      ? num(raw.fnb_net_sales)
      : Math.max(0, round2(netSales - corkageTotal));

  return {
    grossSales: num(raw.gross_sales),
    discountTotal: num(raw.discount_total),
    discountSeniorPwd: num(raw.discount_senior_pwd),
    discountPromoCustom: num(raw.discount_promo_custom),
    discountComp: num(raw.discount_comp),
    discountOther: num(raw.discount_other),
    netSales,
    fnbNetSales,
    corkageTotal,
    legacyCorkageTotal:
      raw.legacy_corkage_total !== undefined ? num(raw.legacy_corkage_total) : corkageTotal,
    itemizedCorkageTotal:
      raw.itemized_corkage_total !== undefined ? num(raw.itemized_corkage_total) : 0,
    tipTotal: num(raw.tip_total),
    vatableSales: num(raw.vatable_sales),
    vatAmount: num(raw.vat_amount),
    vatExemptSales: num(raw.vat_exempt_sales),
    estimatedVatableSales: num(raw.estimated_vatable_sales),
    estimatedVatAmount: num(raw.estimated_vat_amount),
    estimatedVatExemptSales: num(raw.estimated_vat_exempt_sales),
    netSalesExVat: num(raw.net_sales_ex_vat),
    isVatEstimated: raw.is_vat_estimated !== false,
    serviceCharge: num(raw.service_charge),
    cafeServiceCharge: num(raw.cafe_service_charge),
    eventServiceCharge: num(raw.event_service_charge),
    scAppliedOrderCount: num(raw.sc_applied_order_count),
    scWaivedOrderCount: num(raw.sc_waived_order_count),
    tenderCash: num(raw.tender_cash),
    tenderCard: num(raw.tender_card),
    tenderDigital: num(raw.tender_digital),
    tenderGcash: num(raw.tender_gcash),
    tenderBankTransfer: num(raw.tender_bank_transfer),
    tenderDigitalOther: num(raw.tender_digital_other),
    tenderDelivery: num(raw.tender_delivery),
    tenderComp: num(raw.tender_comp),
    totalTender: num(raw.total_tender),
    transactionCount: num(raw.transaction_count),
    orderCount: num(raw.order_count),
    cafeNetSales: num(raw.cafe_net_sales),
    eventNetSales: num(raw.event_net_sales),
    cafeOrderCount: num(raw.cafe_order_count),
    eventOrderCount: num(raw.event_order_count),
    doorChargeGross: num(raw.door_charge_gross),
    doorChargeBandShare: num(raw.door_charge_band_share),
    doorChargeVenueShare: num(raw.door_charge_venue_share),
    doorChargeTickets: num(raw.door_charge_tickets),
    doorChargeBandPaid: num(raw.door_charge_band_paid),
    doorChargeBandUnsettled: num(raw.door_charge_band_unsettled),
    pendingDoorChargeGross: num(raw.pending_door_charge_gross),
    pendingDoorChargeBandShare: num(raw.pending_door_charge_band_share),
    pendingDoorChargeVenueShare: num(raw.pending_door_charge_venue_share),
    pendingDoorChargeTickets: num(raw.pending_door_charge_tickets),
  };
}

export function stationMatches(
  station: string,
  orderChannel: string | null | undefined,
  drawerTarget?: string | null
): boolean {
  const target = (station || 'ALL').toUpperCase();
  if (target === 'ALL') return true;
  const channel = (orderChannel || '').toUpperCase();
  const drawer = (drawerTarget || '').toUpperCase();
  switch (target) {
    case 'CAFE_AREA':
      return channel === 'CAFE_AREA' || (channel === '' && drawer === 'MAIN');
    case 'BAR_AREA':
      return channel === 'BAR_AREA' || (channel === '' && drawer === 'BAR');
    case 'TAKEOUT_COUNTER':
      return channel === 'TAKEOUT_COUNTER';
    case 'GRAB_FOOD':
      return channel === 'GRAB_FOOD' || channel === 'FOODPANDA' || channel === 'OTHER_ONLINE';
    case 'FOODPANDA':
      return channel === 'FOODPANDA';
    default:
      return true;
  }
}

export function aggregatePaymentsIntoSummary(
  rows: any[],
  station: string = 'ALL',
  mode: string = 'ALL'
): FinancialSummary {
  const targetMode = (mode || 'ALL').toUpperCase();
  const summary: FinancialSummary = { ...EMPTY_FINANCIAL_SUMMARY };

  interface ReceiptBucket {
    amount: number;
    serviceCharge: number;
    corkage: number;
    tip: number;
    discount: number;
    discountType: string;
    storedVatable: number;
    storedVat: number;
    storedExempt: number;
    isComp: boolean;
    operatingMode: string;
  }

  const receiptGroups = new Map<string, ReceiptBucket>();

  for (const row of rows) {
    const tab = row.tabs || {};
    const channel = tab.order_channel;
    if (!stationMatches(station, channel, row.drawer_target)) continue;

    const operatingMode = (row.operating_mode || tab.operating_mode || 'CAFE').toUpperCase();
    if (targetMode === 'EVENT' && operatingMode !== 'EVENT') continue;
    if (targetMode === 'CAFE' && operatingMode === 'EVENT') continue;

    const amount = num(row.amount);
    const serviceCharge = num(row.service_charge);
    const corkage = num(row.corkage_amount);
    const tip = num(row.tip_amount);
    const discount = num(row.discount_amount);
    const dType = String(row.discount_type || '').toUpperCase();
    const method = String(row.payment_method || '').toUpperCase();
    const groupKey = String(row.tab_id || row.receipt_number || row.id || receiptGroups.size);

    summary.totalTender += amount;
    summary.transactionCount += 1;

    switch (method) {
      case 'CASH':
        summary.tenderCash += amount;
        break;
      case 'CARD':
        summary.tenderCard += amount;
        break;
      case 'DIGITAL_WALLET': {
        summary.tenderDigital += amount;
        const bucket = classifyDigitalChannel(row.payment_channel);
        if (bucket === 'gcash') summary.tenderGcash += amount;
        else if (bucket === 'bank_transfer') summary.tenderBankTransfer += amount;
        else summary.tenderDigitalOther += amount;
        break;
      }
      case 'GRAB_PAY_IN_APP':
      case 'FOODPANDA_IN_APP':
        summary.tenderDelivery += amount;
        break;
      case 'COMP':
        summary.tenderComp += amount;
        break;
      default:
        break;
    }

    const existing = receiptGroups.get(groupKey);
    if (existing) {
      existing.amount += amount;
      existing.serviceCharge += serviceCharge;
      existing.corkage += corkage;
      existing.tip += tip;
      existing.discount += discount;
      if (dType && dType !== 'NONE') existing.discountType = dType;
      existing.storedVatable += num(row.vatable_sales);
      existing.storedVat += num(row.vat_amount);
      existing.storedExempt += num(row.vat_exempt_sales);
      existing.isComp = existing.isComp && method === 'COMP';
    } else {
      receiptGroups.set(groupKey, {
        amount,
        serviceCharge,
        corkage,
        tip,
        discount,
        discountType: dType,
        storedVatable: num(row.vatable_sales),
        storedVat: num(row.vat_amount),
        storedExempt: num(row.vat_exempt_sales),
        isComp: method === 'COMP',
        operatingMode,
      });
    }
  }

  let anyEstimated = false;
  let scAppliedCount = 0;
  let scWaivedCount = 0;
  let cafeCount = 0;
  let eventCount = 0;

  for (const grp of receiptGroups.values()) {
    const netAmount = grp.amount - grp.serviceCharge;
    const fnbNet = Math.max(0, netAmount - grp.corkage);
    const dType = grp.discountType;

    summary.grossSales += netAmount + grp.discount;
    summary.discountTotal += grp.discount;
    if (dType === 'SENIOR_CITIZEN' || dType === 'PWD') {
      summary.discountSeniorPwd += grp.discount;
    } else if (dType === 'CUSTOM' || dType === 'PROMO') {
      summary.discountPromoCustom += grp.discount;
    } else if (dType === 'COMP' || grp.isComp) {
      summary.discountComp += grp.discount;
    } else {
      summary.discountOther += grp.discount;
    }

    summary.netSales += netAmount;
    summary.fnbNetSales += fnbNet;
    summary.corkageTotal += grp.corkage;
    summary.tipTotal += grp.tip;
    summary.vatableSales += grp.storedVatable;
    summary.vatAmount += grp.storedVat;
    summary.vatExemptSales += grp.storedExempt;

    const vatSplit = computeRowVatSegregation({
      fnbNet,
      discountAmount: grp.discount,
      discountType: dType,
      paymentMethod: grp.isComp ? 'COMP' : 'CASH',
      storedVatableSales: grp.storedVatable,
      storedVatAmount: grp.storedVat,
      storedVatExemptSales: grp.storedExempt,
    });
    if (!vatSplit.hasStoredBir && !grp.isComp && fnbNet > 0) anyEstimated = true;
    summary.estimatedVatableSales += vatSplit.vatableSales;
    summary.estimatedVatAmount += vatSplit.vatAmount;
    summary.estimatedVatExemptSales += vatSplit.vatExemptSales;
    summary.netSalesExVat += vatSplit.vatableSales + vatSplit.vatExemptSales;

    summary.serviceCharge += grp.serviceCharge;
    if (grp.operatingMode === 'EVENT') {
      summary.eventServiceCharge += grp.serviceCharge;
      summary.eventNetSales += netAmount;
      eventCount += 1;
    } else {
      summary.cafeServiceCharge += grp.serviceCharge;
      summary.cafeNetSales += netAmount;
      cafeCount += 1;
    }

    if (grp.serviceCharge > 0) scAppliedCount += 1;
    else if (!grp.isComp) scWaivedCount += 1;
  }

  summary.isVatEstimated = anyEstimated || summary.transactionCount === 0;
  summary.orderCount = receiptGroups.size;
  summary.cafeOrderCount = cafeCount;
  summary.eventOrderCount = eventCount;
  summary.scAppliedOrderCount = scAppliedCount;
  summary.scWaivedOrderCount = scWaivedCount;

  return summary;
}

async function fetchFallbackSummary(
  bounds: DateBounds,
  station: string,
  mode: string
): Promise<FinancialSummary> {
  let query = (supabase.from as any)('payments').select(
    'id, receipt_number, amount, discount_amount, discount_type, service_charge, corkage_amount, tip_amount, vatable_sales, vat_amount, vat_exempt_sales, payment_method, payment_channel, operating_mode, drawer_target, tab_id, created_at, tabs(order_channel, operating_mode)'
  );
  if (bounds.startDate) query = query.gte('created_at', bounds.startDate);
  if (bounds.endDate) query = query.lt('created_at', bounds.endDate);

  const { data, error } = await query;
  if (error) throw error;

  return aggregatePaymentsIntoSummary((data || []) as any[], station, mode);
}

export const financialSummaryApi = {
  /**
   * Consolidated gross/net/VAT/service-charge/tender summary for the given
   * business-day bounds, station and operating mode.
   */
  async getFinancialSummary(
    bounds: DateBounds,
    station: string = 'ALL',
    mode: string = 'ALL'
  ): Promise<FinancialSummary> {
    try {
      const { data, error } = await (supabase.rpc as any)('get_financial_summary', {
        p_start: bounds.startDate ?? null,
        p_end: bounds.endDate ?? null,
        p_station: station,
        p_mode: mode,
      });
      if (error) throw error;
      const raw = data as Record<string, unknown> | null;
      if (!raw || raw.net_sales_ex_vat === undefined) {
        return fetchFallbackSummary(bounds, station, mode);
      }
      return mapFinancialSummary(raw);
    } catch (error) {
      console.warn(
        '[financialSummaryApi] get_financial_summary unavailable, using client fallback:',
        error
      );
      return fetchFallbackSummary(bounds, station, mode);
    }
  },

  /**
   * Real Cost of Goods Sold derived from recipe BOM x inventory unit cost.
   */
  async getActualCogs(
    bounds: DateBounds,
    station: string = 'ALL',
    mode: string = 'ALL'
  ): Promise<ActualCogsSummary> {
    try {
      const { data, error } = await (supabase.rpc as any)('get_actual_cogs', {
        p_start: bounds.startDate ?? null,
        p_end: bounds.endDate ?? null,
        p_station: station,
        p_mode: mode,
      });
      if (error) throw error;
      const raw = (data || {}) as Record<string, unknown>;
      return {
        actualCogs: num(raw.actual_cogs),
        costedLineCount: num(raw.costed_line_count),
        uncostedLineCount: num(raw.uncosted_line_count),
        isComplete: raw.is_complete === true,
      };
    } catch (error) {
      console.warn('[financialSummaryApi] get_actual_cogs unavailable:', error);
      return {
        actualCogs: 0,
        costedLineCount: 0,
        uncostedLineCount: 0,
        isComplete: false,
      };
    }
  },

  /**
   * Authoritative door-charge-excluded Channel & 24-hour Manila Hourly breakdown
   * computed server-side (immune to the PostgREST 1,000-row limit).
   * Returns null if the RPC is not yet deployed so callers can fall back.
   */
  async getChannelAndHourlySales(
    bounds: DateBounds,
    station: string = 'ALL',
    mode: string = 'ALL'
  ): Promise<ChannelAndHourlySales | null> {
    try {
      const { data, error } = await (supabase.rpc as any)('get_channel_and_hourly_sales', {
        p_start: bounds.startDate ?? null,
        p_end: bounds.endDate ?? null,
        p_station: station,
        p_mode: mode,
      });
      if (error || !data) return null;
      const raw = data as {
        channels?: Record<string, { sales?: unknown; count?: unknown }>;
        hourly?: Array<{ hour?: unknown; sales?: unknown; count?: unknown }>;
      };
      const channels: Record<string, { sales: number; count: number }> = {};
      if (raw.channels && typeof raw.channels === 'object') {
        for (const [k, v] of Object.entries(raw.channels)) {
          channels[k] = { sales: num(v?.sales), count: num(v?.count) };
        }
      }
      const hourly = Array.isArray(raw.hourly)
        ? raw.hourly.map((pt) => ({
            hour: num(pt?.hour),
            sales: num(pt?.sales),
            count: num(pt?.count),
          }))
        : [];
      return { channels, hourly };
    } catch (error) {
      console.warn(
        '[financialSummaryApi] get_channel_and_hourly_sales unavailable, using client fallback:',
        error
      );
      return null;
    }
  },
};
