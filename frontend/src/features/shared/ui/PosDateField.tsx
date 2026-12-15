import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Calendar, ChevronDown } from 'lucide-react-native';
import { PosCalendarModal } from './PosCalendarModal';
import { formatHumanDate } from './timeInputUtils';
import { toBusinessDate } from '../utils/businessDay';

export interface PosDateFieldProps {
  label: string;
  /** 'YYYY-MM-DD' */
  value: string;
  onChange: (dateStr: string) => void;
  weekStartsOn?: 0 | 1;
  maxDate?: string;
  required?: boolean;
  error?: string;
  modalTitle?: string;
  modalSubtitle?: string;
}

export const PosDateField: React.FC<PosDateFieldProps> = ({
  label,
  value,
  onChange,
  weekStartsOn = 0,
  maxDate,
  required = false,
  error,
  modalTitle = 'Select Date',
  modalSubtitle,
}) => {
  const todayStr = toBusinessDate();
  const anchor = /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : todayStr;
  const [isOpen, setIsOpen] = useState(false);
  const [calendarYear, setCalendarYear] = useState(() => Number(anchor.slice(0, 4)));
  const [calendarMonth, setCalendarMonth] = useState(() => Number(anchor.slice(5, 7)) - 1);

  useEffect(() => {
    if (isOpen && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setCalendarYear(Number(value.slice(0, 4)));
      setCalendarMonth(Number(value.slice(5, 7)) - 1);
    }
  }, [isOpen, value]);

  const touchStyle = Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined;

  return (
    <View className="w-full">
      <Text className="mb-1.5 text-base font-bold text-ledger-ink">
        {label} {required ? <Text className="text-status-error">*</Text> : null}
      </Text>

      <Pressable
        onPress={() => setIsOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${formatHumanDate(value)}`}
        style={touchStyle}
        className={`min-h-[48px] flex-row items-center justify-between rounded-xl border px-3.5 py-2 bg-ledger-surface active:bg-ledger-canvas ${
          error ? 'border-status-error' : 'border-ledger-border'
        }`}
      >
        <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
          <Calendar size={18} color="#810021" aria-hidden={true} />
          <Text className="text-base font-bold text-ledger-ink tabular-nums" numberOfLines={1}>
            {formatHumanDate(value)}
          </Text>
        </View>
        <ChevronDown size={18} color="#706864" aria-hidden={true} />
      </Pressable>

      {error ? (
        <Text
          className="mt-1.5 text-base font-semibold text-status-error"
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      ) : null}

      <PosCalendarModal
        visible={isOpen}
        onClose={() => setIsOpen(false)}
        title={modalTitle}
        subtitle={modalSubtitle}
        mode="day"
        availableModes={['day']}
        weekStartsOn={weekStartsOn}
        calendarYear={calendarYear}
        calendarMonth={calendarMonth}
        onChangeYear={setCalendarYear}
        onChangeMonth={setCalendarMonth}
        selectedDate={value}
        todayStr={todayStr}
        maxDate={maxDate}
        onSelectDate={(dateStr) => {
          onChange(dateStr);
          setIsOpen(false);
        }}
        onQuickJumpToday={() => {
          onChange(todayStr);
          setIsOpen(false);
        }}
      />
    </View>
  );
};
