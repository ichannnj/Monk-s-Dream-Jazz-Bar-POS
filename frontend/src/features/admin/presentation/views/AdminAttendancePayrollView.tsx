import React from 'react';
import { View, ScrollView } from 'react-native';
import { useAttendancePayrollController } from './attendance/useAttendancePayrollController';
import { AttendanceToolbarAndPickers } from './attendance/AttendanceToolbarAndPickers';
import { AttendanceSummaryKpiRow } from './attendance/AttendanceSummaryKpiRow';
import { AttendanceRosterTable } from './attendance/AttendanceRosterTable';
import { PosDatePickerModal } from '@/features/shared';
import { AttendanceEditAndBonusModals } from './attendance/AttendanceEditAndBonusModals';
import { AttendanceReportModal } from './attendance/AttendanceReportModal';
import { OvertimePolicyQuickModal } from './attendance/OvertimePolicyQuickModal';

export interface AdminAttendancePayrollViewProps {
  onRefresh?: () => void;
  onNavigateToRoster?: () => void;
  isReadOnly?: boolean;
}

export const AdminAttendancePayrollView: React.FC<AdminAttendancePayrollViewProps> = ({
  onRefresh,
  onNavigateToRoster,
  isReadOnly = false,
}) => {
  const {
    period,
    setPeriod,
    statusFilter,
    setStatusFilter,
    searchQuery,
    setSearchQuery,
    selectedDate,
    selectedWeekRange,
    selectedMonthYear,
    customRange,
    handleApplyDatePicker,
    setSelectedDate,
    isDatePickerModalOpen,
    setIsDatePickerModalOpen,
    datePickerMode,
    setDatePickerMode,
    calendarYear,
    setCalendarYear,
    calendarMonth,
    setCalendarMonth,
    staffRoster,
    includeAdmins,
    setIncludeAdmins,
    isLoading,
    editingRecord,
    setEditingRecord,
    isReportModalOpen,
    setIsReportModalOpen,
    isOtPolicyModalOpen,
    setIsOtPolicyModalOpen,
    overtimePolicy,
    todayStr,
    dateRange,
    loadData,
    filteredSingleDayList,
    multiDayAggregates,
    periodTotals,
    handleStepDay,
    calendarDays,
    handleSelectDay,
    handleSelectMonth,
    handleSaveRecord,
    exportItems,
    dailyLogs,
    handleExportExcel,
  } = useAttendancePayrollController(onRefresh);

  return (
    <ScrollView className="flex-1 min-w-0 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
      <View className="w-full min-w-0 max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        <AttendanceToolbarAndPickers
          dateRange={dateRange}
          todayStr={todayStr}
          period={period}
          setPeriod={setPeriod}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isLoading={isLoading}
          loadData={loadData}
          handleOpenPrintModal={() => setIsReportModalOpen(true)}
          handleExportExcel={handleExportExcel}
          handleStepDay={handleStepDay}
          setDatePickerMode={setDatePickerMode}
          setIsDatePickerModalOpen={setIsDatePickerModalOpen}
          onOpenOtPolicy={isReadOnly ? undefined : () => setIsOtPolicyModalOpen(true)}
          onNavigateToRoster={isReadOnly ? undefined : onNavigateToRoster}
          includeAdmins={includeAdmins}
          setIncludeAdmins={setIncludeAdmins}
          isReadOnly={isReadOnly}
        />

        <View className="space-y-4">
          <AttendanceSummaryKpiRow periodTotals={periodTotals} dateRange={dateRange} />

          <AttendanceRosterTable
            dateRange={dateRange}
            filteredSingleDayList={filteredSingleDayList}
            multiDayAggregates={multiDayAggregates}
            loadData={loadData}
            setEditingRecord={setEditingRecord}
            isReadOnly={isReadOnly}
          />
        </View>

        <PosDatePickerModal
          visible={isDatePickerModalOpen}
          onClose={() => setIsDatePickerModalOpen(false)}
          title="Select Attendance Date"
          subtitle="Choose a business day, week, month, or custom range"
          allowedModes={['day', 'week', 'month', 'range']}
          initialMode={period === 'custom_range' ? 'range' : datePickerMode}
          selectedDate={selectedDate}
          selectedRange={
            period === 'custom_range' && customRange
              ? { startDate: customRange.start, endDate: customRange.end }
              : period === 'select_week' && selectedWeekRange
                ? { startDate: selectedWeekRange.start, endDate: selectedWeekRange.end }
                : null
          }
          selectedMonthYear={selectedMonthYear}
          presets={[
            { key: 'today', label: 'Today' },
            { key: 'yesterday', label: 'Yesterday' },
            { key: 'this_week', label: 'This Week' },
            { key: '1st_half', label: '1st–15th' },
            { key: '2nd_half', label: '16th–End' },
            { key: 'this_month', label: 'This Month' },
            { key: 'all', label: 'All-Time' },
          ]}
          activePresetKey={period}
          onSelectPreset={(key) => {
            setPeriod(key as any);
          }}
          onApply={handleApplyDatePicker}
        />

        {!isReadOnly && (
          <>
            <AttendanceEditAndBonusModals
              editingRecord={editingRecord}
              setEditingRecord={setEditingRecord}
              handleSaveRecord={handleSaveRecord}
              staffRoster={staffRoster}
              overtimePolicy={overtimePolicy}
            />

            <OvertimePolicyQuickModal
              visible={isOtPolicyModalOpen}
              onClose={() => setIsOtPolicyModalOpen(false)}
              policy={overtimePolicy}
              onSaved={loadData}
            />
          </>
        )}

        <AttendanceReportModal
          visible={isReportModalOpen}
          onClose={() => setIsReportModalOpen(false)}
          dateRangeLabel={dateRange.label}
          isSingleDay={dateRange.isSingleDay}
          items={exportItems}
          dailyLogs={dailyLogs}
          totals={periodTotals}
        />
      </View>
    </ScrollView>
  );
};

export default AdminAttendancePayrollView;
