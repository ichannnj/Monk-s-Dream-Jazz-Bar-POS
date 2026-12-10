import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check } from 'lucide-react-native';
import { OrderLineItem } from '../../../../../types/floor';
import { useLiveNow, getItemElapsedMetrics } from '@/features/shared/utils/elapsedTime';
import { useKeyedCooldown } from '@/features/shared/hooks/useAsyncAction';

interface RunnerTicketItemListProps {
  items: OrderLineItem[];
  isTicketSyncing?: boolean;
  onDeliverItem?: (item: OrderLineItem) => void;
}

export const RunnerTicketItemList: React.FC<RunnerTicketItemListProps> = ({
  items,
  isTicketSyncing = false,
  onDeliverItem,
}) => {
  const hasActive = items.some((i) => i.status !== 'served' && i.status !== 'cancelled');
  const nowMs = useLiveNow(hasActive);
  const { lock } = useKeyedCooldown(500);

  return (
    <View className="gap-2.5 border-t border-[#E2DED6]/80 pt-2.5">
      {items.map((item) => {
        const isReady = item.status === 'ready';
        const isServed = item.status === 'served';
        const isBar = item.stationTarget === 'bar';
        const metrics = getItemElapsedMetrics(item, nowMs);

        const timerBgClass = isServed
          ? 'bg-[#EAE6DA] border-[#E2DED6]'
          : metrics.urgency === 'late'
            ? 'bg-[#FBEBED] border-[#9F1239]/30'
            : metrics.urgency === 'warning'
              ? 'bg-[#FAF3E8] border-[#B86B12]/30'
              : 'bg-[#EAE6DA] border-[#E2DED6]';

        const timerTextClass = isServed
          ? 'text-[#706864]'
          : metrics.urgency === 'late'
            ? 'text-[#9F1239]'
            : metrics.urgency === 'warning'
              ? 'text-[#B86B12]'
              : 'text-[#1A1617]';

        return (
          <View
            key={item.id}
            className={`flex-row flex-wrap items-center justify-between gap-2 ${
              isServed ? 'opacity-65' : ''
            }`}
          >
            <View className="flex-row items-center gap-2.5 flex-1 min-w-[160px]">
              <View
                className={`px-2 py-1 rounded-lg border ${
                  isBar ? 'bg-[#F5EBEF] border-[#810021]/20' : 'bg-[#FAF3E8] border-[#B86B12]/30'
                }`}
              >
                <Text
                  className={`text-base font-extrabold ${
                    isBar ? 'text-[#810021]' : 'text-[#B86B12]'
                  }`}
                >
                  {isBar ? 'BAR' : 'KITCHEN'}
                </Text>
              </View>

              <View className="flex-1 min-w-0">
                <Text
                  className={`text-base font-semibold ${
                    isReady
                      ? 'text-[#1F7A4C] font-bold'
                      : isServed
                        ? 'text-[#706864]'
                        : 'text-[#1A1617]'
                  }`}
                >
                  {item.quantity}x {item.productName}
                </Text>
                {item.modifiers && item.modifiers.length > 0 ? (
                  <Text className="text-base font-semibold text-[#810021] mt-0.5">
                    + {item.modifiers.join(', ')}
                  </Text>
                ) : null}
                {item.notes ? (
                  <Text className="text-base text-[#706864] italic mt-0.5">"{item.notes}"</Text>
                ) : null}
              </View>
            </View>

            <View className="flex-row items-center gap-2 shrink-0">
              <View className={`px-2.5 py-1 rounded-lg border ${timerBgClass}`}>
                <Text className={`text-base font-bold tabular-nums ${timerTextClass}`}>
                  {metrics.displayTimer}
                </Text>
              </View>

              {isReady && onDeliverItem ? (
                <Pressable
                  disabled={isTicketSyncing}
                  onPress={() => {
                    if (isTicketSyncing || !lock(`runner:item:${item.id}`)) return;
                    onDeliverItem(item);
                  }}
                  className={`min-h-[48px] px-3.5 rounded-xl bg-[#810021] flex-row items-center justify-center gap-1.5 active:opacity-80 ${
                    isTicketSyncing ? 'opacity-60' : ''
                  }`}
                  accessibilityRole="button"
                  accessibilityLabel={`Deliver ${item.productName}`}
                >
                  <Check size={16} color="#F5F3EB" strokeWidth={2.5} />
                  <Text className="text-base font-bold text-[#F5F3EB]">Deliver</Text>
                </Pressable>
              ) : (
                <View
                  className={`px-2.5 py-1 rounded-lg border ${
                    isReady ? 'bg-[#EBF5F0] border-[#1F7A4C]/30' : 'bg-[#EAE6DA] border-[#E2DED6]'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      isReady ? 'text-[#1F7A4C]' : 'text-[#706864]'
                    }`}
                  >
                    {metrics.stageLabel}
                  </Text>
                </View>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
};
