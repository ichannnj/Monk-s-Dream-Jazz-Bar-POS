import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check, X, Flame, Snowflake } from 'lucide-react-native';
import { BarItemLine } from '../types';
import { useLiveNow, getItemElapsedMetrics } from '@/features/shared/utils/elapsedTime';
import { useKeyedCooldown } from '@/features/shared/hooks/useAsyncAction';

export interface BaristaTicketItemRowProps {
  item: BarItemLine;
  ticketId: string;
  isSyncing?: boolean;
  onToggleItem?: (ticketId: string, itemId: string) => void;
  onVoidItem?: (item: BarItemLine) => void;
}

export const BaristaTicketItemRow: React.FC<BaristaTicketItemRowProps> = ({
  item,
  ticketId,
  isSyncing = false,
  onToggleItem,
  onVoidItem,
}) => {
  const isVoid = item.isVoided || item.status === 'cancelled';
  const isServed = item.status === 'served';
  const isReady = item.status === 'ready';
  const is86 = item.is86;

  const nowMs = useLiveNow(!isVoid && !isServed);
  const metrics = getItemElapsedMetrics(item, nowMs);
  const { lock } = useKeyedCooldown(300);

  const isHot = item.temperature === 'HOT' || item.productName.toLowerCase().includes('(hot');
  const isCold =
    item.temperature === 'COLD' ||
    item.productName.toLowerCase().includes('(iced') ||
    item.productName.toLowerCase().includes('(cold');

  const statusPillColors = isVoid
    ? { bg: '#fee2e2', text: '#b91c1c' }
    : isServed
      ? { bg: '#f3f4f6', text: '#6b7280' }
      : isReady
        ? { bg: '#dcfce7', text: '#15803d' }
        : item.status === 'preparing'
          ? { bg: '#fef3c7', text: '#b45309' }
          : { bg: '#f3f4f6', text: '#4b5563' };

  const timerColors =
    isVoid || isServed
      ? { bg: '#f3f4f6', text: '#6b7280' }
      : metrics.urgency === 'late'
        ? { bg: '#fee2e2', text: '#b91c1c' }
        : metrics.urgency === 'warning'
          ? { bg: '#fef3c7', text: '#b45309' }
          : { bg: '#efeae3', text: '#374151' };

  return (
    <View
      className={`mb-1.5 rounded-xl px-2 py-1.5 ${
        isReady ? 'bg-emerald-50/80' : ''
      } ${isServed ? 'opacity-65' : ''}`}
    >
      <Pressable
        disabled={isVoid || isServed || isSyncing}
        onPress={() => {
          if (isVoid || isServed || isSyncing) return;
          if (!lock(`kds:item:${item.id}`)) return;
          onToggleItem?.(ticketId, item.id);
        }}
        className="min-h-[48px] flex-row items-center gap-2"
      >
        <Text
          className={`text-base font-black tabular-nums ${
            isVoid ? 'text-[#9F1239] line-through' : 'text-[#1A1617]'
          }`}
        >
          {item.quantity}×
        </Text>
        <Text
          className={`flex-1 text-base font-bold ${
            isVoid ? 'text-[#9F1239] line-through' : isReady ? 'text-[#1F7A4C]' : 'text-[#1A1617]'
          }`}
        >
          {item.productName}
          {is86 ? (
            <Text className="text-base font-bold text-[#9F1239]"> · Out of Stock</Text>
          ) : null}
        </Text>
        {isHot ? (
          <View className="flex-row items-center gap-1 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-lg">
            <Flame size={14} color="#9F1239" strokeWidth={2.5} />
            <Text className="text-base font-extrabold text-[#9F1239]">HOT</Text>
          </View>
        ) : isCold ? (
          <View className="flex-row items-center gap-1 bg-sky-50 border border-sky-200 px-2 py-0.5 rounded-lg">
            <Snowflake size={14} color="#0369a1" strokeWidth={2.5} />
            <Text className="text-base font-extrabold text-sky-700">ICED</Text>
          </View>
        ) : null}

        {!isVoid ? (
          <View className="px-2 py-0.5 rounded-md" style={{ backgroundColor: timerColors.bg }}>
            <Text className="text-base font-bold tabular-nums" style={{ color: timerColors.text }}>
              {metrics.displayTimer}
            </Text>
          </View>
        ) : null}

        <View
          className="flex-row items-center gap-1 px-2 py-0.5 rounded-md"
          style={{ backgroundColor: statusPillColors.bg }}
        >
          {isReady || isServed ? (
            <Check size={14} color={statusPillColors.text} strokeWidth={3} />
          ) : null}
          <Text className="text-base font-extrabold" style={{ color: statusPillColors.text }}>
            {metrics.stageLabel}
          </Text>
        </View>

        {!isVoid && !isServed && onVoidItem ? (
          <Pressable
            onPress={(e) => {
              (e as any)?.stopPropagation?.();
              onVoidItem(item);
            }}
            accessibilityLabel={`Void ${item.productName}`}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-rose-50 border border-rose-200 active:opacity-80"
          >
            <X size={16} color="#9F1239" strokeWidth={2.5} />
          </Pressable>
        ) : null}
      </Pressable>

      {/* Modifiers List */}
      {item.modifiers && item.modifiers.length > 0 ? (
        <View className="pl-7 mt-0.5">
          <Text className="text-base font-medium text-[#706864]">
            + {item.modifiers.join(', ')}
          </Text>
        </View>
      ) : null}

      {/* Specific Item Prep Notes */}
      {item.notes ? (
        <View className="pl-7 mt-0.5">
          <Text className="text-base font-semibold italic text-[#B86B12]">"{item.notes}"</Text>
        </View>
      ) : null}
    </View>
  );
};
