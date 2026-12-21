import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { ArrowRight } from 'lucide-react-native';
import { getLiveStationTurnaround } from '@/features/shared/utils/elapsedTime';
import type { DashboardTelemetry, AdminRoute } from '../../../domain/admin.types';

interface DashboardBestSellersAndStationsSectionProps {
  telemetry: DashboardTelemetry;
  nowMs: number;
  onNavigateRoute: (route: AdminRoute) => void;
  isReadOnly?: boolean;
}

export const DashboardBestSellersAndStationsSection: React.FC<
  DashboardBestSellersAndStationsSectionProps
> = ({ telemetry, nowMs, onNavigateRoute, isReadOnly = false }) => {
  const stations = telemetry.stations || [];

  return (
    <View className="flex-1 min-w-0 rounded-2xl border border-[#D8D2C5] bg-[#F5F3EB] p-4 sm:p-5 overflow-hidden justify-between">
      <View>
        <View className="flex-row items-center justify-between mb-3 flex-wrap gap-2">
          <Text className="text-pos-lg font-bold text-[#1A1617]">Live Stations</Text>
          {!isReadOnly && (
            <Pressable
              onPress={() => onNavigateRoute('stations')}
              accessibilityRole="button"
              className="min-h-[48px] min-w-[48px] px-3.5 flex-row items-center justify-center rounded-xl bg-transparent border border-[#D8D2C5] active:bg-[#EAE6DA]/60"
            >
              <Text className="text-base font-bold text-[#810021]">Stations</Text>
              <ArrowRight size={16} color="#810021" className="ml-1.5" />
            </Pressable>
          )}
        </View>

        {stations.length === 0 ? (
          <View className="py-6 items-center">
            <Text className="text-base text-[#706864]">No stations configured.</Text>
          </View>
        ) : (
          <View className="divide-y divide-[#D8D2C5]">
            {stations.map((station) => {
              const liveStats = getLiveStationTurnaround(
                station.stationKey,
                station.activeTicketTimestamps,
                station.avgTicketTime,
                station.lateTickets,
                nowMs,
                station.isOnline
              );
              return (
                <View key={station.stationKey} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                  <View className="flex-row items-center justify-between gap-2 flex-wrap">
                    <View className="flex-row items-center gap-2">
                      <View
                        className={`h-2.5 w-2.5 rounded-full ${
                          station.isOnline ? 'bg-[#1F7A4C]' : 'bg-[#8C857E]'
                        }`}
                      />
                      <Text className="text-base font-bold text-[#1A1617]">{station.name}</Text>
                    </View>
                    <Text className="text-base text-[#706864] tabular-nums">
                      Target {station.targetTicketTime}
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between gap-2 flex-wrap">
                    <Text className="text-base text-[#1A1617] tabular-nums">
                      {station.activeTickets} active · {station.avgTicketTime || 'Idle'}
                    </Text>
                    <Text
                      className={`text-base font-semibold tabular-nums ${
                        liveStats.lateTickets > 0 ? 'text-[#810021]' : 'text-[#706864]'
                      }`}
                    >
                      {liveStats.lateTickets} late · {station.stockoutCount} out
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
};
