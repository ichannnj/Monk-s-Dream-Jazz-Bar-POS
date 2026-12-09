import React from 'react';
import { View, TextInput, Pressable } from 'react-native';
import {
  Search,
  X,
  FileSpreadsheet,
  Lock,
  ArrowRightLeft,
  Layers,
  Coins,
  Receipt,
} from 'lucide-react-native';
import { Text } from 'react-native';
import { PosDropdown, PosDropdownOption } from '@/features/shared';

interface ReadingsArchiveFilterToolbarProps {
  historyTab: 'z_readings' | 'y_handovers';
  onHistoryTabChange: (tab: 'z_readings' | 'y_handovers') => void;
  zCount: number;
  yCount: number;
  archiveDrawer: 'all' | 'consolidated' | 'main' | 'bar';
  onArchiveDrawerChange: (drawer: 'all' | 'consolidated' | 'main' | 'bar') => void;
  archiveSearch: string;
  onArchiveSearchChange: (search: string) => void;
  onExportArchive: () => void;
}

export const ReadingsArchiveFilterToolbar: React.FC<ReadingsArchiveFilterToolbarProps> = ({
  historyTab,
  onHistoryTabChange,
  zCount,
  yCount,
  archiveDrawer,
  onArchiveDrawerChange,
  archiveSearch,
  onArchiveSearchChange,
  onExportArchive,
}) => {
  const historyTabOptions: PosDropdownOption<'z_readings' | 'y_handovers'>[] = [
    {
      value: 'z_readings',
      label: 'Daily Z-Readings Archive',
      badge: zCount,
      icon: Lock,
    },
    {
      value: 'y_handovers',
      label: 'Shift Handover Y-Reports',
      badge: yCount,
      icon: ArrowRightLeft,
    },
  ];

  const archiveTillOptions: PosDropdownOption<'all' | 'consolidated' | 'main' | 'bar'>[] = [
    { value: 'all', label: 'All Tills', icon: Layers },
    { value: 'consolidated', label: 'Consolidated', icon: Layers },
    { value: 'main', label: 'Main Floor Till', icon: Coins },
    { value: 'bar', label: 'Bar Station Till', icon: Receipt },
  ];

  return (
    <View className="flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 mb-4 bg-[#F5F3EB] p-4 rounded-2xl border border-[#E2DED6]">
      <View className="flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:flex-1">
        <PosDropdown
          options={historyTabOptions}
          value={historyTab}
          onChange={onHistoryTabChange}
          prefixLabel="Archive:"
          sheetTitle="Select Historical Readings Archive"
          className="w-full sm:w-64"
        />

        <PosDropdown
          options={archiveTillOptions}
          value={archiveDrawer}
          onChange={onArchiveDrawerChange}
          prefixLabel="Till:"
          sheetTitle="Filter Archive by Till"
          className="w-full sm:w-48"
        />

        <View className="flex-row items-center bg-[#F5F3EB] border border-[#E2DED6] rounded-xl px-3.5 w-full sm:flex-1 min-h-[48px]">
          <Search size={18} color="#706864" />
          <TextInput
            className="flex-1 ml-2.5 text-base text-[#1A1617]"
            placeholder="Search reading #, staff, notes..."
            placeholderTextColor="#706864"
            value={archiveSearch}
            onChangeText={onArchiveSearchChange}
          />
          {archiveSearch.length > 0 && (
            <Pressable
              onPress={() => onArchiveSearchChange('')}
              className="min-h-[48px] min-w-[48px] items-center justify-center -mr-2"
            >
              <X size={18} color="#706864" />
            </Pressable>
          )}
        </View>
      </View>

      <Pressable
        onPress={onExportArchive}
        className="flex-row items-center gap-2 px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:bg-[#F5F3EB] min-h-[48px] justify-center"
      >
        <FileSpreadsheet size={18} color="#810021" />
        <Text className="text-base font-bold text-[#1A1617]">Export Archive (.xlsx)</Text>
      </Pressable>
    </View>
  );
};
