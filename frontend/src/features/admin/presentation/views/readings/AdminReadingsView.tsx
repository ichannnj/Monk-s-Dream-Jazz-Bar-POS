import React from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import {
  FileText,
  Lock,
  RefreshCw,
  Coins,
  Receipt,
  Layers,
  ArrowRightLeft,
  FileSpreadsheet,
} from 'lucide-react-native';
import { ReadingReportModal } from './ReadingReportModal';
import { ZCloseShiftModal } from './ZCloseShiftModal';
import { YCloseShiftModal } from './YCloseShiftModal';
import { ZReadingsHistoryTable } from './ZReadingsHistoryTable';
import { YReadingsHistoryTable } from './components/YReadingsHistoryTable';
import { ReadingKpiCardsRow } from './components/ReadingKpiCardsRow';
import { ReadingVisualBreakdownRow } from './components/ReadingVisualBreakdownRow';
import { ReadingsArchiveFilterToolbar } from './components/ReadingsArchiveFilterToolbar';
import { CashDrawerWaterfallCard } from '../analytics/CashDrawerWaterfallCard';
import { ShiftVarianceTrendChart } from '../analytics/ShiftVarianceTrendChart';
import { PosDropdown, PosDropdownOption, PosDatePickerModal } from '@/features/shared';
import { useAdminReadingsController } from './useAdminReadingsController';

export const AdminReadingsView: React.FC<{ isReadOnly?: boolean }> = ({ isReadOnly = false }) => {
  const {
    drawerScope,
    setDrawerScope,
    activeReading,
    yShiftReading,
    varianceTrend,
    historyTab,
    setHistoryTab,
    isLoading,
    isRefreshing,
    archiveSearch,
    setArchiveSearch,
    archiveDrawer,
    setArchiveDrawer,
    archiveDatePreset,
    setArchiveDatePreset,
    archiveSpecificDate,
    archiveCustomRange,
    isArchiveDatePickerOpen,
    setIsArchiveDatePickerOpen,
    archiveDateLabel,
    handleArchiveDateApply,
    reportModalVisible,
    setReportModalVisible,
    selectedReport,
    setSelectedReport,
    zCloseModalVisible,
    setZCloseModalVisible,
    yCloseModalVisible,
    setYCloseModalVisible,
    handleRefresh,
    handleOpenXReading,
    handleOpenYClose,
    handleOpenZClose,
    handleZSuccess,
    handleYSuccess,
    handleExportExcel,
    filteredZHistory,
    filteredYHistory,
    handleExportArchive,
  } = useAdminReadingsController();

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#EAE6DA] p-8">
        <ActivityIndicator size="large" color="#810021" />
        <Text className="text-base font-bold text-[#706864] mt-3">Loading POS Shift Data...</Text>
      </View>
    );
  }

  const drawerLabel = 'Store Till';

  const readingActions: PosDropdownOption<
    'x_reading' | 'y_reading' | 'z_reading' | 'export_xls'
  >[] = [
    {
      value: 'x_reading',
      label: 'Preview Interim X-Reading',
      icon: FileText,
    },
    ...(isReadOnly
      ? []
      : [
          {
            value: 'y_reading' as const,
            label: 'Close Shift (Y-Reading)',
            icon: ArrowRightLeft,
          },
          {
            value: 'z_reading' as const,
            label: 'End-of-Day Close (Z-Reading)',
            icon: Lock,
          },
        ]),
    {
      value: 'export_xls',
      label: 'Export Reading to Excel',
      icon: FileSpreadsheet,
    },
  ];

  return (
    <ScrollView className="flex-1 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
      <View className="w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8">
        {/* Top Controls: Reading Actions */}
        <View className="flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 mb-5">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Pressable
              onPress={handleRefresh}
              disabled={isRefreshing}
              accessibilityRole="button"
              accessibilityLabel="Refresh shift readings"
              className="h-12 min-h-[48px] px-3.5 rounded-xl bg-[#F5F3EB] border border-stone-200 flex-row items-center justify-center gap-2 active:bg-stone-100"
            >
              <RefreshCw size={17} color="#1A1617" className={isRefreshing ? 'animate-spin' : ''} />
              <Text className="text-base font-bold text-stone-800">
                {isRefreshing ? 'Refreshing...' : 'Refresh'}
              </Text>
            </Pressable>

            <PosDropdown
              mode="action"
              options={readingActions}
              onChange={(act) => {
                if (act === 'x_reading') handleOpenXReading();
                else if (act === 'y_reading') handleOpenYClose();
                else if (act === 'z_reading') handleOpenZClose();
                else if (act === 'export_xls') handleExportExcel();
              }}
              triggerLabel="Reading Actions"
              triggerIcon={FileText}
              variant="wine"
              sheetTitle="Fiscal Reading Actions"
              className="flex-1 sm:flex-initial min-w-[170px]"
            />
          </View>
        </View>

        {/* Active Shift Financial Snapshot Cards */}
        <ReadingKpiCardsRow activeReading={activeReading} />

        {/* Visual Breakdown: Tender Mix, Operating Mode, Corkage/SC/Voids & Top Categories */}
        <ReadingVisualBreakdownRow reading={activeReading} />

        {/* Visual Analytics Suite: Cash Drawer Flow Waterfall */}
        <View className="mb-8">
          <CashDrawerWaterfallCard
            openingFloat={activeReading?.opening_float || 0}
            cashSales={activeReading?.tender_cash || 0}
            cashIn={activeReading?.cash_in || 0}
            cashOut={activeReading?.cash_out || 0}
            safeDrops={activeReading?.safe_drops || 0}
            expectedCash={activeReading?.expected_cash || 0}
            drawerLabel={drawerLabel}
          />
        </View>

        {/* Shift Variance Trend Graph */}
        <View className="mb-8">
          <ShiftVarianceTrendChart data={varianceTrend} />
        </View>

        {/* Historical Readings Archive Switcher & Filter Toolbar */}
        <ReadingsArchiveFilterToolbar
          historyTab={historyTab}
          onHistoryTabChange={setHistoryTab}
          zCount={filteredZHistory.length}
          yCount={filteredYHistory.length}
          archiveDrawer={archiveDrawer}
          onArchiveDrawerChange={setArchiveDrawer}
          archiveSearch={archiveSearch}
          onArchiveSearchChange={setArchiveSearch}
          archiveDateLabel={archiveDateLabel}
          isArchiveDateFiltered={archiveDatePreset !== 'all'}
          onOpenArchiveDatePicker={() => setIsArchiveDatePickerOpen(true)}
          onExportArchive={handleExportArchive}
        />

        {/* History Table */}
        {historyTab === 'z_readings' ? (
          <ZReadingsHistoryTable
            history={filteredZHistory}
            onViewRecord={(record) => {
              setSelectedReport(record);
              setReportModalVisible(true);
            }}
          />
        ) : (
          <YReadingsHistoryTable
            history={filteredYHistory}
            onViewRecord={(record) => {
              setSelectedReport(record);
              setReportModalVisible(true);
            }}
          />
        )}

        {/* Reading Preview & Print Modal */}
        <ReadingReportModal
          visible={reportModalVisible}
          reading={selectedReport}
          isReadOnly={isReadOnly}
          onClose={() => {
            setReportModalVisible(false);
            setSelectedReport(null);
          }}
        />

        {/* Y-Close & Z-Close Shift Modals (Hidden in Read-Only Audit Mode) */}
        {!isReadOnly && (
          <>
            <YCloseShiftModal
              visible={yCloseModalVisible}
              activeReading={yShiftReading || activeReading}
              drawerScope={drawerScope}
              onClose={() => setYCloseModalVisible(false)}
              onYReadingSuccess={handleYSuccess}
            />

            <ZCloseShiftModal
              visible={zCloseModalVisible}
              activeReading={activeReading}
              drawerScope={drawerScope}
              onClose={() => setZCloseModalVisible(false)}
              onZReadingSuccess={handleZSuccess}
            />
          </>
        )}
        <PosDatePickerModal
          visible={isArchiveDatePickerOpen}
          onClose={() => setIsArchiveDatePickerOpen(false)}
          title="Filter Readings Archive"
          subtitle="Select a business day or date range (6:00 AM Manila)"
          allowedModes={['day', 'range']}
          initialMode={archiveDatePreset === 'custom_range' ? 'range' : 'day'}
          selectedDate={archiveSpecificDate}
          selectedRange={archiveCustomRange}
          presets={[
            { key: 'all', label: 'All Dates' },
            { key: 'today', label: 'Today' },
            { key: 'yesterday', label: 'Yesterday' },
            { key: 'last_7_days', label: 'Last 7 Days' },
            { key: 'this_month', label: 'This Month' },
          ]}
          activePresetKey={archiveDatePreset}
          onSelectPreset={(key) => {
            if (
              key === 'all' ||
              key === 'today' ||
              key === 'yesterday' ||
              key === 'last_7_days' ||
              key === 'this_month'
            ) {
              setArchiveDatePreset(key);
            }
          }}
          onApply={handleArchiveDateApply}
        />
      </View>
    </ScrollView>
  );
};
