import { classifyDigitalChannel } from '@monks/shared';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';
import { printerApi } from '@/features/printer/data/printer.api';

export interface CashlessMetrics {
  totalCashless: number;
  count: number;
  gcashTotal: number;
  gcashCount: number;
  mayaTotal: number;
  mayaCount: number;
  qrphTotal: number;
  qrphCount: number;
  cardTotal: number;
  cardCount: number;
}

export const computeCashlessMetrics = (transactions: SettledCheckItem[]): CashlessMetrics => {
  let totalCashless = 0;
  let cashlessTxCount = 0;
  let gcashTotal = 0;
  let gcashCount = 0;
  let mayaTotal = 0;
  let mayaCount = 0;
  let qrphTotal = 0;
  let qrphCount = 0;
  let cardTotal = 0;
  let cardCount = 0;

  const classifyAndAccumulate = (method: string, ch: string, amt: number) => {
    if (amt <= 0) return false;
    if (method === 'CASH' || method === 'COMP' || ch === 'CASH' || ch === 'COMP') return false;
    totalCashless += amt;
    if (method === 'CARD' || ch === 'CARD') {
      cardTotal += amt;
      cardCount++;
      return true;
    }
    const bucket = classifyDigitalChannel(ch);
    if (bucket === 'gcash') {
      gcashTotal += amt;
      gcashCount++;
    } else if (bucket === 'bank_transfer') {
      qrphTotal += amt;
      qrphCount++;
    } else {
      mayaTotal += amt;
      mayaCount++;
    }
    return true;
  };

  for (const tx of transactions) {
    if (Array.isArray(tx.tenders) && tx.tenders.length > 0) {
      let hasCashlessPart = false;
      for (const t of tx.tenders) {
        const method = String(t.method || '').toUpperCase();
        const ch = (t.channel || t.method || '').toUpperCase();
        if (classifyAndAccumulate(method, ch, t.amount || 0)) {
          hasCashlessPart = true;
        }
      }
      if (hasCashlessPart) cashlessTxCount++;
      continue;
    }

    const amt = tx.total || 0;
    const method = String(tx.paymentMethod || '').toUpperCase();
    const ch = (tx.paymentChannel || tx.paymentMethod || '').toUpperCase();
    if (classifyAndAccumulate(method, ch, amt)) {
      cashlessTxCount++;
    }
  }

  return {
    totalCashless,
    count: cashlessTxCount,
    gcashTotal,
    gcashCount,
    mayaTotal,
    mayaCount,
    qrphTotal,
    qrphCount,
    cardTotal,
    cardCount,
  };
};

const matchesCashlessChannel = (
  method: string | undefined,
  channel: string | undefined,
  selectedChannel: string
): boolean => {
  const chName = (channel || method || '').toLowerCase();
  const upperMethod = String(method || '').toUpperCase();
  if (selectedChannel === 'GCash') {
    return chName.includes('gcash') || classifyDigitalChannel(channel || method) === 'gcash';
  }
  if (selectedChannel === 'Maya') {
    return (
      chName.includes('maya') ||
      (upperMethod === 'DIGITAL' && classifyDigitalChannel(channel || method) === 'other')
    );
  }
  if (selectedChannel === 'Bank Transfer') {
    return (
      chName.includes('bank') ||
      chName.includes('transfer') ||
      classifyDigitalChannel(channel || method) === 'bank_transfer'
    );
  }
  if (selectedChannel === 'QRPH') {
    return chName.includes('qrph') || chName.includes('qr') || chName.includes('bpi');
  }
  if (selectedChannel === 'CARD') {
    return upperMethod === 'CARD' || chName.includes('card');
  }
  if (selectedChannel === 'COMP') {
    return upperMethod === 'COMP' || chName.includes('comp');
  }
  return true;
};

export const filterCashlessTransactions = (
  transactions: SettledCheckItem[],
  selectedChannel: string,
  searchQuery: string
): SettledCheckItem[] => {
  const q = searchQuery.trim().toLowerCase();

  return transactions.filter((tx) => {
    const hasTenders = Array.isArray(tx.tenders) && tx.tenders.length > 0;

    if (selectedChannel !== 'ALL') {
      if (hasTenders) {
        const anyLegMatches = tx.tenders!.some((leg) =>
          matchesCashlessChannel(leg.method, leg.channel, selectedChannel)
        );
        if (!anyLegMatches) return false;
      } else if (!matchesCashlessChannel(tx.paymentMethod, tx.paymentChannel, selectedChannel)) {
        return false;
      }
    }

    if (q) {
      const refMatch = tx.referenceNumber?.toLowerCase().includes(q);
      const checkMatch = tx.checkNumber.toLowerCase().includes(q);
      const guestMatch = tx.guestName.toLowerCase().includes(q);
      const tableMatch = tx.tableOrRef.toLowerCase().includes(q);
      const cashierMatch = tx.cashierName.toLowerCase().includes(q);
      const channelMatch = (tx.paymentChannel || tx.paymentMethod || '').toLowerCase().includes(q);
      const tenderLegMatch =
        hasTenders &&
        tx.tenders!.some(
          (leg) =>
            leg.referenceNumber?.toLowerCase().includes(q) ||
            (leg.channel || '').toLowerCase().includes(q) ||
            (leg.method || '').toLowerCase().includes(q)
        );
      return (
        Boolean(refMatch) ||
        checkMatch ||
        guestMatch ||
        tableMatch ||
        cashierMatch ||
        channelMatch ||
        Boolean(tenderLegMatch)
      );
    }

    return true;
  });
};

export const reprintCustomerCheck = async (chk: SettledCheckItem): Promise<void> => {
  const receiptPayload = {
    receiptNumber: chk.checkNumber.replace('#', ''),
    paymentId: chk.paymentId,
    tableNumber: chk.tableOrRef.includes('Table')
      ? parseInt(chk.tableOrRef.replace(/\D/g, ''), 10)
      : undefined,
    tabName: chk.guestName,
    waiterName: chk.cashierName,
    items: chk.items.map((i) => ({
      name: i.name,
      quantity: i.quantity,
      price: i.unitPrice,
      total: i.subtotal,
      modifiers: i.modifiers,
      notes: i.notes,
    })),
    subtotal: chk.subtotal,
    corkageFee: chk.corkageFee,
    corkageAmount: chk.corkageFee,
    discount: chk.discountAmount,
    discountAmount: chk.discountAmount,
    serviceCharge: chk.serviceCharge,
    vatableSales: chk.auditVatableSales ?? chk.vatableSales,
    vatAmount: chk.auditVatAmount ?? chk.vatAmount,
    vatExemptSales: chk.auditVatExemptSales ?? chk.vatExemptSales ?? 0,
    discountType: chk.discountType,
    seniorPwdId: chk.seniorPwdId,
    seniorPwdName: chk.seniorPwdName,
    operatingMode: chk.operatingMode,
    total: chk.total,
    tendered: chk.total,
    change: 0,
    paymentMethod: chk.paymentMethod,
    paymentChannel: chk.paymentChannel,
    referenceNumber: chk.referenceNumber,
    tenders: chk.tenders,
    timestamp: chk.settledAt || new Date().toISOString(),
    isReprint: true,
  };

  await (printerApi as any).reprintJob({
    id: chk.paymentId,
    job_type: 'CUSTOMER_RECEIPT',
    receipt_data: receiptPayload,
    status: 'PENDING',
    created_at: new Date().toISOString(),
    printed_at: null,
  });
};
