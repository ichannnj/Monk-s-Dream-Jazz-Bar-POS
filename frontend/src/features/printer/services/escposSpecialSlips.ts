import { ACCOUNTING_LABELS, VENUE_BRAND } from '@monks/shared';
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

  builder.line(divider('=', cols)).center().line("Monk's Dream Jazz Bar - Expediter").cut(true);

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

  const fit = (text: string) => sanitizeForEscPos(text).slice(0, cols);
  const fitPad = (left: string, right: string) => {
    const safeRight = sanitizeForEscPos(right);
    const maxLeft = Math.max(1, cols - safeRight.length - 1);
    const safeLeft = sanitizeForEscPos(left).slice(0, maxLeft);
    return padLine(safeLeft, safeRight, cols);
  };
  const money = (val: unknown) => formatPhp(toPesos(val));

  const type = (reading.reading_type || 'X_READING').toUpperCase();
  const readingNum = reading.z_number || reading.y_number || reading.reading_number;
  const title =
    type === 'Z_READING'
      ? `Z-READING${readingNum ? ` #${readingNum}` : ''}`
      : type === 'Y_READING'
        ? `Y-HANDOVER${readingNum ? ` #${readingNum}` : ''}`
        : 'MID-SHIFT X-READING';

  builder.center();
  const logoBytes = getMonksDreamLogoRasterBytes(paperWidth);
  if (logoBytes && logoBytes.length > 0) {
    builder.imageRaster(logoBytes).feed(1);
    builder.bold(true).line(VENUE_BRAND.thermalHeaderLines[1]).bold(false);
  } else {
    builder
      .doubleHeight(true)
      .bold(true)
      .line(VENUE_BRAND.thermalHeaderLines[0])
      .line(VENUE_BRAND.thermalHeaderLines[1])
      .doubleHeight(false)
      .bold(false);
  }
  builder.bold(true).line(fit(title)).bold(false);
  builder.line(divider('-', cols));

  builder.left();
  const scopeLabel = (reading.drawer_target || reading.scope || 'Consolidated').toUpperCase();
  const staffName =
    reading.outgoing_staff_name || reading.performed_by_name || reading.staff_name || 'Manager';
  const genTime = new Date(
    reading.closed_at || reading.generated_at || reading.created_at || Date.now()
  ).toLocaleString('en-US', { dateStyle: 'short', timeStyle: 'short' });

  builder.line(fit(`Scope: ${scopeLabel} TILL`));
  builder.line(fit(`Staff: ${staffName}`));
  if (type === 'Y_READING' && reading.incoming_staff_name) {
    builder.line(fit(`In:    ${reading.incoming_staff_name}`));
  }
  builder.line(fit(`Date:  ${genTime}`));
  if (reading.first_receipt_no && reading.last_receipt_no) {
    builder.line(fit(`Checks: ${reading.first_receipt_no}-${reading.last_receipt_no}`));
  }
  if (reading.transaction_count !== undefined) {
    builder.text(fitPad('Settled Tabs:', `${reading.transaction_count || 0}`));
  }
  builder.line(divider('=', cols));

  const gross = toPesos(reading.gross_sales || 0);
  const discounts = toPesos(reading.discount_total ?? reading.discounts ?? 0);
  const sc = toPesos(reading.service_charge ?? reading.service_charge_total ?? 0);
  const netSales = toPesos(reading.net_sales ?? gross - discounts);

  builder.text(
    fitPad(is57mm ? 'GROSS (VAT-INC):' : ACCOUNTING_LABELS.thermal.grossSalesVatInc, money(gross))
  );
  if (discounts > 0) {
    builder.text(
      fitPad(
        is57mm ? 'DISCOUNTS/COMPS:' : ACCOUNTING_LABELS.thermal.discountsAndComps,
        `-${money(discounts)}`
      )
    );
  }
  builder.line(divider('-', cols));
  builder.bold(true);
  builder.text(
    fitPad(
      is57mm ? 'TOTAL SALES:' : ACCOUNTING_LABELS.thermal.totalSalesVatInc,
      `PHP ${money(netSales)}`
    )
  );
  builder.bold(false);

  const cafeNet = toPesos(reading.cafe_sales ?? reading.cafe_net_sales ?? 0);
  const eventNet = toPesos(reading.event_sales ?? reading.event_net_sales ?? 0);
  if (cafeNet > 0 || eventNet > 0) {
    builder.text(
      fitPad(is57mm ? '  Cafe Sales:' : ACCOUNTING_LABELS.thermal.cafeSalesVatInc, money(cafeNet))
    );
    builder.text(
      fitPad(
        is57mm ? '  Event Sales:' : ACCOUNTING_LABELS.thermal.eventSalesVatInc,
        money(eventNet)
      )
    );
  }

  builder.line(divider('-', cols));
  builder.text(
    fitPad(is57mm ? 'SVC CHG (10%):' : ACCOUNTING_LABELS.thermal.serviceCharge10, money(sc))
  );

  const doorBand = toPesos(reading.door_charge_band_share ?? 0);
  const doorVenue = toPesos(reading.door_charge_venue_share ?? 0);
  if (toPesos(reading.door_charge_gross ?? 0) > 0 || doorBand > 0 || doorVenue > 0) {
    builder.text(
      fitPad(
        is57mm ? '  Band DC Share:' : ACCOUNTING_LABELS.thermal.doorChargeBandShare,
        money(doorBand)
      )
    );
    builder.text(
      fitPad(
        is57mm ? '  Venue DC:' : ACCOUNTING_LABELS.thermal.doorChargeVenueShare,
        money(doorVenue)
      )
    );
  }

  builder.line(fit('TAX BREAKDOWN:'));
  builder.text(fitPad('  VATable Sales:', money(reading.vatable_sales)));
  builder.text(fitPad('  VAT (12%):', money(reading.vat_amount)));
  builder.text(fitPad('  VAT-Exempt:', money(reading.vat_exempt_sales)));

  builder.line(divider('-', cols));
  builder.line(fit('PAYMENT TENDERS:'));
  builder.text(fitPad('  Cash:', money(reading.tender_cash)));
  builder.text(fitPad('  Card:', money(reading.tender_card)));
  if (toPesos(reading.tender_gcash ?? 0) > 0 || toPesos(reading.tender_bank_transfer ?? 0) > 0) {
    builder.text(fitPad('  GCash:', money(reading.tender_gcash ?? 0)));
    builder.text(fitPad('  Bank Transfer QR:', money(reading.tender_bank_transfer ?? 0)));
    if (toPesos(reading.tender_digital_other ?? 0) > 0) {
      builder.text(fitPad('  Other Digital:', money(reading.tender_digital_other ?? 0)));
    }
  } else {
    builder.text(fitPad('  Digital QR:', money(reading.tender_digital)));
  }
  builder.text(fitPad('  Delivery:', money(reading.tender_delivery)));
  builder.line(divider('-', cols));
  builder.bold(true);
  builder.text(fitPad('TOTAL TENDER:', `PHP ${money(reading.total_tender)}`));
  builder.bold(false);

  const deptList = Array.isArray(reading.department_breakdown) ? reading.department_breakdown : [];
  const voidCount = Number(reading.void_count || 0);
  const voidAmount = toPesos(reading.void_amount || 0);
  if (deptList.length > 0 || voidCount > 0) {
    builder.line(divider('-', cols));
    builder.line(fit('CATEGORY & VOID SUMMARY:'));
    for (const dept of deptList) {
      const catLabel = `  ${dept.category || 'Other'} (${dept.item_count || 0})`;
      builder.text(fitPad(catLabel, money(dept.gross_sales)));
    }
    if (voidCount > 0) {
      builder.text(fitPad(`  Voids (${voidCount}):`, money(voidAmount)));
    }
  }

  builder.line(divider('=', cols));
  builder.line(fit('CASH DRAWER RECONCILIATION:'));
  builder.text(fitPad('  Open Float:', money(reading.opening_float)));
  builder.text(fitPad('  (+) Cash:', money(reading.tender_cash)));
  builder.text(fitPad('  (+) Cash In:', money(reading.cash_in)));
  builder.text(fitPad('  (-) Petty Out:', `-${money(reading.cash_out)}`));
  builder.text(fitPad('  (-) Safe Drop:', `-${money(reading.safe_drops)}`));
  builder.line(divider('-', cols));

  const cashExpected = toPesos(reading.expected_cash);
  const cashCounted = toPesos(reading.counted_cash);
  const variance = toPesos(reading.variance);

  builder.bold(true);
  builder.text(fitPad('EXPECTED CASH:', `PHP ${money(cashExpected)}`));
  if (type !== 'X_READING' && reading.counted_cash !== undefined && reading.counted_cash !== null) {
    builder.text(fitPad('COUNTED CASH:', `PHP ${money(cashCounted)}`));
    const varPrefix = variance > 0 ? '+' : '';
    builder.text(fitPad('VARIANCE:', `${varPrefix}PHP ${money(variance)}`));
  }
  builder.bold(false);

  if (reading.notes && String(reading.notes).trim()) {
    builder.line(divider('-', cols));
    builder.line(fit(`Note: ${String(reading.notes).trim()}`));
  }

  builder.line(divider('-', cols));
  const sigUnderline = is57mm ? '____________________' : '______________________________';
  if (type === 'Y_READING') {
    builder.bold(true).line(fit('STAFF SHIFT HANDOVER')).bold(false);
    builder.line(fit(`Outgoing: ${staffName}`));
    builder.line(fit(`Sig:      ${sigUnderline}`));
    builder.feed(1);
    builder.line(fit(`Incoming: ${reading.incoming_staff_name || 'Incoming Staff'}`));
    builder.line(fit(`Sig:      ${sigUnderline}`));
    builder.cut(true);
  } else {
    builder
      .feed(2)
      .line(fit(`Staff Sig:  ${sigUnderline}`))
      .feed(1)
      .line(fit(`Mgr Sig:    ${sigUnderline}`))
      .cut(true);
  }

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
  if (is57mm) {
    builder.line('Mobile: +63 976 362 9048');
    builder.line('IG/FB: @monksdreamph');
  } else {
    builder.line('Mobile: +63 976 362 9048 | IG/FB: @monksdreamph');
  }
  builder.line(divider('-', cols));

  // 3. Bill Statement Banner
  builder
    .bold(true)
    .line('*** BILL STATEMENT ***')
    .line('*** PLEASE PAY AT CASHIER ***')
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
      builder.line(`CUSTOMER:     ${tabStr}`);
    } else {
      builder.line(`TABLE:   ${tableStr.padEnd(16)} CUSTOMER: ${tabStr}`);
    }
  } else {
    const tabStr = data.tabName || data.customerName || data.guestName || 'Takeout / Counter';
    builder.line(`CUSTOMER:     ${tabStr}`);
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
  const rawDiscType = String(data.discountType || data.discount_type || '').toUpperCase();
  const isSeniorPwdDisc = rawDiscType === 'SENIOR_CITIZEN' || rawDiscType === 'PWD';
  const explicitTotal = data.total ?? data.amount;
  const vatRelief =
    isSeniorPwdDisc &&
    rawVatExempt > 0 &&
    explicitTotal !== undefined &&
    toPesos(explicitTotal) >= 0
      ? Math.max(
          0,
          Math.min(
            subtotal,
            toPesos(subtotal + corkage + serviceCharge - rawDiscount - toPesos(explicitTotal))
          )
        )
      : isSeniorPwdDisc && rawVatExempt > 0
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

  /* 4-line BIR VAT Breakdown */
  let vatableVal = toPesos(data.vatableSales ?? data.vatable_sales ?? 0);
  let vatVal = toPesos(data.vatAmount ?? data.vat_amount ?? 0);
  const exemptVal = toPesos(data.vatExemptSales ?? data.vat_exempt_sales ?? 0);
  const zeroRatedVal = toPesos(data.zeroRatedSales ?? data.zero_rated_sales ?? 0);
  if (
    vatableVal === 0 &&
    vatVal === 0 &&
    exemptVal === 0 &&
    netAfterDiscount > 0 &&
    rawDiscType !== 'COMP'
  ) {
    vatableVal = toPesos(netAfterDiscount / 1.12);
    vatVal = toPesos(netAfterDiscount - vatableVal);
  }
  builder.line(divider('-', cols));
  builder.text(padLine('(V) VATable Sale:', formatPhp(vatableVal), cols));
  builder.text(padLine('12% VAT Amount:', formatPhp(vatVal), cols));
  builder.text(padLine('(E) VAT-Exempt Sale:', formatPhp(exemptVal), cols));
  builder.text(padLine('(Z) Zero-Rated Sale:', formatPhp(zeroRatedVal), cols));

  // Bold Total Amount Due
  builder.line(divider('=', cols));
  builder.bold(true).doubleHeight(true);
  const total = toPesos(explicitTotal ?? Math.max(0, netAfterDiscount + corkage + serviceCharge));
  const totalLabel = is57mm ? 'TOTAL DUE:' : 'TOTAL AMOUNT DUE:';
  builder.text(padLine(totalLabel, `PHP ${formatPhp(total)}`, cols));
  builder.doubleHeight(false).bold(false);
  builder.line(divider('=', cols));

  // 8. Item Count, Instructions & Closing
  const totalItemCount = items.reduce(
    (sum: number, it: any) => sum + Math.max(0, Number(it.quantity || 1)),
    0
  );
  builder.line(divider('-', cols));
  builder.text(padLine('Number of Items:', String(totalItemCount), cols));
  builder.line(divider('-', cols));
  builder.center();
  builder.bold(true).line('*** PLEASE PAY AT CASHIER ***').bold(false);
  builder.line(divider('-', cols));
  builder.bold(true).line('THIS IS NOT AN OFFICIAL RECEIPT').line('YET :>').bold(false);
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
