import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Check } from 'lucide-react-native';
import { BarTicket } from '../types';
import { useKeyedCooldown } from '@/features/shared/hooks/useAsyncAction';

export interface BaristaTicketActionsProps {
  ticket: BarTicket;
  isSyncing?: boolean;
  onStart?: (ticket: BarTicket) => void;
  onReady?: (ticket: BarTicket) => void;
  onRecall?: (ticket: BarTicket) => void;
  onDismiss?: (ticket: BarTicket) => void;
  onViewFohStatus?: (ticket: BarTicket) => void;
  onReadyBlockedPress?: (ticket: BarTicket) => void;
  onVoidTicket?: (ticket: BarTicket) => void;
}

export const BaristaTicketActions: React.FC<BaristaTicketActionsProps> = ({
  ticket,
  isSyncing = false,
  onStart,
  onReady,
  onRecall,
  onDismiss,
  onViewFohStatus,
  onReadyBlockedPress,
  onVoidTicket,
}) => {
  const { stage, isReadyBlocked, hasFohStatusAlert } = ticket;
  const { lock } = useKeyedCooldown(500);

  const handleStart = () => {
    if (isSyncing || !lock(`barista:start:${ticket.id}`)) return;
    onStart?.(ticket);
  };

  const handleReady = () => {
    if (isSyncing || !lock(`barista:ready:${ticket.id}`)) return;
    onReady?.(ticket);
  };

  const handleRecall = () => {
    if (isSyncing || !lock(`barista:recall:${ticket.id}`)) return;
    onRecall?.(ticket);
  };

  const handleDismiss = () => {
    if (isSyncing || !lock(`barista:dismiss:${ticket.id}`)) return;
    onDismiss?.(ticket);
  };

  if (stage === 'cancelled') {
    return (
      <View className="mt-2 pt-2 border-t border-[#E2DED6]">
        <Pressable
          onPress={() => onDismiss?.(ticket)}
          className="min-h-[48px] w-full bg-[#9F1239] rounded-xl items-center justify-center px-3 active:opacity-85 active:scale-[0.98]"
        >
          <Text className="text-base font-extrabold text-[#F5F3EB]">Dismiss Cancelled Alert</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="mt-2 pt-2 border-t border-[#EAE6DA]">
      {stage === 'new' ? (
        hasFohStatusAlert ? (
          <Pressable
            onPress={() => onViewFohStatus?.(ticket)}
            className="min-h-[48px] w-full bg-amber-50 border border-amber-300 rounded-xl items-center justify-center px-3 active:opacity-85 active:scale-[0.98]"
          >
            <Text className="text-base font-extrabold text-[#B86B12]">View FOH Status</Text>
          </Pressable>
        ) : (
          <View className="flex-row gap-2">
            {onVoidTicket ? (
              <Pressable
                onPress={() => onVoidTicket(ticket)}
                className="min-h-[48px] min-w-[48px] bg-rose-50 border border-rose-200 rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98]"
              >
                <Text className="text-base font-extrabold text-[#9F1239]">Void</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={handleStart}
              disabled={isSyncing}
              className={`flex-1 min-h-[48px] bg-[#810021] rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98] ${
                isSyncing ? 'opacity-60' : ''
              }`}
            >
              <Text className="text-base font-extrabold text-[#F5F3EB]">Start</Text>
            </Pressable>
          </View>
        )
      ) : null}

      {stage === 'preparing' ? (
        isReadyBlocked ? (
          <Pressable
            onPress={() => onReadyBlockedPress?.(ticket)}
            className="min-h-[48px] w-full bg-amber-50 border border-amber-300 rounded-xl items-center justify-center px-3 active:opacity-85 active:scale-[0.98]"
          >
            <Text className="text-base font-extrabold text-[#B86B12]">Ready Blocked</Text>
          </Pressable>
        ) : (
          <View className="flex-row gap-2">
            {onVoidTicket ? (
              <Pressable
                onPress={() => onVoidTicket(ticket)}
                className="min-h-[48px] min-w-[48px] bg-rose-50 border border-rose-200 rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98]"
              >
                <Text className="text-base font-extrabold text-[#9F1239]">Void</Text>
              </Pressable>
            ) : null}
            <Pressable
              onPress={handleReady}
              disabled={isSyncing}
              className={`flex-1 min-h-[48px] bg-[#810021] rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98] ${
                isSyncing ? 'opacity-60' : ''
              }`}
            >
              <View className="flex-row items-center gap-1.5">
                <Check size={16} color="#F5F3EB" strokeWidth={3} />
                <Text className="text-base font-extrabold text-[#F5F3EB]">Ready</Text>
              </View>
            </Pressable>
          </View>
        )
      ) : null}

      {stage === 'ready' ? (
        <View className="flex-row gap-2">
          <Pressable
            onPress={handleRecall}
            disabled={isSyncing}
            className={`min-h-[48px] min-w-[48px] bg-[#EAE6DA] border border-[#E2DED6] rounded-xl items-center justify-center px-4 active:opacity-85 active:scale-[0.98] ${
              isSyncing ? 'opacity-60' : ''
            }`}
          >
            <Text className="text-base font-extrabold text-[#1A1617]">Recall</Text>
          </Pressable>
          <Pressable
            onPress={handleDismiss}
            disabled={isSyncing}
            className={`flex-1 min-h-[48px] bg-[#1F7A4C] rounded-xl flex-row items-center justify-center gap-1.5 px-4 active:opacity-85 active:scale-[0.98] ${
              isSyncing ? 'opacity-60' : ''
            }`}
          >
            <Check size={16} color="#F5F3EB" strokeWidth={3} />
            <Text className="text-base font-extrabold text-[#F5F3EB]">Picked Up</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};
