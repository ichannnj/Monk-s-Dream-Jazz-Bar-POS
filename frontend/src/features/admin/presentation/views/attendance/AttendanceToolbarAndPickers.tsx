import React from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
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
    { value: 'pos_only', label: 'POS Users', icon: Users },
    { value: 'support_only', label: 'Support Staff', icon: Users },
  ];

  return (
    <>
      {/* Sleek Top Header Bar */}
      <View className="mb-5 flex-col md:flex-row md:items-center justify-between gap-3">
        <View className="flex-row items-center gap-2.5 flex-wrap">
          <Text className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
            Daily Time Record (DTR)
          </Text>
          <View className="rounded-full bg-[#F7F5F2] border border-stone-200 px-3 py-1">
            <Text className="text-base font-bold text-[#810021]">{dateRange.label}</Text>
          </View>
        </View>

        {/* Action Shortcuts */}
        <View className="flex-row flex-wrap items-center gap-2">
          {Platform.OS === 'web' && (
            <>
              {/* Print A4 Report Button */}
              <Pressable
                onPress={handleOpenPrintModal}
                className="min-h-[48px] px-3.5 flex-row items-center justify-center rounded-xl border border-stone-200 bg-white active:bg-stone-50 shadow-xs"
                accessibilityLabel="Print Daily Time Record"
              >
                <Printer size={16} color="#1A1617" />
                <Text className="ml-1.5 text-base font-bold text-[#1A1617]">Print</Text>
              </Pressable>

              {/* Excel Spreadsheet Export Button */}
              <Pressable
                onPress={handleExportExcel}
                className="min-h-[48px] px-3.5 flex-row items-center justify-center rounded-xl border border-stone-200 bg-white active:bg-stone-50 shadow-xs"
                accessibilityLabel="Export Daily Time Record to Excel Spreadsheet"
              >
                <FileSpreadsheet size={16} color="#810021" />
                <Text className="ml-1.5 text-base font-bold text-[#1A1617]">Excel</Text>
              </Pressable>

              {!isReadOnly && (
                <Pressable
                  onPress={() => window.open('?mode=timeclock', '_blank', 'noopener,noreferrer')}
                  className="h-10 px-3 flex-row items-center justify-center rounded-xl border border-stone-200 bg-white active:bg-stone-50 shadow-xs"
                  accessibilityLabel="Launch Timeclock Kiosk in new tab"
                >
                  <ExternalLink size={15} color="#810021" />
                  <Text className="ml-1.5 text-xs font-bold text-[#810021]">Timeclock ↗</Text>
                </Pressable>
              )}
            </>
          )}

          {onOpenOtPolicy && (
            <Pressable
              onPress={onOpenOtPolicy}
              className="h-10 px-3 flex-row items-center justify-center rounded-xl border border-stone-200 bg-white active:bg-stone-50 shadow-xs"
            >
              <Clock size={15} color="#810021" />
              <Text className="ml-1.5 text-xs font-bold text-[#810021]">Shift &amp; OT Policy</Text>
            </Pressable>
          )}

          {onNavigateToRoster && (
            <Pressable
              onPress={onNavigateToRoster}
              className="h-10 px-3 flex-row items-center justify-center rounded-xl border border-stone-200 bg-white active:bg-stone-50 shadow-xs"
            >
              <Users size={15} color="#1A1617" />
              <Text className="ml-1.5 text-xs font-bold text-stone-800">Roster →</Text>
            </Pressable>
          )}
        </View>
      </View>

      {/* Quick Timeframe Segmented Bar (1-Tap Admin Presets) */}
      <View className="mb-3 flex-row flex-wrap items-center gap-1.5 rounded-2xl border border-stone-200/80 bg-white p-1.5 shadow-xs">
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
              className={`min-h-[40px] px-3.5 rounded-xl items-center justify-center ${
                active ? 'bg-[#810021]' : 'bg-transparent active:bg-stone-100'
              }`}
            >
              <Text className={`text-xs font-bold ${active ? 'text-white' : 'text-stone-700'}`}>
                {tab.label}
              </Text>
            </Pressable>
          );
        })}

        <View className="ml-auto">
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
            className="min-w-[190px]"
          />
        </View>
      </View>

      {/* Date Stepper, Filter & Search Row (Zero Truncation) */}
      <View className="mb-4 flex-col sm:flex-row items-stretch sm:items-center gap-2.5 rounded-2xl border border-stone-200/80 bg-white p-2.5 shadow-xs">
        {dateRange.isSingleDay && (
          <View className="flex-row items-center gap-1">
            <Pressable
              onPress={() => handleStepDay(-1)}
              className="min-h-[44px] min-w-[44px] items-center justify-center rounded-xl bg-stone-100 active:bg-stone-200"
              accessibilityLabel="Previous day"
            >
              <ChevronLeft size={18} color="#44403c" />
            </Pressable>

            <Pressable
              onPress={() => {
                setDatePickerMode('day');
                setIsDatePickerModalOpen(true);
              }}
              className="min-h-[44px] px-3.5 flex-row items-center justify-center rounded-xl bg-[#EFECE6] border border-stone-200 active:bg-stone-200"
            >
              <Calendar size={15} color="#810021" />
              <Text className="ml-1.5 text-sm font-bold text-stone-900">{dateRange.start}</Text>
            </Pressable>

            <Pressable
              onPress={() => handleStepDay(1)}
              disabled={dateRange.start >= todayStr}
              className={`min-h-[44px] min-w-[44px] items-center justify-center rounded-xl ${
                dateRange.start >= todayStr
                  ? 'bg-stone-50 opacity-40 cursor-not-allowed'
                  : 'bg-stone-100 active:bg-stone-200'
              }`}
              accessibilityLabel="Next day"
            >
              <ChevronRight size={18} color="#44403c" />
            </Pressable>
          </View>
        )}

        <PosDropdown
          options={statusFilterOptions}
          value={statusFilter}
          onChange={setStatusFilter}
          prefixLabel="Filter:"
          sheetTitle="Filter Records"
          className="w-full sm:w-56"
        />

        {setIncludeAdmins && (
          <Pressable
            onPress={() => setIncludeAdmins(!includeAdmins)}
            className={`min-h-[48px] px-3.5 flex-row items-center justify-center rounded-xl border ${
              includeAdmins ? 'border-[#810021]/30 bg-[#EFECE6]' : 'border-stone-200 bg-stone-50'
            }`}
            accessibilityLabel="Toggle Admin inclusion in DTR"
          >
            <Users size={16} color={includeAdmins ? '#810021' : '#706864'} />
            <Text
              className={`ml-1.5 text-base font-bold ${
                includeAdmins ? 'text-[#810021]' : 'text-[#706864]'
              }`}
            >
              {includeAdmins ? 'Admins: Included' : 'Admins: Excluded'}
            </Text>
          </Pressable>
        )}

        <View className="flex-1">
          <AdminInput
            placeholder="Search staff by name, role, or @username..."
            value={searchQuery}
            onChangeText={setSearchQuery}
            leftElement={<Search size={18} color="#78716c" />}
          />
        </View>
      </View>
    </>
  );
};
