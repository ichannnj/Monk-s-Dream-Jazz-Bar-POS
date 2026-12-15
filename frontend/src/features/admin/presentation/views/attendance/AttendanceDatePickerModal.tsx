import React from 'react';
import { PosCalendarModal, addBusinessDays } from '@/features/shared';
import { PeriodFilter } from './attendance.types';

interface AttendanceDatePickerModalProps {
  visible: boolean;
  onClose: () => void;
  datePickerMode: 'day' | 'week' | 'month';
  setDatePickerMode: (mode: 'day' | 'week' | 'month') => void;
  calendarYear: number;
  setCalendarYear: React.Dispatch<React.SetStateAction<number>>;
  calendarMonth: number;
  setCalendarMonth: React.Dispatch<React.SetStateAction<number>>;
  todayStr: string;
  selectedDate: string;
  selectedWeekRange?: { start: string; end: string } | null;
  setSelectedWeekRange?: (range: { start: string; end: string } | null) => void;
  period: PeriodFilter;
  setSelectedDate: (d: string) => void;
  setPeriod: (p: PeriodFilter) => void;
  handleSelectDay: (day: number) => void;
  handleSelectMonth: (mIdx: number, yNum: number) => void;
}

export const AttendanceDatePickerModal: React.FC<AttendanceDatePickerModalProps> = ({
  visible,
  onClose,
  datePickerMode,
  setDatePickerMode,
  calendarYear,
  setCalendarYear,
  calendarMonth,
  setCalendarMonth,
  todayStr,
  selectedDate,
  selectedWeekRange,
  period,
  setSelectedDate,
  setPeriod,
  handleSelectDay,
  handleSelectMonth,
}) => {
  const handleSelectDateString = (dateStr: string) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    setCalendarYear(y);
    setCalendarMonth(m - 1);
    handleSelectDay(d);
  };

  return (
    <PosCalendarModal
      visible={visible}
      onClose={onClose}
      title="Select Attendance Date"
      subtitle="Choose any business date, week, or month to inspect shifts"
      mode={datePickerMode}
      onModeChange={setDatePickerMode}
      availableModes={['day', 'week', 'month']}
      weekStartsOn={1}
      calendarYear={calendarYear}
      calendarMonth={calendarMonth}
      onChangeYear={setCalendarYear}
      onChangeMonth={setCalendarMonth}
      selectedDate={period === 'specific_day' || period === 'today' ? selectedDate : undefined}
      selectedWeekRange={period === 'select_week' ? selectedWeekRange : undefined}
      todayStr={todayStr}
      maxDate={todayStr}
      onSelectDate={handleSelectDateString}
      onSelectMonth={handleSelectMonth}
      presets={[
        {
          label: 'Today',
          onPress: () => {
            setSelectedDate(todayStr);
            setPeriod('today');
            onClose();
          },
        },
        {
          label: 'Yesterday',
          onPress: () => {
            setSelectedDate(addBusinessDays(todayStr, -1));
            setPeriod('yesterday');
            onClose();
          },
        },
        {
          label: 'This Week',
          onPress: () => {
            setPeriod('this_week');
            onClose();
          },
        },
        {
          label: 'This Month',
          onPress: () => {
            setPeriod('this_month');
            onClose();
          },
        },
      ]}
      quickJumpLabel="Today"
      onQuickJumpToday={() => {
        setSelectedDate(todayStr);
        setPeriod('today');
        onClose();
      }}
    />
  );
};
