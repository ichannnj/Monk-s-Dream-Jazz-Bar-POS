import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, ChevronDown } from 'lucide-react-native';
import { ResponsiveModal } from './ResponsiveModal';
import { generateCalendarMatrix } from './timeInputUtils';

export const CALENDAR_MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export interface PosCalendarPreset {
  label: string;
  onPress: () => void;
}

export interface PosCalendarModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  /** 'day' | 'week' | 'month' */
  mode?: 'day' | 'week' | 'month';
  onModeChange?: (mode: 'day' | 'week' | 'month') => void;
  /** Which modes to show in the switcher; omit or pass [] to hide switcher */
  availableModes?: ('day' | 'week' | 'month')[];
  /** 1 = Monday-first (reporting), 0 = Sunday-first (events) */
  weekStartsOn?: 0 | 1;
  calendarYear: number;
  calendarMonth: number;
  onChangeYear: (year: number) => void;
  onChangeMonth: (month: number) => void;
  /** Selected single date YYYY-MM-DD */
  selectedDate?: string;
  /** Selected week range YYYY-MM-DD */
  selectedWeekRange?: { start: string; end: string } | null;
  /** Selected month { year, month } */
  selectedMonthYear?: { year: number; month: number };
  /** Manila business today YYYY-MM-DD */
  todayStr: string;
  /** Optional max selectable date YYYY-MM-DD (e.g. todayStr to disable future dates) */
  maxDate?: string;
  onSelectDate: (dateStr: string) => void;
  onSelectMonth?: (monthIdx: number, yearNum: number) => void;
  presets?: PosCalendarPreset[];
  quickJumpLabel?: string;
  onQuickJumpToday?: () => void;
}

export const PosCalendarModal: React.FC<PosCalendarModalProps> = ({
  visible,
  onClose,
  title = 'Select Date',
  subtitle,
  mode = 'day',
  onModeChange,
  availableModes = ['day', 'week', 'month'],
  weekStartsOn = 1,
  calendarYear,
  calendarMonth,
  onChangeYear,
  onChangeMonth,
  selectedDate,
  selectedWeekRange,
  selectedMonthYear,
  todayStr,
  maxDate,
  onSelectDate,
  onSelectMonth,
  presets,
  quickJumpLabel = 'Today',
  onQuickJumpToday,
}) => {
  const [isMonthYearJumpOpen, setIsMonthYearJumpOpen] = useState(false);

  const cells = useMemo(
    () => generateCalendarMatrix(calendarYear, calendarMonth, weekStartsOn),
    [calendarYear, calendarMonth, weekStartsOn]
  );

  const weekdayHeaders =
    weekStartsOn === 1
      ? ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
      : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

  const maxYear = maxDate ? Number(maxDate.slice(0, 4)) : 2099;
  const maxMonth = maxDate ? Number(maxDate.slice(5, 7)) - 1 : 11;

  const isNextMonthDisabled =
    Boolean(maxDate) &&
    (calendarYear > maxYear || (calendarYear === maxYear && calendarMonth >= maxMonth));

  const isNextYearDisabled = Boolean(maxDate) && calendarYear >= maxYear;

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      onChangeMonth(11);
      onChangeYear(calendarYear - 1);
    } else {
      onChangeMonth(calendarMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (isNextMonthDisabled) return;
    if (calendarMonth === 11) {
      onChangeMonth(0);
      onChangeYear(calendarYear + 1);
    } else {
      onChangeMonth(calendarMonth + 1);
    }
  };

  const showMonthGrid = mode === 'month' || isMonthYearJumpOpen;
  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  return (
    <ResponsiveModal
      visible={visible}
      onClose={() => {
        setIsMonthYearJumpOpen(false);
        onClose();
      }}
      title={title}
      subtitle={subtitle}
      headerIcon={<Calendar size={20} color="#810021" />}
      size="md"
    >
      <View className="gap-4">
        {/* Mode Switcher */}
        {availableModes.length > 1 && onModeChange ? (
          <View className="flex-row rounded-2xl bg-ledger-canvas border border-ledger-border p-1.5">
            {availableModes.map((m) => {
              const active = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    setIsMonthYearJumpOpen(false);
                    onModeChange(m);
                  }}
                  style={touchStyle}
                  className={`flex-1 min-h-[48px] items-center justify-center rounded-xl ${
                    active ? 'bg-ledger-surface border border-ledger-border' : 'active:opacity-75'
                  }`}
                >
                  <Text
                    className={`text-base font-bold capitalize ${
                      active ? 'text-velvet' : 'text-ledger-muted'
                    }`}
                  >
                    {m}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {/* Optional Quick Preset Chips */}
        {presets && presets.length > 0 ? (
          <View className="flex-row flex-wrap gap-2">
            {presets.map((preset) => (
              <Pressable
                key={preset.label}
                onPress={preset.onPress}
                style={touchStyle}
                className="min-h-[48px] px-3.5 rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:opacity-80"
              >
                <Text className="text-base font-bold text-ledger-ink">{preset.label}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {showMonthGrid ? (
          <View>
            {/* Year Navigation */}
            <View className="flex-row items-center justify-between mb-4 pb-3 border-b border-ledger-border">
              <Pressable
                onPress={() => onChangeYear(calendarYear - 1)}
                style={touchStyle}
                className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-ledger-canvas border border-ledger-border active:opacity-80"
                accessibilityRole="button"
                accessibilityLabel="Previous year"
              >
                <ChevronLeft size={20} color="#1A1617" strokeWidth={2.2} />
              </Pressable>

              <Text
                className="text-xl font-black text-ledger-ink tabular-nums"
                accessibilityLiveRegion="polite"
              >
                {calendarYear}
              </Text>

              <Pressable
                onPress={() => !isNextYearDisabled && onChangeYear(calendarYear + 1)}
                disabled={isNextYearDisabled}
                style={touchStyle}
                className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-ledger-border ${
                  isNextYearDisabled
                    ? 'bg-ledger-canvas opacity-35'
                    : 'bg-ledger-canvas active:opacity-80'
                }`}
                accessibilityRole="button"
                accessibilityLabel="Next year"
              >
                <ChevronRight size={20} color="#1A1617" strokeWidth={2.2} />
              </Pressable>
            </View>

            {/* 12 Months Grid */}
            <View className="flex-row flex-wrap justify-between gap-y-2.5">
              {CALENDAR_MONTH_NAMES.map((mName, mIdx) => {
                const isFuture =
                  Boolean(maxDate) &&
                  (calendarYear > maxYear || (calendarYear === maxYear && mIdx > maxMonth));
                const isSelectedMonth =
                  mode === 'month' &&
                  selectedMonthYear?.year === calendarYear &&
                  selectedMonthYear?.month === mIdx;

                return (
                  <Pressable
                    key={mName}
                    disabled={isFuture}
                    onPress={() => {
                      if (isFuture) return;
                      if (isMonthYearJumpOpen && mode !== 'month') {
                        onChangeMonth(mIdx);
                        setIsMonthYearJumpOpen(false);
                      } else {
                        onSelectMonth?.(mIdx, calendarYear);
                      }
                    }}
                    style={touchStyle}
                    className={`w-[31.5%] min-h-[52px] items-center justify-center rounded-xl border ${
                      isFuture
                        ? 'opacity-30 bg-ledger-canvas border-transparent'
                        : isSelectedMonth
                          ? 'bg-velvet border-velvet'
                          : 'bg-ledger-canvas border-ledger-border active:opacity-80'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isFuture
                          ? 'text-ledger-muted'
                          : isSelectedMonth
                            ? 'text-ledger-surface'
                            : 'text-ledger-ink'
                      }`}
                    >
                      {mName.slice(0, 3)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View>
            {/* Month/Year Header with Quick-Jump */}
            <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-ledger-border">
              <Pressable
                onPress={handlePrevMonth}
                style={touchStyle}
                className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-ledger-canvas border border-ledger-border active:opacity-80"
                accessibilityRole="button"
                accessibilityLabel="Previous month"
              >
                <ChevronLeft size={20} color="#1A1617" strokeWidth={2.2} />
              </Pressable>

              <Pressable
                onPress={() => setIsMonthYearJumpOpen(true)}
                style={touchStyle}
                accessibilityRole="button"
                accessibilityLabel="Jump to month or year"
                className="min-h-[48px] px-4 flex-row items-center justify-center gap-1.5 rounded-xl active:bg-ledger-canvas"
              >
                <Text
                  className="text-xl font-black text-ledger-ink"
                  accessibilityLiveRegion="polite"
                >
                  {CALENDAR_MONTH_NAMES[calendarMonth]}{' '}
                  <Text className="tabular-nums font-extrabold text-ledger-muted">
                    {calendarYear}
                  </Text>
                </Text>
                <ChevronDown size={18} color="#706864" aria-hidden={true} />
              </Pressable>

              <Pressable
                onPress={handleNextMonth}
                disabled={isNextMonthDisabled}
                style={touchStyle}
                className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-ledger-border ${
                  isNextMonthDisabled
                    ? 'bg-ledger-canvas opacity-35'
                    : 'bg-ledger-canvas active:opacity-80'
                }`}
                accessibilityRole="button"
                accessibilityLabel="Next month"
              >
                <ChevronRight size={20} color="#1A1617" strokeWidth={2.2} />
              </Pressable>
            </View>

            {/* Weekday Column Headers */}
            <View className="flex-row mb-1.5">
              {weekdayHeaders.map((d) => (
                <View key={d} className="w-[14.2857%] items-center py-1">
                  <Text className="text-base font-bold text-ledger-muted uppercase">{d}</Text>
                </View>
              ))}
            </View>

            {/* Fixed 6-Row (42-cell) Calendar Grid */}
            <View className="flex-row flex-wrap">
              {cells.map((cell, idx) => {
                const isToday = cell.dateString === todayStr;
                const isFuture = Boolean(maxDate && cell.dateString > maxDate);
                const isInWeek =
                  mode === 'week' &&
                  Boolean(selectedWeekRange) &&
                  cell.dateString >= selectedWeekRange!.start &&
                  cell.dateString <= selectedWeekRange!.end;
                const isWeekStart =
                  isInWeek && (idx % 7 === 0 || cell.dateString === selectedWeekRange?.start);
                const isWeekEnd =
                  isInWeek && (idx % 7 === 6 || cell.dateString === selectedWeekRange?.end);
                const isSelectedDay = mode === 'day' && selectedDate === cell.dateString;

                const cellShapeClass = isInWeek
                  ? `${isWeekStart ? 'rounded-l-xl' : ''} ${isWeekEnd ? 'rounded-r-xl' : ''}`
                  : 'rounded-xl';

                return (
                  <Pressable
                    key={cell.dateString}
                    disabled={isFuture}
                    onPress={() => !isFuture && onSelectDate(cell.dateString)}
                    accessibilityRole="button"
                    accessibilityLabel={cell.dateString}
                    accessibilityState={{
                      selected: isSelectedDay || isInWeek,
                      disabled: isFuture,
                    }}
                    style={touchStyle}
                    className={`w-[14.2857%] min-h-[48px] items-center justify-center ${cellShapeClass} ${
                      isFuture
                        ? 'opacity-25'
                        : isSelectedDay || isInWeek
                          ? 'bg-velvet'
                          : isToday
                            ? 'border border-velvet bg-velvet-subtle'
                            : 'active:bg-ledger-canvas'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold tabular-nums ${
                        isFuture
                          ? 'text-ledger-muted'
                          : isSelectedDay || isInWeek
                            ? 'text-ledger-surface'
                            : !cell.isCurrentMonth
                              ? 'text-ledger-subtle'
                              : isToday
                                ? 'text-velvet'
                                : 'text-ledger-ink'
                      }`}
                    >
                      {cell.day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* Footer */}
        <View className="pt-4 border-t border-ledger-border flex-row items-center justify-between gap-3">
          {onQuickJumpToday ? (
            <Pressable
              onPress={onQuickJumpToday}
              style={touchStyle}
              className="min-h-[48px] px-5 items-center justify-center rounded-xl bg-ledger-canvas border border-ledger-border active:opacity-80"
            >
              <Text className="text-base font-bold text-ledger-ink">{quickJumpLabel}</Text>
            </Pressable>
          ) : (
            <View />
          )}

          <Pressable
            onPress={() => {
              setIsMonthYearJumpOpen(false);
              onClose();
            }}
            style={touchStyle}
            className="min-h-[48px] px-6 items-center justify-center rounded-xl bg-velvet active:opacity-90"
          >
            <Text className="text-base font-bold text-ledger-surface">Done</Text>
          </Pressable>
        </View>
      </View>
    </ResponsiveModal>
  );
};
