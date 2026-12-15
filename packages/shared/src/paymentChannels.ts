export type DigitalTenderKind = 'gcash' | 'bank_transfer';
export type DigitalChannelBucket = 'gcash' | 'bank_transfer' | 'other';

/**
 * Classifies a stored `payment_channel` string into `gcash`, `bank_transfer`, or `other`.
 * Preserves legacy/ambiguous strings (e.g., NULL, 'GCash / QR', 'Maya', 'Digital Wallet')
 * in `'other'` so historical totals are never retroactively misattributed.
 */
export function classifyDigitalChannel(channel?: string | null): DigitalChannelBucket {
  const raw = String(channel || '')
    .trim()
    .toLowerCase();
  if (!raw) return 'other';

  const isAmbiguousLegacy = raw.includes('/') && raw.includes('gcash');
  if (isAmbiguousLegacy) return 'other';

  if (raw.includes('gcash') && !raw.includes('bank') && !raw.includes('maya')) {
    return 'gcash';
  }

  if (
    raw.includes('bank') ||
    raw.includes('transfer') ||
    raw.includes('qrph') ||
    raw.includes('bpi') ||
    raw.includes('bdo') ||
    raw.includes('unionbank') ||
    raw.includes('instapay') ||
    raw.includes('pesonet') ||
    raw.includes('metrobank') ||
    raw.includes('rcbc') ||
    raw.includes('landbank') ||
    raw.includes('chinabank') ||
    raw.includes('pnb') ||
    raw.includes('security bank')
  ) {
    return 'bank_transfer';
  }

  return 'other';
}

/**
 * Filters configured QR channels to match the selected digital tender kind.
 */
export function filterQrChannelsForTender<T extends { name: string; channel_code?: string }>(
  channels: T[],
  kind: DigitalTenderKind
): T[] {
  return channels.filter((ch) => {
    const label = `${ch.name || ''} ${ch.channel_code || ''}`.toLowerCase();
    const isGcash = label.includes('gcash') && !label.includes('bank') && !label.includes('/');
    return kind === 'gcash' ? isGcash : !isGcash;
  });
}

/**
 * Builds the canonical `payment_channel` value saved to `payments` and `print_jobs`.
 */
export function buildDigitalPaymentChannel(
  kind: DigitalTenderKind,
  selectedChannelName?: string | null
): string {
  const trimmed = String(selectedChannelName || '').trim();
  if (kind === 'gcash') {
    if (!trimmed || /^gcash(\s*qr)?$/i.test(trimmed)) {
      return 'GCash';
    }
    return trimmed;
  }

  if (!trimmed || /^bank\s*transfer(\s*\(qr\))?$/i.test(trimmed)) {
    return 'Bank Transfer (QR)';
  }

  if (/^bank\s*transfer\s*\(qr\)\s*-/i.test(trimmed)) {
    return trimmed;
  }

  return `Bank Transfer (QR) - ${trimmed}`;
}

/**
 * Formats a payment method + channel for Checks History, Live Receipt Mockup,
 * ESC/POS Thermal Receipts, Reprints, and Excel Exports without duplicating "QR".
 */
export function formatPaymentTenderLabel(params: {
  paymentMethod?: string | null;
  paymentChannel?: string | null;
  uppercase?: boolean;
}): string {
  const { paymentMethod, paymentChannel, uppercase = true } = params;
  const method = String(paymentMethod || 'CASH')
    .trim()
    .toUpperCase();
  const channel = String(paymentChannel || '').trim();

  let label: string;
  if (channel) {
    label = channel;
  } else if (method === 'DIGITAL_WALLET') {
    label = 'Digital Wallet';
  } else if (method === 'GCASH') {
    label = 'GCash';
  } else if (method === 'BANK_TRANSFER') {
    label = 'Bank Transfer (QR)';
  } else {
    label = method.replace(/_/g, ' ');
  }

  return uppercase ? label.toUpperCase() : label;
}
