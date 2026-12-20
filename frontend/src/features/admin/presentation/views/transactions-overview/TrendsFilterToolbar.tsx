import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Calendar, Filter, ChevronDown } from 'lucide-react-native';
import { PosDropdown, PosDropdownOption, PosDateTriggerBar } from '@/features/shared';
import { toBusinessDate } from '@/features/shared/utils/businessDay';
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
  onStepDay?: (step: -1 | 1) => void;
  currentBusinessDate?: string;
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
  onStepDay,
  currentBusinessDate,
}) => {
  const isSingleDay =
    selectedPeriod === 'daily' || selectedPeriod === 'yesterday' || selectedPeriod === 'custom';
  const todayStr = toBusinessDate();
  return (
    <View className="border-b border-[#E2DED6] bg-[#F5F3EB] px-4 sm:px-6 lg:px-8 py-3 print-hidden">
      <View className="w-full max-w-[1440px] mx-auto flex-row items-center gap-2 flex-wrap">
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
          className="w-full sm:w-auto min-h-[48px] px-3.5 py-2 rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:opacity-90 flex-row items-center justify-between"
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
          className="w-full sm:w-auto sm:min-w-[160px]"
        />
      </View>
    </View>
  );
};
