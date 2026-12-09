import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Calendar, Check, Filter } from 'lucide-react-native';
import { AdminModal } from '../../components/AdminModal';
import {
  type StationFilter,
  type TimeframePeriod,
  TIMEFRAME_OPTIONS,
  STATION_OPTIONS,
} from './transactionsOverview.types';

interface TransactionsTimeframeStationModalsProps {
  isTimeframeModalOpen: boolean;
  setIsTimeframeModalOpen: (open: boolean) => void;
  selectedPeriod: TimeframePeriod;
  setSelectedPeriod: (period: TimeframePeriod) => void;
  isStationModalOpen: boolean;
  setIsStationModalOpen: (open: boolean) => void;
  selectedStation: StationFilter;
  setSelectedStation: (station: StationFilter) => void;
  setIsDatePickerModalOpen: (open: boolean) => void;
  setDatePickerMode: (mode: 'day' | 'week' | 'month') => void;
}

export const TransactionsTimeframeStationModals: React.FC<
  TransactionsTimeframeStationModalsProps
> = ({
  isTimeframeModalOpen,
  setIsTimeframeModalOpen,
  selectedPeriod,
  setSelectedPeriod,
  isStationModalOpen,
  setIsStationModalOpen,
  selectedStation,
  setSelectedStation,
  setIsDatePickerModalOpen,
  setDatePickerMode,
}) => {
  return (
    <>
      <AdminModal
        visible={isTimeframeModalOpen}
        onClose={() => setIsTimeframeModalOpen(false)}
        title="Timeframe"
        icon={<Calendar size={20} color="#810021" />}
        size="md"
      >
        <View className="flex-row flex-wrap gap-2.5">
          {TIMEFRAME_OPTIONS.map((opt) => {
            const isSelected = selectedPeriod === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  setSelectedPeriod(opt.key);
                  setIsTimeframeModalOpen(false);
                  if (opt.key === 'custom') {
                    setDatePickerMode('day');
                    setIsDatePickerModalOpen(true);
                  } else if (opt.key === 'select_week') {
                    setDatePickerMode('week');
                    setIsDatePickerModalOpen(true);
                  } else if (opt.key === 'select_month') {
                    setDatePickerMode('month');
                    setIsDatePickerModalOpen(true);
                  }
                }}
                className={`w-[48%] flex-grow min-h-[48px] px-3.5 py-2.5 rounded-xl border flex-row items-center justify-between transition-all active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[#810021] border-[#810021]'
                    : 'bg-[#F5F3EB] border-stone-200 active:bg-stone-50 hover:bg-stone-50'
                }`}
              >
                <Text
                  numberOfLines={1}
                  className={`text-base font-bold flex-1 ${
                    isSelected ? 'text-white' : 'text-[#1A1617]'
                  }`}
                >
                  {opt.label}
                </Text>
                {isSelected && <Check size={16} color="#F5F3EB" />}
              </Pressable>
            );
          })}
        </View>
      </AdminModal>

      {/* STATION DROPDOWN MODAL */}
      <AdminModal
        visible={isStationModalOpen}
        onClose={() => setIsStationModalOpen(false)}
        title="Station Filter"
        icon={<Filter size={20} color="#810021" />}
        size="sm"
      >
        <View className="space-y-2">
          {STATION_OPTIONS.map((opt) => {
            const isSelected = selectedStation === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  setSelectedStation(opt.key);
                  setIsStationModalOpen(false);
                }}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border flex-row items-center justify-between transition-all active:scale-[0.98] ${
                  isSelected
                    ? 'bg-[#810021] border-[#810021]'
                    : 'bg-[#F5F3EB] border-stone-200 active:bg-stone-50 hover:bg-stone-50'
                }`}
              >
                <Text
                  className={`text-base font-bold ${isSelected ? 'text-white' : 'text-[#1A1617]'}`}
                >
                  {opt.label}
                </Text>
                {isSelected && <Check size={16} color="#F5F3EB" />}
              </Pressable>
            );
          })}
        </View>
      </AdminModal>
    </>
  );
};
