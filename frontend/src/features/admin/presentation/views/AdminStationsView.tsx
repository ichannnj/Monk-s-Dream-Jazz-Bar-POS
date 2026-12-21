import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import {
  Wine,
  PackageCheck,
  RotateCcw,
  Clock,
  CheckCircle2,
  Activity,
  AlertTriangle,
  Sparkles,
  UtensilsCrossed,
} from 'lucide-react-native';
import type { DashboardTelemetry, TimeframeFilter } from '../../domain/admin.types';
import { useLiveNow, getLiveStationTurnaround } from '@/features/shared/utils/elapsedTime';
import { ResetStationBaselineModal } from './stations/ResetStationBaselineModal';
import { adminApi } from '../../data/admin.api';
import { toast } from '@/features/shared/toast/useToastStore';

interface AdminStationsViewProps {
  telemetry?: DashboardTelemetry | null;
  onRefresh?: () => void;
  timeframe?: TimeframeFilter;
  onChangeTimeframe?: (tf: TimeframeFilter) => void;
  isShowingFullDay?: boolean;
  onToggleIgnoreReset?: () => void;
}

const TIMEFRAME_BUTTONS: { key: TimeframeFilter; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'week', label: 'This Week' },
  { key: 'month', label: 'This Month' },
];

export const AdminStationsView: React.FC<AdminStationsViewProps> = ({
  telemetry,
  onRefresh,
  timeframe = 'today',
  onChangeTimeframe,
  isShowingFullDay = false,
  onToggleIgnoreReset,
}) => {
  const [showResetModal, setShowResetModal] = useState(false);
  const [isClearingReset, setIsClearingReset] = useState(false);

  const hasActiveTickets = Boolean(
    telemetry?.stations?.some((s) => s.isOnline && (s.activeTicketTimestamps?.length || 0) > 0)
  );
  const nowMs = useLiveNow(hasActiveTickets);

  const stationMeta: Record<
    string,
    { role: string; icon: any; color: string; defaultTarget: string }
  > = {
    bar: {
      role: 'Bartender & Barista',
      icon: Wine,
      color: 'bg-[#810021]',
      defaultTarget: '08:00',
    },
    kitchen: {
      role: 'Hot Food Line',
      icon: UtensilsCrossed,
      color: 'bg-stone-900',
      defaultTarget: '15:00',
    },
    runner: {
      role: 'FOH Expediter',
      icon: PackageCheck,
      color: 'bg-stone-800',
      defaultTarget: '03:00',
    },
  };

  const stationData =
    (telemetry?.stations || []).length > 0
      ? telemetry!.stations.map((st) => {
          const meta = stationMeta[st.stationKey] || {
            role: 'Station Workstation',
            icon: UtensilsCrossed,
            color: 'bg-stone-800',
            defaultTarget: '10:00',
          };
          const liveStats = getLiveStationTurnaround(
            st.stationKey,
            st.activeTicketTimestamps,
            st.avgTicketTime,
            st.lateTickets,
            nowMs,
            st.isOnline
          );
          return {
            id: st.stationKey,
            name: st.name,
            role: meta.role,
            icon: meta.icon,
            color: meta.color,
            activeTickets: st.activeTickets,
            avgTime: st.avgTicketTime || 'Idle',
            liveActiveTime: liveStats.liveActiveTime,
            targetTime: st.targetTicketTime || meta.defaultTarget,
            isOnline: st.isOnline,
            lateCount: liveStats.lateTickets,
            completedCount: st.completedTickets ?? 0,
            onTimeRate: st.onTimeRate ?? 100,
            stockoutCount: st.stockoutCount,
          };
        })
      : [
          {
            id: 'bar',
            name: 'Bar & Cafe Station',
            role: 'Bartender & Barista',
            icon: Wine,
            color: 'bg-[#810021]',
            activeTickets: 0,
            avgTime: 'Idle',
            liveActiveTime: 'Idle',
            targetTime: '08:00',
            isOnline: false,
            lateCount: 0,
            completedCount: 0,
            onTimeRate: 100,
            stockoutCount: 0,
          },
          {
            id: 'kitchen',
            name: 'Kitchen Hot Line',
            role: 'Kitchen Chef',
            icon: UtensilsCrossed,
            color: 'bg-stone-900',
            activeTickets: 0,
            avgTime: 'Idle',
            liveActiveTime: 'Idle',
            targetTime: '15:00',
            isOnline: false,
            lateCount: 0,
            completedCount: 0,
            onTimeRate: 100,
            stockoutCount: 0,
          },
          {
            id: 'runner',
            name: 'Expediter Pass',
            role: 'FOH Expediter',
            icon: PackageCheck,
            color: 'bg-stone-800',
            activeTickets: 0,
            avgTime: 'Idle',
            liveActiveTime: 'Idle',
            targetTime: '03:00',
            isOnline: false,
            lateCount: 0,
            completedCount: 0,
            onTimeRate: 100,
            stockoutCount: 0,
          },
        ];

  const totalActiveTickets = stationData.reduce((sum, s) => sum + s.activeTickets, 0);

  const handleClearBaseline = async () => {
    setIsClearingReset(true);
    try {
      const res = await adminApi.clearStationMetricsReset();
      if (res.success) {
        toast.success('Shift baseline reset cleared. Showing full day metrics.', {
          title: 'Baseline Restored',
        });
        onRefresh?.();
      } else {
        toast.error(res.error || 'Failed to clear baseline reset.');
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to clear baseline reset.');
    } finally {
      setIsClearingReset(false);
    }
  };

  const formattedResetTime = telemetry?.stationMetricsResetAt
    ? new Date(telemetry.stationMetricsResetAt).toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : null;

  return (
    <ScrollView className="flex-1 min-w-0 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
      <View className="w-full min-w-0 max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* 1. Header & Title */}
        <View className="mb-4 flex-row flex-wrap items-center justify-end md:justify-between gap-3">
          <Text className="hidden md:block text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
            Live Stations
          </Text>

          <Pressable
            onPress={() => setShowResetModal(true)}
            className="w-full sm:w-auto min-h-[48px] flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-4 active:opacity-85"
          >
            <RotateCcw size={16} color="#810021" />
            <Text className="ml-2 text-base font-bold text-[#1A1617]">Reset Shift</Text>
          </Pressable>
        </View>

        {/* 2. Filter Bar: Today, Yesterday, This Week, This Month (Directly on canvas, zero wrapper box) */}
        <View className="mb-5 flex-col sm:flex-row sm:items-center justify-between gap-3">
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-2">
              {TIMEFRAME_BUTTONS.map((tf) => {
                const isActive = timeframe === tf.key;
                return (
                  <Pressable
                    key={tf.key}
                    onPress={() => onChangeTimeframe?.(tf.key)}
                    className={`min-h-[48px] items-center justify-center rounded-xl border px-4 ${
                      isActive
                        ? 'bg-[#810021] border-[#810021]'
                        : 'bg-[#F5F3EB] border-[#D8D2C5] active:opacity-85'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold whitespace-nowrap ${
                        isActive ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                    >
                      {tf.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>

          <View className="flex-row items-center gap-2 px-1 shrink-0">
            <View className="h-2.5 w-2.5 rounded-full bg-[#810021]" />
            <Text className="text-base font-semibold text-[#706864]">
              {timeframe === 'today' ? 'Live Sync' : telemetry?.timeframeLabel || 'Selected Period'}
            </Text>
          </View>
        </View>

        {/* 2b. Shift Baseline Active Notice (if reset was triggered) */}
        {timeframe === 'today' && telemetry?.stationMetricsResetAt && (
          <View className="mb-5 flex-col sm:flex-row sm:items-center justify-between rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 gap-3">
            <View className="flex-row items-center gap-2.5">
              <Sparkles size={18} color="#810021" />
              <Text className="text-base font-bold text-[#1A1617]">
                Shift Baseline Active ({formattedResetTime})
              </Text>
            </View>
            <View className="flex-row flex-wrap items-center gap-2">
              <Pressable
                onPress={onToggleIgnoreReset}
                className="min-h-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] px-4 active:opacity-85"
              >
                <Text className="text-base font-bold text-[#1A1617]">
                  {isShowingFullDay ? 'Active Shift' : 'Full Day'}
                </Text>
              </Pressable>
              <Pressable
                onPress={handleClearBaseline}
                disabled={isClearingReset}
                className="min-h-[48px] items-center justify-center rounded-xl bg-[#EAE6DA] border border-[#E2DED6] px-4 active:opacity-85"
              >
                <Text className="text-base font-semibold text-[#1A1617]">Clear</Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* 3. Executive Overview Banner (Table Turnover & Aggregated SLA in 3-Color Scheme) */}
        <View className="mb-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
          {/* Card 1: Avg Table Turnover Time */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#706864]">Avg Turnover</Text>
              <Clock size={18} color="#706864" />
            </View>
            <Text
              className="mt-2 text-xl font-black text-[#1A1617]"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {telemetry?.tableTurnover?.avgFormatted || '0 min'}
            </Text>
            <Text
              className="mt-1 text-base text-[#706864]"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {telemetry?.tableTurnover?.totalTablesTurned || 0} turned
            </Text>
          </View>

          {/* Card 2: Overall SLA Compliance % */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#706864]">On-Time SLA</Text>
              <CheckCircle2 size={18} color="#810021" />
            </View>
            <Text
              className="mt-2 text-xl font-black text-[#1A1617]"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {telemetry?.stationsOverview?.overallSlaPercent ?? 100}%
            </Text>
            <Text className="mt-1 text-base text-[#706864]">Target SLA compliance</Text>
          </View>

          {/* Card 3: Total Completed Orders */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#706864]">Total Fulfilled</Text>
              <PackageCheck size={18} color="#706864" />
            </View>
            <Text
              className="mt-2 text-xl font-black text-[#1A1617]"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {telemetry?.stationsOverview?.totalCompletedTickets || 0}
            </Text>
            <Text className="mt-1 text-base text-[#706864]">
              Busiest: {telemetry?.stationsOverview?.busiestStation || 'Bar Counter'}
            </Text>
          </View>

          {/* Card 4: Active In-Flight Tickets */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-base font-bold text-[#706864]">Active Queue</Text>
              <Activity size={18} color="#810021" />
            </View>
            <Text
              className="mt-2 text-xl font-black text-[#810021]"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {totalActiveTickets}
            </Text>
            <Text className="mt-1 text-base text-[#706864]">In-flight tickets</Text>
          </View>
        </View>

        {/* 4. Station Cards */}
        <View className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stationData.map((st) => {
            const IconComp = st.icon;
            return (
              <View
                key={st.id}
                className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5"
              >
                {/* Station Header */}
                <View className="flex-row items-center justify-between mb-3 flex-wrap gap-2">
                  <View className="flex-row items-center gap-3 min-w-0 flex-1">
                    <View
                      className={`h-11 w-11 items-center justify-center rounded-xl ${st.color}`}
                    >
                      <IconComp size={20} color="#F5F3EB" />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text className="text-base font-bold text-[#1A1617]">{st.name}</Text>
                      <Text className="text-base text-[#706864]">{st.role}</Text>
                    </View>
                  </View>

                  {/* Online Heartbeat Indicator */}
                  <View className="flex-row items-center rounded-full bg-[#F5F3EB] border border-[#E2DED6] px-3 py-1.5">
                    <View
                      className={`h-2.5 w-2.5 rounded-full mr-2 ${
                        st.isOnline ? 'bg-[#1F7A4C]' : 'bg-[#706864]'
                      }`}
                    />
                    <Text className="text-base font-semibold text-[#1A1617]">
                      {st.isOnline ? 'Online' : 'Offline'}
                    </Text>
                  </View>
                </View>

                {/* Station Metrics Grid */}
                <View className="grid grid-cols-2 sm:grid-cols-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] p-3.5 mb-3 gap-3">
                  <View>
                    <Text className="text-base font-medium text-[#706864]">Active Queue</Text>
                    <Text
                      className="text-xl font-black text-[#1A1617]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {st.activeTickets}
                    </Text>
                    {st.activeTickets > 0 && (
                      <Text
                        className={`text-base font-semibold ${
                          st.isOnline ? 'text-[#810021]' : 'text-[#706864]'
                        }`}
                        style={{ fontVariant: ['tabular-nums'] }}
                      >
                        {st.isOnline ? `Live: ${st.liveActiveTime}` : 'Queued'}
                      </Text>
                    )}
                  </View>

                  <View>
                    <Text className="text-base font-medium text-[#706864]">Avg Time</Text>
                    <Text
                      className="text-xl font-black text-[#1A1617]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {st.avgTime}
                    </Text>
                    <Text
                      className="text-base text-[#706864]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {st.completedCount > 0 ? `${st.completedCount} done` : 'No orders'}
                    </Text>
                  </View>

                  <View>
                    <Text className="text-base font-medium text-[#706864]">Target SLA</Text>
                    <Text
                      className="text-xl font-black text-[#1A1617]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {st.targetTime}
                    </Text>
                    <Text className="text-base text-[#706864]">Target</Text>
                  </View>

                  <View>
                    <Text className="text-base font-medium text-[#706864]">Overdue</Text>
                    <Text
                      className={`text-xl font-black ${
                        st.lateCount > 0 ? 'text-[#9F1239]' : 'text-[#1A1617]'
                      }`}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {st.lateCount}
                    </Text>
                    <Text
                      className="text-base text-[#706864]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {st.onTimeRate}% on-time
                    </Text>
                  </View>
                </View>

                {/* Stock Notice */}
                {st.stockoutCount > 0 ? (
                  <View className="flex-row items-center rounded-xl bg-[#F5F3EB] border border-[#9F1239]/40 px-3.5 py-2.5">
                    <AlertTriangle size={16} color="#9F1239" />
                    <Text
                      className="ml-2 text-base font-semibold text-[#9F1239]"
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      Out of stock: {st.stockoutCount} items
                    </Text>
                  </View>
                ) : (
                  <View className="flex-row items-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] px-3.5 py-2.5">
                    <CheckCircle2 size={16} color="#1F7A4C" />
                    <Text className="ml-2 text-base font-medium text-[#1A1617]">
                      All items healthy
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Reset Baseline Modal */}
        <ResetStationBaselineModal
          visible={showResetModal}
          onClose={() => setShowResetModal(false)}
          onSuccess={() => {
            onRefresh?.();
          }}
        />
      </View>
    </ScrollView>
  );
};
