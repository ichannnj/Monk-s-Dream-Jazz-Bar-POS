import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { ChevronLeft, ChevronRight, CalendarDays, Columns, List } from 'lucide-react-native';
import type { CalendarViewMode } from '../../domain/event.types';

export interface EventCalendarControlsProps {
  currentPeriodTitle: string;
  viewMode: CalendarViewMode;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onGoToToday: () => void;
  onSetViewMode: (mode: CalendarViewMode) => void;
  actionMenuSlot?: React.ReactNode;
}

export const EventCalendarControls: React.FC<EventCalendarControlsProps> = ({
  currentPeriodTitle,
  viewMode,
  onPrevPeriod,
  onNextPeriod,
  onGoToToday,
  onSetViewMode,
  actionMenuSlot,
}) => {
  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  return (
    <View className="flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
      {/* Date Navigation & Current Period */}
      <View className="flex-row items-center gap-2 flex-wrap">
        <View className="flex-row items-center rounded-xl border border-ledger-border bg-ledger-surface p-1 gap-1">
          <Pressable
            onPress={onPrevPeriod}
            accessibilityRole="button"
            accessibilityLabel="Previous period"
            className="min-h-[48px] min-w-[48px] rounded-lg bg-ledger-canvas active:opacity-80 items-center justify-center"
            style={touchStyle}
          >
            <ChevronLeft size={18} color="#1A1617" aria-hidden={true} />
          </Pressable>

          <Pressable
            onPress={onGoToToday}
            accessibilityRole="button"
            accessibilityLabel="Jump to today"
            className="min-h-[48px] px-3.5 rounded-lg bg-ledger-canvas active:opacity-80 items-center justify-center"
            style={touchStyle}
          >
            <Text className="text-base font-bold text-ledger-ink">Today</Text>
          </Pressable>

          <Pressable
            onPress={onNextPeriod}
            accessibilityRole="button"
            accessibilityLabel="Next period"
            className="min-h-[48px] min-w-[48px] rounded-lg bg-ledger-canvas active:opacity-80 items-center justify-center"
            style={touchStyle}
          >
            <ChevronRight size={18} color="#1A1617" aria-hidden={true} />
          </Pressable>

          <Text
            className="px-3 text-base font-black text-ledger-ink tabular-nums"
            accessibilityLiveRegion="polite"
          >
            {currentPeriodTitle}
          </Text>
        </View>

        {/* View Mode Toggle: Month, Week, Agenda */}
        <View className="flex-row rounded-xl border border-ledger-border bg-ledger-surface p-1 gap-1">
          {(
            [
              { key: 'month', label: 'Month', Icon: CalendarDays, a11y: 'Month view' },
              { key: 'week', label: 'Week', Icon: Columns, a11y: 'Week view' },
              { key: 'agenda', label: 'Agenda', Icon: List, a11y: 'Agenda list view' },
            ] as const
          ).map(({ key, label, Icon, a11y }) => {
            const active = viewMode === key;
            return (
              <Pressable
                key={key}
                onPress={() => onSetViewMode(key)}
                accessibilityRole="button"
                accessibilityLabel={a11y}
                accessibilityState={{ selected: active }}
                className={`min-h-[48px] flex-row items-center gap-1.5 px-3.5 rounded-lg ${
                  active ? 'bg-velvet' : 'active:bg-ledger-canvas'
                }`}
                style={touchStyle}
              >
                <Icon size={16} color={active ? '#F5F3EB' : '#706864'} aria-hidden={true} />
                <Text
                  className={`text-base font-bold ${
                    active ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Action Menu Slot */}
      {actionMenuSlot ? <View className="self-end sm:self-auto">{actionMenuSlot}</View> : null}
    </View>
  );
};
