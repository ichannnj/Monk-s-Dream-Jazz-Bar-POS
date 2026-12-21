import React, { useMemo } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Plus } from 'lucide-react-native';
import type { VenueEvent } from '../../domain/event.types';
import { useResponsive } from '@/features/shared';
import {
  getManilaTodayDateString,
  formatShowtimeRange,
  formatShortDate,
} from '../utils/eventFormatters';
import { EventSummaryCard } from './EventSummaryCard';

interface WeekScheduleViewProps {
  currentDate: Date;
  events: VenueEvent[];
  onSelectEvent: (event: VenueEvent) => void;
  onAddEvent?: (dateString: string) => void;
  isAdmin?: boolean;
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const WeekScheduleView: React.FC<WeekScheduleViewProps> = ({
  currentDate,
  events,
  onSelectEvent,
  onAddEvent,
  isAdmin = false,
}) => {
  const { isMobile } = useResponsive();
  const todayStr = getManilaTodayDateString();
  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  const weekDays = useMemo(() => {
    const d = new Date(currentDate);
    const dayOfWeek = d.getDay();
    const sunday = new Date(d);
    sunday.setDate(d.getDate() - dayOfWeek);

    const days = [];

    const eventsByDate = new Map<string, VenueEvent[]>();
    events.forEach((ev) => {
      const list = eventsByDate.get(ev.event_date) || [];
      list.push(ev);
      eventsByDate.set(ev.event_date, list);
    });

    for (let i = 0; i < 7; i++) {
      const current = new Date(sunday);
      current.setDate(sunday.getDate() + i);
      const dateString = `${current.getFullYear()}-${String(current.getMonth() + 1).padStart(2, '0')}-${String(current.getDate()).padStart(2, '0')}`;
      days.push({
        date: current,
        dateString,
        dayOfWeekName: WEEKDAYS[i],
        dayOfMonth: current.getDate(),
        isToday: dateString === todayStr,
        events: eventsByDate.get(dateString) || [],
      });
    }

    return days;
  }, [currentDate, events, todayStr]);

  // Mobile Phone: 1-column responsive list grouped by day of week
  if (isMobile) {
    return (
      <View className="space-y-4">
        {weekDays.map((col) => {
          const hasEvents = col.events.length > 0;
          const canAddHere = isAdmin && onAddEvent;

          return (
            <View
              key={col.dateString}
              className={`rounded-2xl border p-4 space-y-3 ${
                col.isToday ? 'border-[#810021] bg-[#F5F3EB]' : 'border-[#D8D2C5] bg-[#F5F3EB]'
              }`}
            >
              {/* Day Header (clean date + inline + Schedule action, no redundant Today pill) */}
              <View className="flex-row items-center justify-between gap-2 pb-2.5 border-b border-[#D8D2C5]">
                <Text
                  className={`text-base font-bold flex-1 min-w-0 ${
                    col.isToday ? 'text-[#810021]' : 'text-[#1A1617]'
                  }`}
                  numberOfLines={1}
                >
                  {formatShortDate(col.dateString)}
                </Text>

                {canAddHere ? (
                  <Pressable
                    onPress={() => onAddEvent(col.dateString)}
                    accessibilityRole="button"
                    accessibilityLabel={`Schedule event on ${formatShortDate(col.dateString)}`}
                    className="min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-transparent px-3.5 active:bg-[#EAE6DA]/60 shrink-0"
                    style={touchStyle}
                  >
                    <Plus size={16} color="#810021" aria-hidden={true} />
                    <Text className="text-base font-bold text-[#810021]">Schedule</Text>
                  </Pressable>
                ) : null}
              </View>

              {/* Day's Events */}
              {!hasEvents ? (
                <Text className="text-base text-[#706864] py-1">No scheduled performances</Text>
              ) : (
                <View className="space-y-2">
                  {col.events.map((ev) => (
                    <EventSummaryCard
                      key={ev.id}
                      event={ev}
                      onPress={onSelectEvent}
                      showDate={false}
                      isAdmin={isAdmin}
                      compact={true}
                    />
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>
    );
  }

  // Tablet & Desktop: 7-column Week Board
  return (
    <View className="overflow-hidden rounded-2xl border border-[#D8D2C5] bg-[#F5F3EB]">
      <View className="flex-row divide-x divide-[#D8D2C5]">
        {weekDays.map((col) => {
          const canAddHere = isAdmin && onAddEvent;

          return (
            <View
              key={col.dateString}
              className={`flex-1 min-w-0 p-3 flex-col justify-between min-h-[300px] ${
                col.isToday ? 'bg-[#EAE6DA]/55' : 'bg-[#F5F3EB]'
              }`}
            >
              {/* Day Header */}
              <View className="mb-3 pb-2 border-b border-[#D8D2C5] flex-row items-center justify-between gap-1">
                <View>
                  <Text className="text-base font-bold text-[#706864] uppercase">
                    {col.dayOfWeekName.slice(0, 3)}
                  </Text>
                  <Text
                    className={`text-lg font-extrabold tabular-nums mt-0.5 ${
                      col.isToday ? 'text-[#810021]' : 'text-[#1A1617]'
                    }`}
                  >
                    {col.dayOfMonth}
                  </Text>
                </View>

                {canAddHere ? (
                  <Pressable
                    onPress={() => onAddEvent(col.dateString)}
                    accessibilityRole="button"
                    accessibilityLabel={`Schedule event on ${col.dateString}`}
                    className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:bg-[#EAE6DA]"
                    style={touchStyle}
                  >
                    <Plus size={16} color="#810021" aria-hidden={true} />
                  </Pressable>
                ) : null}
              </View>

              {/* Day Events Column */}
              <View className="flex-1 space-y-2">
                {col.events.map((ev) => {
                  const showtime = formatShowtimeRange(ev.start_time, ev.end_time);

                  return (
                    <Pressable
                      key={ev.id}
                      onPress={() => onSelectEvent(ev)}
                      accessibilityRole="button"
                      accessibilityLabel={`View ${ev.title}`}
                      className="rounded-xl border border-[#D8D2C5] bg-[#EAE6DA]/50 p-2.5 active:bg-[#EAE6DA]"
                      style={touchStyle}
                    >
                      <Text
                        numberOfLines={1}
                        className="text-base font-bold text-[#1A1617] leading-tight"
                      >
                        {ev.title}
                      </Text>

                      {ev.performer_name ? (
                        <Text
                          numberOfLines={1}
                          className="text-base font-medium text-[#706864] mt-0.5"
                        >
                          {ev.performer_name}
                        </Text>
                      ) : null}

                      {showtime ? (
                        <Text className="text-base font-bold text-[#810021] tabular-nums mt-1">
                          {showtime}
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })}

                {col.events.length === 0 ? (
                  <Text className="text-base text-[#706864] pt-1 text-center">No events</Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};
