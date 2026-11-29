import { getMonksDreamLogoRasterBytes, ThermalPaperWidth } from '../assets/logoRasterBytes';
import { EscPosBuilder } from './escposEngine';
import {
  cleanStaffName,
  toPesos,
  formatPhp,
  padLine,
  divider,
  formatDateTime,
  formatItemBreakdownLine,
  formatModifierLine,
  resolveDiscountReceiptLabel,
  sanitizeForEscPos,
} from './escposFormatters';
import { aggregateReceiptItems } from './receiptItemAggregator';
import { SUPPLEMENTARY_INPUT_TAX_DISCLAIMER } from '@monks/shared';

/**
 * Builds standard 80mm or 57mm ESC/POS Order Runner / Expediter Chit
 */
export function buildRunnerChitBytes(
  data: any,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();

  builder.center();
  if (data.isReprint) {
    builder.bold(true).line('*** REPRINT ***').bold(false);
  }

  builder.doubleHeight(true).bold(true).line('ORDER DISPATCH SLIP').doubleHeight(false).bold(false);

  const roundNum = data.roundNumber || 1;
  builder.bold(true).line(`*** ROUND ${roundNum} - EXPEDITER ***`).bold(false);

  const orderNo = data.orderNumber || data.orderId?.slice(0, 8) || 'N/A';
  const timeStr = data.timestamp || new Date().toLocaleTimeString();
  if (is57mm) {
    builder.line(`ORDER #: ${orderNo}`).line(`TIME:    ${timeStr}`);
  } else {
    builder.line(padLine(`ORDER #: ${orderNo}`, `TIME: ${timeStr}`, cols));
  }
  builder.line(divider('-', cols));

  builder.left();
  if (data.tableNumber || data.tableLabel) {
    const tableStr = data.tableLabel || `Table ${data.tableNumber}`;
    if (is57mm) {
      builder.line(`DEST: ${tableStr}`).line(`TAB:  ${data.tabName || 'Main'}`);
    } else {
      builder.line(`DESTINATION: ${tableStr.padEnd(16)} TAB: ${data.tabName || 'Main'}`);
    }
  } else {
    if (is57mm) {
      builder.line(`DEST: TAKEOUT/COUNTER`).line(`TAB:  ${data.tabName || 'Walk-in'}`);
    } else {
      builder.line(`DESTINATION: TAKEOUT / COUNTER  TAB: ${data.tabName || 'Walk-in'}`);
    }
  }
  builder.line(`SERVER:      ${cleanStaffName(data.waiterName)}`);
  builder.line(divider('=', cols));

  const items = data.items || [];
  for (const item of items) {
    const qty = item.quantity || 1;
    let name = item.name || item.productName || 'Item';

    if (item.temperature && item.temperature !== 'NONE' && !name.includes('(')) {
      const temp = item.temperature === 'HOT' ? 'Hot' : 'Iced';
      const itemSize = item.size ?? item.sizeLabel;
      const size = itemSize && itemSize !== 'Standard' ? ` - ${itemSize}` : '';
      name = `${name} (${temp}${size})`;
    } else if (
      (item.size ?? item.sizeLabel) &&
      (item.size ?? item.sizeLabel) !== 'Standard' &&
      !name.includes('(')
    ) {
      name = `${name} (${item.size ?? item.sizeLabel})`;
    }

    const rawStation = (item.station || item.stationTarget || 'BAR').toUpperCase();
    const station = rawStation.replace(/^STATION:/i, '');
    const stationTag = `[${station}]`;
    const itemLeft = `[ ]  ${qty}x  ${name}`;

    if (itemLeft.length + stationTag.length < cols) {
      builder
        .bold(true)
        .text(padLine(itemLeft, stationTag, cols))
        .bold(false);
    } else {
      builder.bold(true).line(itemLeft).line(`     ${stationTag}`).bold(false);
    }

    if (Array.isArray(item.modifiers) && item.modifiers.length > 0) {
      for (const mod of item.modifiers) {
        const cleanMod = sanitizeForEscPos(mod);
        builder.line(`         + ${cleanMod}`);
      }
    }

    if (item.notes && item.notes.trim()) {
      const cleanNote = sanitizeForEscPos(item.notes.trim());
      builder.line(`         >> Prep: ${cleanNote}`);
    }
  }

  builder
    .line(divider('=', cols))
    .center()
    .bold(true)
    .line(SUPPLEMENTARY_INPUT_TAX_DISCLAIMER)
    .bold(false)
    .line("Monk's Dream Jazz Bar - Expediter")
    .cut(true);

  return builder.toBytes();
}

/**
 * Builds standard 80mm or 57mm ESC/POS Takeout Slip
 */
export function buildTakeoutSlipBytes(
  data: any,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();

  builder
    .center()
    .doubleHeight(true)
    .bold(true)
    .line('*** TAKEOUT / TO-GO ***')
    .line(`Order #${data.orderNumber || 'T-001'}`)
    .doubleHeight(false)
    .bold(false)
    .line(divider('-', cols));

  builder.left();
  builder.line(`Customer:    ${data.customerName || 'Guest'}`);
  builder.line(`Status:      ${data.isPrepaid ? '[PREPAID]' : '[PAY ON PICKUP]'}`);
  builder.line(`Time:        ${data.timestamp || new Date().toLocaleTimeString()}`);
  if (data.notes) {
    builder.line(`Packaging:   ${data.notes}`);
  }
  builder.line(divider('-', cols));

  const items = data.items || [];
  for (const item of items) {
    const qty = item.quantity || 1;
    const name = item.name || item.productName || 'Item';
    builder.bold(true).line(`[ ] ${qty}x ${name}`).bold(false);
    if (item.notes) {
      builder.line(`    Note: ${item.notes}`);
    }
  }

  builder
    .line(divider('-', cols))
    .center()
    .line('Keep with bagged order at Takeout counter.')
    .cut(true);

  return builder.toBytes();
}

/**
 * Builds standard 80mm or 57mm ESC/POS Delivery Bag Tag
 */
export function buildDeliveryTagBytes(
  data: any,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();

  builder
    .center()
    .doubleHeight(true)
    .bold(true)
    .line('*** ONLINE DELIVERY BAG ***')
    .line(`${data.platform || 'DELIVERY'} #${data.platformReference || 'REF-001'}`)
    .doubleHeight(false)
    .bold(false)
    .line(divider('-', cols));

  builder.left();
  builder.line(`Customer:    ${data.customerName || 'Customer'}`);
  if (data.riderName) {
    builder.line(`Courier:     ${data.riderName}`);
  }
  builder.line(`Items:       ${data.itemCount || data.items?.length || 1} items total`);
  if (data.address) {
    builder.line(`Address:     ${data.address}`);
  }
  builder.line(`Time:        ${data.timestamp || new Date().toLocaleTimeString()}`);
  builder.line(divider('-', cols));

  const items = data.items || [];
  if (items.length > 0) {
    for (const item of items) {
      const qty = item.quantity || 1;
      const name = item.name || item.productName || 'Item';
      builder.bold(true).line(`[ ] ${qty}x ${name}`).bold(false);
      if (item.notes) {
        builder.line(`    Note: ${item.notes}`);
      }
    }
    builder.line(divider('-', cols));
  }

  builder.center().line('Attach to delivery bag exterior.').cut(true);

  return builder.toBytes();
}

/**
 * Builds standard 80mm or 57mm ESC/POS Shift Reading Slip (X, Y, or Z Reading)
 */
export function buildReadingSlipBytes(
  reading: any,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();
  const type = (reading.reading_type || 'X_READING').toUpperCase();
  const title =
    type === 'Z_READING'
      ? 'Z-READING (FINAL CLOSE)'
      : type === 'Y_READING'
        ? 'Y-READING (SHIFT CLOSE)'
        : 'X-READING (SNAPSHOT)';

  builder
    .center()
    .doubleHeight(true)
    .bold(true)
    .line("MONK'S DREAM")
    .line('JAZZ BAR AND CAFE')
    .doubleHeight(false)
    .bold(false)
    .line(title);

  const readingNum = reading.z_number || reading.y_number || reading.reading_number;
  if (readingNum) {
    builder.bold(true).line(`#${readingNum}`).bold(false);
  }
  builder.line(divider('-', cols));

  builder.left();
  const scopeLabel = (reading.drawer_target || reading.scope || 'Consolidated').toUpperCase();
  builder.line(`Scope:       ${scopeLabel} TILL`);
  builder.line(`Staff:       ${reading.performed_by_name || reading.staff_name || 'Manager'}`);
  builder.line(
    `Date/Time:   ${new Date(reading.closed_at || reading.created_at || Date.now()).toLocaleString()}`
  );
  if (reading.first_receipt_no && reading.last_receipt_no) {
    builder.line(`Checks:      ${reading.first_receipt_no} - ${reading.last_receipt_no}`);
  }
  builder.line(divider('=', cols));

  const gross = toPesos(reading.gross_sales || 0);
  const discounts = toPesos(reading.discounts || reading.discount_total || 0);
  const sc = toPesos(reading.service_charge || 0);
  const netSales = toPesos(reading.net_sales || gross - discounts);

  builder.text(padLine('GROSS SALES:', formatPhp(gross), cols));
  if (discounts > 0) {
    builder.text(padLine('LESS: DISCOUNTS:', `-${formatPhp(discounts)}`, cols));
  }
  builder.line(divider('-', cols));
  builder.bold(true);
  builder.text(padLine('NET SALES (TOTAL):', `PHP ${formatPhp(netSales)}`, cols));
  builder.bold(false);

  const cafeNet = toPesos(reading.cafe_net_sales || 0);
  const eventNet = toPesos(reading.event_net_sales || 0);
  if (cafeNet > 0 || eventNet > 0) {
    builder.text(padLine('  Cafe Net Sales:', formatPhp(cafeNet), cols));
    builder.text(padLine('  Event Net Sales:', formatPhp(eventNet), cols));
  }

  builder.line(divider('-', cols));
  builder.text(padLine('SERVICE CHARGE:', formatPhp(sc), cols));

  /* TODO(BIR): Uncomment Tax & Statutory Breakdown once BIR VAT-registered
  builder.line('TAX & STATUTORY BREAKDOWN:');
  builder.text(
    padLine('  VATable Sales (12%):', formatPhp(toPesos(reading.vatable_sales || 0)), cols)
  );
  builder.text(padLine('  VAT Amount (12%):', formatPhp(toPesos(reading.vat_amount || 0)), cols));
  builder.text(
    padLine('  VAT-Exempt Sales:', formatPhp(toPesos(reading.vat_exempt_sales || 0)), cols)
  );
  */

  builder.line(divider('-', cols));
  builder.line('PAYMENT TENDER BREAKDOWN:');
  builder.text(padLine('  Cash Tendered:', formatPhp(toPesos(reading.tender_cash || 0)), cols));
  builder.text(padLine('  Card Terminal:', formatPhp(toPesos(reading.tender_card || 0)), cols));
  builder.text(padLine('  Digital QR:', formatPhp(toPesos(reading.tender_digital || 0)), cols));
  builder.text(
    padLine('  Online Delivery:', formatPhp(toPesos(reading.tender_delivery || 0)), cols)
  );
  builder.line(divider('-', cols));
  builder.bold(true);
  builder.text(padLine('TOTAL TENDER:', formatPhp(toPesos(reading.total_tender || 0)), cols));
  builder.bold(false);

  builder.line(divider('=', cols));
  builder.line('CASH DRAWER RECONCILIATION:');
  builder.text(padLine('  Opening Float:', formatPhp(toPesos(reading.opening_float || 0)), cols));
  builder.text(padLine('  (+) Cash Sales:', formatPhp(toPesos(reading.tender_cash || 0)), cols));
  builder.text(padLine('  (+) Cash In:', formatPhp(toPesos(reading.cash_in || 0)), cols));
  builder.text(padLine('  (-) Petty Out:', `-${formatPhp(toPesos(reading.cash_out || 0))}`, cols));
  builder.text(
    padLine('  (-) Safe Drops:', `-${formatPhp(toPesos(reading.safe_drops || 0))}`, cols)
  );
  builder.line(divider('-', cols));

  const cashExpected = toPesos(reading.expected_cash || 0);
  const cashCounted = toPesos(reading.counted_cash || 0);
  const variance = toPesos(reading.variance || 0);

  builder.bold(true);
  builder.text(padLine('EXPECTED CASH:', `PHP ${formatPhp(cashExpected)}`, cols));
  if (type !== 'X_READING') {
    builder.text(padLine('COUNTED CASH:', `PHP ${formatPhp(cashCounted)}`, cols));
    builder.text(padLine('VARIANCE:', `PHP ${formatPhp(variance)}`, cols));
  }
  builder.bold(false);

  builder.line(divider('-', cols));
  builder
    .feed(2)
    .line('Staff Signature:   __________________')
    .feed(1)
    .line('Manager Signature: __________________')
    .cut(true);

  return builder.toBytes();
}

/**
 * Builds standard 80mm or 57mm ESC/POS Bill Statement / Guest Check (Pre-Payment Slip).
 * Crucial: Does NOT kick the cash drawer.
 */
export function buildBillStatementBytes(
  data: any,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();

  builder.center();
  if (data.isReprint) {
    builder.bold(true).line('*** REPRINT ***').bold(false).line();
  }

  // 1. Bitonal High-Contrast Graphic Logo Lockup
  const logoBytes = getMonksDreamLogoRasterBytes(paperWidth);
  if (logoBytes && logoBytes.length > 0) {
    builder.center().imageRaster(logoBytes).feed(1);
  } else {
    builder.bold(true).doubleHeight(true).line("MONK'S DREAM").doubleHeight(false);
  }

  // 2. Business Header
  builder.bold(true).line('Jazz Cafe and Bar').bold(false);
  builder.line('Craft Cocktails & Fine Jazz');
  if (is57mm) {
    builder.line('Mobile: +63 917 833 3445');
    builder.line('IG/FB: @monksdreamjazz');
  } else {
    builder.line('Mobile: +63 917 833 3445 | IG/FB: @monksdreamjazz');
  }
  builder.line(divider('-', cols));

  // 3. Bill Statement Banner
  builder
    .bold(true)
    .line('*** BILL STATEMENT / GUEST CHECK ***')
    .line('*** UNPAID - PLEASE PAY AT CASHIER ***')
    .bold(false)
    .line(divider('=', cols));

  // 4. Metadata Section
  builder.left();
  const billNo =
    data.billNumber ||
    data.bill_number ||
    data.receiptNumber ||
    data.checkNumber ||
    `MD-BILL-${(data.tabId || data.id || '001').slice(0, 8).toUpperCase()}`;

  builder.bold(true).line(`BILL #:  ${billNo}`).bold(false);
  builder.line(
    `DATE:    ${formatDateTime(data.timestamp || data.createdAt || new Date().toISOString())}`
  );

  if (data.tableNumber || data.tableLabel) {
    const tableStr = data.tableLabel || `Table ${data.tableNumber}`;
    const tabStr = data.tabName || data.customerName || data.guestName || 'Main Tab';
    if (is57mm) {
      builder.line(`TABLE:   ${tableStr}`);
      builder.line(`TAB:     ${tabStr}`);
    } else {
      builder.line(`TABLE:   ${tableStr.padEnd(16)} TAB: ${tabStr}`);
    }
  } else {
    const tabStr = data.tabName || data.customerName || data.guestName || 'Takeout / Counter';
    builder.line(`TAB:     ${tabStr}`);
  }

  const staff = cleanStaffName(
    data.waiterName || data.serverName || data.cashierName || data.staff_name
  );
  if (is57mm) {
    builder.line(`SERVER:  ${staff}`);
  } else {
    builder.line(`SERVER:  ${staff.padEnd(16)} TERMINAL: TILL-1`);
  }
  builder.line(divider('=', cols));

  // 5. Items Table Header
  builder
    .bold(true)
    .text(padLine('QTY  DESCRIPTION', 'AMOUNT (PHP)', cols))
    .bold(false);
  builder.line(divider('=', cols));

  // 6. Aggregated Line Items
  const items = aggregateReceiptItems(data.items || []);
  for (const item of items) {
    const qtyStr = `${item.quantity || 1}x`.padEnd(3, ' ');
    let desc = item.name || item.productName || 'Item';

    if (!desc.includes('(')) {
      const parts: string[] = [];
      if (item.flavor) parts.push(item.flavor);
      if (item.temperature && item.temperature !== 'NONE') {
        parts.push(item.temperature === 'HOT' ? 'Hot' : 'Iced');
      }
      const itemSize = item.size ?? item.sizeLabel;
      if (itemSize && itemSize !== 'Standard') {
        parts.push(itemSize);
      }
      if (parts.length > 0) {
        desc = `${desc} (${parts.join(' - ')})`;
      }
    }

    const qty = item.quantity || 1;
    const itemTotal = toPesos(
      item.total ?? toPesos(item.price || item.unit_price || item.unitPrice) * qty
    );
    const modTotal = Array.isArray(item.modifiers)
      ? item.modifiers.reduce((sum: number, mod: unknown) => {
          const match = String(mod).match(/\(\+?(?:₱|P|PHP\s*)?([\d,]+(?:\.\d+)?)\)\s*$/i);
          return sum + (match ? (parseFloat(match[1].replace(/,/g, '')) || 0) * qty : 0);
        }, 0)
      : 0;
    const baseItemTotal = modTotal > 0 && itemTotal >= modTotal ? itemTotal - modTotal : itemTotal;
    const baseUnitPrice = qty > 0 ? baseItemTotal / qty : baseItemTotal;
    builder.line(`${qtyStr} ${sanitizeForEscPos(desc)}`);
    builder.text(formatItemBreakdownLine(qty, baseUnitPrice, baseItemTotal, cols));

    if (Array.isArray(item.modifiers) && item.modifiers.length > 0) {
      for (const mod of item.modifiers) {
        builder.text(formatModifierLine(mod, cols, qty));
      }
    }

    if (item.notes && item.notes.trim()) {
      const cleanNote = sanitizeForEscPos(item.notes.trim());
      builder.line(`     >> Note: ${cleanNote}`);
    }

    if (item.isCorkage || item.is_corkage) {
      builder.line(`     [Corkage Applied]`);
    }
  }

  builder.line(divider('-', cols));

  // 7. Financial Summary & Totals
  const subtotal = toPesos(data.subtotal ?? data.amount ?? 0);
  const subtotalLabel = is57mm ? 'ITEMS SUBTOTAL:' : 'ITEMS SUBTOTAL (Gross):';
  builder.text(padLine(subtotalLabel, formatPhp(subtotal), cols));

  const corkage = toPesos(data.corkageFee ?? data.corkageAmount ?? data.corkage_amount ?? 0);
  const serviceCharge = toPesos(data.serviceCharge ?? data.service_charge ?? 0);
  const scRate = toPesos(
    data.serviceChargeRate ?? data.service_charge_rate ?? (serviceCharge > 0 ? 10 : 0)
  );
  const rawVatExempt = toPesos(data.vatExemptSales ?? data.vat_exempt_sales ?? 0);
  const rawDiscount = toPesos(data.discountAmount ?? data.discount ?? data.discount_amount ?? 0);
  const explicitTotal = data.total ?? data.amount;
  const vatRelief =
    rawVatExempt > 0 && explicitTotal !== undefined && toPesos(explicitTotal) >= 0
      ? Math.max(
          0,
          Math.min(
            subtotal,
            toPesos(subtotal + corkage + serviceCharge - rawDiscount - toPesos(explicitTotal))
          )
        )
      : rawVatExempt > 0
        ? Math.min(subtotal, toPesos(rawVatExempt * 0.12))
        : 0;
  const totalDiscount = toPesos(rawDiscount + vatRelief);
  const netAfterDiscount = Math.max(0, toPesos(subtotal - totalDiscount));

  if (totalDiscount > 0) {
    const discLabel = resolveDiscountReceiptLabel(
      data.discountType || data.discount_type,
      data.discountLabel || data.discount_label
    );
    builder.text(padLine(discLabel, `-${formatPhp(totalDiscount)}`, cols));
    builder.text(padLine('NET AFTER DISCOUNT:', formatPhp(netAfterDiscount), cols));
  }

  if (corkage > 0) {
    builder.text(padLine('CORKAGE FEE:', formatPhp(corkage), cols));
  }

  const scLabel =
    serviceCharge > 0
      ? `SERVICE CHARGE (${scRate > 0 ? `${scRate}%` : 'APPLIED'}):`
      : 'SERVICE CHARGE (NONE):';
  builder.text(padLine(scLabel, formatPhp(serviceCharge), cols));

  // Bold Total Amount Due
  builder.line(divider('=', cols));
  builder.bold(true).doubleHeight(true);
  const total = toPesos(explicitTotal ?? Math.max(0, netAfterDiscount + corkage + serviceCharge));
  const totalLabel = is57mm ? 'TOTAL DUE:' : 'TOTAL AMOUNT DUE:';
  builder.text(padLine(totalLabel, `PHP ${formatPhp(total)}`, cols));
  builder.doubleHeight(false).bold(false);
  builder.line(divider('=', cols));

  // 8. Instructions & Closing (Tax statutory breakdown temporarily suppressed for non-BIR POS)
  builder.line(divider('-', cols));
  builder.center();
  builder.bold(true).line('*** UNPAID - PLEASE PAY AT CASHIER ***').bold(false);
  builder.line('This slip is for order review and billing verification.');
  builder.line('Please present this bill when paying at the till.');
  builder.line(divider('-', cols));
  builder.bold(true).line(SUPPLEMENTARY_INPUT_TAX_DISCLAIMER).bold(false);
  builder.bold(true).line('THIS IS NOT AN OFFICIAL RECEIPT').line('YET').bold(false);
  builder.cut(true);

  return builder.toBytes();
}

/**
 * Generates an ESC/POS 57mm/80mm Payslip Voucher (never kicks cash drawer)
 */
export function buildPayslipVoucherBytes(
  data: any,
  paperWidth: '80mm' | '58mm' | '57mm' = '57mm'
): Uint8Array {
  const cols = paperWidth === '57mm' || paperWidth === '58mm' ? 32 : 48;
  const builder = new EscPosBuilder();

  builder.center();
  builder.bold(true).line("MONK'S DREAM JAZZ BAR & CAFE").bold(false);
  builder.line('EMPLOYEE PAYSLIP VOUCHER');
  builder.line(divider('=', cols));

  builder.left();
  builder
    .bold(true)
    .line(`CUTOFF: ${String(data.runCode || '').slice(0, cols - 8)}`)
    .bold(false);
  builder.line(`PERIOD: ${data.periodStart || ''} to ${data.periodEnd || ''}`);
  builder.line(`PAYDAY: ${data.paydayDate || ''}`);
  builder.line(divider('-', cols));
  builder
    .bold(true)
    .line(`STAFF:  ${String(data.employeeName || '').slice(0, cols - 8)}`)
    .bold(false);
  builder.line(`ROLE:   ${String(data.employeeRole || '').slice(0, cols - 8)}`);
  builder.line(
    `SHIFTS: ${Number(data.shiftsWorked || 0)} (${Number(data.hoursWorked || 0).toFixed(1)}h)`
  );
  builder.line(divider('-', cols));

  builder.text(padLine('Base Pay:', `PHP ${formatPhp(toPesos(data.basePay))}`, cols));
  if (toPesos(data.overtimePay) > 0) {
    builder.text(padLine('Overtime Pay:', `PHP ${formatPhp(toPesos(data.overtimePay))}`, cols));
  }
  if (toPesos(data.shiftBonus) > 0) {
    builder.text(padLine('Shift Bonuses:', `PHP ${formatPhp(toPesos(data.shiftBonus))}`, cols));
  }
  if (toPesos(data.additions) > 0) {
    builder.text(padLine('Cutoff Additions:', `PHP ${formatPhp(toPesos(data.additions))}`, cols));
  }
  if (toPesos(data.deductions) > 0) {
    builder.text(padLine('Deductions:', `-PHP ${formatPhp(toPesos(data.deductions))}`, cols));
  }
  builder.line(divider('=', cols));

  builder.bold(true).doubleHeight(true);
  builder.text(padLine('NET PAY:', `PHP ${formatPhp(toPesos(data.netPay))}`, cols));
  builder.doubleHeight(false).bold(false);
  builder.line(divider('-', cols));

  const statusLine = data.paymentMethod
    ? `${data.payoutStatus || 'PAID'} (${data.paymentMethod}${data.paymentReference ? ` #${data.paymentReference}` : ''})`
    : String(data.payoutStatus || 'PENDING');
  builder.line(`STATUS: ${statusLine}`);
  builder.line('');
  builder.line('Received by: ___________________');
  builder.cut(true);

  return builder.toBytes();
}

/**
 * Builds BIR RMO 24-2023 Supplementary Void / Refund / Manual ATP Adjustment Slip.
 * Conspicuously prints "THIS DOCUMENT IS NOT VALID FOR CLAIM OF INPUT TAX."
 */
export function buildVoidAdjustmentSlipBytes(
  data: any,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();
  const bir = data.birProfile || {};

  builder.center();
  if (bir.registered_name) {
    builder.bold(true).line(sanitizeForEscPos(bir.registered_name)).bold(false);
  }
  if (bir.tin) {
    builder.line(`TIN: ${bir.tin}-${bir.branch_code || '00000'}`);
  }
  builder.line(divider('=', cols));
  builder
    .bold(true)
    .line(`*** ${String(data.adjustmentType || 'VOID').replace(/_/g, ' ')} SLIP ***`)
    .bold(false);
  builder.line(divider('-', cols));

  builder.left();
  builder
    .bold(true)
    .line(`ADJ #:      ${data.adjustmentNumber || 'ADJ-000001'}`)
    .bold(false);
  builder.line(`ORIG DOC #: ${data.originalReceiptNumber || 'N/A'}`);
  if (data.manualAtpInvoiceNo) {
    builder.line(`ATP INV #:  ${sanitizeForEscPos(data.manualAtpInvoiceNo)}`);
  }
  builder.line(`DATE:       ${data.timestamp || formatDateTime(new Date().toISOString())}`);
  builder.line(`APPROVER:   ${cleanStaffName(data.approvedByName || 'Manager')}`);
  builder.line(divider('-', cols));
  builder.text(padLine('ADJUSTED AMOUNT:', `PHP ${formatPhp(toPesos(data.amount))}`, cols));
  if (toPesos(data.vatableSales) > 0) {
    builder.text(padLine('  VATable Sales:', formatPhp(toPesos(data.vatableSales)), cols));
    builder.text(padLine('  12% VAT:', formatPhp(toPesos(data.vatAmount)), cols));
  }
  if (toPesos(data.vatExemptSales) > 0) {
    builder.text(padLine('  VAT-Exempt:', formatPhp(toPesos(data.vatExemptSales)), cols));
  }
  builder.line(`REASON: ${sanitizeForEscPos(data.reason || 'Manager Void')}`);
  builder.line(divider('-', cols));
  builder.center();
  if (data.validationSeal) {
    builder.bold(true).line(`SEAL: ${data.validationSeal}`).bold(false);
  }
  builder.bold(true).line(SUPPLEMENTARY_INPUT_TAX_DISCLAIMER).bold(false);
  builder.cut(true);

  return builder.toBytes();
}
