import React from 'react';
import { View } from 'react-native';

export const DashboardSkeleton: React.FC = () => {
  return (
    <View className="w-full min-w-0 max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 space-y-6">
      {/* Tier 1: Header & 4 KPI Placeholders */}
      <View className="flex-row items-center justify-between flex-wrap gap-3">
        <View className="h-9 w-40 rounded-xl bg-[#E2DED6]" />
        <View className="h-12 w-44 rounded-xl bg-[#E2DED6]" />
      </View>

      <View className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <View
            key={i}
            className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5 min-h-[156px] justify-between"
          >
            <View className="space-y-3">
              <View className="h-5 w-28 rounded-md bg-[#EAE6DA]" />
              <View className="h-8 w-36 rounded-lg bg-[#E2DED6]" />
            </View>
            <View className="h-5 w-full rounded-md bg-[#F5F3EB]" />
          </View>
        ))}
      </View>

      {/* Tier 2: Ledger & Mix Placeholders */}
      <View className="w-full min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5 sm:p-6 space-y-4">
        <View className="h-7 w-56 rounded-md bg-[#E2DED6]" />
        <View className="h-52 w-full rounded-xl bg-[#F5F3EB]" />
      </View>

      {/* Tier 3: Operations Snapshot Row */}
      <View className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {[1, 2, 3].map((i) => (
          <View
            key={i}
            className="min-w-0 rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-5 min-h-[180px] space-y-3"
          >
            <View className="h-6 w-36 rounded-md bg-[#E2DED6]" />
            <View className="h-24 w-full rounded-xl bg-[#F5F3EB]" />
          </View>
        ))}
      </View>
    </View>
  );
};
