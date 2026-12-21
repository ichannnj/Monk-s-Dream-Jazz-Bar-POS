import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Image } from 'expo-image';
import { Plus, Clock, Music } from 'lucide-react-native';
import type { VenueEvent, CalendarDayCell } from '../../domain/event.types';
import { useResponsive } from '@/features/shared';
import {
  getManilaTodayDateString,
  formatShowtimeRange,
  formatShortDate,
} from '../utils/eventFormatters';
import { EventSummaryCard } from './EventSummaryCard';

interface MonthCalendarGridProps {
  currentDate: Date;
  events: VenueEvent[];
  onSelectEvent: (event: VenueEvent) => void;
  onAddEvent?: (dateString: string) => void;
  isAdmin?: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const MonthCalendarGrid: React.FC<MonthCalendarGridProps> = ({
  currentDate,
  events,
  onSelectEvent,
  onAddEvent,
  isAdmin = false,
}) => {
  const { isMobile } = useResponsive();
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const todayStr = getManilaTodayDateString();

  // Selected date for phone view
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  // Group events by date
  const eventsByDate = useMemo(() => {
    const map = new Map<string, VenueEvent[]>();
    events.forEach((ev) => {
      const list = map.get(ev.event_date) || [];
      list.push(ev);
      map.set(ev.event_date, list);
    });
    return map;
  }, [events]);

  // Compute 35 or 42 calendar cells
  const calendarCells: CalendarDayCell[] = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startDayOfWeek = firstDayOfMonth.getDay(); // 0 is Sunday
    const totalDaysInMonth = lastDayOfMonth.getDate();

    const cells: CalendarDayCell[] = [];

    // Previous month padding
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const pDay = prevMonthLastDay - i;
      const d = new Date(year, month - 1, pDay);
      const dateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(pDay).padStart(2, '0')}`;
      cells.push({
        date: d,
        dateString,
        dayOfMonth: pDay,
        isCurrentMonth: false,
        isToday: dateString === todayStr,
        events: eventsByDate.get(dateString) || [],
      });
    }

    // Current month days
    for (let day = 1; day <= totalDaysInMonth; day++) {
      const d = new Date(year, month, day);
      const dateString = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({
        date: d,
        dateString,
        dayOfMonth: day,
        isCurrentMonth: true,
        isToday: dateString === todayStr,
        events: eventsByDate.get(dateString) || [],
      });
    }

    // Trailing next month padding
    const remaining = (7 - (cells.length % 7)) % 7;
    const targetLength = cells.length + remaining < 35 ? 35 : cells.length + remaining;
    let nextMonthDay = 1;
    while (cells.length < targetLength) {
      const d = new Date(year, month + 1, nextMonthDay);
      const dateString = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(nextMonthDay).padStart(2, '0')}`;
      cells.push({
        date: d,
        dateString,
        dayOfMonth: nextMonthDay,
        isCurrentMonth: false,
        isToday: dateString === todayStr,
        events: eventsByDate.get(dateString) || [],
      });
      nextMonthDay++;
    }

    return cells;
  }, [year, month, eventsByDate, todayStr]);

  // Phone view (<768px): Compact monthly grid boxes that showcase the event poster inside the cell
  if (isMobile) {
    const selectedDateEvents = eventsByDate.get(selectedDateStr) || [];

    return (
      <View className="space-y-4">
        <View className="overflow-hidden rounded-2xl border border-ledger-border bg-ledger-surface p-2.5 sm:p-3">
          {/* Weekday labels */}
          <View className="flex-row items-center justify-between mb-1.5 pb-1.5 border-b border-ledger-border">
            {WEEKDAYS.map((day) => (
              <View key={day} className="flex-1 items-center">
                <Text className="text-base font-bold text-ledger-muted uppercase">
                  {day.slice(0, 1)}
                </Text>
              </View>
            ))}
          </View>

          {/* Month day grid */}
          <View className="flex-row flex-wrap -m-0.5">
            {calendarCells.map((cell) => {
              const isSelected = cell.dateString === selectedDateStr;
              const hasEvents = cell.events.length > 0;
              const firstEventWithPoster = cell.events.find((e) => Boolean(e.poster_url));
              const posterUrl = firstEventWithPoster?.poster_url;

              return (
                <View key={cell.dateString} className="w-[14.28%] p-0.5">
                  <Pressable
                    onPress={() => setSelectedDateStr(cell.dateString)}
                    accessibilityRole="button"
                    accessibilityLabel={`${formatShortDate(cell.dateString)}, ${cell.events.length} events`}
                    style={
                      Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined
                    }
                    className={`relative w-full aspect-square rounded-xl overflow-hidden flex-col justify-between p-1 border transition-colors ${
                      isSelected
                        ? 'border-[#810021] ring-2 ring-[#810021] ring-inset shadow-xs'
                        : cell.isToday
                          ? 'border-[#810021]/40 bg-rose-50/20'
                          : cell.isCurrentMonth
                            ? 'border-stone-200/80 bg-stone-50/40 active:bg-stone-100'
                            : 'border-stone-100 bg-stone-50/10 opacity-30'
                    }`}
                  >
                    {/* Background Poster Artwork if available */}
                    {posterUrl ? (
                      <View className="absolute inset-0 z-0">
                        <Image
                          source={{ uri: posterUrl }}
                          style={{ width: '100%', height: '100%' }}
                          contentFit="cover"
                          accessibilityLabel="Event poster preview"
                        />
                        <View className="absolute inset-0 bg-black/45" />
                      </View>
                    ) : null}

                    {/* Day number */}
                    <View className="z-10 flex-row items-center justify-between w-full">
                      <Text
                        className={`text-base font-bold leading-tight tabular-nums ${
                          posterUrl
                            ? 'text-ledger-surface'
                            : isSelected
                              ? 'text-velvet'
                              : cell.isToday
                                ? 'text-velvet'
                                : cell.isCurrentMonth
                                  ? 'text-ledger-ink'
                                  : 'text-ledger-subtle'
                        }`}
                      >
                        {cell.dayOfMonth}
                      </Text>

                      {hasEvents && !posterUrl ? (
                        <View className="h-2 w-2 rounded-full bg-velvet" />
                      ) : null}
                    </View>

                    {/* Event indicator dots (up to 3) instead of redundant 8px micro-text */}
                    <View className="z-10 w-full flex-row items-center gap-1 pb-0.5 pl-0.5">
                      {hasEvents
                        ? cell.events
                            .slice(0, 3)
                            .map((ev) => (
                              <View
                                key={ev.id}
                                className={`h-1.5 w-1.5 rounded-full ${
                                  posterUrl ? 'bg-[#F5F3EB]' : 'bg-[#810021]'
                                }`}
                              />
                            ))
                        : null}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        </View>

        {/* Selected Date Detail Card */}
        <View className="rounded-2xl border border-[#D8D2C5] bg-[#F5F3EB] p-4 space-y-3">
          <View className="flex-row items-center justify-between gap-2 pb-2.5 border-b border-[#D8D2C5]">
            <View className="flex-row items-center gap-2 flex-wrap flex-1 min-w-0">
              <Text className="text-base font-bold text-[#1A1617]">
                {formatShortDate(selectedDateStr)}
              </Text>
              {selectedDateStr === todayStr ? (
                <View className="rounded-full border border-[#810021]/30 px-2.5 py-0.5">
                  <Text className="text-base font-bold text-[#810021]">Today</Text>
                </View>
              ) : null}
            </View>

            {isAdmin && onAddEvent ? (
              <Pressable
                onPress={() => onAddEvent(selectedDateStr)}
                accessibilityRole="button"
                accessibilityLabel={`Schedule event on ${formatShortDate(selectedDateStr)}`}
                className="min-h-[48px] flex-row items-center justify-center gap-1.5 rounded-xl border border-[#D8D2C5] bg-transparent px-3.5 active:bg-[#EAE6DA]/60 shrink-0"
              >
                <Plus size={16} color="#810021" aria-hidden={true} />
                <Text className="text-base font-bold text-[#810021]">Schedule</Text>
              </Pressable>
            ) : null}
          </View>

          {selectedDateEvents.length === 0 ? (
            <View className="py-4 items-center justify-center">
              <Text className="text-base text-[#706864] text-center">
                No performances scheduled on this date.
              </Text>
            </View>
          ) : (
            <View className="space-y-2">
              {selectedDateEvents.map((ev) => (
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
      </View>
    );
  }

  // Tablet & Desktop (>=768px): Full 7-column calendar with event poster thumbnails inside boxes
  return (
    <View className="overflow-hidden rounded-2xl border border-ledger-border bg-ledger-surface">
      {/* Weekday Header */}
      <View className="flex-row border-b border-ledger-border bg-ledger-canvas">
        {WEEKDAYS.map((day) => (
          <View key={day} className="flex-1 py-2.5 sm:py-3 items-center justify-center">
            <Text className="text-base font-bold tracking-wider text-ledger-muted uppercase">
              {day}
            </Text>
          </View>
        ))}
      </View>

      {/* Calendar Grid */}
      <View className="flex-row flex-wrap divide-y divide-stone-200/70">
        {calendarCells.map((cell) => {
          const canAddHere = isAdmin && cell.isCurrentMonth && onAddEvent;

          return (
            <View
              key={cell.dateString}
              className={`w-[14.28%] min-h-[135px] sm:min-h-[160px] p-2 border-r border-stone-200/70 flex-col justify-between ${
                !cell.isCurrentMonth
                  ? 'bg-stone-50/40 opacity-40'
                  : cell.isToday
                    ? 'bg-rose-50/20'
                    : 'bg-[#F5F3EB]'
              }`}
            >
              {/* Day Number Header */}
              <View className="flex-row items-center justify-between mb-1.5">
                <Text
                  className={`text-base font-semibold ${
                    cell.isToday
                      ? 'h-6 w-6 rounded-full bg-[#810021] text-center font-bold text-[#F5F3EB] leading-6 text-[11px]'
                      : cell.isCurrentMonth
                        ? 'text-stone-800'
                        : 'text-stone-400'
                  }`}
                >
                  {cell.dayOfMonth}
                </Text>

                {canAddHere ? (
                  <Pressable
                    onPress={() => onAddEvent(cell.dateString)}
                    accessibilityRole="button"
                    accessibilityLabel={`Add event on ${cell.dateString}`}
                    className="h-6 w-6 items-center justify-center rounded hover:bg-stone-100 text-stone-400 hover:text-stone-700"
                  >
                    <Plus size={12} color="#78716c" aria-hidden={true} />
                  </Pressable>
                ) : null}
              </View>

              {/* Event Cards inside Day Cell with Poster Previews */}
              <View className="flex-1 space-y-1.5">
                {cell.events.slice(0, 2).map((ev) => {
                  const showtime = formatShowtimeRange(ev.start_time, ev.end_time);

                  return (
                    <Pressable
                      key={ev.id}
                      onPress={() => onSelectEvent(ev)}
                      accessibilityRole="button"
                      accessibilityLabel={`View ${ev.title}`}
                      className="group/card relative overflow-hidden rounded-lg border border-stone-200/90 bg-[#F5F3EB] hover:border-[#810021] active:bg-rose-50 transition-colors shadow-2xs"
                      style={
                        Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined
                      }
                    >
                      {/* Hero Thumbnail Banner */}
                      {ev.poster_url ? (
                        <View className="relative h-10 sm:h-12 w-full overflow-hidden bg-stone-100">
                          <Image
                            source={{ uri: ev.poster_url }}
                            style={{ width: '100%', height: '100%' }}
                            contentFit="cover"
                            accessibilityLabel={`${ev.title} poster`}
                          />
                          <View className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />
                          <View className="absolute bottom-0.5 left-1 right-1">
                            <Text
                              numberOfLines={1}
                              className="text-[10px] sm:text-[11px] font-bold text-white leading-tight drop-shadow-sm"
                            >
                              {ev.title}
                            </Text>
                          </View>
                        </View>
                      ) : (
                        <View className="flex-row items-center gap-1 bg-rose-50/90 p-1 sm:p-1.5 border-b border-rose-100">
                          <Music size={11} color="#810021" aria-hidden={true} />
                          <Text
                            numberOfLines={1}
                            className="flex-1 text-[10px] sm:text-[11px] font-bold text-stone-900"
                          >
                            {ev.title}
                          </Text>
                        </View>
                      )}

                      {/* Event Meta Line */}
                      <View className="flex-row items-center justify-between bg-[#F5F3EB] px-1.5 py-0.5 border-t border-stone-100">
                        {showtime ? (
                          <View className="flex-row items-center gap-0.5">
                            <Clock size={9} color="#810021" aria-hidden={true} />
                            <Text className="text-[9px] sm:text-[10px] font-bold text-[#810021]">
                              {showtime.split('–')[0]?.trim()}
                            </Text>
                          </View>
                        ) : null}

                        {ev.genre ? (
                          <Text
                            numberOfLines={1}
                            className="text-[9px] text-stone-500 font-medium max-w-[60px]"
                          >
                            {ev.genre}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}

                {cell.events.length > 2 ? (
                  <Text className="text-[10px] font-semibold text-stone-500 pl-1">
                    +{cell.events.length - 2} more
                  </Text>
                ) : null}
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
};
