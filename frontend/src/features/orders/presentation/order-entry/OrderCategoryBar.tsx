import React from 'react';
import { View } from 'react-native';
import { Search, LayoutGrid } from 'lucide-react-native';
import { MenuCategoryItem } from '../../../../types/floor';
import { PosDropdown, PosDropdownOption, TouchTextInput } from '@/features/shared';
import {
  resolveCategoryIcon,
  DEFAULT_CATEGORIES,
  buildDynamicCategories,
} from './orderCategoryResolution';

export { resolveCategoryIcon, DEFAULT_CATEGORIES, buildDynamicCategories };

export interface OrderCategoryBarProps {
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  categories?: MenuCategoryItem[];
}

/** Backward-compatibility alias */
export const CATEGORIES = DEFAULT_CATEGORIES;

export const OrderCategoryBar: React.FC<OrderCategoryBarProps> = ({
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  categories,
}) => {
  const activeCategories = categories && categories.length > 0 ? categories : DEFAULT_CATEGORIES;
  const categoryOptions: PosDropdownOption<string>[] = [
    {
      value: 'all',
      label: 'All Categories',
      icon: LayoutGrid,
    },
    ...activeCategories.map((cat) => ({
      value: cat.id,
      label: cat.label,
      icon: cat.Icon || resolveCategoryIcon(cat.id, cat.label),
    })),
  ];

  return (
    <View className="bg-ledger-card border-b border-ledger-border px-4 py-3 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
      <PosDropdown
        options={categoryOptions}
        value={selectedCategory}
        onChange={(cat) => {
          onSelectCategory(cat);
          onSearchChange('');
        }}
        sheetTitle="Select Menu Category"
        className="w-full sm:w-56"
      />

      <TouchTextInput
        containerClassName="w-full sm:flex-1"
        leftElement={<Search size={18} color="#706864" strokeWidth={2.2} />}
        placeholder="Search dishes, drinks, cocktails..."
        value={searchQuery}
        onChangeText={onSearchChange}
        onClear={() => onSearchChange('')}
        clearable
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        accessibilityLabel="Search menu items"
      />
    </View>
  );
};
