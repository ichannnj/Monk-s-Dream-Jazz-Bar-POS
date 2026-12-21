import React from 'react';
import { View, Text, Pressable, ScrollView, Platform } from 'react-native';
import {
  Clock,
  Calendar,
  Users,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
  CheckCircle2,
  FileText,
  Printer,
  FileSpreadsheet,
} from 'lucide-react-native';
import { PosDropdown, PosDropdownOption } from '@/features/shared';
import { AdminInput } from '../../components';
import { PeriodFilter, ShiftStatusFilter } from './attendance.types';
import { DateRangeResult } from './attendanceDateUtils';

interface AttendanceToolbarProps {
  dateRange: DateRangeResult;
  todayStr: string;
  period: PeriodFilter;
  setPeriod: (val: PeriodFilter) => void;
  statusFilter: ShiftStatusFilter;
  setStatusFilter: (val: ShiftStatusFilter) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  isLoading: boolean;
  loadData: () => void;
  handleOpenPrintModal: () => void;
  handleExportExcel: () => void;
  handleStepDay: (step: -1 | 1) => void;
  setDatePickerMode: (mode: 'day' | 'week' | 'month') => void;
  setIsDatePickerModalOpen: (open: boolean) => void;
  onOpenOtPolicy?: () => void;
  onNavigateToRoster?: () => void;
  includeAdmins?: boolean;
  setIncludeAdmins?: (val: boolean) => void;
  isReadOnly?: boolean;
}

export const AttendanceToolbarAndPickers: React.FC<AttendanceToolbarProps> = ({
  dateRange,
  todayStr,
  period,
  setPeriod,
  statusFilter,
  setStatusFilter,
  searchQuery,
  setSearchQuery,
  isLoading,
  loadData,
  handleOpenPrintModal,
  handleExportExcel,
  handleStepDay,
  setDatePickerMode,
  setIsDatePickerModalOpen,
  onOpenOtPolicy,
  onNavigateToRoster,
  includeAdmins = true,
  setIncludeAdmins,
  isReadOnly = false,
}) => {
  const periodOptions: PosDropdownOption<PeriodFilter>[] = [
    { value: 'today', label: 'Today (Live Shift)', icon: Clock },
    { value: 'yesterday', label: 'Yesterday', icon: Calendar },
    { value: 'specific_day', label: 'Pick Specific Day...', icon: Calendar },
    { value: 'this_week', label: 'This Week (WTD)', icon: Clock },
    { value: 'select_week', label: 'Pick Specific Week...', icon: Calendar },
    { value: '1st_half', label: '1st–15th of Month', icon: Calendar },
    { value: '2nd_half', label: '16th–End of Month', icon: Calendar },
    { value: 'this_month', label: 'This Month (MTD)', icon: Calendar },
    { value: 'select_month', label: 'Pick Specific Month...', icon: Calendar },
    { value: 'all', label: 'All-Time History', icon: FileText },
  ];

  const statusFilterOptions: PosDropdownOption<ShiftStatusFilter>[] = [
    { value: 'all', label: 'All Staff', icon: Users },
    { value: 'clocked_in', label: 'Clocked In', icon: CheckCircle2 },
    { value: 'completed', label: 'Completed Shift', icon: Clock },
    { value: 'needs_review', label: 'Needs Review', icon: Clock },
    { value: 'absent', label: 'Absent / Unclocked', icon: Users },
    { value: 'pos_only', label: 'Operational Staff', icon: Users },
    { value: 'support_only', label: 'Support Personnel', icon: Users },
  ];

  return (
    <>
      {/* Sleek Top Header Bar */}
      <View className="mb-4 flex-col md:flex-row md:items-center justify-between gap-3">
        <View className="flex-row items-center gap-2.5 flex-wrap">
          <Text className="hidden md:block text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
            Daily Time Record (DTR)
          </Text>
          <View className="rounded-full bg-[#F5F3EB] border border-[#D8D2C5] px-3 py-1">
            <Text className="text-base font-bold text-[#810021] tabular-nums">
              {dateRange.label}
            </Text>
          </View>
        </View>

        {/* Action Shortcuts */}
        <View className="flex-row flex-wrap items-center gap-2">
          {Platform.OS === 'web' && (
            <>
              {/* Print A4 Report Button */}
              <Pressable
                onPress={handleOpenPrintModal}
                className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
                accessibilityLabel="Print Daily Time Record"
              >
                <Printer size={16} color="#1A1617" />
                <Text className="ml-1.5 text-base font-bold text-[#1A1617]">Print</Text>
              </Pressable>

              {/* Excel Spreadsheet Export Button */}
              <Pressable
                onPress={handleExportExcel}
                className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
                accessibilityLabel="Export Daily Time Record to Excel Spreadsheet"
              >
                <FileSpreadsheet size={16} color="#810021" />
                <Text className="ml-1.5 text-base font-bold text-[#1A1617]">Excel</Text>
              </Pressable>

              {!isReadOnly && (
                <Pressable
                  onPress={() => window.open('?mode=timeclock', '_blank', 'noopener,noreferrer')}
                  className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
                  accessibilityLabel="Launch Timeclock Kiosk in new tab"
                >
                  <ExternalLink size={16} color="#810021" />
                  <Text className="ml-1.5 text-base font-bold text-[#810021]">Timeclock ↗</Text>
                </Pressable>
              )}
            </>
          )}

          {onOpenOtPolicy && (
            <Pressable
              onPress={onOpenOtPolicy}
              className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
            >
              <Clock size={16} color="#810021" />
              <Text className="ml-1.5 text-base font-bold text-[#810021] whitespace-nowrap">
                Shift &amp; OT Policy
              </Text>
            </Pressable>
          )}

          {onNavigateToRoster && (
            <Pressable
              onPress={onNavigateToRoster}
              className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
            >
              <Users size={16} color="#1A1617" />
              <Text className="ml-1.5 text-base font-bold text-[#1A1617] whitespace-nowrap">
                Roster →
              </Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Quick Timeframe Presets (Directly on canvas, zero wrapper box) */}
      <View className="mb-3 flex-col sm:flex-row sm:items-center justify-between gap-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row items-center gap-2">
            {(
              [
                { key: 'today', label: 'Today' },
                { key: 'this_week', label: 'This Week' },
                { key: '1st_half', label: '1st–15th' },
                { key: '2nd_half', label: '16th–End' },
                { key: 'this_month', label: 'This Month' },
              ] as const
            ).map((tab) => {
              const active = period === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setPeriod(tab.key)}
                  className={`min-h-[48px] px-4 rounded-xl border items-center justify-center ${
                    active
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#F5F3EB] border-[#D8D2C5] active:opacity-85'
                  }`}
                >
                  <Text
                    className={`text-base font-bold whitespace-nowrap ${
                      active ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                    }`}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </ScrollView>

        <View className="w-full sm:w-auto shrink-0">
          <PosDropdown
            options={periodOptions}
            value={period}
            onChange={(val) => {
              setPeriod(val);
              if (val === 'specific_day') {
                setDatePickerMode('day');
                setIsDatePickerModalOpen(true);
              } else if (val === 'select_week') {
                setDatePickerMode('week');
                setIsDatePickerModalOpen(true);
              } else if (val === 'select_month') {
                setDatePickerMode('month');
                setIsDatePickerModalOpen(true);
              }
            }}
            prefixLabel="More:"
            sheetTitle="Select Timeframe"
            className="w-full sm:min-w-[200px]"
          />
        </View>
      </View>

      {/* Date Stepper, Filter & Search Row (Directly on canvas, zero wrapper box) */}
      <View className="mb-4 flex-col lg:flex-row items-stretch lg:items-center gap-2.5">
        {dateRange.isSingleDay && (
          <View className="flex-row items-center gap-1.5">
            <Pressable
              onPress={() => handleStepDay(-1)}
              className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-85"
              accessibilityLabel="Previous day"
            >
              <ChevronLeft size={18} color="#1A1617" />
            </Pressable>

            <Pressable
              onPress={() => {
                setDatePickerMode('day');
                setIsDatePickerModalOpen(true);
              }}
              className="min-h-[48px] flex-1 sm:flex-initial px-4 flex-row items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-85"
            >
              <Calendar size={16} color="#810021" />
              <Text
                className="ml-2 text-base font-bold text-[#1A1617]"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {dateRange.start}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleStepDay(1)}
              disabled={dateRange.start >= todayStr}
              className={`min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] ${
                dateRange.start >= todayStr
                  ? 'bg-[#F5F3EB] opacity-40 cursor-not-allowed'
                  : 'bg-[#F5F3EB] active:opacity-85'
              }`}
              accessibilityLabel="Next day"
            >
              <ChevronRight size={18} color="#1A1617" />
            </Pressable>
          </View>
        )}

        <PosDropdown
          options={statusFilterOptions}
          value={statusFilter}
          onChange={setStatusFilter}
          prefixLabel="Filter:"
          sheetTitle="Filter Records"
          className="w-full lg:w-60"
        />

        {setIncludeAdmins && (
          <Pressable
            onPress={() => setIncludeAdmins(!includeAdmins)}
            className={`min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border bg-[#F5F3EB] ${
              includeAdmins ? 'border-[#810021]/40' : 'border-[#D8D2C5]'
            }`}
            accessibilityLabel="Toggle Admin inclusion in DTR"
          >
            <Users size={16} color={includeAdmins ? '#810021' : '#706864'} />
            <Text
              className={`ml-2 text-base font-bold ${
                includeAdmins ? 'text-[#810021]' : 'text-[#706864]'
              }`}
            >
              {includeAdmins ? 'Admins: Included' : 'Admins: Excluded'}
            </Text>
          </Pressable>
        )}

        <View className="flex-1 min-w-0">
          <AdminInput
            placeholder="Search staff by name, role, or @username..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftElement={<Search size={18} color="#706864" />}
          />
        </View>
      </View>
    </>
  );
};
