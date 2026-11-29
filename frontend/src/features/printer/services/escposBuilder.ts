/**
 * Browser-Native Binary ESC/POS Ticket & Receipt Builder
 * Optimized for Monk's Dream Jazz Bar and Cafe 80mm Thermal Hardware.
 * Uses standard browser Uint8Array and TextEncoder - zero external Node dependencies.
 */

import { getMonksDreamLogoRasterBytes, ThermalPaperWidth } from '../assets/logoRasterBytes';
import { EscPosBuilder, ESCPOS } from './escposEngine';
import {
  cleanStaffName,
  toPesos,
  formatPhp,
  padLine,
  divider,
  formatDateTime,
  formatItemLine,
  formatItemBreakdownLine,
  formatModifierLine,
  resolveDiscountReceiptLabel,
  sanitizeForEscPos,
} from './escposFormatters';
import { aggregateReceiptItems, VENUE_RECEIPT_CONFIG } from './receiptItemAggregator';
import { SUPPLEMENTARY_INPUT_TAX_DISCLAIMER } from '@monks/shared';

export { EscPosBuilder, ESCPOS };
export { aggregateReceiptItems, VENUE_RECEIPT_CONFIG };
export * from './escposSpecialSlips';

/**
 * Builds standard 80mm or 57mm ESC/POS Customer Receipt for Monk's Dream Jazz Bar and Cafe
 */
export function buildReceiptBytes(
  data: any,
  shouldKickDrawer: boolean = false,
  paperWidth: ThermalPaperWidth = '57mm'
): Uint8Array {
  const is57mm = paperWidth === '57mm' || paperWidth === '58mm';
  const cols = is57mm ? 32 : 48;
  const builder = new EscPosBuilder();

  builder.center();
  if (data.isReprint) {
    const reprintNo = Number(data.reprintNumber || 1);
    builder.bold(true).line(`*** REPRINT #${reprintNo} / DUPLICATE ***`).bold(false).line();
  }

  // 1. Bitonal High-Contrast Graphic Logo Lockup (Brand Typography + Jazz Emblem)
  const logoBytes = getMonksDreamLogoRasterBytes(paperWidth);
  if (logoBytes && logoBytes.length > 0) {
    builder.center().imageRaster(logoBytes).feed(1);
  } else {
    // Fallback if bitmap is unavailable
    builder.bold(true).doubleHeight(true).line("MONK'S DREAM").doubleHeight(false);
  }

  const birProfile = data.birProfile || {};
  const isBirOfficial = Boolean(data.isBirOfficial || birProfile.bir_accreditation_mode);
  const docType = String(data.documentType || data.document_type || 'RECEIPT').toUpperCase();
  const isCompDoc = docType === 'COMP';

  // 2. Business Header
  if (isBirOfficial) {
    builder
      .bold(true)
      .line(sanitizeForEscPos(birProfile.registered_name || "MONK'S DREAM JAZZ BAR & CAFE"))
      .bold(false);
    if (birProfile.business_style) {
      builder.line(sanitizeForEscPos(birProfile.business_style));
    }
    builder.line(sanitizeForEscPos(birProfile.business_address || 'Metro Manila, Philippines'));
    const tinPrefix = birProfile.tax_regime === 'NON_VAT' ? 'NON VAT REG TIN' : 'VAT REG TIN';
    builder.line(
      `${tinPrefix}: ${birProfile.tin || '000-000-000'}-${birProfile.branch_code || '00000'}`
    );
    builder.line(`MIN: ${birProfile.min_number || 'MIN-PENDING'}`);
    builder.line(`SN: ${birProfile.machine_serial_no || 'SN-PENDING'}`);
    builder.line(divider('-', cols));
    builder
      .bold(true)
      .line(
        isCompDoc
          ? '*** COMPLIMENTARY SLIP ***'
          : docType === 'OR'
            ? '*** OFFICIAL RECEIPT ***'
            : '*** SALES INVOICE ***'
      )
      .bold(false);
  } else {
    builder.bold(true).line('Jazz Cafe and Bar').bold(false);
    builder.line('Craft Cocktails & Fine Jazz');
    if (is57mm) {
      builder.line('Mobile: +63 917 833 3445');
      builder.line('IG/FB: @monksdreamjazz');
    } else {
      builder.line('Mobile: +63 917 833 3445 | IG/FB: @monksdreamjazz');
    }
  }
  builder.line(divider('-', cols));

  // 3. Metadata Section
  builder.left();
  const receiptNo =
    data.receiptNumber ||
    data.receipt_number ||
    data.checkNumber ||
    `MD-${(data.paymentId || data.id || '001').slice(0, 8).toUpperCase()}`;

  const docLabel = isCompDoc ? 'COMP #' : isBirOfficial ? `${docType} #` : 'RECEIPT #';
  builder.bold(true).line(`${docLabel}: ${receiptNo}`).bold(false);
  if (isBirOfficial && !isCompDoc && data.resetCounter !== undefined) {
    builder.line(`RESET #: ${String(data.resetCounter).padStart(2, '0')}`);
  }
  const billNo = data.billNumber || data.bill_number;
  if (billNo) {
    builder.line(`BILL #:    ${billNo}`);
  }
  builder.line(`DATE:    ${formatDateTime(data.settledAt || data.timestamp)}`);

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

  const staff = cleanStaffName(data.cashierName || data.waiterName || data.staff_name);
  if (is57mm) {
    builder.line(`STAFF:   ${staff}`);
  } else {
    builder.line(`STAFF:   ${staff.padEnd(16)} TERMINAL: TILL-1`);
  }
  builder.line(divider('=', cols));

  // 4. Items Table Header
  builder
    .bold(true)
    .text(padLine('QTY  DESCRIPTION', 'AMOUNT (PHP)', cols))
    .bold(false);
  builder.line(divider('=', cols));

  // 5. Line Items (Aggregated across rounds)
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
      ? item.modifiers.reduce((sum, mod) => {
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

  // 6. Financial Summary & Totals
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
  const computedVatRelief =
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
  const totalDiscount = toPesos(rawDiscount + computedVatRelief);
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

  if (isBirOfficial && !isCompDoc) {
    builder.line(divider('-', cols));
    builder.line('TAX & STATUTORY BREAKDOWN:');
    builder.text(padLine('  VATable Sales:', formatPhp(toPesos(data.vatableSales || 0)), cols));
    builder.text(padLine('  12% VAT Amount:', formatPhp(toPesos(data.vatAmount || 0)), cols));
    builder.text(padLine('  VAT-Exempt Sales:', formatPhp(rawVatExempt), cols));
    builder.text(
      padLine('  Zero-Rated Sales:', formatPhp(toPesos(data.zeroRatedSales || 0)), cols)
    );
  }

  if (isBirOfficial && (data.buyerName || data.buyerTin || data.buyerAddress)) {
    builder.line(divider('-', cols));
    builder.line(`BUYER: ${sanitizeForEscPos(data.buyerName || 'CASH CUSTOMER')}`);
    if (data.buyerTin) builder.line(`TIN:   ${sanitizeForEscPos(data.buyerTin)}`);
    if (data.buyerBusinessStyle)
      builder.line(`STYLE: ${sanitizeForEscPos(data.buyerBusinessStyle)}`);
    if (data.buyerAddress) builder.line(`ADDR:  ${sanitizeForEscPos(data.buyerAddress)}`);
  }

  // Bold Grand Total
  builder.line(divider('=', cols));
  builder.bold(true).doubleHeight(true);
  const total = toPesos(explicitTotal ?? Math.max(0, netAfterDiscount + corkage + serviceCharge));
  const totalLabel = is57mm ? 'TOTAL DUE:' : 'TOTAL AMOUNT DUE:';
  builder.text(padLine(totalLabel, `PHP ${formatPhp(total)}`, cols));
  builder.doubleHeight(false).bold(false);
  builder.line(divider('=', cols));

  // 7. Payment Tendered & Change
  const paymentMethod = (data.paymentMethod || data.payment_method || 'CASH').toUpperCase();
  const tenders = data.tenders || data.tenderBreakdown || data.tender_breakdown;
  const isSplit = paymentMethod === 'SPLIT' || (Array.isArray(tenders) && tenders.length > 0);

  if (isSplit && Array.isArray(tenders) && tenders.length > 0) {
    const splitLabel = is57mm ? 'PAYMENT (SPLIT):' : 'PAYMENT BREAKDOWN (SPLIT):';
    builder.text(padLine(splitLabel, `PHP ${formatPhp(total)}`, cols));
    for (const t of tenders) {
      const rawMethod = String(t.method || t.payment_method || t.paymentMethod || '').toLowerCase();
      const amt = toPesos(t.amount);
      if (rawMethod === 'cash') {
        builder.text(padLine('  CASH:', `PHP ${formatPhp(amt)}`, cols));
        const tTendered = toPesos(t.tendered);
        if (tTendered > amt) {
          builder.text(padLine('    Tendered:', `PHP ${formatPhp(tTendered)}`, cols));
          const tChange = toPesos(t.change ?? tTendered - amt);
          builder.text(padLine('    Change:', `PHP ${formatPhp(tChange)}`, cols));
        }
      } else if (rawMethod === 'digital_wallet' || rawMethod === 'wallet' || rawMethod === 'qr') {
        const chan = (t.channel || t.paymentChannel || t.payment_channel || 'Wallet').toUpperCase();
        const ref = t.referenceNumber || t.reference_number;
        const refLabel = ref ? ` [Ref: ${ref}]` : '';
        builder.text(padLine(`  ${chan}${refLabel}:`, `PHP ${formatPhp(amt)}`, cols));
      } else if (rawMethod === 'card') {
        const last4 = t.last4Digits || t.last4_digits;
        const cardLabel = last4 ? `CARD [**** ${last4}]` : 'CARD';
        builder.text(padLine(`  ${cardLabel}:`, `PHP ${formatPhp(amt)}`, cols));
      } else if (rawMethod === 'comp') {
        const reason = t.reason || t.notes;
        const compLabel = reason ? `COMP [${reason}]` : 'COMPLIMENTARY';
        builder.text(padLine(`  ${compLabel}:`, `PHP ${formatPhp(amt)}`, cols));
      } else {
        builder.text(padLine(`  ${rawMethod.toUpperCase()}:`, `PHP ${formatPhp(amt)}`, cols));
      }
    }
  } else {
    const paymentChannel = data.paymentChannel || data.payment_channel;
    const paymentLabel = paymentChannel ? `${paymentChannel.toUpperCase()} QR` : paymentMethod;
    builder.text(padLine('PAYMENT METHOD:', paymentLabel, cols));

    const refNo = data.referenceNumber || data.reference_number;
    if (refNo) {
      builder.text(padLine('REFERENCE NO:', `#${refNo}`, cols));
    }

    const tendered = toPesos(data.tendered || total);
    const change = toPesos(
      data.change || (paymentMethod === 'CASH' ? Math.max(0, tendered - total) : 0)
    );

    if (paymentMethod === 'CASH') {
      builder.text(padLine('CASH TENDERED:', `PHP ${formatPhp(tendered)}`, cols));
      builder.text(padLine('CHANGE DUE:', `PHP ${formatPhp(change)}`, cols));
    } else {
      builder.text(padLine('AMOUNT PAID:', `PHP ${formatPhp(total)}`, cols));
    }
  }

  // 8. Statutory SC / PWD / NAAC / Solo Parent signature block
  const seniorId = data.seniorPwdId || data.senior_pwd_id;
  const seniorName = data.seniorPwdName || data.senior_pwd_name;
  const beneficiaryTin = data.beneficiaryTin || data.beneficiary_tin;
  const discountType = (data.discountType || data.discount_type || '').toUpperCase();

  if (
    seniorId ||
    discountType === 'SENIOR_CITIZEN' ||
    discountType === 'PWD' ||
    discountType === 'NAAC' ||
    discountType === 'SOLO_PARENT'
  ) {
    builder.line(divider('-', cols));
    builder.line(is57mm ? 'BENEFICIARY ACKNOWLEDGMENT:' : 'STATUTORY BENEFICIARY ACKNOWLEDGMENT:');
    if (discountType === 'PWD') {
      builder.line('Type:      PERSON WITH DISABILITY (PWD)');
    } else if (discountType === 'NAAC') {
      builder.line('Type:      ATHLETE / COACH (NAAC)');
    } else if (discountType === 'SOLO_PARENT') {
      builder.line('Type:      SOLO PARENT (RA 11861)');
    } else {
      builder.line('Type:      SENIOR CITIZEN (OSCA)');
    }
    const idPad = is57mm ? '________________' : '_________________________________';
    const namePad = is57mm ? '________________' : '_________________________________';
    builder.line(`ID Number: ${seniorId || idPad}`);
    if (beneficiaryTin) {
      builder.line(`TIN:       ${sanitizeForEscPos(beneficiaryTin)}`);
    }
    builder.line(`Name:      ${seniorName ? String(seniorName).toUpperCase() : namePad}`);
    builder.line(`Signature: ${idPad}`);
  }

  // 9. Footer & Validation Seal
  builder.line(divider('-', cols));
  builder.center();
  if (data.validationSeal) {
    builder.bold(true).line(`SEAL: ${data.validationSeal}`).bold(false);
  }
  if (isCompDoc) {
    builder.bold(true).line(SUPPLEMENTARY_INPUT_TAX_DISCLAIMER).bold(false);
  } else if (isBirOfficial) {
    builder.line(sanitizeForEscPos(birProfile.supplier_name || "Monk's Dream POS Systems"));
    if (birProfile.supplier_address) builder.line(sanitizeForEscPos(birProfile.supplier_address));
    builder.line(
      `TIN: ${birProfile.supplier_tin || '000-000-000'}-${birProfile.supplier_branch_code || '00000'}`
    );
    builder.line(`ACC #: ${birProfile.accreditation_no || 'ACC-PENDING'}`);
    builder.line(`PTU #: ${birProfile.ptu_no || 'PTU-PENDING'}`);
    if (birProfile.ptu_date_issued) builder.line(`DATE ISSUED: ${birProfile.ptu_date_issued}`);
    builder.bold(true).line('THIS SERVES AS A SALES INVOICE').bold(false);
  } else {
    builder.bold(true).line('THIS IS NOT AN OFFICIAL RECEIPT').line('YET').bold(false);
  }

  if (shouldKickDrawer) {
    const tenders = data.tenders || data.tenderBreakdown || data.tender_breakdown;
    const hasCashTender =
      Array.isArray(tenders) &&
      tenders.some((t: any) => {
        const m = String(t.method || t.payment_method || t.paymentMethod || '').toLowerCase();
        return m === 'cash' && Number(t.amount || 0) > 0;
      });

    if (paymentMethod === 'CASH' || hasCashTender) {
      builder.kickDrawer();
    }
  }

  builder.cut(true);

  return builder.toBytes();
}

/**
 * Builds standalone Cash Drawer Kick ESC/POS byte sequence
 */
export function buildCashDrawerKickBytes(): Uint8Array {
  const builder = new EscPosBuilder();
  builder.kickDrawer();
  return builder.toBytes();
}
