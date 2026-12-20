import React, { useRef, useEffect } from 'react';
import { View, Text, Pressable, ScrollView, type LayoutChangeEvent } from 'react-native';
import {
  BarChart3,
  TrendingUp,
  Receipt,
  QrCode,
  FileText,
  type LucideIcon,
} from 'lucide-react-native';
import { useDeviceSafeArea } from '@/features/shared';

export type ReportSubTab = 'analytics' | 'trends' | 'checks' | 'cashless' | 'readings';

interface ReportTabItem {
  value: ReportSubTab;
  label: string;
  accessibilityLabel: string;
  icon: LucideIcon;
}

const REPORT_TABS: ReportTabItem[] = [
  {
    value: 'analytics',
    label: 'Overview',
    accessibilityLabel: 'Financial Overview',
    icon: BarChart3,
  },
  {
    value: 'trends',
    label: 'Best Sellers',
    accessibilityLabel: 'Trends & Best Sellers',
    icon: TrendingUp,
  },
  {
    value: 'checks',
    label: 'Checks',
    accessibilityLabel: 'Checks & Reprints',
    icon: Receipt,
  },
  {
    value: 'cashless',
    label: 'Cashless',
    accessibilityLabel: 'Cashless & QR',
    icon: QrCode,
  },
  {
    value: 'readings',
    label: 'X/Y/Z',
    accessibilityLabel: 'X, Y & Z Readings',
    icon: FileText,
  },
];

interface ReportsBottomTabBarProps {
  activeTab: ReportSubTab;
  onSelectTab: (tab: ReportSubTab) => void;
}

/**
 * Mobile (< 768px) scrollable bottom tab rail for Reports & Fiscal Hub sub-views.
 * Honors Velvet Ledger 16px floor and 48px+ touch targets without label truncation on 360px+ phones.
 */
export const ReportsBottomTabBar: React.FC<ReportsBottomTabBarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const insets = useDeviceSafeArea();
  const scrollRef = useRef<ScrollView>(null);
  const itemLayoutsRef = useRef<Partial<Record<ReportSubTab, { x: number; width: number }>>>({});
  const containerWidthRef = useRef<number>(0);

  useEffect(() => {
    const layout = itemLayoutsRef.current[activeTab];
    const containerWidth = containerWidthRef.current;
    if (!layout || !containerWidth || !scrollRef.current) return;

    const targetX = Math.max(0, layout.x - (containerWidth - layout.width) / 2);
    scrollRef.current.scrollTo({ x: targetX, animated: true });
  }, [activeTab]);

  const handleItemLayout = (tab: ReportSubTab) => (e: LayoutChangeEvent) => {
    itemLayoutsRef.current[tab] = {
      x: e.nativeEvent.layout.x,
      width: e.nativeEvent.layout.width,
    };
  };

  return (
    <View
      className="md:hidden border-t border-[#D8D2C5] bg-[#F5F3EB] print-hidden"
      style={{
        paddingBottom: Math.max(8, insets.bottom),
        paddingLeft: Math.max(4, insets.left),
        paddingRight: Math.max(4, insets.right),
      }}
      onLayout={(e) => {
        containerWidthRef.current = e.nativeEvent.layout.width;
      }}
    >
      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        accessibilityRole="tablist"
        contentContainerStyle={{
          paddingHorizontal: 10,
          paddingTop: 8,
          gap: 8,
          alignItems: 'center',
        }}
      >
        {REPORT_TABS.map((tab) => {
          const isActive = activeTab === tab.value;
          const IconComp = tab.icon;

          return (
            <Pressable
              key={tab.value}
              onPress={() => onSelectTab(tab.value)}
              onLayout={handleItemLayout(tab.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={tab.accessibilityLabel}
              className={`min-h-[52px] min-w-[48px] px-3.5 py-2 rounded-xl border flex-row items-center justify-center gap-2 active:scale-[0.985] ${
                isActive
                  ? 'bg-[#810021] border-[#810021]'
                  : 'bg-[#EAE6DA] border-[#D8D2C5] active:bg-[#D8D2C5]/60'
              }`}
            >
              <IconComp size={18} color={isActive ? '#F5F3EB' : '#706864'} />
              <Text
                numberOfLines={1}
                className={`text-base whitespace-nowrap ${
                  isActive ? 'font-bold text-[#F5F3EB]' : 'font-semibold text-[#1A1617]'
                }`}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
};
