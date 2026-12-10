import React from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import { AlertTriangle, ArrowRightLeft } from 'lucide-react-native';
import { BarTicket } from '../types';

export interface BaristaTicketHeaderProps {
  ticket: BarTicket;
  timePill: { bg: string; text: string };
  formattedTimer: string;
  isSyncing?: boolean;
}

export const BaristaTicketHeader: React.FC<BaristaTicketHeaderProps> = ({
  ticket,
  timePill,
  formattedTimer,
  isSyncing = false,
}) => {
  const { orderNumber, tableOrSource, badges, multiStationTag } = ticket;

  return (
    <View>
      {/* Relocation Alert Banner */}
      {ticket.transferredFrom ? (
        <View className="bg-amber-50 border border-amber-300 rounded-xl p-2.5 mb-2.5">
          <View className="flex-row items-center gap-1.5 mb-0.5">
            <AlertTriangle size={16} color="#B86B12" strokeWidth={2.5} />
            <Text className="text-base font-extrabold text-[#B86B12] flex-1">
              TABLE RELOCATED: DELIVER TO{' '}
              {ticket.tableOrSource.split(' · ')[0] || ticket.tableOrSource}
            </Text>
          </View>
          <Text className="text-base font-medium text-[#1A1617]">
            Originally ordered at {ticket.transferredFrom.tableCode}
            {ticket.transferredFrom.transferredAt
              ? ` · Moved at ${ticket.transferredFrom.transferredAt}`
              : ''}
          </Text>
        </View>
      ) : null}

      {/* Top Header */}
      <View className="flex-row items-center justify-between gap-2 mb-2">
        <View className="flex-row items-center flex-wrap gap-2 flex-1">
          <Text className="text-lg font-black text-[#1A1617] tabular-nums">{orderNumber}</Text>
          {ticket.roundNumber && ticket.roundNumber > 1 ? (
            <View className="bg-[#EAE6DA] border border-[#E2DED6] px-2 py-0.5 rounded-lg">
              <Text className="text-base font-bold text-[#1A1617] tabular-nums">
                Round {ticket.roundNumber}
              </Text>
            </View>
          ) : null}
          <Text className="text-base font-bold text-[#706864]">{tableOrSource}</Text>
        </View>
        <View className="px-2.5 py-1 rounded-lg" style={{ backgroundColor: timePill.bg }}>
          <Text className="text-base font-extrabold tabular-nums" style={{ color: timePill.text }}>
            {formattedTimer}
          </Text>
        </View>
      </View>

      {/* Badges Row */}
      <View className="flex-row flex-wrap items-center gap-1.5 mb-2">
        {ticket.takeoutId && ticket.isPrepaid !== undefined ? (
          <View
            className={`flex-row items-center px-2.5 py-0.5 rounded-lg ${
              ticket.isPrepaid ? 'bg-emerald-50' : 'bg-amber-50'
            }`}
          >
            <Text
              className={`text-base font-extrabold ${
                ticket.isPrepaid ? 'text-[#1F7A4C]' : 'text-[#B86B12]'
              }`}
            >
              {ticket.isPrepaid ? 'PAID' : 'DUE AT PICKUP'}
            </Text>
          </View>
        ) : null}
        {badges
          .filter((badge) => !badge.startsWith('ROUND') && badge !== 'JUST IN')
          .map((badge, idx) => {
            if (badge === 'NEW') {
              return (
                <View
                  key={idx}
                  className="flex-row items-center gap-1.5 bg-[#810021]/10 px-2.5 py-0.5 rounded-lg"
                >
                  <View className="w-2 h-2 rounded-full bg-[#810021]" />
                  <Text className="text-base font-extrabold text-[#810021]">NEW</Text>
                </View>
              );
            }
            if (badge === 'RUSH') {
              return (
                <View key={idx} className="bg-[#9F1239] px-2.5 py-0.5 rounded-lg">
                  <Text className="text-base font-extrabold text-[#F5F3EB]">RUSH</Text>
                </View>
              );
            }
            if (badge === 'PREPARING') {
              return (
                <View
                  key={idx}
                  className="flex-row items-center gap-1.5 bg-amber-50 px-2.5 py-0.5 rounded-lg"
                >
                  <View className="w-2 h-2 rounded-full bg-[#B86B12]" />
                  <Text className="text-base font-extrabold text-[#B86B12]">PREPARING</Text>
                </View>
              );
            }
            if (badge === 'ITEM VOIDED') {
              return (
                <View key={idx} className="bg-rose-50 px-2.5 py-0.5 rounded-lg">
                  <Text className="text-base font-extrabold text-[#9F1239]">ITEM VOIDED</Text>
                </View>
              );
            }
            if (badge === 'READY') {
              return (
                <View
                  key={idx}
                  className="flex-row items-center gap-1.5 bg-emerald-50 px-2.5 py-0.5 rounded-lg"
                >
                  <View className="w-2 h-2 rounded-full bg-[#1F7A4C]" />
                  <Text className="text-base font-extrabold text-[#1F7A4C]">READY</Text>
                </View>
              );
            }
            if (badge.startsWith('MOVED:')) {
              return (
                <View
                  key={idx}
                  className="flex-row items-center gap-1 bg-amber-50 px-2.5 py-0.5 rounded-lg"
                >
                  <ArrowRightLeft size={14} color="#B86B12" strokeWidth={2.5} />
                  <Text className="text-base font-extrabold text-[#B86B12]">{badge}</Text>
                </View>
              );
            }
            return null;
          })}
        {isSyncing ? (
          <View className="flex-row items-center gap-1.5 bg-[#EAE6DA] border border-[#E2DED6] px-2.5 py-0.5 rounded-lg">
            <ActivityIndicator size="small" color="#706864" />
            <Text className="text-base font-bold text-[#706864]">Syncing…</Text>
          </View>
        ) : null}
      </View>

      {/* Multi-Station Awareness Tag */}
      {multiStationTag ? (
        <View className="mb-1.5">
          <View className="self-start bg-[#EAE6DA] border border-[#E2DED6] px-2.5 py-0.5 rounded-lg">
            <Text className="text-base font-bold text-[#706864]">{multiStationTag}</Text>
          </View>
        </View>
      ) : null}
    </View>
  );
};
