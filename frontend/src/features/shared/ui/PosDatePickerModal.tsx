import React, { useState, useMemo, useEffect } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Calendar, ChevronLeft, ChevronRight, Check } from 'lucide-react-native';
import { ResponsiveModal } from './ResponsiveModal';
import {
  toBusinessDate,
  getMonthGridCells,
  getWeekRangeForDate,
  formatHumanDateLabel,
  formatHumanRangeLabel,
} from '../utils/businessDay';

export type PosDatePickerMode = 'day' | 'week' | 'month' | 'range';

export interface PosDatePreset {
  key: string;
  label: string;
}

export interface PosDatePickerSelection {
  mode: PosDatePickerMode;
  /** YYYY-MM-DD (set in 'day' mode) */
  date?: string;
  /** YYYY-MM-DD range (set in 'week' or 'range' mode) */
  startDate?: string;
  endDate?: string;
  /** 0-indexed month + year (set in 'month' mode) */
  year?: number;
  month?: number;
}

export interface PosDatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  allowedModes?: PosDatePickerMode[];
  initialMode?: PosDatePickerMode;
  selectedDate?: string;
  selectedRange?: { startDate: string; endDate: string } | null;
  selectedMonthYear?: { year: number; month: number };
  allowFutureDates?: boolean;
  presets?: PosDatePreset[];
  activePresetKey?: string;
  onSelectPreset?: (presetKey: string) => void;
  onApply: (selection: PosDatePickerSelection) => void;
}

const MONTH_NAMES = [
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

const MODE_LABELS: Record<PosDatePickerMode, string> = {
  day: 'Day',
  week: 'Week',
  month: 'Month',
  range: 'Range',
};

export const PosDatePickerModal: React.FC<PosDatePickerModalProps> = ({
  visible,
  onClose,
  title = 'Select Date',
  subtitle,
  allowedModes = ['day', 'week', 'month', 'range'],
  initialMode = 'day',
  selectedDate,
  selectedRange,
  selectedMonthYear,
  allowFutureDates = false,
  presets,
  activePresetKey,
  onSelectPreset,
  onApply,
}) => {
  const todayStr = useMemo(() => toBusinessDate(), []);
  const [todayY, todayM] = useMemo(() => todayStr.split('-').map(Number), [todayStr]);

  const [mode, setMode] = useState<PosDatePickerMode>(initialMode);
  const [calendarYear, setCalendarYear] = useState<number>(todayY);
  const [calendarMonth, setCalendarMonth] = useState<number>(todayM - 1);
  const [isJumpingMonthYear, setIsJumpingMonthYear] = useState(false);

  // Draft range state for 2-tap range selection
  const [draftRangeStart, setDraftRangeStart] = useState<string | null>(null);
  const [draftRangeEnd, setDraftRangeEnd] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) return;
    setMode(allowedModes.includes(initialMode) ? initialMode : allowedModes[0]);
    setIsJumpingMonthYear(false);

    const anchor = selectedRange?.startDate || selectedDate || todayStr;
    const [ay, am] = anchor.split('-').map(Number);
    if (selectedMonthYear && initialMode === 'month') {
      setCalendarYear(selectedMonthYear.year);
      setCalendarMonth(selectedMonthYear.month);
    } else if (ay && am) {
      setCalendarYear(ay);
      setCalendarMonth(am - 1);
    } else {
      setCalendarYear(todayY);
      setCalendarMonth(todayM - 1);
    }

    if (selectedRange?.startDate && selectedRange?.endDate) {
      setDraftRangeStart(selectedRange.startDate);
      setDraftRangeEnd(selectedRange.endDate);
    } else {
      setDraftRangeStart(null);
      setDraftRangeEnd(null);
    }
  }, [
    visible,
    initialMode,
    allowedModes,
    selectedDate,
    selectedRange,
    selectedMonthYear,
    todayStr,
    todayY,
    todayM,
  ]);

  const calendarCells = useMemo(
    () => getMonthGridCells(calendarYear, calendarMonth),
    [calendarYear, calendarMonth]
  );

  const isCurrentOrFutureMonth = useMemo(() => {
    if (allowFutureDates) return false;
    return calendarYear > todayY || (calendarYear === todayY && calendarMonth >= todayM - 1);
  }, [allowFutureDates, calendarYear, calendarMonth, todayY, todayM]);

  const handlePrevMonth = () => {
    if (calendarMonth === 0) {
      setCalendarMonth(11);
      setCalendarYear((y) => y - 1);
    } else {
      setCalendarMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (isCurrentOrFutureMonth) return;
    if (calendarMonth === 11) {
      setCalendarMonth(0);
      setCalendarYear((y) => y + 1);
    } else {
      setCalendarMonth((m) => m + 1);
    }
  };

  const handleDayPress = (day: number) => {
    const dateStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    if (!allowFutureDates && dateStr > todayStr) return;

    if (mode === 'day') {
      onApply({ mode: 'day', date: dateStr });
      onClose();
      return;
    }

    if (mode === 'week') {
      const week = getWeekRangeForDate(dateStr, !allowFutureDates);
      onApply({ mode: 'week', startDate: week.start, endDate: week.end });
      onClose();
      return;
    }

    if (mode === 'range') {
      if (!draftRangeStart || (draftRangeStart && draftRangeEnd)) {
        setDraftRangeStart(dateStr);
        setDraftRangeEnd(null);
      } else if (dateStr < draftRangeStart) {
        setDraftRangeEnd(draftRangeStart);
        setDraftRangeStart(dateStr);
      } else {
        setDraftRangeEnd(dateStr);
      }
    }
  };

  const handleMonthPress = (mIdx: number) => {
    if (!allowFutureDates) {
      if (calendarYear > todayY || (calendarYear === todayY && mIdx > todayM - 1)) return;
    }
    if (mode === 'month') {
      onApply({ mode: 'month', year: calendarYear, month: mIdx });
      onClose();
    } else {
      setCalendarMonth(mIdx);
      setIsJumpingMonthYear(false);
    }
  };

  const handleApplyRange = () => {
    if (!draftRangeStart) return;
    const end = draftRangeEnd || draftRangeStart;
    onApply({ mode: 'range', startDate: draftRangeStart, endDate: end });
    onClose();
  };

  const showModeSwitcher = allowedModes.length > 1;
  const showMonthGrid = mode === 'month' || isJumpingMonthYear;

  const footerNode = (
    <View className="flex-row items-center justify-between gap-3">
      <Pressable
        onPress={() => {
          setCalendarYear(todayY);
          setCalendarMonth(todayM - 1);
          setIsJumpingMonthYear(false);
          if (mode === 'month') {
            onApply({ mode: 'month', year: todayY, month: todayM - 1 });
            onClose();
          } else if (mode === 'week') {
            const week = getWeekRangeForDate(todayStr, !allowFutureDates);
            onApply({ mode: 'week', startDate: week.start, endDate: week.end });
            onClose();
          } else if (mode === 'range') {
            setDraftRangeStart(todayStr);
            setDraftRangeEnd(todayStr);
          } else {
            onApply({ mode: 'day', date: todayStr });
            onClose();
          }
        }}
        className="min-h-[48px] px-4 rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] items-center justify-center active:opacity-85"
      >
        <Text className="text-base font-bold text-[#1A1617]">
          {mode === 'month' ? 'This Month' : mode === 'week' ? 'This Week' : 'Today'}
        </Text>
      </Pressable>

      {mode === 'range' ? (
        <Pressable
          onPress={handleApplyRange}
          disabled={!draftRangeStart}
          className={`min-h-[48px] px-5 rounded-xl flex-row items-center justify-center gap-2 ${
            draftRangeStart ? 'bg-[#810021] active:opacity-90' : 'bg-[#D8D2C5] opacity-60'
          }`}
        >
          <Check size={18} color="#F5F3EB" />
          <Text className="text-base font-bold text-[#F5F3EB]">Apply Range</Text>
        </Pressable>
      ) : (
        <Pressable
          onPress={onClose}
          className="min-h-[48px] px-5 rounded-xl bg-[#810021] items-center justify-center active:opacity-90"
        >
          <Text className="text-base font-bold text-[#F5F3EB]">Done</Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={subtitle}
      headerIcon={<Calendar size={20} color="#810021" />}
      footer={footerNode}
      size={presets && presets.length > 0 ? 'lg' : 'md'}
    >
      <View className="gap-4">
        {/* Optional Quick Presets Strip */}
        {presets && presets.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="flex-row items-center gap-2 pb-1">
              {presets.map((preset) => {
                const isActive = activePresetKey === preset.key;
                return (
                  <Pressable
                    key={preset.key}
                    onPress={() => {
                      onSelectPreset?.(preset.key);
                      onClose();
                    }}
                    className={`min-h-[48px] px-3.5 rounded-xl border items-center justify-center active:scale-[0.98] ${
                      isActive
                        ? 'bg-[#810021] border-[#810021]'
                        : 'bg-[#EAE6DA] border-[#D8D2C5] active:opacity-85'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isActive ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                      }`}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ScrollView>
        )}

        {/* Mode Switcher */}
        {showModeSwitcher && (
          <View className="flex-row rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] p-1 gap-1">
            {allowedModes.map((m) => {
              const isActive = mode === m;
              return (
                <Pressable
                  key={m}
                  onPress={() => {
                    setMode(m);
                    setIsJumpingMonthYear(false);
                  }}
                  className={`flex-1 min-h-[48px] items-center justify-center rounded-lg ${
                    isActive ? 'bg-[#F5F3EB] border border-[#D8D2C5]' : 'active:opacity-80'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      isActive ? 'text-[#810021]' : 'text-[#706864]'
                    }`}
                  >
                    {MODE_LABELS[m]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Live Range Preview Banner */}
        {mode === 'range' && !showMonthGrid && (
          <View className="rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] px-3.5 py-2.5 flex-row items-center justify-between gap-2">
            <Text
              className="text-base font-bold text-[#1A1617]"
              style={{ fontVariant: ['tabular-nums'] }}
            >
              {!draftRangeStart
                ? 'Tap a start date'
                : !draftRangeEnd
                  ? `From ${formatHumanDateLabel(draftRangeStart)} → Tap end date`
                  : formatHumanRangeLabel(draftRangeStart, draftRangeEnd)}
            </Text>
            {draftRangeStart && (
              <Pressable
                onPress={() => {
                  setDraftRangeStart(null);
                  setDraftRangeEnd(null);
                }}
                className="min-h-[48px] px-2.5 items-center justify-center"
              >
                <Text className="text-base font-bold text-[#810021]">Clear</Text>
              </Pressable>
            )}
          </View>
        )}

        {showMonthGrid ? (
          <View>
            {/* Year Stepper */}
            <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-[#D8D2C5]">
              <Pressable
                onPress={() => setCalendarYear((y) => y - 1)}
                className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] active:opacity-80"
                accessibilityLabel="Previous year"
              >
                <ChevronLeft size={20} color="#1A1617" />
              </Pressable>

              <Pressable
                onPress={() => mode !== 'month' && setIsJumpingMonthYear(false)}
                className="min-h-[48px] px-4 items-center justify-center"
              >
                <Text
                  className="text-lg font-bold text-[#1A1617]"
                  style={{ fontVariant: ['tabular-nums'] }}
                >
                  {calendarYear}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  if (allowFutureDates || calendarYear < todayY) {
                    setCalendarYear((y) => y + 1);
                  }
                }}
                disabled={!allowFutureDates && calendarYear >= todayY}
                className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] ${
                  !allowFutureDates && calendarYear >= todayY
                    ? 'bg-[#EAE6DA] opacity-40'
                    : 'bg-[#EAE6DA] active:opacity-80'
                }`}
                accessibilityLabel="Next year"
              >
                <ChevronRight size={20} color="#1A1617" />
              </Pressable>
            </View>

            {/* 12 Months Grid */}
            <View className="flex-row flex-wrap justify-between gap-y-2.5">
              {MONTH_NAMES.map((mName, mIdx) => {
                const isFuture =
                  !allowFutureDates &&
                  (calendarYear > todayY || (calendarYear === todayY && mIdx > todayM - 1));
                const isSelected =
                  mode === 'month' &&
                  selectedMonthYear?.year === calendarYear &&
                  selectedMonthYear?.month === mIdx;
                const isCurrent = calendarYear === todayY && mIdx === todayM - 1;

                return (
                  <Pressable
                    key={mName}
                    disabled={isFuture}
                    onPress={() => handleMonthPress(mIdx)}
                    className={`w-[31%] min-h-[48px] items-center justify-center rounded-xl border ${
                      isFuture
                        ? 'opacity-30 bg-[#EAE6DA] border-[#D8D2C5]'
                        : isSelected
                          ? 'bg-[#810021] border-[#810021]'
                          : isCurrent
                            ? 'bg-[#F5EBEF] border-[#810021]'
                            : 'bg-[#EAE6DA] border-[#D8D2C5] active:opacity-80'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isFuture
                          ? 'text-[#706864]'
                          : isSelected
                            ? 'text-[#F5F3EB]'
                            : isCurrent
                              ? 'text-[#810021]'
                              : 'text-[#1A1617]'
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
            {/* Month/Year Header with 1-Tap Jump */}
            <View className="flex-row items-center justify-between mb-3 pb-3 border-b border-[#D8D2C5]">
              <Pressable
                onPress={handlePrevMonth}
                className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#EAE6DA] border border-[#D8D2C5] active:opacity-80"
                accessibilityLabel="Previous month"
              >
                <ChevronLeft size={20} color="#1A1617" />
              </Pressable>

              <Pressable
                onPress={() => setIsJumpingMonthYear(true)}
                className="min-h-[48px] px-4 rounded-xl items-center justify-center active:bg-[#EAE6DA]"
                accessibilityLabel="Jump to month and year"
              >
                <Text className="text-lg font-bold text-[#1A1617]">
                  {MONTH_NAMES[calendarMonth]} {calendarYear}
                </Text>
              </Pressable>

              <Pressable
                onPress={handleNextMonth}
                disabled={isCurrentOrFutureMonth}
                className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] ${
                  isCurrentOrFutureMonth
                    ? 'bg-[#EAE6DA] opacity-40'
                    : 'bg-[#EAE6DA] active:opacity-80'
                }`}
                accessibilityLabel="Next month"
              >
                <ChevronRight size={20} color="#1A1617" />
              </Pressable>
            </View>

            {/* Weekday Labels */}
            <View className="flex-row justify-between mb-1.5">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <View key={d} className="w-[14.2%] items-center">
                  <Text className="text-base font-bold text-[#706864]">{d}</Text>
                </View>
              ))}
            </View>

            {/* Day Grid */}
            <View className="flex-row flex-wrap">
              {calendarCells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} className="w-[14.2%] min-h-[48px]" />;
                }

                const formattedDay = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isToday = formattedDay === todayStr;
                const isFuture = !allowFutureDates && formattedDay > todayStr;

                let isEndpoint = false;
                let isInSpan = false;

                if (mode === 'day') {
                  isEndpoint = selectedDate === formattedDay;
                } else if (mode === 'week' && selectedRange) {
                  isEndpoint =
                    formattedDay === selectedRange.startDate ||
                    formattedDay === selectedRange.endDate;
                  isInSpan =
                    formattedDay > selectedRange.startDate && formattedDay < selectedRange.endDate;
                } else if (mode === 'range' && draftRangeStart) {
                  const end = draftRangeEnd || draftRangeStart;
                  isEndpoint = formattedDay === draftRangeStart || formattedDay === end;
                  isInSpan = formattedDay > draftRangeStart && formattedDay < end;
                }

                return (
                  <Pressable
                    key={`day-${day}`}
                    disabled={isFuture}
                    onPress={() => handleDayPress(day)}
                    className={`w-[14.2%] min-h-[48px] items-center justify-center rounded-xl ${
                      isFuture
                        ? 'opacity-30'
                        : isEndpoint
                          ? 'bg-[#810021]'
                          : isInSpan
                            ? 'bg-[#F5EBEF]'
                            : isToday
                              ? 'border border-[#810021] bg-[#F5EBEF]'
                              : 'active:bg-[#EAE6DA]'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isFuture
                          ? 'text-[#706864]'
                          : isEndpoint
                            ? 'text-[#F5F3EB]'
                            : isInSpan || isToday
                              ? 'text-[#810021]'
                              : 'text-[#1A1617]'
                      }`}
                      style={{ fontVariant: ['tabular-nums'] }}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
      </View>
    </ResponsiveModal>
  );
};
