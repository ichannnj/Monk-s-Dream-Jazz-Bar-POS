import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { BarChart3, Receipt, TrendingUp, Coffee, Sparkles } from 'lucide-react-native';
import { ChecksHistoryView } from '@/features/check-history/presentation/ChecksHistoryView';
import { AdminTrendsReportView } from './trends/AdminTrendsReportView';
import { type PosDropdownOption } from '@/features/shared';
import {
  type AdminTransactionsViewProps,
  type ModeFilter,
} from './transactions-overview/transactionsOverview.types';
import { useTransactionsOverviewController } from './transactions-overview/useTransactionsOverviewController';
import { FinancialOverviewSubTab } from './transactions-overview/FinancialOverviewSubTab';
import { TrendsFilterToolbar } from './transactions-overview/TrendsFilterToolbar';
import { TransactionsTimeframeStationModals } from './transactions-overview/TransactionsTimeframeStationModals';
import { TransactionsDatePickerModal } from './transactions-overview/TransactionsDatePickerModal';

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
    specificDate,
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

  const subTabOptions: PosDropdownOption<'analytics' | 'trends' | 'checks'>[] = [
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
  ];

  const modeFilterOptions: PosDropdownOption<ModeFilter>[] = [
    { value: 'ALL', label: 'All Modes', icon: Sparkles },
    { value: 'CAFE', label: 'Cafe Mode', icon: Coffee },
    { value: 'EVENT', label: 'Event Mode', icon: Sparkles },
  ];

  return (
    <View className="flex-1 bg-[#EFECE6]">
      <View className="border-b border-stone-200/80 bg-white px-4 sm:px-8 pt-3 pb-2.5 flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        <Text className="text-xl sm:text-2xl font-bold tracking-tight text-stone-900">
          Reports &amp; Fiscal Hub
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, alignItems: 'center' }}
          className="flex-grow-0"
        >
          {subTabOptions.map((tab) => {
            const isActive = subTab === tab.value;
            const IconComp = tab.icon;
            return (
              <Pressable
                key={tab.value}
                onPress={() => setSubTab(tab.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: isActive }}
                className={`min-h-[42px] px-3.5 py-2 rounded-xl flex-row items-center gap-2 border transition-all active:scale-[0.98] ${
                  isActive
                    ? 'bg-[#810021] border-[#810021] shadow-xs'
                    : 'bg-stone-50 border-stone-200/90 hover:bg-stone-100'
                }`}
              >
                {IconComp && <IconComp size={15} color={isActive ? '#F7F5F2' : '#706864'} />}
                <Text
                  numberOfLines={1}
                  className={`text-xs sm:text-sm font-bold whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-stone-700'
                  }`}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {subTab === 'checks' ? (
        <View className="flex-1">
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
        <ScrollView className="flex-1 p-4 sm:p-6 lg:p-8" showsVerticalScrollIndicator={false}>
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

      <TransactionsDatePickerModal
        isDatePickerModalOpen={isDatePickerModalOpen}
        setIsDatePickerModalOpen={setIsDatePickerModalOpen}
        datePickerMode={datePickerMode}
        setDatePickerMode={setDatePickerMode}
        selectedPeriod={selectedPeriod}
        calendarMonth={calendarMonth}
        calendarYear={calendarYear}
        setCalendarYear={setCalendarYear}
        setCalendarMonth={setCalendarMonth}
        monthNames={monthNames}
        calendarDays={calendarDays}
        isCurrentOrFutureMonth={isCurrentOrFutureMonth}
        isDayInSelectedWeek={isDayInSelectedWeek}
        selectedMonthYear={selectedMonthYear}
        specificDate={specificDate}
        handlePrevMonth={handlePrevMonth}
        handleNextMonth={handleNextMonth}
        handleSelectDay={handleSelectDay}
        handleSelectMonth={handleSelectMonth}
      />
    </View>
  );
};
