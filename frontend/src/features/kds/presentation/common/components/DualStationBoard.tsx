import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Coffee, UtensilsCrossed } from 'lucide-react-native';
import { useResponsive } from '@/features/shared/hooks/useResponsive';
import { BarItemLine, BarTicket } from '../../barista/types';
import { BaristaTicketCard } from '../../barista/components/BaristaTicketCard';

export type DualStationStage = 'new' | 'preparing' | 'ready';

export interface DualStationQueue {
  newTickets: BarTicket[];
  preparingTickets: BarTicket[];
  readyTickets: BarTicket[];
  activeTicketsCount: number;
  onStartTicket: (ticket: BarTicket) => void;
  onReadyTicket: (ticket: BarTicket) => void;
  onDismissReadyTicket: (ticket: BarTicket) => void;
  onDismissTicket: (ticket: BarTicket) => void;
  onRecallTicket: (ticket: BarTicket) => void;
  onToggleItem: (ticketId: string, itemId: string) => void;
  onVoidTicket: (ticket: BarTicket) => void;
  onVoidItem: (ticket: BarTicket, item: BarItemLine) => void;
  onViewFohStatus: (ticket: BarTicket) => void;
}

export interface DualStationBoardProps {
  barQueue: DualStationQueue;
  kitchenQueue: DualStationQueue;
}

interface DualStationPaneProps {
  title: string;
  stationKey: 'bar' | 'kitchen';
  queue: DualStationQueue;
  isCompactHeight: boolean;
}

const DualStationPane: React.FC<DualStationPaneProps> = ({
  title,
  stationKey,
  queue,
  isCompactHeight,
}) => {
  const [stage, setStage] = useState<DualStationStage>('new');

  const visibleTickets = useMemo(() => {
    if (stage === 'preparing') return queue.preparingTickets;
    if (stage === 'ready') return queue.readyTickets;
    return queue.newTickets;
  }, [stage, queue.newTickets, queue.preparingTickets, queue.readyTickets]);

  const tabs: { key: DualStationStage; label: string; count: number }[] = [
    { key: 'new', label: 'New', count: queue.newTickets.length },
    { key: 'preparing', label: 'Prep', count: queue.preparingTickets.length },
    { key: 'ready', label: 'Ready', count: queue.readyTickets.length },
  ];

  const Icon = stationKey === 'bar' ? Coffee : UtensilsCrossed;

  return (
    <View
      className={`flex-1 min-w-0 bg-[#F7F5F2] border border-[#E2DED6] ${
        isCompactHeight ? 'rounded-2xl p-2.5' : 'rounded-[18px] p-3'
      }`}
    >
      {/* Pane Header */}
      <View
        className={`flex-row items-center justify-between border-b border-[#EFECE6] ${
          isCompactHeight ? 'pb-1.5 mb-1.5' : 'pb-2 mb-2'
        }`}
      >
        <View className="flex-row items-center gap-2">
          <View className="w-7 h-7 rounded-lg bg-[#F5EBEF] items-center justify-center">
            <Icon size={16} color="#810021" strokeWidth={2.4} />
          </View>
          <Text className="text-base font-black text-[#1A1617] tracking-wide">{title}</Text>
        </View>
        <View className="bg-[#EFECE6] rounded-[10px] px-2.5 py-1 border border-[#E2DED6]">
          <Text className="text-base font-extrabold text-[#1A1617] tabular-nums">
            {queue.activeTicketsCount} Active
          </Text>
        </View>
      </View>

      {/* Stage Filter Tabs */}
      <View className={`flex-row ${isCompactHeight ? 'gap-1 mb-2' : 'gap-1.5 mb-2.5'}`}>
        {tabs.map((tab) => {
          const isSelected = stage === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setStage(tab.key)}
              className={`flex-1 min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-[10px] px-2 py-1.5 border active:opacity-85 ${
                isSelected ? 'bg-[#810021] border-[#810021]' : 'bg-[#EFECE6] border-[#E2DED6]'
              }`}
            >
              <Text
                className={`text-base font-extrabold ${
                  isSelected ? 'text-[#F7F5F2]' : 'text-[#1A1617]'
                }`}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              <View
                className={`min-w-[24px] h-6 rounded-full items-center justify-center px-1.5 ${
                  isSelected ? 'bg-[#F7F5F2]/20' : 'bg-[#F7F5F2]'
                }`}
              >
                <Text
                  className={`text-base font-extrabold tabular-nums ${
                    isSelected ? 'text-[#F7F5F2]' : 'text-[#1A1617]'
                  }`}
                >
                  {tab.count}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Vertical Ticket Queue */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: isCompactHeight ? 16 : 24 }}
        showsVerticalScrollIndicator={false}
      >
        {visibleTickets.length === 0 ? (
          <View className="py-10 items-center justify-center">
            <Text className="text-base font-semibold text-[#706864]">
              No {stage} {stationKey === 'bar' ? 'cafe & bar' : 'kitchen'} tickets
            </Text>
          </View>
        ) : (
          visibleTickets.map((ticket) => (
            <BaristaTicketCard
              key={ticket.id}
              ticket={ticket}
              onStart={queue.onStartTicket}
              onReady={queue.onReadyTicket}
              onRecall={queue.onRecallTicket}
              onDismiss={
                ticket.stage === 'ready' ? queue.onDismissReadyTicket : queue.onDismissTicket
              }
              onViewFohStatus={queue.onViewFohStatus}
              onReadyBlockedPress={queue.onViewFohStatus}
              onToggleItem={queue.onToggleItem}
              onVoidTicket={queue.onVoidTicket}
              onVoidItem={queue.onVoidItem}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
};

export const DualStationBoard: React.FC<DualStationBoardProps> = ({ barQueue, kitchenQueue }) => {
  const { isMobile, height } = useResponsive();
  const [mobileStation, setMobileStation] = useState<'bar' | 'kitchen'>('bar');
  const isCompactHeight = height < 800;

  if (isMobile) {
    return (
      <View className="flex-1 gap-2">
        <View className="flex-row gap-2 bg-[#EFECE6] p-1 rounded-[14px] border border-[#E2DED6]">
          <Pressable
            onPress={() => setMobileStation('bar')}
            className={`flex-1 min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-[10px] px-2 active:opacity-85 ${
              mobileStation === 'bar' ? 'bg-[#810021]' : ''
            }`}
          >
            <Coffee size={16} color={mobileStation === 'bar' ? '#F7F5F2' : '#1A1617'} />
            <Text
              className={`text-base font-extrabold tabular-nums ${
                mobileStation === 'bar' ? 'text-[#F7F5F2]' : 'text-[#1A1617]'
              }`}
            >
              CAFE & BAR ({barQueue.activeTicketsCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMobileStation('kitchen')}
            className={`flex-1 min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-[10px] px-2 active:opacity-85 ${
              mobileStation === 'kitchen' ? 'bg-[#810021]' : ''
            }`}
          >
            <UtensilsCrossed
              size={16}
              color={mobileStation === 'kitchen' ? '#F7F5F2' : '#1A1617'}
            />
            <Text
              className={`text-base font-extrabold tabular-nums ${
                mobileStation === 'kitchen' ? 'text-[#F7F5F2]' : 'text-[#1A1617]'
              }`}
            >
              KITCHEN ({kitchenQueue.activeTicketsCount})
            </Text>
          </Pressable>
        </View>

        {mobileStation === 'bar' ? (
          <DualStationPane
            title="CAFE & BAR"
            stationKey="bar"
            queue={barQueue}
            isCompactHeight={isCompactHeight}
          />
        ) : (
          <DualStationPane
            title="KITCHEN"
            stationKey="kitchen"
            queue={kitchenQueue}
            isCompactHeight={isCompactHeight}
          />
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 flex-row items-stretch gap-2.5">
      <DualStationPane
        title="CAFE & BAR"
        stationKey="bar"
        queue={barQueue}
        isCompactHeight={isCompactHeight}
      />

      {/* Center Vertical Divider */}
      <View className="w-0.5 bg-[#DED8CE] rounded-sm my-1" />

      <DualStationPane
        title="KITCHEN"
        stationKey="kitchen"
        queue={kitchenQueue}
        isCompactHeight={isCompactHeight}
      />
    </View>
  );
};
