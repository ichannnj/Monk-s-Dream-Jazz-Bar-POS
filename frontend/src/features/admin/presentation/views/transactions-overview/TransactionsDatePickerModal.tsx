import React from 'react';
import { PosCalendarModal, toBusinessDate } from '@/features/shared';
import { type TimeframePeriod } from './transactionsOverview.types';

interface TransactionsDatePickerModalProps {
  isDatePickerModalOpen: boolean;
  setIsDatePickerModalOpen: (open: boolean) => void;
  datePickerMode: 'day' | 'week' | 'month';
  setDatePickerMode: (mode: 'day' | 'week' | 'month') => void;
  selectedPeriod: TimeframePeriod;
  calendarMonth: number;
  calendarYear: number;
  setCalendarYear: React.Dispatch<React.SetStateAction<number>>;
  setCalendarMonth: React.Dispatch<React.SetStateAction<number>>;
  monthNames?: string[];
  calendarDays?: (number | null)[];
  isCurrentOrFutureMonth?: boolean;
  isDayInSelectedWeek?: (day: number) => boolean;
  selectedMonthYear: { year: number; month: number };
  selectedWeekRange?: { startStr: string; endStr: string } | null;
  specificDate: string;
  handlePrevMonth?: () => void;
  handleNextMonth?: () => void;
  handleSelectDay: (day: number) => void;
  handleSelectMonth: (monthIndex: number, yearNum: number) => void;
}

export const TransactionsDatePickerModal: React.FC<TransactionsDatePickerModalProps> = ({
  isDatePickerModalOpen,
  setIsDatePickerModalOpen,
  datePickerMode,
  setDatePickerMode,
  selectedPeriod,
  calendarMonth,
  calendarYear,
  setCalendarYear,
  setCalendarMonth,
  selectedMonthYear,
  selectedWeekRange,
  specificDate,
  handleSelectDay,
  handleSelectMonth,
}) => {
  const todayStr = toBusinessDate();

  const handleSelectDateString = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    setCalendarYear(y);
    setCalendarMonth(m - 1);
    handleSelectDay(d);
  };

  return (
    <PosCalendarModal
      visible={isDatePickerModalOpen}
      onClose={() => setIsDatePickerModalOpen(false)}
      title={
        datePickerMode === 'day'
          ? 'Pick a Day'
          : datePickerMode === 'week'
            ? 'Pick a Week'
            : 'Pick a Month'
      }
      subtitle="Select a Manila business date, week, or month"
      mode={datePickerMode}
      onModeChange={setDatePickerMode}
      availableModes={['day', 'week', 'month']}
      weekStartsOn={1}
      calendarYear={calendarYear}
      calendarMonth={calendarMonth}
      onChangeYear={setCalendarYear}
      onChangeMonth={setCalendarMonth}
      selectedDate={selectedPeriod === 'custom' ? specificDate : undefined}
      selectedWeekRange={
        selectedPeriod === 'select_week' && selectedWeekRange
          ? { start: selectedWeekRange.startStr, end: selectedWeekRange.endStr }
          : undefined
      }
      selectedMonthYear={selectedPeriod === 'select_month' ? selectedMonthYear : undefined}
      todayStr={todayStr}
      maxDate={todayStr}
      onSelectDate={handleSelectDateString}
      onSelectMonth={handleSelectMonth}
      quickJumpLabel={
        datePickerMode === 'month'
          ? 'This Month'
          : datePickerMode === 'week'
            ? 'This Week'
            : 'Today'
      }
      onQuickJumpToday={() => {
        const [y, m, d] = todayStr.split('-').map(Number);
        setCalendarYear(y);
        setCalendarMonth(m - 1);
        if (datePickerMode === 'month') {
          handleSelectMonth(m - 1, y);
        } else {
          handleSelectDay(d);
        }
      }}
    />
  );
};
