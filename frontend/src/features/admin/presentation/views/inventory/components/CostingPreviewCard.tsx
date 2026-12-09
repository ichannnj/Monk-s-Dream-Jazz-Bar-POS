import React from 'react';
import { View, Text } from 'react-native';
import {
  calculateEffectiveYieldQty,
  calculateNonVatPrice,
  calculateYieldAdjustedCostPerUom,
} from '../utils/inventoryCalculations';

interface CostingPreviewCardProps {
  grossPrice: number;
  packSize: number;
  yieldPercent: number;
  baseUom: string;
  isVatExempt: boolean;
  useNonVatCosting?: boolean;
}

export const CostingPreviewCard: React.FC<CostingPreviewCardProps> = ({
  grossPrice,
  packSize,
  yieldPercent,
  baseUom,
  isVatExempt,
  useNonVatCosting = false,
}) => {
  const nonVatPrice = calculateNonVatPrice(grossPrice, isVatExempt);
  const yieldInUom = calculateEffectiveYieldQty(packSize, yieldPercent);
  const costPerUom = calculateYieldAdjustedCostPerUom({
    grossPrice,
    packSize,
    yieldPercent,
    isVatExempt,
    useNonVatCosting,
  });

  return (
    <View className="rounded-xl border border-[#E2DED6] bg-[#EAE6DA] p-3.5 gap-2">
      <Text className="text-base font-bold text-[#1A1617]">Costing Formula Preview</Text>
      <View className="flex-row flex-wrap gap-3">
        <View className="flex-1 min-w-[120px] rounded-lg bg-[#F5F3EB] p-2.5 border border-[#E2DED6]">
          <Text className="text-base text-[#706864]">Price NON VAT</Text>
          <Text className="text-base font-bold text-[#1A1617] tabular-nums">
            ₱{nonVatPrice.toFixed(2)}
          </Text>
        </View>
        <View className="flex-1 min-w-[120px] rounded-lg bg-[#F5F3EB] p-2.5 border border-[#E2DED6]">
          <Text className="text-base text-[#706864]">Yield in {baseUom}</Text>
          <Text className="text-base font-bold text-[#1A1617] tabular-nums">
            {yieldInUom.toFixed(2)} {baseUom}
          </Text>
        </View>
        <View className="flex-1 min-w-[120px] rounded-lg bg-[#F5F3EB] p-2.5 border border-[#E2DED6]">
          <Text className="text-base text-[#706864]">Price / {baseUom}</Text>
          <Text className="text-base font-extrabold text-[#810021] tabular-nums">
            ₱{costPerUom.toFixed(4)}
          </Text>
        </View>
      </View>
    </View>
  );
};
