import React from 'react';
import { View, ScrollView } from 'react-native';
import { useAttendancePayrollController } from './attendance/useAttendancePayrollController';
import { AttendanceToolbarAndPickers } from './attendance/AttendanceToolbarAndPickers';
import { AttendanceSummaryKpiRow } from './attendance/AttendanceSummaryKpiRow';
import { AttendanceRosterTable } from './attendance/AttendanceRosterTable';
import { AttendanceDatePickerModal } from './attendance/AttendanceDatePickerModal';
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
    setSelectedDate,
    selectedWeekRange,
    setSelectedWeekRange,
    isDatePickerModalOpen,
    setIsDatePickerModalOpen,
    datePickerMode,
    setDatePickerMode,
    calendarYear,
    setCalendarYear,
    calendarMonth,
    setCalendarMonth,
    staffRoster,
    attendanceRecords,
    includeAdmins,
    setIncludeAdmins,
    isLoading,
    editingRecord,
    setEditingRecord,
    isSavingRecord,
    isReportModalOpen,
    setIsReportModalOpen,
    isOtPolicyModalOpen,
    setIsOtPolicyModalOpen,
    overtimePolicy,
    venueShiftStartTime,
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
          <AttendanceSummaryKpiRow
            periodTotals={periodTotals}
            dateRange={dateRange}
            statusFilter={statusFilter}
            onSelectStatusFilter={setStatusFilter}
          />

          <AttendanceRosterTable
            dateRange={dateRange}
            filteredSingleDayList={filteredSingleDayList}
            multiDayAggregates={multiDayAggregates}
            attendanceRecords={attendanceRecords}
            loadData={loadData}
            setEditingRecord={setEditingRecord}
            isReadOnly={isReadOnly}
          />
        </View>

        <AttendanceDatePickerModal
          visible={isDatePickerModalOpen}
          onClose={() => setIsDatePickerModalOpen(false)}
          datePickerMode={datePickerMode}
          setDatePickerMode={setDatePickerMode}
          calendarYear={calendarYear}
          setCalendarYear={setCalendarYear}
          calendarMonth={calendarMonth}
          setCalendarMonth={setCalendarMonth}
          todayStr={todayStr}
          selectedDate={selectedDate}
          selectedWeekRange={selectedWeekRange}
          setSelectedWeekRange={setSelectedWeekRange}
          period={period}
          setSelectedDate={setSelectedDate}
          setPeriod={setPeriod}
          handleSelectDay={handleSelectDay}
          handleSelectMonth={handleSelectMonth}
        />

        {!isReadOnly && (
          <>
            <AttendanceEditAndBonusModals
              editingRecord={editingRecord}
              setEditingRecord={setEditingRecord}
              handleSaveRecord={handleSaveRecord}
              overtimePolicy={overtimePolicy}
              venueShiftStartTime={venueShiftStartTime}
              isSaving={isSavingRecord}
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
          startDate={dateRange.start}
          endDate={dateRange.end}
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
