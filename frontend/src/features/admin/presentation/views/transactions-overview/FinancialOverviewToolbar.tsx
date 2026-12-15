import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar, Filter, ChevronDown, FileSpreadsheet, Printer } from 'lucide-react-native';
import { PosDropdown, PosDropdownOption, PosDateTriggerBar } from '@/features/shared';
import { toBusinessDate } from '@/features/shared/utils/businessDay';
import {
  type ModeFilter,
  type TimeframeChipOption,
  type StationOption,
  type TimeframePeriod,
} from './transactionsOverview.types';

interface FinancialOverviewToolbarProps {
  isFetchingAnalytics: boolean;
  timeframeDisplayLabel: string;
  activeTimeframeOption: TimeframeChipOption;
  activeStationOption: StationOption;
  selectedPeriod: TimeframePeriod;
  selectedMode: ModeFilter;
  setSelectedMode: (mode: ModeFilter) => void;
  modeFilterOptions: PosDropdownOption<ModeFilter>[];
  setIsTimeframeModalOpen: (open: boolean) => void;
  setIsDatePickerModalOpen: (open: boolean) => void;
  setDatePickerMode: (mode: 'day' | 'week' | 'month') => void;
  setIsStationModalOpen: (open: boolean) => void;
  handleExportFinancialExcel: () => void;
  handlePrintReport: () => void;
  fetchAnalyticsData: () => void;
  onStepDay?: (step: -1 | 1) => void;
  currentBusinessDate?: string;
}

export const FinancialOverviewToolbar: React.FC<FinancialOverviewToolbarProps> = ({
  timeframeDisplayLabel,
  activeTimeframeOption,
  activeStationOption,
  selectedPeriod,
  selectedMode,
  setSelectedMode,
  modeFilterOptions,
  setIsTimeframeModalOpen,
  setIsDatePickerModalOpen,
  setIsStationModalOpen,
  handleExportFinancialExcel,
  handlePrintReport,
  onStepDay,
  currentBusinessDate,
}) => {
  const isSingleDay =
    selectedPeriod === 'daily' || selectedPeriod === 'yesterday' || selectedPeriod === 'custom';
  const todayStr = toBusinessDate();
  return (
    <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 sm:p-4 mb-5 print-hidden">
      <View className="flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Filter Selectors */}
        <View className="flex-row items-stretch sm:items-center gap-2 flex-wrap w-full md:flex-1">
          {/* Unified Date / Timeframe Trigger + Stepper */}
          <PosDateTriggerBar
            label={timeframeDisplayLabel}
            onPress={() => setIsDatePickerModalOpen(true)}
            showSteppers={Boolean(isSingleDay && onStepDay)}
            onPrev={() => onStepDay?.(-1)}
            onNext={() => onStepDay?.(1)}
            disableNext={Boolean(currentBusinessDate && currentBusinessDate >= todayStr)}
            isHighlighted={selectedPeriod !== 'daily'}
          />

          {/* Station Dropdown Trigger */}
          <Pressable
            onPress={() => setIsStationModalOpen(true)}
            className="flex-1 min-w-[46%] sm:flex-none min-h-[48px] px-3.5 py-2 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-90 flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2 min-w-0">
              <Filter size={18} color="#810021" />
              <Text className="text-base font-bold text-[#1A1617] truncate">
                {activeStationOption.label}
              </Text>
            </View>
            <ChevronDown size={16} color="#706864" className="ml-2 shrink-0" />
          </Pressable>

          {/* Operating Mode Dropdown */}
          <PosDropdown
            options={modeFilterOptions}
            value={selectedMode}
            onChange={setSelectedMode}
            prefixLabel="Mode:"
            sheetTitle="Filter by Operating Mode"
            className="flex-1 min-w-[46%] sm:flex-none sm:min-w-[160px]"
          />
        </View>

        {/* Right: Export & Print Buttons */}
        <View className="flex-row items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-[#E2DED6]">
          <Pressable
            onPress={handleExportFinancialExcel}
            className="flex-1 md:flex-none min-h-[48px] px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:bg-[#F5F3EB] flex-row items-center justify-center gap-2"
            accessibilityLabel="Export Financial Report to Excel"
          >
            <FileSpreadsheet size={18} color="#810021" />
            <Text className="text-base font-bold text-[#1A1617]">Export</Text>
          </Pressable>

          <Pressable
            onPress={handlePrintReport}
            className="flex-1 md:flex-none min-h-[48px] px-4 rounded-xl bg-[#810021] active:opacity-90 flex-row items-center justify-center gap-2"
            accessibilityLabel="Print Financial Report"
          >
            <Printer size={18} color="#F5F3EB" />
            <Text className="text-base font-bold text-white">Print</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};
