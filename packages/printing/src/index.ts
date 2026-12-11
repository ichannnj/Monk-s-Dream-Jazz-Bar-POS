import * as fs from 'node:fs/promises';
import { ACCOUNTING_LABELS, VENUE_BRAND } from '@monks/shared';
import { getMonksDreamLogoRasterBytes } from './assets/logoRasterBytes.js';

export function sanitizeForEscPos(text: string): string {
  if (!text) return '';
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics / accents
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—―‒−]/g, '-')
    .replace(/…/g, '...')
    .replace(/[·•∙⋅○●◦]/g, '-')
    .replace(/₱/g, 'PHP ')
    .replace(/€/g, 'EUR ')
    .replace(/£/g, 'GBP ')
    .replace(/¥/g, 'JPY ')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '    ')
    .replace(/[^\x20-\x7E\n]/g, ''); // strictly enforce printable ASCII (0x20-0x7E) plus newline
}

export function formatModifierLine(rawMod: any, cols: number = 48): string {
  try {
    if (!rawMod) return '';
    let mod = '';
    if (typeof rawMod === 'string') {
      mod = rawMod.trim();
    } else if (typeof rawMod === 'object') {
      const name = rawMod.name || rawMod.label || rawMod.modifier_name || '';
      const delta = rawMod.priceDelta || rawMod.price_delta || rawMod.price || 0;
      mod = delta > 0 ? `${name} (+${formatPhp(delta)})` : name;
    } else {
      mod = String(rawMod).trim();
    }

    if (!mod) return '';
    if (mod.startsWith('+')) {
      mod = mod.substring(1).trim();
    }

    // Detect embedded price delta like (+₱50.00), (+PHP 50.00), (+50.00), or (+50)
    const priceMatch = mod.match(/\(\+?(?:₱|PHP\s*)?([0-9.,]+)\)$/i);
    const prefix = '  + ';
    const indent = '    ';

    if (priceMatch && priceMatch.index !== undefined) {
      const namePart = sanitizeForEscPos(mod.substring(0, priceMatch.index).trim());
      const rawPrice = priceMatch[1].replace(/,/g, '');
      const pricePart = `+${rawPrice}`;

      if (prefix.length + namePart.length + pricePart.length + 1 <= cols) {
        const spaces = Math.max(1, cols - prefix.length - namePart.length - pricePart.length);
        return `${prefix}${namePart}${' '.repeat(spaces)}${pricePart}\n`;
      }
    }

    const clean = sanitizeForEscPos(mod);
    const fullStr = `${prefix}${clean}`;
    if (fullStr.length <= cols) {
      return `${fullStr}\n`;
    }

    const words = clean.split(' ');
    const lines: string[] = [];
    let cur = prefix;
    for (const w of words) {
      const spaceNeeded = cur === prefix ? 0 : 1;
      if (cur.length + spaceNeeded + w.length <= cols) {
        cur += (cur === prefix ? '' : ' ') + w;
      } else {
        lines.push(cur);
        cur = indent + w;
      }
    }
    if (cur.trim()) {
      lines.push(cur);
    }
    return lines.join('\n') + '\n';
  } catch (err) {
    return `  + ${sanitizeForEscPos(String(rawMod || ''))}\n`;
  }
}

function cleanStaffName(name?: string): string {
  if (!name || !name.trim()) return 'Staff';
  const clean = name.trim();
  const parenthesisIndex = clean.indexOf('(');
  if (parenthesisIndex > 0) {
    const namePart = clean.substring(0, parenthesisIndex).trim();
    return namePart.split(' ')[0] || namePart;
  }
  return clean.split(' ')[0] || clean;
}

function toPesos(amount: unknown): number {
  if (amount === null || amount === undefined) return 0;
  const num = Number(amount);
  return isNaN(num) ? 0 : num;
}

function formatPhp(amount: number = 0): string {
  return Number(amount || 0).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function padLine(left: string, right: string, cols: number = 48): string {
  const spaceCount = Math.max(1, cols - left.length - right.length);
  return left + ' '.repeat(spaceCount) + right + '\n';
}

function divider(char: string = '-', cols: number = 48): string {
  return char.repeat(cols) + '\n';
}

function formatItemLine(
  qtyStr: string,
  rawName: string,
  priceStr: string,
  cols: number = 48
): string {
  try {
    const name = sanitizeForEscPos(rawName || 'Item');
    const safeQty = String(qtyStr || '1x').trim();
    const safePrice = String(priceStr || '0.00').trim();
    const leftPrefix = `${safeQty} `;
    const reservedRight = safePrice.length;
    const maxFirstLine = cols - leftPrefix.length - reservedRight - 1;

    if (name.length <= maxFirstLine) {
      const spaceCount = Math.max(1, cols - leftPrefix.length - name.length - safePrice.length);
      return `${leftPrefix}${name}${' '.repeat(spaceCount)}${safePrice}\n`;
    }

    let splitPos = -1;
    for (let i = maxFirstLine; i > 0; i--) {
      if (name[i] === ' ' || name[i] === '(' || name[i] === '-') {
        splitPos = name[i] === ' ' ? i : i;
        break;
      }
    }

    if (splitPos <= 0) {
      splitPos = maxFirstLine;
    }

    const firstLineName = name.slice(0, splitPos).trimEnd();
    let remainingName = name.slice(splitPos).trimStart();

    const spaceCount = Math.max(
      1,
      cols - leftPrefix.length - firstLineName.length - safePrice.length
    );
    let result = `${leftPrefix}${firstLineName}${' '.repeat(spaceCount)}${safePrice}\n`;

    const indent = '   ';
    const availRemaining = cols - indent.length;
    while (remainingName.length > 0) {
      if (remainingName.length <= availRemaining) {
        result += `${indent}${remainingName}\n`;
        break;
      }

      let wrapPos = -1;
      for (let i = availRemaining; i > 0; i--) {
        if (remainingName[i] === ' ' || remainingName[i] === '-' || remainingName[i] === ')') {
          wrapPos = remainingName[i] === ' ' ? i : i + 1;
          break;
        }
      }

      if (wrapPos <= 0) {
        wrapPos = availRemaining;
      }

      result += `${indent}${remainingName.slice(0, wrapPos).trimEnd()}\n`;
      remainingName = remainingName.slice(wrapPos).trimStart();
    }

    return result;
  } catch (err) {
    return padLine(`${qtyStr} ${rawName}`, priceStr, cols);
  }
}

export interface ReceiptTenderItem {
  method: 'cash' | 'card' | 'digital_wallet' | 'comp' | string;
  payment_method?: string;
  paymentMethod?: string;
  amount: number;
  tendered?: number;
  change?: number;
  channel?: string;
  paymentChannel?: string;
  payment_channel?: string;
  referenceNumber?: string;
  reference_number?: string;
  last4Digits?: string;
  last4_digits?: string;
  reason?: string;
  notes?: string;
}

export interface FiscalReadingSlipPayload {
  reading_type?: string;
  z_number?: number;
  y_number?: number;
  drawer_target?: 'bar' | 'main' | 'consolidated' | string;
  generated_at?: string;
  opened_at?: string | number | Date;
  closed_at?: string | number | Date;
  outgoing_staff_name?: string;
  incoming_staff_name?: string;
  performed_by_name?: string;
  first_receipt_no?: string;
  last_receipt_no?: string;
  transaction_count?: number;
  gross_sales?: number;
  discount_total?: number;
  net_sales?: number;
  cafe_sales?: number;
  cafe_net_sales?: number;
  event_sales?: number;
  event_net_sales?: number;
  vatable_sales?: number;
  vat_amount?: number;
  vat_exempt_sales?: number;
  service_charge?: number;
  service_charge_total?: number;
  door_charge_gross?: number;
  door_charge_band_share?: number;
  door_charge_venue_share?: number;
  tender_cash?: number;
  tender_card?: number;
  tender_digital?: number;
  tender_delivery?: number;
  total_tender?: number;
  opening_float?: number;
  cash_in?: number;
  cash_out?: number;
  safe_drops?: number;
  expected_cash?: number;
  counted_cash?: number;
  variance?: number;
  void_count?: number;
  void_amount?: number;
  department_breakdown?: Array<{
    category?: string;
    station?: string;
    item_count?: number;
    gross_sales?: number;
  }>;
  notes?: string;
  [key: string]: unknown;
}

export interface CustomerReceiptPayload {
  receiptNumber: string;
  tableNumber?: number;
  tableLabel?: string;
  tabName?: string;
  waiterName?: string;
  cashierName?: string;
  operatingMode?: string;
  items: Array<{
    name: string;
    productName?: string;
    temperature?: string;
    size?: string;
    flavor?: string;
    quantity: number;
    price?: number;
    unit_price?: number;
    total: number;
    modifiers?: string[];
    isCorkage?: boolean;
    notes?: string;
  }>;
  subtotal: number;
  corkageFee?: number;
  discount?: number;
  serviceCharge?: number;
  total: number;
  tendered: number;
  change: number;
  vatableSales?: number;
  vatAmount?: number;
  vatExemptSales?: number;
  paymentMethod: string;
  paymentChannel?: string;
  referenceNumber?: string;
  tenders?: ReceiptTenderItem[];
  tenderBreakdown?: ReceiptTenderItem[];
  tender_breakdown?: ReceiptTenderItem[];
  timestamp: string;
  settledAt?: string;
  isReprint?: boolean;
}

export type PrinterReceiptPayload = CustomerReceiptPayload;

export interface BillStatementPayload {
  receiptNumber?: string;
  tableNumber?: number;
  tableLabel?: string;
  tabName?: string;
  waiterName?: string;
  serverName?: string;
  cashierName?: string;
  operatingMode?: string;
  items: Array<{
    name?: string;
    productName?: string;
    temperature?: string;
    size?: string;
    flavor?: string;
    quantity: number;
    price?: number;
    unit_price?: number;
    total?: number;
    modifiers?: string[];
    isCorkage?: boolean;
    notes?: string;
  }>;
  subtotal: number;
  corkageFee?: number;
  discount?: number;
  serviceCharge?: number;
  total: number;
  vatableSales?: number;
  vatAmount?: number;
  vatExemptSales?: number;
  timestamp: string;
  isReprint?: boolean;
}

export function aggregateReceiptItems<
  T extends {
    name?: string;
    productName?: string;
    temperature?: string;
    size?: string;
    flavor?: string;
    quantity?: number;
    price?: number;
    unit_price?: number;
    total?: number;
    modifiers?: string[];
    isCorkage?: boolean;
    notes?: string;
  },
>(items: T[]): T[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const map = new Map<string, T>();
  for (const item of items) {
    if (!item) continue;
    const name = (item.productName || item.name || 'item').trim();
    const price = Number(item.price ?? item.unit_price ?? 0);
    const temp = (item.temperature || '').trim().toUpperCase();
    const size = (item.size || '').trim();
    const flavor = (item.flavor || '').trim();
    const mods = Array.isArray(item.modifiers)
      ? [...item.modifiers]
          .map((m) => String(m).trim())
          .sort()
          .join('|')
      : '';
    const notes = (item.notes || '').trim().toLowerCase();
    const isCorkage = Boolean(item.isCorkage);
    const groupKey = `${name}::${price.toFixed(2)}::${temp}::${size}::${flavor}::${mods}::${notes}::${isCorkage}`;
    const qty = Number(item.quantity) || 1;
    if (map.has(groupKey)) {
      const existing = map.get(groupKey)!;
      const currentQty = Number(existing.quantity) || 1;
      const newQty = currentQty + qty;
      existing.quantity = newQty;
      existing.total = Number((price * newQty).toFixed(2));
    } else {
      map.set(groupKey, {
        ...item,
        quantity: qty,
        price,
        total: Number((price * qty).toFixed(2)),
      });
    }
  }
  return Array.from(map.values());
}

export interface RunnerChitPayload {
  orderNumber: string;
  tableNumber?: number;
  tableLabel?: string;
  tabName?: string;
  roundNumber?: number;
  waiterName?: string;
  timestamp: string;
  items: Array<{
    name: string;
    productName?: string;
    temperature?: string;
    size?: string;
    quantity: number;
    station?: string;
    stationTarget?: string;
    modifiers?: string[];
    notes?: string;
  }>;
  isReprint?: boolean;
}

export interface TakeoutSlipPayload {
  orderNumber: string;
  customerName: string;
  items: Array<{
    name: string;
    quantity: number;
    notes?: string;
  }>;
  timestamp: string;
  isPrepaid?: boolean;
  notes?: string;
  isReprint?: boolean;
}

export interface DeliveryTagPayload {
  platform: 'GRABFOOD' | 'FOODPANDA' | string;
  platformReference: string;
  customerName: string;
  riderName?: string;
  itemCount: number;
  items?: Array<{
    name: string;
    quantity: number;
    notes?: string;
  }>;
  address?: string;
  timestamp: string;
  isReprint?: boolean;
}

export type ThermalPrintJobPayload =
  | { type: 'RUNNER_CHIT'; data: RunnerChitPayload }
  | { type: 'CUSTOMER_RECEIPT' | 'RECEIPT'; data: CustomerReceiptPayload }
  | { type: 'TAKEOUT_SLIP'; data: TakeoutSlipPayload }
  | { type: 'DELIVERY_TAG'; data: DeliveryTagPayload };

export interface IPrinterService {
  printReceipt(payload: CustomerReceiptPayload): Promise<boolean>;
  printBillStatement(payload: BillStatementPayload): Promise<boolean>;
  printRunnerChit(payload: RunnerChitPayload): Promise<boolean>;
  printTakeoutSlip(payload: TakeoutSlipPayload): Promise<boolean>;
  printDeliveryTag(payload: DeliveryTagPayload): Promise<boolean>;
  printReadingSlip(reading: FiscalReadingSlipPayload): Promise<boolean>;
  kickCashDrawer(): Promise<boolean>;
}

/**
 * ESC/POS Thermal Receipt Printer Driver for Linux USB character devices (/dev/usb/receipt-printer)
 */
export class UsbEscPosPrinter implements IPrinterService {
  private readonly devicePath: string;
  private readonly columns: number;

  constructor(devicePath: string = '/dev/usb/receipt-printer', columns: number = 32) {
    this.devicePath = devicePath;
    this.columns = columns;
  }

  public getPaperWidth(): '80mm' | '57mm' {
    return this.columns === 32 ? '57mm' : '80mm';
  }

  public async printReceipt(payload: CustomerReceiptPayload): Promise<boolean> {
    const escpos = this.renderReceiptBytes(payload);
    return this.writeBytes(escpos);
  }

  public async printBillStatement(payload: BillStatementPayload): Promise<boolean> {
    const escpos = this.renderBillStatementBytes(payload);
    return this.writeBytes(escpos);
  }

  public async printRunnerChit(payload: RunnerChitPayload): Promise<boolean> {
    const escpos = this.renderRunnerChit(payload);
    return this.writeBytes(escpos);
  }

  public async printTakeoutSlip(payload: TakeoutSlipPayload): Promise<boolean> {
    const escpos = this.renderTakeoutSlip(payload);
    return this.writeBytes(escpos);
  }

  public async printDeliveryTag(payload: DeliveryTagPayload): Promise<boolean> {
    const escpos = this.renderDeliveryTag(payload);
    return this.writeBytes(escpos);
  }

  public async printReadingSlip(reading: FiscalReadingSlipPayload): Promise<boolean> {
    const escpos = this.renderReadingSlipBytes(reading);
    return this.writeBytes(escpos);
  }

  public async kickCashDrawer(): Promise<boolean> {
    // ESC p pulse on both Pin 2 and Pin 5 (120ms)
    const kickCommand = Buffer.from([0x1b, 0x70, 0x00, 0x3c, 0xff, 0x1b, 0x70, 0x01, 0x3c, 0xff]);
    try {
      await fs.writeFile(this.devicePath, kickCommand);
      return true;
    } catch (err) {
      console.error(`[UsbEscPosPrinter] Failed to kick cash drawer:`, err);
      return false;
    }
  }

  private async writeBytes(buffer: Buffer): Promise<boolean> {
    try {
      await fs.writeFile(this.devicePath, buffer);
      return true;
    } catch (err) {
      console.error(`[UsbEscPosPrinter] Failed to write to ${this.devicePath}:`, err);
      throw err;
    }
  }

  public renderReceiptBytes(payload: CustomerReceiptPayload): Buffer {
    const parts: Buffer[] = [];
    const push = (str: string) => parts.push(Buffer.from(sanitizeForEscPos(str), 'utf-8'));
    const cmd = (bytes: number[]) => parts.push(Buffer.from(bytes));

    const cols = this.columns;
    const is57mm = cols === 32;
    const paperWidth = this.getPaperWidth();

    // Initialize printer: ESC @
    cmd([0x1b, 0x40]);

    // Center alignment: ESC a 1
    cmd([0x1b, 0x61, 0x01]);

    if (payload.isReprint) {
      cmd([0x1b, 0x45, 0x01]);
      push('*** REPRINT / DUPLICATE ***\n\n');
      cmd([0x1b, 0x45, 0x00]);
    }

    // 1. Bitonal High-Contrast Graphic Logo
    const logoBytes = getMonksDreamLogoRasterBytes(paperWidth);
    if (logoBytes && logoBytes.length > 0) {
      parts.push(Buffer.from(logoBytes));
      push('\n');
    } else {
      cmd([0x1b, 0x45, 0x01]); // Bold
      cmd([0x1d, 0x21, 0x01]); // Double height
      push("MONK'S DREAM\n");
      cmd([0x1d, 0x21, 0x00]); // Normal size
      cmd([0x1b, 0x45, 0x00]); // Normal weight
    }

    // 2. Business Header
    cmd([0x1b, 0x45, 0x01]); // Bold
    push('JAZZ BAR AND CAFE\n');
    cmd([0x1b, 0x45, 0x00]); // Normal weight
    push('Craft Cocktails & Fine Jazz\n');
    if (is57mm) {
      push('Mobile: +63 917 833 3445\nIG/FB: @monksdreamjazz\n');
    } else {
      push('Mobile: +63 917 833 3445 | IG/FB: @monksdreamjazz\n');
    }
    push(divider('-', cols));

    // 3. Metadata Section
    cmd([0x1b, 0x61, 0x00]); // Left
    const receiptNo = payload.receiptNumber || 'MD-REC-001';

    cmd([0x1b, 0x45, 0x01]);
    push(`CHECK #: ${receiptNo}\n`);
    cmd([0x1b, 0x45, 0x00]);
    push(`DATE:    ${payload.settledAt || payload.timestamp}\n`);

    if (payload.tableNumber || payload.tableLabel) {
      const tableStr = payload.tableLabel || `Table ${payload.tableNumber}`;
      const tabStr = payload.tabName || 'Main Tab';
      if (is57mm) {
        push(`TABLE:   ${tableStr}\nTAB:     ${tabStr}\n`);
      } else {
        push(`TABLE:   ${tableStr.padEnd(16)} TAB: ${tabStr}\n`);
      }
    } else {
      push(`TAB:     ${payload.tabName || 'Takeout / Counter'}\n`);
    }

    const staff = cleanStaffName(payload.cashierName || payload.waiterName);
    if (is57mm) {
      push(`STAFF:   ${staff}\n`);
    } else {
      push(`STAFF:   ${staff.padEnd(16)} TERMINAL: TILL-1\n`);
    }
    push(divider('=', cols));

    // 4. Items Table Header
    cmd([0x1b, 0x45, 0x01]);
    push(padLine('QTY  DESCRIPTION', 'AMOUNT (PHP)', cols));
    cmd([0x1b, 0x45, 0x00]);
    push(divider('=', cols));

    // 5. Line Items (Aggregated across rounds)
    for (const item of aggregateReceiptItems(payload.items)) {
      const qtyStr = `${item.quantity || 1}x`.padEnd(3, ' ');
      let desc = item.name || item.productName || 'Item';

      if (item.temperature && item.temperature !== 'NONE' && !desc.includes('(')) {
        const temp = item.temperature === 'HOT' ? 'Hot' : 'Iced';
        const size = item.size && item.size !== 'Standard' ? ` - ${item.size}` : '';
        desc = `${desc} (${temp}${size})`;
      } else if (item.size && item.size !== 'Standard' && !desc.includes('(')) {
        desc = `${desc} (${item.size})`;
      }

      const itemTotal = toPesos(
        item.total ?? toPesos(item.price || item.unit_price) * (item.quantity || 1)
      );
      push(formatItemLine(qtyStr, desc, formatPhp(itemTotal), cols));

      if (Array.isArray(item.modifiers) && item.modifiers.length > 0) {
        for (const mod of item.modifiers) {
          push(formatModifierLine(mod, cols));
        }
      }

      if (item.notes && item.notes.trim()) {
        const cleanNote = sanitizeForEscPos(item.notes.trim());
        push(`     >> Note: ${cleanNote}\n`);
      }

      if (item.isCorkage) {
        push(`     [Corkage Applied]\n`);
      }
    }

    push(divider('-', cols));

    // 6. Financial Summary & Totals
    const subtotal = toPesos(payload.subtotal || payload.total || 0);
    const subtotalLabel = is57mm ? 'ITEMS SUBTOTAL:' : 'ITEMS SUBTOTAL (Gross):';
    push(padLine(subtotalLabel, formatPhp(subtotal), cols));

    const corkage = toPesos(payload.corkageFee || 0);
    const discount = toPesos(payload.discount || 0);
    const netAfterDiscount = Math.max(0, toPesos(subtotal - discount));
    if (discount > 0) {
      push(padLine('LESS: DISCOUNT:', `-${formatPhp(discount)}`, cols));
      push(padLine('NET AFTER DISCOUNT:', formatPhp(netAfterDiscount), cols));
    }

    if (corkage > 0) {
      push(padLine('CORKAGE FEE:', formatPhp(corkage), cols));
    }

    const serviceCharge = toPesos(payload.serviceCharge || 0);
    push(
      padLine(
        serviceCharge > 0 ? ACCOUNTING_LABELS.thermal.serviceCharge10 : 'SERVICE CHARGE (NONE):',
        formatPhp(serviceCharge),
        cols
      )
    );

    // Bold Grand Total
    push(divider('=', cols));
    cmd([0x1b, 0x45, 0x01]); // Bold
    cmd([0x1d, 0x21, 0x01]); // Double height
    const total = toPesos(payload.total ?? netAfterDiscount + corkage + serviceCharge);
    const totalLabel = is57mm ? 'TOTAL DUE:' : 'TOTAL AMOUNT DUE:';
    push(padLine(totalLabel, `PHP ${formatPhp(total)}`, cols));
    cmd([0x1d, 0x21, 0x00]); // Normal size
    cmd([0x1b, 0x45, 0x00]); // Normal weight
    push(divider('=', cols));

    // 7. Payment Tendered & Change
    const paymentMethod = (payload.paymentMethod || 'CASH').toUpperCase();
    const tenders = payload.tenders || payload.tenderBreakdown || payload.tender_breakdown;
    const isSplit = paymentMethod === 'SPLIT' || (Array.isArray(tenders) && tenders.length > 0);

    if (isSplit && Array.isArray(tenders) && tenders.length > 0) {
      const splitLabel = is57mm ? 'PAYMENT (SPLIT):' : 'PAYMENT BREAKDOWN (SPLIT):';
      push(padLine(splitLabel, `PHP ${formatPhp(total)}`, cols));
      for (const t of tenders) {
        const rawMethod = String(
          t.method || t.payment_method || t.paymentMethod || ''
        ).toLowerCase();
        const amt = toPesos(t.amount);
        if (rawMethod === 'cash') {
          push(padLine('  CASH:', `PHP ${formatPhp(amt)}`, cols));
          const tTendered = toPesos(t.tendered);
          if (tTendered > amt) {
            push(padLine('    Cash Tendered:', `PHP ${formatPhp(tTendered)}`, cols));
            const tChange = toPesos(t.change ?? tTendered - amt);
            push(padLine('    Change:', `PHP ${formatPhp(tChange)}`, cols));
          }
        } else if (
          rawMethod === 'gcash' ||
          rawMethod === 'bank_transfer' ||
          rawMethod === 'digital_wallet' ||
          rawMethod === 'wallet' ||
          rawMethod === 'qr'
        ) {
          const chan = String(
            t.channel ||
              t.paymentChannel ||
              t.payment_channel ||
              (rawMethod === 'bank_transfer' ? 'Bank Transfer (QR)' : 'GCash')
          ).toUpperCase();
          const ref = t.referenceNumber || t.reference_number;
          const refLabel = ref ? ` [Ref: ${ref}]` : '';
          push(padLine(`  ${chan}${refLabel}:`, `PHP ${formatPhp(amt)}`, cols));
        } else if (rawMethod === 'card') {
          const last4 = t.last4Digits || t.last4_digits;
          const cardLabel = last4 ? `CARD [**** ${last4}]` : 'CARD';
          push(padLine(`  ${cardLabel}:`, `PHP ${formatPhp(amt)}`, cols));
        } else if (rawMethod === 'comp') {
          const reason = t.reason || t.notes;
          const compLabel = reason ? `COMP [${reason}]` : 'COMPLIMENTARY';
          push(padLine(`  ${compLabel}:`, `PHP ${formatPhp(amt)}`, cols));
        } else {
          push(padLine(`  ${rawMethod.toUpperCase()}:`, `PHP ${formatPhp(amt)}`, cols));
        }
      }
    } else {
      const paymentChannel = payload.paymentChannel;
      const paymentLabel = paymentChannel ? paymentChannel.toUpperCase() : paymentMethod;
      push(padLine('PAYMENT METHOD:', paymentLabel, cols));

      if (payload.referenceNumber) {
        push(padLine('REFERENCE NO:', `#${payload.referenceNumber}`, cols));
      }

      const tendered = toPesos(payload.tendered || total);
      const change = toPesos(
        payload.change || (paymentMethod === 'CASH' ? Math.max(0, tendered - total) : 0)
      );

      if (paymentMethod === 'CASH') {
        push(padLine('CASH TENDERED:', `PHP ${formatPhp(tendered)}`, cols));
        push(padLine('CHANGE DUE:', `PHP ${formatPhp(change)}`, cols));
      } else {
        push(padLine('AMOUNT PAID:', `PHP ${formatPhp(total)}`, cols));
      }
    }

    // 8. SC / PWD signature block if discount was granted (without tax statutory breakdown)
    if (discount > 0) {
      push(divider('-', cols));
      push('SC / PWD BENEFICIARY ACKNOWLEDGMENT:\n');
      const sigLine = is57mm ? '________________' : '_________________________________';
      push(`Name:      ${sigLine}\n`);
      push(`ID Number: ${sigLine}\n`);
      push(`Signature: ${sigLine}\n`);
    }

    // 9. Footer: Quote, Appreciation & Statutory Notice
    push(divider('-', cols));
    cmd([0x1b, 0x61, 0x01]); // Center
    push('"Writing about music is like dancing\n');
    push('about architecture."\n');
    push('- Thelonious Monk\n\n');
    push('Thank you for supporting live music!\n');
    push('Please come back for the next set.\n');
    push(divider('-', cols));
    cmd([0x1b, 0x45, 0x01]);
    push('THIS IS NOT AN OFFICIAL RECEIPT YET\n');
    cmd([0x1b, 0x45, 0x00]);
    push('\n\n\n');

    // Cut paper: GS V 0 (full cut)
    cmd([0x1d, 0x56, 0x00]);

    return Buffer.concat(parts);
  }

  public renderBillStatementBytes(payload: BillStatementPayload): Buffer {
    const parts: Buffer[] = [];
    const push = (str: string) => parts.push(Buffer.from(sanitizeForEscPos(str), 'utf-8'));
    const cmd = (bytes: number[]) => parts.push(Buffer.from(bytes));

    const cols = this.columns;
    const is57mm = cols === 32;
    const paperWidth = this.getPaperWidth();

    // Initialize printer: ESC @
    cmd([0x1b, 0x40]);

    // Center alignment: ESC a 1
    cmd([0x1b, 0x61, 0x01]);

    if (payload.isReprint) {
      cmd([0x1b, 0x45, 0x01]);
      push('*** REPRINT ***\n\n');
      cmd([0x1b, 0x45, 0x00]);
    }

    // 1. Bitonal High-Contrast Graphic Logo
    const logoBytes = getMonksDreamLogoRasterBytes(paperWidth);
    if (logoBytes && logoBytes.length > 0) {
      cmd([0x1b, 0x61, 0x01]);
      parts.push(Buffer.from(logoBytes));
      push('\n');
    } else {
      cmd([0x1b, 0x45, 0x01]); // Bold
      cmd([0x1d, 0x21, 0x01]); // Double height
      push("MONK'S DREAM\n");
      cmd([0x1d, 0x21, 0x00]);
      cmd([0x1b, 0x45, 0x00]);
    }

    // 2. Business Header
    cmd([0x1b, 0x45, 0x01]); // Bold on
    push('JAZZ BAR AND CAFE\n');
    cmd([0x1b, 0x45, 0x00]); // Bold off
    push('Craft Cocktails & Fine Jazz\n');
    if (is57mm) {
      push('Mobile: +63 917 833 3445\nIG/FB: @monksdreamjazz\n');
    } else {
      push('Mobile: +63 917 833 3445 | IG/FB: @monksdreamjazz\n');
    }
    push(divider('-', cols));

    // 3. Bill Statement Banner
    cmd([0x1b, 0x45, 0x01]);
    push('*** BILL STATEMENT / GUEST CHECK ***\n');
    push('*** UNPAID - PLEASE PAY AT CASHIER ***\n');
    cmd([0x1b, 0x45, 0x00]);
    push(divider('=', cols));

    // 4. Metadata Section
    cmd([0x1b, 0x61, 0x00]); // Left
    const billNo = payload.receiptNumber || 'MD-BILL-001';

    cmd([0x1b, 0x45, 0x01]);
    push(`BILL #:  ${billNo}\n`);
    cmd([0x1b, 0x45, 0x00]);
    push(`DATE:    ${payload.timestamp}\n`);

    if (payload.tableNumber || payload.tableLabel) {
      const tableStr = payload.tableLabel || `Table ${payload.tableNumber}`;
      const tabStr = payload.tabName || 'Main Tab';
      if (is57mm) {
        push(`TABLE:   ${tableStr}\nTAB:     ${tabStr}\n`);
      } else {
        push(`TABLE:   ${tableStr.padEnd(16)} TAB: ${tabStr}\n`);
      }
    } else {
      push(`TAB:     ${payload.tabName || 'Takeout / Counter'}\n`);
    }

    const staff = cleanStaffName(payload.serverName || payload.waiterName || payload.cashierName);
    if (is57mm) {
      push(`SERVER:  ${staff}\n`);
    } else {
      push(`SERVER:  ${staff.padEnd(16)} TERMINAL: TILL-1\n`);
    }
    push(divider('=', cols));

    // 5. Items Table Header
    cmd([0x1b, 0x45, 0x01]);
    push(padLine('QTY  DESCRIPTION', 'AMOUNT (PHP)', cols));
    cmd([0x1b, 0x45, 0x00]);
    push(divider('=', cols));

    // 6. Line Items (Aggregated across rounds)
    for (const item of aggregateReceiptItems(payload.items || [])) {
      const qtyStr = `${item.quantity || 1}x`.padEnd(3, ' ');
      let desc = item.name || item.productName || 'Item';

      if (item.temperature && item.temperature !== 'NONE' && !desc.includes('(')) {
        const temp = item.temperature === 'HOT' ? 'Hot' : 'Iced';
        const size = item.size && item.size !== 'Standard' ? ` - ${item.size}` : '';
        desc = `${desc} (${temp}${size})`;
      } else if (item.size && item.size !== 'Standard' && !desc.includes('(')) {
        desc = `${desc} (${item.size})`;
      }

      const itemTotal = toPesos(
        item.total ?? toPesos(item.price || item.unit_price) * (item.quantity || 1)
      );
      push(formatItemLine(qtyStr, desc, formatPhp(itemTotal), cols));

      if (Array.isArray(item.modifiers) && item.modifiers.length > 0) {
        for (const mod of item.modifiers) {
          push(formatModifierLine(mod, cols));
        }
      }

      if (item.notes && item.notes.trim()) {
        const cleanNote = sanitizeForEscPos(item.notes.trim());
        push(`     >> Note: ${cleanNote}\n`);
      }

      if (item.isCorkage) {
        push(`     [Corkage Applied]\n`);
      }
    }

    push(divider('-', cols));

    // 7. Financial Summary & Totals
    const subtotal = toPesos(payload.subtotal || payload.total || 0);
    const subtotalLabel = is57mm ? 'ITEMS SUBTOTAL:' : 'ITEMS SUBTOTAL (Gross):';
    push(padLine(subtotalLabel, formatPhp(subtotal), cols));

    const corkage = toPesos(payload.corkageFee || 0);
    const discount = toPesos(payload.discount || 0);
    const netAfterDiscount = Math.max(0, toPesos(subtotal - discount));
    if (discount > 0) {
      push(padLine('LESS: DISCOUNT:', `-${formatPhp(discount)}`, cols));
      push(padLine('NET AFTER DISCOUNT:', formatPhp(netAfterDiscount), cols));
    }

    if (corkage > 0) {
      push(padLine('CORKAGE FEE:', formatPhp(corkage), cols));
    }

    const serviceCharge = toPesos(payload.serviceCharge || 0);
    push(
      padLine(
        serviceCharge > 0 ? ACCOUNTING_LABELS.thermal.serviceCharge10 : 'SERVICE CHARGE (NONE):',
        formatPhp(serviceCharge),
        cols
      )
    );

    // Bold Total Amount Due
    push(divider('=', cols));
    cmd([0x1b, 0x45, 0x01]); // Bold
    cmd([0x1d, 0x21, 0x01]); // Double height
    const total = toPesos(payload.total ?? netAfterDiscount + corkage + serviceCharge);
    const totalLabel = is57mm ? 'TOTAL DUE:' : 'TOTAL AMOUNT DUE:';
    push(padLine(totalLabel, `PHP ${formatPhp(total)}`, cols));
    cmd([0x1d, 0x21, 0x00]); // Normal size
    cmd([0x1b, 0x45, 0x00]); // Normal weight
    push(divider('=', cols));

    // 8. Instructions & Footer (Tax statutory breakdown temporarily suppressed for non-BIR POS)
    push(divider('-', cols));
    cmd([0x1b, 0x61, 0x01]); // Center
    cmd([0x1b, 0x45, 0x01]);
    push('*** UNPAID - PLEASE PAY AT CASHIER ***\n');
    cmd([0x1b, 0x45, 0x00]);
    push('This slip is for order review and billing verification.\n');
    push('Please present this bill when paying at the till.\n');
    push(divider('-', cols));
    cmd([0x1b, 0x45, 0x01]);
    push('THIS IS NOT AN OFFICIAL RECEIPT YET\n');
    cmd([0x1b, 0x45, 0x00]);
    push('\n\n\n');

    // Cut paper: GS V 0 (full cut)
    cmd([0x1d, 0x56, 0x00]);

    return Buffer.concat(parts);
  }

  public renderRunnerChit(payload: RunnerChitPayload): Buffer {
    const parts: Buffer[] = [];
    const push = (str: string) => parts.push(Buffer.from(sanitizeForEscPos(str), 'utf-8'));
    const cmd = (bytes: number[]) => parts.push(Buffer.from(bytes));

    const cols = this.columns;
    const is57mm = cols === 32;

    cmd([0x1b, 0x40]); // Reset
    cmd([0x1b, 0x61, 0x01]); // Center

    if (payload.isReprint) {
      push('*** REPRINT ***\n');
    }

    cmd([0x1b, 0x45, 0x01]); // Bold
    cmd([0x1d, 0x21, 0x01]); // Double height
    push('ORDER DISPATCH SLIP\n');
    cmd([0x1d, 0x21, 0x00]); // Normal
    cmd([0x1b, 0x45, 0x00]);

    const roundNum = payload.roundNumber || 1;
    cmd([0x1b, 0x45, 0x01]);
    push(`*** ROUND ${roundNum} - EXPEDITER ***\n`);
    cmd([0x1b, 0x45, 0x00]);

    const orderNo = payload.orderNumber || 'N/A';
    if (is57mm) {
      push(`ORDER #: ${orderNo}\nTIME:    ${payload.timestamp}\n`);
    } else {
      push(padLine(`ORDER #: ${orderNo}`, `TIME: ${payload.timestamp}`, cols));
    }
    push(divider('-', cols));

    cmd([0x1b, 0x61, 0x00]); // Left
    if (payload.tableNumber || payload.tableLabel) {
      const tableStr = payload.tableLabel || `Table ${payload.tableNumber}`;
      if (is57mm) {
        push(`DEST: ${tableStr}\nTAB:  ${payload.tabName || 'Main'}\n`);
      } else {
        push(`DESTINATION: ${tableStr.padEnd(16)} TAB: ${payload.tabName || 'Main'}\n`);
      }
    } else {
      if (is57mm) {
        push(`DEST: TAKEOUT/COUNTER\nTAB:  ${payload.tabName || 'Walk-in'}\n`);
      } else {
        push(`DESTINATION: TAKEOUT / COUNTER  TAB: ${payload.tabName || 'Walk-in'}\n`);
      }
    }
    push(`SERVER:      ${cleanStaffName(payload.waiterName)}\n`);
    push(divider('=', cols));

    // Checklist format for FOH Runner / Expediter
    for (const item of payload.items) {
      const qty = item.quantity || 1;
      let name = item.name || item.productName || 'Item';

      if (item.temperature && item.temperature !== 'NONE' && !name.includes('(')) {
        const temp = item.temperature === 'HOT' ? 'Hot' : 'Iced';
        const size = item.size && item.size !== 'Standard' ? ` - ${item.size}` : '';
        name = `${name} (${temp}${size})`;
      } else if (item.size && item.size !== 'Standard' && !name.includes('(')) {
        name = `${name} (${item.size})`;
      }

      const rawStation = (item.station || item.stationTarget || 'BAR').toUpperCase();
      const station = rawStation.replace(/^STATION:/i, '');
      const stationTag = `[${station}]`;
      const itemLeft = `[ ]  ${qty}x  ${name}`;

      if (itemLeft.length + stationTag.length < cols) {
        cmd([0x1b, 0x45, 0x01]);
        push(padLine(itemLeft, stationTag, cols));
        cmd([0x1b, 0x45, 0x00]);
      } else {
        cmd([0x1b, 0x45, 0x01]);
        push(`${itemLeft}\n     ${stationTag}\n`);
        cmd([0x1b, 0x45, 0x00]);
      }

      if (Array.isArray(item.modifiers) && item.modifiers.length > 0) {
        for (const mod of item.modifiers) {
          push(`         + ${mod}\n`);
        }
      }

      if (item.notes && item.notes.trim()) {
        push(`         >> Prep: ${item.notes.trim()}\n`);
      }
    }

    push(divider('=', cols));
    cmd([0x1b, 0x61, 0x01]); // Center
    push("Monk's Dream Jazz Bar - Expediter\n\n\n\n");
    cmd([0x1d, 0x56, 0x00]); // Cut

    return Buffer.concat(parts);
  }

  public renderTakeoutSlip(payload: TakeoutSlipPayload): Buffer {
    const parts: Buffer[] = [];
    const push = (str: string) => parts.push(Buffer.from(sanitizeForEscPos(str), 'utf-8'));
    const cmd = (bytes: number[]) => parts.push(Buffer.from(bytes));

    const cols = this.columns;

    cmd([0x1b, 0x40]);
    cmd([0x1b, 0x61, 0x01]);

    cmd([0x1d, 0x21, 0x11]);
    push('*** TAKEOUT / TO-GO ***\n');
    push(`Order #${payload.orderNumber}\n`);
    cmd([0x1d, 0x21, 0x00]);

    push(divider('-', cols));
    cmd([0x1b, 0x61, 0x00]);
    push(`Customer:    ${payload.customerName}\n`);
    push(`Status:      ${payload.isPrepaid ? '[PREPAID]' : '[PAY ON PICKUP]'}\n`);
    push(`Time:        ${payload.timestamp}\n`);
    if (payload.notes) {
      push(`Packaging:   ${payload.notes}\n`);
    }
    push(divider('-', cols));

    for (const item of payload.items) {
      push(`[ ] ${item.quantity}x ${item.name}\n`);
      if (item.notes) {
        push(`    Note: ${item.notes}\n`);
      }
    }

    push(divider('-', cols));
    cmd([0x1b, 0x61, 0x01]);
    push('Keep with bagged order at Takeout counter.\n\n\n\n');
    cmd([0x1d, 0x56, 0x00]);

    return Buffer.concat(parts);
  }

  public renderDeliveryTag(payload: DeliveryTagPayload): Buffer {
    const parts: Buffer[] = [];
    const push = (str: string) => parts.push(Buffer.from(sanitizeForEscPos(str), 'utf-8'));
    const cmd = (bytes: number[]) => parts.push(Buffer.from(bytes));

    const cols = this.columns;

    cmd([0x1b, 0x40]);
    cmd([0x1b, 0x61, 0x01]);

    cmd([0x1d, 0x21, 0x11]);
    push('*** ONLINE DELIVERY BAG ***\n');
    push(`${payload.platform} #${payload.platformReference}\n`);
    cmd([0x1d, 0x21, 0x00]);

    push(divider('-', cols));
    cmd([0x1b, 0x61, 0x00]);
    push(`Customer:    ${payload.customerName}\n`);
    if (payload.riderName) {
      push(`Courier:     ${payload.riderName}\n`);
    }
    push(`Items:       ${payload.itemCount} items total\n`);
    if (payload.address) {
      push(`Address:     ${payload.address}\n`);
    }
    push(`Time:        ${payload.timestamp}\n`);
    push(divider('-', cols));

    if (payload.items && payload.items.length > 0) {
      for (const item of payload.items) {
        push(`[ ] ${item.quantity}x ${item.name}\n`);
        if (item.notes) {
          push(`    Note: ${item.notes}\n`);
        }
      }
      push(divider('-', cols));
    }

    cmd([0x1b, 0x61, 0x01]);
    push('Staple or attach to delivery bag exterior.\n\n\n\n');
    cmd([0x1d, 0x56, 0x00]);

    return Buffer.concat(parts);
  }

  public renderReadingSlipBytes(reading: FiscalReadingSlipPayload): Buffer {
    const parts: Buffer[] = [];
    const push = (str: string) => parts.push(Buffer.from(sanitizeForEscPos(str), 'utf-8'));
    const cmd = (bytes: number[]) => parts.push(Buffer.from(bytes));

    const cols = this.columns;
    const is57mm = cols === 32;
    const paperWidth = is57mm ? '57mm' : '80mm';

    const fmt = (num: unknown = 0) =>
      toPesos(num).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    const parseDate = (d: unknown) => (d ? new Date(d as string | number | Date) : new Date());
    const fitLine = (text: string) => sanitizeForEscPos(text).slice(0, cols) + '\n';
    const padLine = (label: string, value: string) => {
      const safeRight = sanitizeForEscPos(value);
      const maxLeft = Math.max(1, cols - safeRight.length - 1);
      const safeLeft = sanitizeForEscPos(label).slice(0, maxLeft);
      const spaceCount = Math.max(1, cols - safeLeft.length - safeRight.length);
      return safeLeft + ' '.repeat(spaceCount) + safeRight + '\n';
    };

    const type = (reading.reading_type || 'X_READING').toUpperCase();
    const title =
      type === 'Z_READING'
        ? `Z-READING #${reading.z_number || 1}`
        : type === 'Y_READING'
          ? `Y-HANDOVER #${reading.y_number || 1}`
          : 'MID-SHIFT X-READING';

    const drawer =
      reading.drawer_target === 'bar'
        ? 'Bar Till'
        : reading.drawer_target === 'main'
          ? 'Floor Till'
          : 'Consolidated';

    // Initialize: ESC @
    cmd([0x1b, 0x40]);

    // Center header: ESC a 1
    cmd([0x1b, 0x61, 0x01]);
    const logoBytes = getMonksDreamLogoRasterBytes(paperWidth);
    if (logoBytes && logoBytes.length > 0) {
      parts.push(Buffer.from(logoBytes));
      push('\n');
      cmd([0x1b, 0x45, 0x01]);
      push(`${VENUE_BRAND.thermalHeaderLines[1]}\n`);
      cmd([0x1b, 0x45, 0x00]);
    } else {
      cmd([0x1d, 0x21, 0x11]); // Double height/width
      push(`${VENUE_BRAND.thermalHeaderLines[0]}\n`);
      cmd([0x1d, 0x21, 0x00]); // Normal text
      push(`${VENUE_BRAND.thermalHeaderLines[1]}\n`);
    }
    push('OFFICIAL FISCAL AUDIT REPORT\n');
    cmd([0x1b, 0x45, 0x01]); // Bold
    push(fitLine(`*** ${title} ***`));
    cmd([0x1b, 0x45, 0x00]);
    push(fitLine(`Scope: ${drawer.toUpperCase()}`));
    push(
      fitLine(
        `Gen: ${parseDate(reading.generated_at || reading.closed_at).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' })}`
      )
    );
    push(divider('=', cols));

    // Left alignment: ESC a 0
    cmd([0x1b, 0x61, 0x00]);
    push(padLine('Opened At:', parseDate(reading.opened_at).toLocaleTimeString()));
    push(
      padLine(
        'Closed/Gen At:',
        parseDate(reading.closed_at || reading.generated_at).toLocaleTimeString()
      )
    );
    push(
      padLine(
        is57mm ? 'Staff:' : 'Staff / Manager:',
        String(reading.outgoing_staff_name || reading.performed_by_name || 'Admin')
      )
    );
    if (reading.first_receipt_no || reading.last_receipt_no) {
      push(
        padLine(
          is57mm ? 'Checks:' : 'Receipt Range:',
          `${reading.first_receipt_no || 'N/A'}-${reading.last_receipt_no || 'N/A'}`
        )
      );
    }
    push(padLine('Settled Tabs:', `${reading.transaction_count || 0}`));
    push(divider('-', cols));

    // 1. Sales Breakdown
    cmd([0x1b, 0x45, 0x01]);
    push(fitLine('1. SALES & REVENUE'));
    cmd([0x1b, 0x45, 0x00]);
    push(
      padLine(
        is57mm ? 'Gross (VAT-Inc):' : ACCOUNTING_LABELS.thermal.grossSalesTitle,
        `P ${fmt(reading.gross_sales)}`
      )
    );
    push(
      padLine(
        is57mm ? 'Discounts/Comps:' : `${ACCOUNTING_LABELS.discountsAndComps}:`,
        `-P ${fmt(reading.discount_total)}`
      )
    );
    cmd([0x1b, 0x45, 0x01]);
    push(
      padLine(
        is57mm ? 'Total Sales:' : ACCOUNTING_LABELS.thermal.totalSalesTitle,
        `P ${fmt(reading.net_sales)}`
      )
    );
    cmd([0x1b, 0x45, 0x00]);

    const cafeNet = toPesos(reading.cafe_sales ?? reading.cafe_net_sales ?? 0);
    const eventNet = toPesos(reading.event_sales ?? reading.event_net_sales ?? 0);
    if (cafeNet > 0 || eventNet > 0) {
      push(
        padLine(
          is57mm ? '  Cafe Sales:' : ACCOUNTING_LABELS.thermal.cafeSalesVatInc,
          `P ${fmt(cafeNet)}`
        )
      );
      push(
        padLine(
          is57mm ? '  Event Sales:' : ACCOUNTING_LABELS.thermal.eventSalesVatInc,
          `P ${fmt(eventNet)}`
        )
      );
    }
    push(divider('-', cols));

    // 2. Tax & Charges
    cmd([0x1b, 0x45, 0x01]);
    push(fitLine('2. TAX & SERVICE CHARGE (BIR)'));
    cmd([0x1b, 0x45, 0x00]);
    push(padLine('VATable Sales:', `P ${fmt(reading.vatable_sales)}`));
    push(padLine('12% VAT:', `P ${fmt(reading.vat_amount)}`));
    push(padLine('VAT-Exempt:', `P ${fmt(reading.vat_exempt_sales || 0)}`));
    push(
      padLine(
        is57mm ? 'Svc Chg (10%):' : ACCOUNTING_LABELS.thermal.serviceCharge10Title,
        `P ${fmt(reading.service_charge ?? reading.service_charge_total)}`
      )
    );
    const doorBand = toPesos(reading.door_charge_band_share ?? 0);
    const doorVenue = toPesos(reading.door_charge_venue_share ?? 0);
    if (toPesos(reading.door_charge_gross ?? 0) > 0 || doorBand > 0 || doorVenue > 0) {
      push(
        padLine(
          is57mm ? '  Band DC Share:' : ACCOUNTING_LABELS.thermal.doorChargeBandShare,
          `P ${fmt(doorBand)}`
        )
      );
      push(
        padLine(
          is57mm ? '  Venue DC:' : ACCOUNTING_LABELS.thermal.doorChargeVenueShare,
          `P ${fmt(doorVenue)}`
        )
      );
    }
    push(divider('-', cols));

    // 3. Tenders
    cmd([0x1b, 0x45, 0x01]);
    push(fitLine('3. TENDER SUMMARY'));
    cmd([0x1b, 0x45, 0x00]);
    push(padLine('Cash Tender:', `P ${fmt(reading.tender_cash)}`));
    push(padLine('Card Tender:', `P ${fmt(reading.tender_card)}`));
    push(padLine('Digital Wallet:', `P ${fmt(reading.tender_digital)}`));
    if (reading.tender_delivery) {
      push(padLine('Delivery In-App:', `P ${fmt(reading.tender_delivery)}`));
    }
    cmd([0x1b, 0x45, 0x01]);
    push(padLine('TOTAL TENDER:', `P ${fmt(reading.total_tender)}`));
    cmd([0x1b, 0x45, 0x00]);

    const deptList = Array.isArray(reading.department_breakdown)
      ? reading.department_breakdown
      : [];
    const voidCount = Number(reading.void_count || 0);
    const voidAmount = toPesos(reading.void_amount || 0);
    if (deptList.length > 0 || voidCount > 0) {
      push(divider('-', cols));
      cmd([0x1b, 0x45, 0x01]);
      push(fitLine('CATEGORY & VOID SUMMARY'));
      cmd([0x1b, 0x45, 0x00]);
      for (const dept of deptList) {
        const label = is57mm
          ? `  ${dept.category || 'Other'}`
          : `  ${dept.category || 'Other'} (${dept.item_count || 0}):`;
        const val = is57mm ? fmt(dept.gross_sales) : `P ${fmt(dept.gross_sales)}`;
        push(padLine(label, val));
      }
      if (voidCount > 0) {
        push(padLine(`  Voids (${voidCount}):`, `P ${fmt(voidAmount)}`));
      }
    }

    push(divider('-', cols));

    // 4. Drawer Reconciliation
    cmd([0x1b, 0x45, 0x01]);
    push(fitLine('4. CASH DRAWER RECONCILIATION'));
    cmd([0x1b, 0x45, 0x00]);
    push(padLine('Opening Float:', `P ${fmt(reading.opening_float)}`));
    push(
      padLine(
        is57mm ? 'Cash Sales (+):' : 'Cash Sales Intake (+):',
        `P ${fmt(reading.tender_cash)}`
      )
    );
    if (reading.cash_in) push(padLine('Cash In (+):', `P ${fmt(reading.cash_in)}`));
    if (reading.cash_out) push(padLine('Cash Out (-):', `P ${fmt(reading.cash_out)}`));
    if (reading.safe_drops) push(padLine('Safe Drops (-):', `P ${fmt(reading.safe_drops)}`));
    cmd([0x1b, 0x45, 0x01]);
    push(
      padLine(
        is57mm ? 'EXPECTED CASH:' : 'EXPECTED SYSTEM CASH:',
        `P ${fmt(reading.expected_cash)}`
      )
    );
    if (reading.counted_cash !== undefined && reading.counted_cash !== null) {
      push(
        padLine(is57mm ? 'COUNTED CASH:' : 'ACTUAL COUNTED CASH:', `P ${fmt(reading.counted_cash)}`)
      );
      const varNum = toPesos(reading.variance);
      const varSign = varNum > 0 ? '+' : '';
      push(padLine(is57mm ? 'VARIANCE:' : 'VARIANCE (OVER/SHORT):', `${varSign}P ${fmt(varNum)}`));
    }
    cmd([0x1b, 0x45, 0x00]);

    // Signatures for Y-Reading
    if (type === 'Y_READING') {
      push(divider('-', cols));
      cmd([0x1b, 0x45, 0x01]);
      push(fitLine('STAFF SHIFT HANDOVER'));
      cmd([0x1b, 0x45, 0x00]);
      push(fitLine(`Outgoing: ${reading.outgoing_staff_name || 'Staff'}`));
      const sigLine = is57mm ? '____________________' : '___________________________';
      push(fitLine(`Signature: ${sigLine}`));
      push('\n');
      push(fitLine(`Incoming: ${reading.incoming_staff_name || 'Staff'}`));
      push(fitLine(`Signature: ${sigLine}`));
    }

    if (reading.notes && String(reading.notes).trim()) {
      push(divider('-', cols));
      push(fitLine(`Note: ${String(reading.notes).trim()}`));
    }

    // Cut paper: GS V 0
    push(divider('=', cols));
    cmd([0x1b, 0x61, 0x01]);
    push('*** END OF SHIFT REPORT ***\n\n\n\n');
    cmd([0x1d, 0x56, 0x00]);

    return Buffer.concat(parts);
  }
}

/**
 * Mock printer for local development and testing without physical hardware
 */
export class MockPrinter implements IPrinterService {
  public async printReceipt(payload: CustomerReceiptPayload): Promise<boolean> {
    console.log('[MockPrinter] PRINT RECEIPT SIMULATED:');
    console.log(JSON.stringify(payload, null, 2));
    return true;
  }

  public async printBillStatement(payload: BillStatementPayload): Promise<boolean> {
    console.log('[MockPrinter] PRINT BILL STATEMENT SIMULATED:');
    console.log(JSON.stringify(payload, null, 2));
    return true;
  }

  public async printRunnerChit(payload: RunnerChitPayload): Promise<boolean> {
    console.log('[MockPrinter] PRINT RUNNER CHIT SIMULATED:');
    console.log(JSON.stringify(payload, null, 2));
    return true;
  }

  public async printTakeoutSlip(payload: TakeoutSlipPayload): Promise<boolean> {
    console.log('[MockPrinter] PRINT TAKEOUT SLIP SIMULATED:');
    console.log(JSON.stringify(payload, null, 2));
    return true;
  }

  public async printDeliveryTag(payload: DeliveryTagPayload): Promise<boolean> {
    console.log('[MockPrinter] PRINT DELIVERY TAG SIMULATED:');
    console.log(JSON.stringify(payload, null, 2));
    return true;
  }

  public async printReadingSlip(reading: FiscalReadingSlipPayload): Promise<boolean> {
    console.log('[MockPrinter] PRINT READING SLIP SIMULATED:');
    console.log(JSON.stringify(reading, null, 2));
    return true;
  }

  public async kickCashDrawer(): Promise<boolean> {
    console.log('[MockPrinter] CASH DRAWER KICK SIMULATED');
    return true;
  }
}
