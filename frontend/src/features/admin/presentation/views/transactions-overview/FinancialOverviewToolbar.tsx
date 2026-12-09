import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar, Filter, ChevronDown, FileSpreadsheet, Printer } from 'lucide-react-native';
import { PosDropdown, PosDropdownOption } from '@/features/shared';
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
}) => {
  return (
    <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 sm:p-4 mb-5 print-hidden">
      <View className="flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Left: Filter Selectors */}
        <View className="flex-row items-stretch sm:items-center gap-2 flex-wrap w-full md:flex-1">
          {/* Period Dropdown Button */}
          <Pressable
            onPress={() => setIsTimeframeModalOpen(true)}
            className="flex-1 min-w-[46%] sm:flex-none min-h-[48px] px-3.5 py-2 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-90 flex-row items-center justify-between"
          >
            <View className="flex-row items-center gap-2 min-w-0">
              <Calendar size={18} color="#810021" />
              <Text className="text-base font-bold text-[#1A1617] truncate">
                {activeTimeframeOption.label}
              </Text>
            </View>
            <ChevronDown size={16} color="#706864" className="ml-2 shrink-0" />
          </Pressable>

          {/* Pick Specific Day / Week / Month Button */}
          <Pressable
            onPress={() => setIsDatePickerModalOpen(true)}
            className={`flex-1 min-w-[46%] sm:flex-none min-h-[48px] px-3.5 py-2 rounded-xl border flex-row items-center justify-between active:opacity-90 ${
              selectedPeriod === 'custom' ||
              selectedPeriod === 'select_week' ||
              selectedPeriod === 'select_month'
                ? 'border-[#810021] bg-[#F5F3EB]'
                : 'border-[#E2DED6] bg-[#F5F3EB]'
            }`}
          >
            <View className="flex-row items-center gap-2 min-w-0">
              <Calendar
                size={18}
                color={
                  selectedPeriod === 'custom' ||
                  selectedPeriod === 'select_week' ||
                  selectedPeriod === 'select_month'
                    ? '#810021'
                    : '#706864'
                }
              />
              <Text
                className={`text-base font-bold truncate ${
                  selectedPeriod === 'custom' ||
                  selectedPeriod === 'select_week' ||
                  selectedPeriod === 'select_month'
                    ? 'text-[#810021]'
                    : 'text-[#1A1617]'
                }`}
              >
                {timeframeDisplayLabel}
              </Text>
            </View>
          </Pressable>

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
