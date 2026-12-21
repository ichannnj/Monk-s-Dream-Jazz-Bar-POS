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
  mobilePrimaryActionSlot?: React.ReactNode;
}

export const EventCalendarControls: React.FC<EventCalendarControlsProps> = ({
  currentPeriodTitle,
  viewMode,
  onPrevPeriod,
  onNextPeriod,
  onGoToToday,
  onSetViewMode,
  actionMenuSlot,
  mobilePrimaryActionSlot,
}) => {
  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  return (
    <View className="flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      {/* Left/Top: Period Navigation & View Switcher (No outer box or muddy track backgrounds) */}
      <View className="flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
        {/* Clean Period Navigator directly on canvas */}
        <View className="flex-row items-center justify-between sm:justify-start gap-2">
          <Pressable
            onPress={onPrevPeriod}
            accessibilityRole="button"
            accessibilityLabel="Previous period"
            className="min-h-[48px] min-w-[48px] rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-80 items-center justify-center"
            style={touchStyle}
          >
            <ChevronLeft size={18} color="#1A1617" aria-hidden={true} />
          </Pressable>

          <View className="flex-row items-center justify-center gap-2 flex-1 sm:flex-initial px-1 min-w-0">
            <Text
              numberOfLines={1}
              className="text-base font-black text-[#1A1617] tabular-nums"
              accessibilityLiveRegion="polite"
            >
              {currentPeriodTitle}
            </Text>

            <Pressable
              onPress={onGoToToday}
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              className="min-h-[48px] px-3.5 rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-80 items-center justify-center shrink-0"
              style={touchStyle}
            >
              <Text className="text-base font-bold text-[#810021]">Today</Text>
            </Pressable>
          </View>

          <Pressable
            onPress={onNextPeriod}
            accessibilityRole="button"
            accessibilityLabel="Next period"
            className="min-h-[48px] min-w-[48px] rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-80 items-center justify-center"
            style={touchStyle}
          >
            <ChevronRight size={18} color="#1A1617" aria-hidden={true} />
          </Pressable>
        </View>

        {/* View Mode Toggle: Flat standalone 1px pills (equal 3-col on mobile, zero track box) */}
        <View className="flex-row items-center gap-2 w-full sm:w-auto">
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
                className={`flex-1 sm:flex-initial min-h-[48px] flex-row items-center justify-center gap-1.5 px-3.5 rounded-xl border ${
                  active
                    ? 'bg-[#810021] border-[#810021]'
                    : 'bg-[#F5F3EB] border-[#D8D2C5] active:opacity-85'
                }`}
                style={touchStyle}
              >
                <Icon size={16} color={active ? '#F5F3EB' : '#706864'} aria-hidden={true} />
                <Text
                  className={`text-base font-bold ${active ? 'text-[#F5F3EB]' : 'text-[#1A1617]'}`}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Right/Bottom: Actions + Mobile Primary Action (50/50 paired row on mobile) */}
      {actionMenuSlot || mobilePrimaryActionSlot ? (
        <View className="flex-row items-center gap-2">
          {actionMenuSlot ? <View className="flex-1 md:flex-none">{actionMenuSlot}</View> : null}
          {mobilePrimaryActionSlot ? (
            <View className="flex-1 md:hidden">{mobilePrimaryActionSlot}</View>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};
