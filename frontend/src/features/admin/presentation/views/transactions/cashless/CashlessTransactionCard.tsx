import React from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import {
  Copy,
  Check,
  RotateCw,
  Sparkles,
  Coffee,
  ChevronDown,
  ChevronUp,
  User,
  Clock,
  QrCode,
  CreditCard,
  Building2,
} from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';

export interface CashlessTransactionCardProps {
  item: SettledCheckItem;
  isExpanded: boolean;
  copiedRef: string | null;
  reprintingId: string | null;
  isReadOnly?: boolean;
  onToggleExpand: () => void;
  onCopyRef: (ref: string) => void;
  onReprint: (item: SettledCheckItem) => void;
}

export const CashlessTransactionCard: React.FC<CashlessTransactionCardProps> = ({
  item,
  isExpanded,
  copiedRef,
  reprintingId,
  isReadOnly = false,
  onToggleExpand,
  onCopyRef,
  onReprint,
}) => {
  const isEvent = item.operatingMode === 'EVENT';
  const hasTenders = Array.isArray(item.tenders) && item.tenders.length > 0;
  const cashlessLegs = hasTenders
    ? item.tenders!.filter((t) => String(t.method || '').toUpperCase() !== 'CASH')
    : [];
  const isSplitTender =
    (hasTenders && item.tenders!.length > 1) ||
    String(item.paymentMethod || '').toUpperCase() === 'SPLIT';

  const cashlessTotalAmount =
    isSplitTender && cashlessLegs.length > 0
      ? cashlessLegs.reduce((sum, leg) => sum + (Number(leg.amount) || 0), 0)
      : item.total;

  const refChips: Array<{ ref: string; label?: string }> = [];
  if (cashlessLegs.length > 0) {
    for (const leg of cashlessLegs) {
      if (leg.referenceNumber) {
        refChips.push({ ref: leg.referenceNumber, label: leg.channel || leg.method });
      }
    }
  } else if (item.referenceNumber) {
    refChips.push({ ref: item.referenceNumber });
  }

  const getChannelBadge = (channel?: string, method?: string, key?: string) => {
    const label = channel || method || 'ONLINE';
    const upper = label.toUpperCase();

    let icon = <QrCode size={14} color="#1A1617" />;
    let text = label;

    if (upper.includes('GCASH')) {
      text = 'GCash';
    } else if (upper.includes('MAYA')) {
      text = 'Maya';
    } else if (upper.includes('QRPH') || upper.includes('BPI')) {
      text = 'QRPH';
    } else if (upper.includes('BANK')) {
      text = 'Bank Transfer';
      icon = <Building2 size={14} color="#1A1617" />;
    } else if (upper.includes('CARD')) {
      text = 'Card';
      icon = <CreditCard size={14} color="#1A1617" />;
    }

    return (
      <View
        key={key}
        className="flex-row items-center rounded-lg bg-[#F5F3EB] border border-[#E2DED6] px-2.5 py-1"
      >
        {icon}
        <Text className="ml-1.5 text-base font-bold text-[#1A1617]">{text}</Text>
      </View>
    );
  };

  return (
    <View className="mb-3 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
      {/* Top Row: Ref #, Channel, Amount, Mode */}
      <View className="flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <View className="flex-row flex-wrap items-center gap-2">
          {refChips.length > 0 ? (
            refChips.map((chip, idx) => (
              <Pressable
                key={`${chip.ref}-${idx}`}
                onPress={() => onCopyRef(chip.ref)}
                className="min-h-[48px] flex-row items-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] px-3 active:opacity-85"
                accessibilityLabel={`Reference Number ${chip.ref}. Tap to copy.`}
              >
                <Text className="text-base font-bold text-[#1A1617] tracking-wider font-mono tabular-nums">
                  REF #{chip.ref}
                </Text>
                {copiedRef === chip.ref ? (
                  <Check size={16} color="#810021" className="ml-2" />
                ) : (
                  <Copy size={16} color="#706864" className="ml-2" />
                )}
              </Pressable>
            ))
          ) : (
            <View className="rounded-lg bg-[#F5F3EB] border border-[#E2DED6] px-2.5 py-1">
              <Text className="text-base font-bold text-[#706864]">NO REF #</Text>
            </View>
          )}

          {isSplitTender && cashlessLegs.length > 0
            ? cashlessLegs.map((leg, idx) => getChannelBadge(leg.channel, leg.method, `leg-${idx}`))
            : getChannelBadge(item.paymentChannel, item.paymentMethod, 'single')}

          {isSplitTender ? (
            <View className="rounded-lg px-2.5 py-1 border border-[#810021]/30 bg-[#810021]/10">
              <Text className="text-base font-bold text-[#810021]">Split</Text>
            </View>
          ) : null}

          <View className="rounded-lg px-2.5 py-1 flex-row items-center border border-[#E2DED6] bg-[#F5F3EB]">
            {isEvent ? (
              <Sparkles size={14} color="#810021" />
            ) : (
              <Coffee size={14} color="#1A1617" />
            )}
            <Text className="ml-1.5 text-base font-bold text-[#1A1617]">
              {isEvent ? 'Event' : 'Cafe'}
            </Text>
          </View>
        </View>

        <View className="items-start sm:items-end">
          <Text className="text-xl font-black text-[#1A1617] tabular-nums">
            {formatCurrency(cashlessTotalAmount)}
          </Text>
          {isSplitTender && Math.abs(cashlessTotalAmount - item.total) > 0.005 ? (
            <Text className="text-base font-medium text-[#706864] tabular-nums">
              of {formatCurrency(item.total)} check
            </Text>
          ) : null}
        </View>
      </View>

      {/* Middle Row: Check Metadata */}
      <View className="mt-3 flex-row flex-wrap items-center gap-x-3 gap-y-1 border-t border-[#E2DED6] pt-2.5">
        <Text className="text-base font-bold text-[#1A1617]">{item.checkNumber}</Text>
        <Text className="text-base text-[#706864]">•</Text>
        <Text className="text-base font-semibold text-[#1A1617]">{item.guestName}</Text>
        <Text className="text-base text-[#706864]">•</Text>
        <Text className="text-base text-[#706864]">{item.tableOrRef}</Text>
        <Text className="text-base text-[#706864]">•</Text>
        <View className="flex-row items-center">
          <User size={16} color="#706864" />
          <Text className="ml-1.5 text-base text-[#706864]">{item.cashierName}</Text>
        </View>
        <Text className="text-base text-[#706864]">•</Text>
        <View className="flex-row items-center">
          <Clock size={16} color="#706864" />
          <Text className="ml-1.5 text-base text-[#706864] tabular-nums">
            {new Date(item.settledAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            })}{' '}
            {item.timestamp}
          </Text>
        </View>
      </View>

      {/* Expandable Line Items Preview (Flat, no nested card) */}
      {isExpanded && item.items && item.items.length > 0 && (
        <View className="mt-3 pt-3 border-t border-[#E2DED6]">
          <Text className="text-base font-bold text-[#706864] uppercase tracking-wider mb-1.5">
            Ordered Line Items ({item.items.length})
          </Text>
          {item.items.map((it, idx) => (
            <View key={idx} className="flex-row items-center justify-between py-1">
              <Text className="text-base font-medium text-[#1A1617] flex-1 pr-2">
                {it.quantity}x {it.name} {it.notes ? `(${it.notes})` : ''}
              </Text>
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                {formatCurrency(it.subtotal)}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Bottom Action Bar */}
      <View className="mt-3 flex-row items-center justify-between border-t border-[#E2DED6] pt-2.5">
        <Pressable
          onPress={onToggleExpand}
          className="min-h-[48px] flex-row items-center px-2 active:opacity-70"
        >
          <Text className="text-base font-bold text-[#706864]">
            {isExpanded
              ? 'Hide items'
              : `View items (${item.items?.length || item.itemsCount || 0})`}
          </Text>
          {isExpanded ? (
            <ChevronUp size={18} color="#706864" className="ml-1.5" />
          ) : (
            <ChevronDown size={18} color="#706864" className="ml-1.5" />
          )}
        </Pressable>

        {!isReadOnly ? (
          <Pressable
            onPress={() => onReprint(item)}
            disabled={reprintingId === item.id}
            className="min-h-[48px] flex-row items-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] px-4 active:bg-[#F5F3EB]"
          >
            {reprintingId === item.id ? (
              <ActivityIndicator size="small" color="#810021" />
            ) : (
              <RotateCw size={16} color="#810021" />
            )}
            <Text className="ml-2 text-base font-bold text-[#1A1617]">Reprint Receipt</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};
