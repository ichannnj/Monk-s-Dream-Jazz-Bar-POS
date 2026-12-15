import React from 'react';
import { View, Text } from 'react-native';
import { ACCOUNTING_LABELS, formatCurrency } from '@monks/shared';
import { AnimatedNumber, AnimatedProgressBar } from '@/features/shared';

interface TenderBreakdownData {
  cash: number;
  card: number;
  digital: number;
  gcash?: number;
  bankTransfer?: number;
  digitalOther?: number;
  delivery: number;
  total?: number;
}

interface PaymentTenderMixBarProps {
  data: TenderBreakdownData;
  bandDoorChargeShare?: number;
}

export const PaymentTenderMixBar: React.FC<PaymentTenderMixBarProps> = ({
  data,
  bandDoorChargeShare = 0,
}) => {
  const total = data.total || data.cash + data.card + data.digital + data.delivery;
  const gcashAmt = Number(data.gcash || 0);
  const bankAmt = Number(data.bankTransfer || 0);
  const digitalOtherAmt = Number(data.digitalOther || 0);
  const hasDigitalSplit = gcashAmt > 0 || bankAmt > 0;

  const cashPct = total > 0 ? (data.cash / total) * 100 : 0;
  const cardPct = total > 0 ? (data.card / total) * 100 : 0;
  const digitalPct = total > 0 ? (data.digital / total) * 100 : 0;
  const gcashPct = total > 0 ? (gcashAmt / total) * 100 : 0;
  const bankPct = total > 0 ? (bankAmt / total) * 100 : 0;
  const digitalOtherPct = total > 0 ? (digitalOtherAmt / total) * 100 : 0;
  const deliveryPct = total > 0 ? (data.delivery / total) * 100 : 0;

  const rows = [
    {
      label: 'Cash',
      amount: data.cash,
      pct: cashPct,
      dotClass: 'bg-[#1A1617]',
      pctClass: 'text-[#1A1617]',
    },
    ...(hasDigitalSplit
      ? [
          {
            label: 'GCash',
            amount: gcashAmt,
            pct: gcashPct,
            dotClass: 'bg-[#810021]',
            pctClass: 'text-[#810021]',
          },
          {
            label: 'Bank Transfer (QR)',
            amount: bankAmt,
            pct: bankPct,
            dotClass: 'bg-[#431721]',
            pctClass: 'text-[#1A1617]',
          },
          ...(digitalOtherAmt > 0
            ? [
                {
                  label: 'Other / Legacy Digital',
                  amount: digitalOtherAmt,
                  pct: digitalOtherPct,
                  dotClass: 'bg-[#706864]',
                  pctClass: 'text-[#706864]',
                },
              ]
            : []),
        ]
      : [
          {
            label: 'Digital / QR',
            amount: data.digital,
            pct: digitalPct,
            dotClass: 'bg-[#810021]',
            pctClass: 'text-[#810021]',
          },
        ]),
    {
      label: 'Card',
      amount: data.card,
      pct: cardPct,
      dotClass: 'bg-[#706864]',
      pctClass: 'text-[#706864]',
    },
    {
      label: 'Delivery',
      amount: data.delivery,
      pct: deliveryPct,
      dotClass: 'bg-[#8C857E]',
      pctClass: 'text-[#706864]',
    },
  ];

  return (
    <View className="flex-1 min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-6 overflow-hidden">
      {/* Header */}
      <View className="flex-row items-center justify-between mb-4 flex-wrap gap-3">
        <Text className="text-pos-lg font-bold text-[#1A1617]">Payment Tender Mix</Text>
        <AnimatedNumber
          value={total}
          prefix="₱"
          decimals={2}
          className="text-pos-md font-bold text-[#1A1617] tabular-nums"
        />
      </View>

      {/* Segmented Progress Bar */}
      <View className="h-2.5 w-full bg-[#EAE6DA] rounded-full overflow-hidden flex-row mb-4">
        {cashPct > 0 && (
          <AnimatedProgressBar
            percent={cashPct}
            className="h-full bg-[#1A1617]"
            accessibilityLabel={`Cash: ${cashPct.toFixed(1)}%`}
          />
        )}
        {hasDigitalSplit ? (
          <>
            {gcashPct > 0 && (
              <AnimatedProgressBar
                percent={gcashPct}
                className="h-full bg-[#810021]"
                accessibilityLabel={`GCash: ${gcashPct.toFixed(1)}%`}
              />
            )}
            {bankPct > 0 && (
              <AnimatedProgressBar
                percent={bankPct}
                className="h-full bg-[#431721]"
                accessibilityLabel={`Bank Transfer: ${bankPct.toFixed(1)}%`}
              />
            )}
            {digitalOtherPct > 0 && (
              <AnimatedProgressBar
                percent={digitalOtherPct}
                className="h-full bg-[#706864]"
                accessibilityLabel={`Other Digital: ${digitalOtherPct.toFixed(1)}%`}
              />
            )}
          </>
        ) : (
          digitalPct > 0 && (
            <AnimatedProgressBar
              percent={digitalPct}
              className="h-full bg-[#810021]"
              accessibilityLabel={`Digital: ${digitalPct.toFixed(1)}%`}
            />
          )
        )}
        {cardPct > 0 && (
          <AnimatedProgressBar
            percent={cardPct}
            className="h-full bg-[#706864]"
            accessibilityLabel={`Card: ${cardPct.toFixed(1)}%`}
          />
        )}
        {deliveryPct > 0 && (
          <AnimatedProgressBar
            percent={deliveryPct}
            className="h-full bg-[#8C857E]"
            accessibilityLabel={`Delivery: ${deliveryPct.toFixed(1)}%`}
          />
        )}
        {total === 0 && <View className="h-full w-full bg-[#E2DED6]" />}
      </View>

      {/* Flat Hairline Tender Rows */}
      <View className="divide-y divide-[#E2DED6]">
        {rows.map((row) => (
          <View
            key={row.label}
            className="py-2.5 flex-row items-center justify-between gap-3 flex-wrap"
          >
            <View className="flex-row items-center gap-2.5 min-w-[120px]">
              <View className={`w-2.5 h-2.5 rounded-full ${row.dotClass}`} />
              <Text className="text-base font-semibold text-[#1A1617]">{row.label}</Text>
            </View>
            <View className="flex-row items-center gap-4 shrink-0">
              <Text className={`text-base font-bold tabular-nums ${row.pctClass}`}>
                {row.pct.toFixed(1)}%
              </Text>
              <Text className="text-base font-bold text-[#1A1617] tabular-nums min-w-[100px] text-right">
                {formatCurrency(row.amount)}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Text className="mt-3 text-base text-[#706864]">
        {ACCOUNTING_LABELS.tenderTotalsIncludeScNote}
      </Text>
      {bandDoorChargeShare > 0 && (
        <View className="mt-2 pt-2.5 border-t border-[#E2DED6] space-y-1">
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-base font-semibold text-[#810021] flex-1">
              Less: Owed to Band (Door Charge)
            </Text>
            <Text className="text-base font-bold text-[#810021] tabular-nums shrink-0">
              -{formatCurrency(bandDoorChargeShare)}
            </Text>
          </View>
          <View className="flex-row items-center justify-between gap-3">
            <Text className="text-base font-bold text-[#1A1617] flex-1">
              {ACCOUNTING_LABELS.totalAmountDue}
            </Text>
            <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
              {formatCurrency(Math.max(0, total - bandDoorChargeShare))}
            </Text>
          </View>
          <Text className="text-base text-[#706864] pt-0.5">
            Note: Tender totals show all guest payments; band share (-
            {formatCurrency(bandDoorChargeShare)}) is deducted for{' '}
            {ACCOUNTING_LABELS.totalAmountDue}.
          </Text>
        </View>
      )}
    </View>
  );
};
