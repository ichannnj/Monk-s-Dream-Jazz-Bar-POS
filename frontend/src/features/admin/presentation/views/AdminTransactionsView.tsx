import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { BarChart3, Receipt, TrendingUp, Coffee, Sparkles, FileText } from 'lucide-react-native';
import { ChecksHistoryView } from '@/features/check-history/presentation/ChecksHistoryView';
import { AdminTrendsReportView } from './trends/AdminTrendsReportView';
import { AdminReadingsView } from './readings/AdminReadingsView';
import { type PosDropdownOption, PosDatePickerModal } from '@/features/shared';
import {
  type AdminTransactionsViewProps,
  type ModeFilter,
} from './transactions-overview/transactionsOverview.types';
import { useTransactionsOverviewController } from './transactions-overview/useTransactionsOverviewController';
import { FinancialOverviewSubTab } from './transactions-overview/FinancialOverviewSubTab';
import { TrendsFilterToolbar } from './transactions-overview/TrendsFilterToolbar';
import { TransactionsTimeframeStationModals } from './transactions-overview/TransactionsTimeframeStationModals';

export * from './transactions-overview/transactionsOverview.types';

export const AdminTransactionsView: React.FC<AdminTransactionsViewProps> = ({
  analytics: initialAnalytics,
  onRefresh,
  isReadOnly = false,
}) => {
  const {
    subTab,
    setSubTab,
    selectedPeriod,
    setSelectedPeriod,
    selectedStation,
    setSelectedStation,
    selectedMode,
    setSelectedMode,
    isTimeframeModalOpen,
    setIsTimeframeModalOpen,
    isStationModalOpen,
    setIsStationModalOpen,
    isDatePickerModalOpen,
    setIsDatePickerModalOpen,
    datePickerMode,
    setDatePickerMode,
    selectedMonthYear,
    selectedWeekRange,
    specificDate,
    customRange,
    handleApplyDatePicker,
    handleStepDay,
    calendarYear,
    setCalendarYear,
    calendarMonth,
    setCalendarMonth,
    isFetchingAnalytics,
    dateBounds,
    effectiveAnalytics,
    channelEntries,
    grossSales,
    orderCount,
    averageTicket,
    totalCogs,
    cogsMargin,
    estimatedNetProfit,
    profitMargin,
    activeTimeframeOption,
    activeStationOption,
    timeframeDisplayLabel,
    handlePrintReport,
    handleExportFinancialExcel,
    calendarDays,
    monthNames,
    isCurrentOrFutureMonth,
    isDayInSelectedWeek,
    handleSelectDay,
    handleSelectMonth,
    handlePrevMonth,
    handleNextMonth,
    fetchAnalyticsData,
  } = useTransactionsOverviewController(initialAnalytics, onRefresh);

  const subTabOptions: PosDropdownOption<'analytics' | 'trends' | 'checks' | 'readings'>[] = [
    {
      value: 'analytics',
      label: 'Financial Overview',
      icon: BarChart3,
    },
    {
      value: 'trends',
      label: 'Trends & Best Sellers',
      icon: TrendingUp,
    },
    {
      value: 'checks',
      label: 'Checks & Reprints',
      icon: Receipt,
    },
    {
      value: 'readings',
      label: 'X, Y & Z Readings',
      icon: FileText,
    },
  ];

  const modeFilterOptions: PosDropdownOption<ModeFilter>[] = [
    { value: 'ALL', label: 'All Modes', icon: Sparkles },
    { value: 'CAFE', label: 'Cafe Mode', icon: Coffee },
    { value: 'EVENT', label: 'Event Mode', icon: Sparkles },
  ];

  return (
    <View className="flex-1 bg-[#EAE6DA]">
      <View className="border-b border-[#E2DED6] bg-[#F5F3EB] px-4 sm:px-6 lg:px-8 py-3">
        <View className="w-full max-w-[1440px] mx-auto flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <Text className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
            Reports &amp; Fiscal Hub
          </Text>
          <View className="flex-row flex-wrap items-center gap-2">
            {subTabOptions.map((tab) => {
              const isActive = subTab === tab.value;
              const IconComp = tab.icon;
              return (
                <Pressable
                  key={tab.value}
                  onPress={() => setSubTab(tab.value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: isActive }}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl flex-row items-center gap-2 border transition-all active:scale-[0.985] ${
                    isActive
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#F5F3EB] border-[#E2DED6] hover:bg-[#EAE6DA]'
                  }`}
                >
                  {IconComp && <IconComp size={18} color={isActive ? '#F5F3EB' : '#706864'} />}
                  <Text
                    numberOfLines={1}
                    className={`text-base font-bold whitespace-nowrap ${
                      isActive ? 'text-white' : 'text-[#1A1617]'
                    }`}
                  >
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      {subTab === 'readings' ? (
        <AdminReadingsView isReadOnly={isReadOnly} />
      ) : subTab === 'checks' ? (
        <View className="flex-1 w-full max-w-[1440px] mx-auto">
          <ChecksHistoryView showInternalAuditBreakdown />
        </View>
      ) : subTab === 'trends' ? (
        <View className="flex-1">
          <TrendsFilterToolbar
            activeTimeframeOption={activeTimeframeOption}
            activeStationOption={activeStationOption}
            selectedPeriod={selectedPeriod}
            timeframeDisplayLabel={timeframeDisplayLabel}
            selectedMode={selectedMode}
            setSelectedMode={setSelectedMode}
            modeFilterOptions={modeFilterOptions}
            setIsTimeframeModalOpen={setIsTimeframeModalOpen}
            setIsStationModalOpen={setIsStationModalOpen}
            setIsDatePickerModalOpen={setIsDatePickerModalOpen}
          />
          <AdminTrendsReportView
            startDate={dateBounds.startDate}
            endDate={dateBounds.endDate}
            station={selectedStation}
            mode={selectedMode}
            timeframeLabel={timeframeDisplayLabel}
            onRefreshParent={fetchAnalyticsData}
          />
        </View>
      ) : (
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <View className="w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8">
            <FinancialOverviewSubTab
              effectiveAnalytics={effectiveAnalytics}
              grossSales={grossSales}
              orderCount={orderCount}
              averageTicket={averageTicket}
              totalCogs={totalCogs}
              cogsMargin={cogsMargin}
              estimatedNetProfit={estimatedNetProfit}
              profitMargin={profitMargin}
              channelEntries={channelEntries}
              isFetchingAnalytics={isFetchingAnalytics}
              timeframeDisplayLabel={timeframeDisplayLabel}
              activeTimeframeOption={activeTimeframeOption}
              activeStationOption={activeStationOption}
              selectedPeriod={selectedPeriod}
              selectedMode={selectedMode}
              setSelectedMode={setSelectedMode}
              modeFilterOptions={modeFilterOptions}
              setIsTimeframeModalOpen={setIsTimeframeModalOpen}
              setIsDatePickerModalOpen={setIsDatePickerModalOpen}
              setDatePickerMode={setDatePickerMode}
              setIsStationModalOpen={setIsStationModalOpen}
              handleExportFinancialExcel={handleExportFinancialExcel}
              handlePrintReport={handlePrintReport}
              fetchAnalyticsData={fetchAnalyticsData}
            />
          </View>
        </ScrollView>
      )}

      <TransactionsTimeframeStationModals
        isTimeframeModalOpen={isTimeframeModalOpen}
        setIsTimeframeModalOpen={setIsTimeframeModalOpen}
        selectedPeriod={selectedPeriod}
        setSelectedPeriod={setSelectedPeriod}
        isStationModalOpen={isStationModalOpen}
        setIsStationModalOpen={setIsStationModalOpen}
        selectedStation={selectedStation}
        setSelectedStation={setSelectedStation}
        setIsDatePickerModalOpen={setIsDatePickerModalOpen}
        setDatePickerMode={setDatePickerMode}
      />

      <PosDatePickerModal
        visible={isDatePickerModalOpen}
        onClose={() => setIsDatePickerModalOpen(false)}
        title="Select Report Timeframe"
        subtitle="Pick a day, week, month, or custom date range (6:00 AM Manila)"
        allowedModes={['day', 'week', 'month', 'range']}
        initialMode={
          selectedPeriod === 'custom_range'
            ? 'range'
            : selectedPeriod === 'select_week' || selectedPeriod === 'weekly'
              ? 'week'
              : selectedPeriod === 'select_month' || selectedPeriod === 'monthly'
                ? 'month'
                : 'day'
        }
        selectedDate={dateBounds.businessStartDate}
        selectedRange={
          selectedPeriod === 'custom_range' && customRange
            ? customRange
            : selectedPeriod === 'select_week' && selectedWeekRange
              ? { startDate: selectedWeekRange.startStr, endDate: selectedWeekRange.endStr }
              : null
        }
        selectedMonthYear={selectedMonthYear}
        presets={[
          { key: 'daily', label: 'Today' },
          { key: 'yesterday', label: 'Yesterday' },
          { key: 'last_7_days', label: 'Last 7 Days' },
          { key: 'weekly', label: 'This Week' },
          { key: 'monthly', label: 'This Month' },
          { key: 'yearly', label: 'This Year' },
        ]}
        activePresetKey={selectedPeriod}
        onSelectPreset={(key) => {
          setSelectedPeriod(key as any);
        }}
        onApply={handleApplyDatePicker}
      />
    </View>
  );
};
