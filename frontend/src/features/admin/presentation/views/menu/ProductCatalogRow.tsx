import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { Wine, Utensils, Layers, Edit } from 'lucide-react-native';
import { FEATURE_FLAGS } from '@/features/shared';
import type { ProductAdmin } from '../../../data/admin.api';

interface ProductCatalogRowProps {
  prod: ProductAdmin;
  onToggleAuto86: (prod: ProductAdmin) => void;
  onOpenBom: (prod: ProductAdmin) => void;
  onEdit: (prod: ProductAdmin) => void;
  onDelete?: (prod: ProductAdmin) => void;
}

export const ProductCatalogRow: React.FC<ProductCatalogRowProps> = ({
  prod,
  onToggleAuto86,
  onOpenBom,
  onEdit,
}) => {
  const numPrice = Number(prod.base_price || 0);
  const modifierCount = prod.modifiers?.length || 0;

  return (
    <View className="flex-col sm:flex-row sm:items-center justify-between py-3.5 sm:py-4 gap-3 transition-colors">
      {/* Left: Thumbnail & Minimal Product Info */}
      <Pressable
        onPress={() => onEdit(prod)}
        className="w-full sm:flex-1 flex-row items-center sm:pr-3 active:opacity-85 min-w-0"
        accessibilityLabel={`Edit ${prod.name}`}
      >
        <View className="h-12 w-12 rounded-xl overflow-hidden bg-[#EAE6DA] border border-[#D8D2C5] mr-3.5 items-center justify-center flex-shrink-0">
          {prod.image_url ? (
            <Image
              source={{ uri: prod.image_url }}
              style={{ width: '100%', height: '100%' }}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : prod.station_target === 'bar' ? (
            <Wine size={20} color="#706864" />
          ) : (
            <Utensils size={20} color="#706864" />
          )}
        </View>

        <View className="flex-1 min-w-0">
          {/* Line 1: Name & Price */}
          <View className="flex-row items-baseline justify-between gap-2">
            <Text
              className="text-base font-bold text-[#1A1617] tracking-tight flex-1 min-w-0"
              numberOfLines={1}
            >
              {prod.name}
            </Text>
            <Text className="text-base font-black text-[#810021] tabular-nums shrink-0">
              ₱{numPrice.toFixed(2)}
            </Text>
          </View>

          {/* Line 2: Unified Minimalist Subtitle */}
          <View className="flex-row items-center flex-wrap gap-1.5 mt-0.5">
            <Text className="text-base text-[#706864] font-medium">
              {prod.categories?.name || 'Unassigned'}
            </Text>
            <Text className="text-[#D8D2C5] text-base">•</Text>
            <Text className="text-base text-[#706864] font-medium">
              {prod.station_target === 'bar' ? 'Bar' : 'Kitchen'}
            </Text>
            {prod.is_resold_outside_food && (
              <>
                <Text className="text-[#D8D2C5] text-base">•</Text>
                <Text className="text-base text-[#706864] font-medium">Partner</Text>
              </>
            )}
            {modifierCount > 0 && (
              <>
                <Text className="text-[#D8D2C5] text-base">•</Text>
                <Text className="text-base text-[#706864] font-medium tabular-nums">
                  {modifierCount} mod{modifierCount > 1 ? 's' : ''}
                </Text>
              </>
            )}
          </View>
        </View>
      </Pressable>

      {/* Right: Consolidated Minimal Actions */}
      <View className="flex-row items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t border-[#D8D2C5]/60 sm:border-t-0 flex-shrink-0">
        {/* 1-Tap Status Pill (Available vs Sold Out) */}
        <Pressable
          onPress={() => onToggleAuto86(prod)}
          className={`min-h-[48px] px-3.5 flex-row items-center justify-center rounded-xl border transition-colors ${
            prod.auto_86
              ? 'bg-[#EAE6DA] border-[#D8D2C5] active:bg-[#D8D2C5]'
              : 'bg-transparent border-[#D8D2C5] active:bg-[#EAE6DA]/60'
          }`}
          accessibilityLabel={`Toggle availability for ${prod.name}, currently ${
            prod.auto_86 ? 'Sold Out' : 'Available'
          }`}
        >
          <View
            className={`h-2 w-2 rounded-full mr-2 ${
              prod.auto_86 ? 'bg-[#706864]' : 'bg-[#1F7A4C]'
            }`}
          />
          <Text
            className={`text-base font-bold ${prod.auto_86 ? 'text-[#706864]' : 'text-[#1A1617]'}`}
          >
            {prod.auto_86 ? 'Sold Out' : 'Available'}
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-2">
          {/* Recipe BOM Icon Button */}
          <Pressable
            onPress={() => onOpenBom(prod)}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60"
            accessibilityLabel={
              FEATURE_FLAGS.COSTING_ENABLED ? 'Recipe BOM & Costing' : 'Recipe BOM & Depletion'
            }
          >
            <Layers size={18} color="#810021" />
          </Pressable>

          {/* Edit Button */}
          <Pressable
            onPress={() => onEdit(prod)}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60"
            accessibilityLabel="Edit product"
          >
            <Edit size={18} color="#1A1617" />
          </Pressable>
        </View>
      </View>
    </View>
  );
};
