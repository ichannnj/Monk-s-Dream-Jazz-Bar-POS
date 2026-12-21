import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { ChevronLeft, ChevronRight, CalendarDays, Columns, List } from 'lucide-react-native';
import type { CalendarViewMode } from '../../domain/event.types';

export interface EventCalendarControlsProps {
  currentPeriodTitle: string;
  viewMode: CalendarViewMode;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onSetViewMode: (mode: CalendarViewMode) => void;
  actionMenuSlot?: React.ReactNode;
}

export const EventCalendarControls: React.FC<EventCalendarControlsProps> = ({
  currentPeriodTitle,
  viewMode,
  onPrevPeriod,
  onNextPeriod,
  onSetViewMode,
  actionMenuSlot,
}) => {
  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  return (
    <View className="flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
      {/* Left/Top: Streamlined Period Navigator + View Switcher */}
      <View className="flex-col sm:flex-row sm:items-center gap-2.5 flex-wrap">
        {/* Row 1 on mobile: [<] Period Title [>] + compact Actions trigger */}
        <View className="flex-row items-center justify-between sm:justify-start gap-2">
          <View className="flex-1 sm:flex-initial flex-row items-center justify-between sm:justify-start gap-2 min-w-0">
            <Pressable
              onPress={onPrevPeriod}
              accessibilityRole="button"
              accessibilityLabel="Previous period"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-80 items-center justify-center shrink-0"
              style={touchStyle}
            >
              <ChevronLeft size={18} color="#1A1617" aria-hidden={true} />
            </Pressable>

            <View className="flex-1 sm:flex-initial items-center justify-center px-2 min-w-0">
              <Text
                numberOfLines={1}
                className="text-base font-black text-[#1A1617] tabular-nums text-center"
                accessibilityLiveRegion="polite"
              >
                {currentPeriodTitle}
              </Text>
            </View>

            <Pressable
              onPress={onNextPeriod}
              accessibilityRole="button"
              accessibilityLabel="Next period"
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-80 items-center justify-center shrink-0"
              style={touchStyle}
            >
              <ChevronRight size={18} color="#1A1617" aria-hidden={true} />
            </Pressable>
          </View>

          {/* Compact mobile overflow menu docked inline to save an entire vertical button row */}
          {actionMenuSlot ? <View className="md:hidden shrink-0">{actionMenuSlot}</View> : null}
        </View>

        {/* View Mode Toggle: Flat standalone 1px pills */}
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

      {/* Tablet / Desktop (>= 768px): Inline export & share actions */}
      {actionMenuSlot ? <View className="hidden md:flex">{actionMenuSlot}</View> : null}
    </View>
  );
};
