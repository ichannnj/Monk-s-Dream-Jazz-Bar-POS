import React from 'react';
import { View, Text } from 'react-native';
import { AlertTriangle } from 'lucide-react-native';
import { BarTicket } from '../types';
import { useLiveElapsedTimer } from '@/features/shared/utils/elapsedTime';
import { useOrderStore } from '@/features/orders/application/useOrderStore';
import { BaristaTicketHeader } from './BaristaTicketHeader';
import { BaristaTicketItemRow } from './BaristaTicketItemRow';
import { BaristaTicketActions } from './BaristaTicketActions';

interface BaristaTicketCardProps {
  ticket: BarTicket;
  onStart?: (ticket: BarTicket) => void;
  onReady?: (ticket: BarTicket) => void;
  onRecall?: (ticket: BarTicket) => void;
  onDismiss?: (ticket: BarTicket) => void;
  onViewFohStatus?: (ticket: BarTicket) => void;
  onReadyBlockedPress?: (ticket: BarTicket) => void;
  onToggleItem?: (ticketId: string, itemId: string) => void;
  onVoidTicket?: (ticket: BarTicket) => void;
  onVoidItem?: (ticket: BarTicket, item: import('../types').BarItemLine) => void;
}

export const BaristaTicketCard: React.FC<BaristaTicketCardProps> = ({
  ticket,
  onStart,
  onReady,
  onRecall,
  onDismiss,
  onViewFohStatus,
  onReadyBlockedPress,
  onToggleItem,
  onVoidTicket,
  onVoidItem,
}) => {
  const { stage, elapsedTime, items, specialNote, voidNote } = ticket;
  const isTicketSyncing = useOrderStore(
    (s) =>
      (s.syncingTicketKeys[ticket.id] || 0) > 0 ||
      items.some((i) => (s.syncingItemIds[i.id] || 0) > 0)
  );

  const stationCategory = ticket.items[0]?.stationTarget === 'kitchen' ? 'kitchen' : 'bar';
  const liveTimer = useLiveElapsedTimer(
    ticket.createdAt || ticket.stageTimestamp,
    ticket.createdAt || ticket.stageTimestamp ? undefined : elapsedTime,
    stationCategory
  );

  const getTimePillStyle = () => {
    if (stage === 'cancelled') {
      return { bg: '#fee2e2', text: '#b91c1c' };
    }
    if (stage === 'ready') {
      return { bg: '#dcfce7', text: '#15803d' };
    }
    if (liveTimer.urgency === 'late') {
      return { bg: '#fee2e2', text: '#b91c1c' };
    }
    if (liveTimer.urgency === 'warning' || stage === 'preparing') {
      return { bg: '#fef3c7', text: '#b45309' };
    }
    return { bg: '#f3f4f6', text: '#374151' };
  };

  const timePill = getTimePillStyle();

  return (
    <View
      className={`rounded-2xl border p-3.5 mb-3 ${
        stage === 'cancelled'
          ? 'bg-rose-50 border-[#9F1239]'
          : ticket.transferredFrom
            ? 'bg-[#F5F3EB] border-[#B86B12]'
            : 'bg-[#F5F3EB] border-[#E2DED6]'
      }`}
    >
      {/* High-visibility Cancellation Banner */}
      {stage === 'cancelled' ? (
        <View className="bg-[#9F1239] rounded-xl p-2.5 mb-2.5">
          <View className="flex-row items-center gap-1.5 mb-0.5">
            <AlertTriangle size={16} color="#F5F3EB" strokeWidth={2.5} />
            <Text className="text-base font-extrabold text-[#F5F3EB]">ORDER CANCELLED / VOID</Text>
          </View>
          <Text className="text-base font-medium text-[#F5F3EB]/90">
            Order was voided. Do not prepare or serve.
          </Text>
        </View>
      ) : null}

      <BaristaTicketHeader
        ticket={ticket}
        timePill={timePill}
        formattedTimer={liveTimer.formattedTimer}
        isSyncing={isTicketSyncing}
      />

      {/* Item Lines */}
      <View className="my-2">
        {items.map((item) => (
          <BaristaTicketItemRow
            key={item.id}
            item={item}
            ticketId={ticket.id}
            isSyncing={isTicketSyncing}
            onToggleItem={onToggleItem}
            onVoidItem={onVoidItem ? (it) => onVoidItem(ticket, it) : undefined}
          />
        ))}
      </View>

      {/* Special Request Note Box */}
      {specialNote ? (
        <View className="flex-row items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mb-2.5">
          <Text className="text-base font-black text-[#B86B12]">!</Text>
          <Text className="flex-1 text-base font-semibold text-[#1A1617]">
            {specialNote.replace(/^!\s*/, '')}
          </Text>
        </View>
      ) : null}

      {/* Voided Notice Box */}
      {voidNote ? (
        <View className="flex-row items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 mb-2.5">
          <Text className="text-base font-black text-[#9F1239]">!</Text>
          <Text className="flex-1 text-base font-semibold text-[#9F1239]">
            {voidNote.replace(/^!\s*/, '')}
          </Text>
        </View>
      ) : null}

      {/* Actions */}
      <BaristaTicketActions
        ticket={ticket}
        isSyncing={isTicketSyncing}
        onStart={onStart}
        onReady={onReady}
        onRecall={onRecall}
        onDismiss={onDismiss}
        onViewFohStatus={onViewFohStatus}
        onReadyBlockedPress={onReadyBlockedPress}
        onVoidTicket={onVoidTicket}
      />
    </View>
  );
};
