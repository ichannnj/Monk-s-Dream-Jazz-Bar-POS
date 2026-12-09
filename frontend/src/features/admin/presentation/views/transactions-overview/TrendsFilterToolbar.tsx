import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar, Filter, ChevronDown } from 'lucide-react-native';
import { PosDropdown, PosDropdownOption } from '@/features/shared';
import {
  type ModeFilter,
  type TimeframeChipOption,
  type StationOption,
  type TimeframePeriod,
} from './transactionsOverview.types';

interface TrendsFilterToolbarProps {
  activeTimeframeOption: TimeframeChipOption;
  activeStationOption: StationOption;
  selectedPeriod: TimeframePeriod;
  timeframeDisplayLabel: string;
  selectedMode: ModeFilter;
  setSelectedMode: (mode: ModeFilter) => void;
  modeFilterOptions: PosDropdownOption<ModeFilter>[];
  setIsTimeframeModalOpen: (open: boolean) => void;
  setIsStationModalOpen: (open: boolean) => void;
  setIsDatePickerModalOpen: (open: boolean) => void;
}

export const TrendsFilterToolbar: React.FC<TrendsFilterToolbarProps> = ({
  activeTimeframeOption,
  activeStationOption,
  selectedPeriod,
  timeframeDisplayLabel,
  selectedMode,
  setSelectedMode,
  modeFilterOptions,
  setIsTimeframeModalOpen,
  setIsStationModalOpen,
  setIsDatePickerModalOpen,
}) => {
  return (
    <View className="border-b border-[#E2DED6] bg-[#F5F3EB] px-4 sm:px-6 lg:px-8 py-3 print-hidden">
      <View className="w-full max-w-[1440px] mx-auto flex-row items-center gap-2 flex-wrap">
        {/* Period Dropdown Button */}
        <Pressable
          onPress={() => setIsTimeframeModalOpen(true)}
          className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-90 flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-2">
            <Calendar size={18} color="#810021" />
            <Text className="text-base font-bold text-[#1A1617]">
              {activeTimeframeOption.label}
            </Text>
          </View>
          <ChevronDown size={16} color="#706864" className="ml-2" />
        </Pressable>

        {/* Pick Specific Day / Week / Month Button */}
        <Pressable
          onPress={() => setIsDatePickerModalOpen(true)}
          className={`min-h-[48px] px-3.5 py-2 rounded-xl border flex-row items-center justify-between active:opacity-90 ${
            selectedPeriod === 'custom' ||
            selectedPeriod === 'select_week' ||
            selectedPeriod === 'select_month'
              ? 'border-[#810021] bg-[#F5F3EB]'
              : 'border-[#E2DED6] bg-[#F5F3EB]'
          }`}
        >
          <View className="flex-row items-center gap-2">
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
              className={`text-base font-bold ${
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
          className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-90 flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-2">
            <Filter size={18} color="#810021" />
            <Text className="text-base font-bold text-[#1A1617]">{activeStationOption.label}</Text>
          </View>
          <ChevronDown size={16} color="#706864" className="ml-2" />
        </Pressable>

        {/* Operating Mode Dropdown */}
        <PosDropdown
          options={modeFilterOptions}
          value={selectedMode}
          onChange={setSelectedMode}
          prefixLabel="Mode:"
          sheetTitle="Filter by Operating Mode"
          className="min-w-[160px]"
        />
      </View>
    </View>
  );
};
