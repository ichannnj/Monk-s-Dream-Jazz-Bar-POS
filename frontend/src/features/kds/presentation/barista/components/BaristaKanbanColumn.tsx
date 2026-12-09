import React, { useRef } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { BarTicket, KdsStage } from '../types';
import { BaristaTicketCard } from './BaristaTicketCard';

interface BaristaKanbanColumnProps {
  stage: KdsStage;
  title: string;
  count: number;
  tickets: BarTicket[];
  overflowCount?: number;
  onStartTicket?: (ticket: BarTicket) => void;
  onReadyTicket?: (ticket: BarTicket) => void;
  onRecallTicket?: (ticket: BarTicket) => void;
  onDismissTicket?: (ticket: BarTicket) => void;
  onViewFohStatus?: (ticket: BarTicket) => void;
  onReadyBlockedPress?: (ticket: BarTicket) => void;
  onToggleItem?: (ticketId: string, itemId: string) => void;
  onVoidTicket?: (ticket: BarTicket) => void;
  onVoidItem?: (ticket: BarTicket, item: import('../types').BarItemLine) => void;
}

export const BaristaKanbanColumn: React.FC<BaristaKanbanColumnProps> = ({
  stage,
  title,
  count,
  tickets,
  overflowCount = 0,
  onStartTicket,
  onReadyTicket,
  onRecallTicket,
  onDismissTicket,
  onViewFohStatus,
  onReadyBlockedPress,
  onToggleItem,
  onVoidTicket,
  onVoidItem,
}) => {
  const scrollRef = useRef<ScrollView>(null);

  const getHeaderTextClass = () => {
    switch (stage) {
      case 'ready':
        return 'text-[#1F7A4C]';
      case 'preparing':
        return 'text-[#945208]';
      case 'cancelled':
        return 'text-[#9F1239]';
      case 'new':
      default:
        return 'text-[#810021]';
    }
  };

  const headerTextClass = getHeaderTextClass();

  const handleScrollMore = () => {
    scrollRef.current?.scrollToEnd({ animated: true });
  };

  return (
    <View className="flex-1 min-w-[290px] max-w-[420px] bg-[#F5F3EB] rounded-[20px] border border-[#E2DED6] p-3.5">
      {/* Column Header */}
      <View className="flex-row justify-between items-center px-1 pb-3 border-b border-[#EAE6DA] mb-2.5">
        <Text className={`text-lg font-extrabold tracking-tight ${headerTextClass}`}>{title}</Text>
        <Text className={`text-lg font-extrabold tabular-nums ${headerTextClass}`}>{count}</Text>
      </View>

      {/* Tickets Scroll View */}
      <View className="flex-1 relative">
        <ScrollView
          ref={scrollRef}
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 36 }}
          showsVerticalScrollIndicator={false}
        >
          {tickets.length === 0 ? (
            <View className="py-10 items-center justify-center">
              <Text className="text-base font-medium text-[#706864]">
                No tickets in {title.toLowerCase()}
              </Text>
            </View>
          ) : (
            tickets.map((ticket) => (
              <BaristaTicketCard
                key={ticket.id}
                ticket={ticket}
                onStart={onStartTicket}
                onReady={onReadyTicket}
                onRecall={onRecallTicket}
                onDismiss={onDismissTicket}
                onViewFohStatus={onViewFohStatus}
                onReadyBlockedPress={onReadyBlockedPress}
                onToggleItem={onToggleItem}
                onVoidTicket={onVoidTicket}
                onVoidItem={onVoidItem}
              />
            ))
          )}
        </ScrollView>

        {/* Bottom Overflow indicator e.g. "↓ 3 more" */}
        {overflowCount > 0 ? (
          <View className="absolute bottom-1.5 left-0 right-0 items-center">
            <Pressable
              onPress={handleScrollMore}
              className="min-h-[48px] flex-row items-center gap-1.5 bg-[#810021] px-4 py-2 rounded-full active:opacity-85 active:scale-[0.98]"
            >
              <ChevronDown size={16} color="#F5F3EB" strokeWidth={2.5} />
              <Text className="text-base font-bold text-[#F5F3EB] tabular-nums">
                {overflowCount} more
              </Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </View>
  );
};
