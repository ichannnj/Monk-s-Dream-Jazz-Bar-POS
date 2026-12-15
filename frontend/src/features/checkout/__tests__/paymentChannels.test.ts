import { describe, it, expect } from 'vitest';
import {
  classifyDigitalChannel,
  filterQrChannelsForTender,
  buildDigitalPaymentChannel,
  formatPaymentTenderLabel,
} from '@monks/shared';

describe('paymentChannels shared helpers', () => {
  it('classifies GCash, Bank Transfer (QR), and legacy/other channels accurately', () => {
    expect(classifyDigitalChannel('GCash')).toBe('gcash');
    expect(classifyDigitalChannel('GCash QR')).toBe('gcash');
    expect(classifyDigitalChannel('Bank Transfer (QR)')).toBe('bank_transfer');
    expect(classifyDigitalChannel('Bank Transfer (QR) - BPI')).toBe('bank_transfer');
    expect(classifyDigitalChannel('BPI QRPH')).toBe('bank_transfer');
    expect(classifyDigitalChannel('BDO')).toBe('bank_transfer');
    expect(classifyDigitalChannel('Maya')).toBe('other');
    expect(classifyDigitalChannel('GCash / QR')).toBe('other');
    expect(classifyDigitalChannel(null)).toBe('other');
  });

  it('filters QR channels by tender kind', () => {
    const channels = [
      { id: '1', name: 'GCash', channel_code: 'gcash' },
      { id: '2', name: 'BPI QRPH', channel_code: 'bpi_qrph' },
      { id: '3', name: 'BDO Bank Transfer', channel_code: 'bdo' },
    ];
    expect(filterQrChannelsForTender(channels, 'gcash').map((c) => c.name)).toEqual(['GCash']);
    expect(filterQrChannelsForTender(channels, 'bank_transfer').map((c) => c.name)).toEqual([
      'BPI QRPH',
      'BDO Bank Transfer',
    ]);
  });

  it('builds canonical payment_channel values without duplicating QR', () => {
    expect(buildDigitalPaymentChannel('gcash', 'GCash')).toBe('GCash');
    expect(buildDigitalPaymentChannel('gcash', null)).toBe('GCash');
    expect(buildDigitalPaymentChannel('bank_transfer', null)).toBe('Bank Transfer (QR)');
    expect(buildDigitalPaymentChannel('bank_transfer', 'Bank Transfer (QR)')).toBe(
      'Bank Transfer (QR)'
    );
    expect(buildDigitalPaymentChannel('bank_transfer', 'BPI')).toBe('Bank Transfer (QR) - BPI');
  });

  it('formats receipt and checks labels without duplicating QR and preserves legacy rows', () => {
    expect(
      formatPaymentTenderLabel({ paymentMethod: 'DIGITAL_WALLET', paymentChannel: 'GCash' })
    ).toBe('GCASH');
    expect(
      formatPaymentTenderLabel({
        paymentMethod: 'DIGITAL_WALLET',
        paymentChannel: 'Bank Transfer (QR)',
      })
    ).toBe('BANK TRANSFER (QR)');
    expect(
      formatPaymentTenderLabel({
        paymentMethod: 'DIGITAL_WALLET',
        paymentChannel: 'Bank Transfer (QR) - BPI',
      })
    ).toBe('BANK TRANSFER (QR) - BPI');
    expect(
      formatPaymentTenderLabel({ paymentMethod: 'DIGITAL_WALLET', paymentChannel: null })
    ).toBe('DIGITAL WALLET');
    expect(
      formatPaymentTenderLabel({ paymentMethod: 'DIGITAL_WALLET', paymentChannel: 'GCash / QR' })
    ).toBe('GCASH / QR');
  });
});
