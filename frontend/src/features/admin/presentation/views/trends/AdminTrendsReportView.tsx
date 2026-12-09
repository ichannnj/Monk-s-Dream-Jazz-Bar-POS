import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, Platform, ActivityIndicator } from 'react-native';
import {
  TrendingUp,
  Crown,
  Calendar,
  Flame,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  Sparkles,
  ShoppingBag,
  DollarSign,
  Coffee,
  Wine,
  Layers,
} from 'lucide-react-native';
import { formatCurrency, VENUE_BRAND } from '@monks/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import { printHtmlElement } from '@/features/shared/utils/printHelpers';
import { trendsApi } from '../../../data/trends.api';
import type { SalesTrendsReport } from '../../../domain/trends.types';
import { DayOfWeekTrendChart } from './DayOfWeekTrendChart';
import { MultiGranularitySalesChart } from './MultiGranularitySalesChart';
import { BestSellersRankingTable } from './BestSellersRankingTable';

interface AdminTrendsReportViewProps {
  startDate?: string;
  endDate?: string;
  station?: string;
  mode?: 'ALL' | 'CAFE' | 'EVENT';
  timeframeLabel?: string;
  onRefreshParent?: () => void;
}

export const AdminTrendsReportView: React.FC<AdminTrendsReportViewProps> = ({
  startDate,
  endDate,
  station = 'ALL',
  mode = 'ALL',
  timeframeLabel = 'Selected Period',
  onRefreshParent,
}) => {
  const [trends, setTrends] = useState<SalesTrendsReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchTrends = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) setIsRefreshing(true);
      else setIsLoading(true);

      try {
        const report = await trendsApi.getSalesTrendsReport({
          startDate,
          endDate,
          station,
          filterMode: mode,
        });
        setTrends(report);
      } catch (err) {
        console.error('[AdminTrendsReportView] Error loading trends report:', err);
        toast.error('Failed to load sales trends report', { title: 'Analytics Error' });
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [startDate, endDate, station, mode]
  );

  useEffect(() => {
    fetchTrends();
  }, [fetchTrends]);

  const handleManualRefresh = () => {
    fetchTrends(true);
    onRefreshParent?.();
  };

  const handlePrintReport = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const title = `Sales & Product Trends Report (${timeframeLabel}) - Monk's Dream POS`;
      printHtmlElement('monks-trends-report-printable', {
        title,
        pageSize: 'A4',
      });
    } else {
      toast.info('Printing is supported on desktop web browser.');
    }
  };

  const handleExportExcel = async () => {
    if (!trends) return;
    try {
      const { lazyExportTrendsReport } = await import('../../../utils/readingExcelExport');
      const scopeLabel = `${timeframeLabel} · ${
        station === 'ALL' ? 'All Stations' : station
      } · ${mode === 'ALL' ? 'Consolidated' : mode === 'CAFE' ? 'Cafe Mode' : 'Event Mode'}`;
      await lazyExportTrendsReport(trends, scopeLabel);
      toast.success('Sales & Product Trends exported to Excel (.xlsx)', {
        title: 'Excel Ready',
      });
    } catch (err) {
      console.error('[AdminTrendsReportView] Excel export error:', err);
      toast.error('Failed to export trends report', { title: 'Export Error' });
    }
  };

  if (isLoading && !trends) {
    return (
      <View className="flex-1 items-center justify-center p-12">
        <ActivityIndicator size="large" color="#810021" />
        <Text className="mt-4 text-base font-bold text-[#1A1617]">
          Analyzing sales trends &amp; product demand...
        </Text>
        <Text className="text-base text-[#706864] mt-1">
          Aggregating day-of-week velocity and best seller rankings
        </Text>
      </View>
    );
  }

  const effectiveTrends: SalesTrendsReport = trends || {
    timeframeLabel,
    totalGrossSales: 0,
    totalOrders: 0,
    averageTicket: 0,
    bestDayOfWeek: null,
    bestDate: null,
    bestWeek: null,
    bestMonth: null,
    topSellingProduct: null,
    dayOfWeekTrends: [],
    dailyTimeline: [],
    weeklyTimeline: [],
    monthlyTimeline: [],
    bestSellers: [],
    availableCategories: ['All Categories'],
  };

  return (
    <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
      {/* Printable & Bounded Container */}
      <View
        {...({ id: 'monks-trends-report-printable' } as any)}
        className="w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8"
      >
        {/* Header Toolbar (print-hidden) */}
        <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 mb-5 print-hidden">
          <View className="flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left: Title */}
            <View className="flex-row items-center gap-2.5">
              <TrendingUp size={20} color="#810021" />
              <Text className="text-lg font-bold text-[#1A1617] tracking-tight">
                Sales &amp; Product Trends
              </Text>
            </View>

            {/* Right: Export & Print Action Buttons */}
            <View className="flex-row items-center gap-2 shrink-0 flex-wrap">
              <Pressable
                onPress={handleExportExcel}
                className="min-h-[48px] px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:bg-[#F5F3EB] flex-row items-center gap-2 cursor-pointer"
              >
                <FileSpreadsheet size={18} color="#810021" />
                <Text className="text-base font-bold text-[#1A1617]">Export</Text>
              </Pressable>

              <Pressable
                onPress={handlePrintReport}
                className="min-h-[48px] px-4 rounded-xl bg-[#810021] active:opacity-90 flex-row items-center justify-center gap-2 cursor-pointer"
              >
                <Printer size={18} color="#F5F3EB" />
                <Text className="text-base font-bold text-white">Print</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Print-Only Executive Header */}
        <View className="mb-4 pb-3 border-b-2 border-stone-900 print-only">
          <View className="flex-row justify-between items-end">
            <View>
              <Text className="text-xs font-bold tracking-widest text-[#810021] uppercase">
                {VENUE_BRAND.venueNameUpper}
              </Text>
              <Text className="text-2xl font-black text-stone-900 mt-0.5">
                Sales &amp; Product Demand Trends Report
              </Text>
              <Text className="text-xs font-medium text-stone-600 mt-1">
                Scope: {station === 'ALL' ? 'All Operational Stations' : station} · Timeframe:{' '}
                {timeframeLabel} · Filter:{' '}
                {mode === 'ALL' ? 'Consolidated' : mode === 'CAFE' ? 'Cafe Mode' : 'Event Mode'}
              </Text>
            </View>
            <View className="items-end">
              <Text className="text-xs text-stone-500">
                Generated: {new Date().toLocaleDateString()}{' '}
                {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </Text>
              <Text className="text-xs font-bold text-stone-800 mt-0.5">
                Total Revenue: {formatCurrency(effectiveTrends.totalGrossSales)} (
                {effectiveTrends.totalOrders} checks)
              </Text>
            </View>
          </View>
        </View>

        {/* Executive KPI Trend Highlights Grid (Monotone Velvet Ledger) */}
        <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {/* Card 1: Best Day of the Week */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 justify-between min-w-0">
            <View>
              <View className="flex-row items-center justify-between mb-2 gap-2">
                <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
                  Best Day of Week
                </Text>
                <Crown size={18} color="#810021" className="shrink-0" />
              </View>
              <Text className="text-2xl font-black text-[#1A1617]" numberOfLines={1}>
                {effectiveTrends.bestDayOfWeek ? effectiveTrends.bestDayOfWeek.dayName : 'N/A'}
              </Text>
              <Text className="text-lg font-black text-[#810021] mt-1 tabular-nums">
                {effectiveTrends.bestDayOfWeek
                  ? formatCurrency(effectiveTrends.bestDayOfWeek.totalSales)
                  : '₱0.00'}
              </Text>
            </View>
            <View className="mt-3 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between gap-2">
              <Text className="text-base font-medium text-[#706864] tabular-nums">
                {effectiveTrends.bestDayOfWeek
                  ? `${effectiveTrends.bestDayOfWeek.percentage}% of weekly`
                  : 'No sales'}
              </Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {effectiveTrends.bestDayOfWeek?.orderCount || 0} checks
              </Text>
            </View>
          </View>

          {/* Card 2: Best Selling Date (Peak Day) */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 justify-between min-w-0">
            <View>
              <View className="flex-row items-center justify-between mb-2 gap-2">
                <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
                  Best-Selling Date
                </Text>
                <Calendar size={18} color="#1A1617" className="shrink-0" />
              </View>
              <Text
                className="text-xl font-black text-[#1A1617] no-truncate-print"
                numberOfLines={1}
              >
                {effectiveTrends.bestDate ? effectiveTrends.bestDate.formattedDate : 'N/A'}
              </Text>
              <Text className="text-lg font-black text-[#1A1617] mt-1 tabular-nums">
                {effectiveTrends.bestDate
                  ? formatCurrency(effectiveTrends.bestDate.sales)
                  : '₱0.00'}
              </Text>
            </View>
            <View className="mt-3 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between gap-2">
              <Text className="text-base text-[#706864]">Highest daily</Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {effectiveTrends.bestDate?.orderCount || 0} orders
              </Text>
            </View>
          </View>

          {/* Card 3: Best Selling Week */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 justify-between min-w-0">
            <View>
              <View className="flex-row items-center justify-between mb-2 gap-2">
                <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
                  Best-Selling Week
                </Text>
                <TrendingUp size={18} color="#1A1617" className="shrink-0" />
              </View>
              <Text
                className="text-xl font-black text-[#1A1617] no-truncate-print"
                numberOfLines={1}
              >
                {effectiveTrends.bestWeek ? effectiveTrends.bestWeek.weekLabel : 'N/A'}
              </Text>
              <Text className="text-lg font-black text-[#1A1617] mt-1 tabular-nums">
                {effectiveTrends.bestWeek
                  ? formatCurrency(effectiveTrends.bestWeek.sales)
                  : '₱0.00'}
              </Text>
            </View>
            <View className="mt-3 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between gap-2">
              <Text className="text-base text-[#706864]">Highest week</Text>
              <Text className="text-base font-semibold text-[#1A1617] tabular-nums">
                {effectiveTrends.bestWeek?.orderCount || 0} checks
              </Text>
            </View>
          </View>

          {/* Card 4: Top Earning Menu Item */}
          <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5 justify-between min-w-0">
            <View>
              <View className="flex-row items-center justify-between mb-2 gap-2">
                <Text className="text-base font-bold text-[#706864] flex-1" numberOfLines={1}>
                  #1 Best Seller Item
                </Text>
                <Flame size={18} color="#810021" className="shrink-0" />
              </View>
              <Text
                className="text-xl font-black text-[#1A1617] no-truncate-print"
                numberOfLines={1}
              >
                {effectiveTrends.topSellingProduct ? effectiveTrends.topSellingProduct.name : 'N/A'}
              </Text>
              <Text className="text-lg font-black text-[#810021] mt-1 tabular-nums">
                {effectiveTrends.topSellingProduct
                  ? formatCurrency(effectiveTrends.topSellingProduct.salesAmount)
                  : '₱0.00'}
              </Text>
            </View>
            <View className="mt-3 pt-2.5 border-t border-[#E2DED6] flex-row items-center justify-between gap-2">
              <Text className="text-base font-medium text-[#706864] tabular-nums">
                {effectiveTrends.topSellingProduct
                  ? `${effectiveTrends.topSellingProduct.soldCount} units`
                  : '0 units'}
              </Text>
              <Text className="text-base font-bold text-[#810021] tabular-nums">
                {effectiveTrends.topSellingProduct
                  ? `${effectiveTrends.topSellingProduct.revenueSharePercent}% share`
                  : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Visual Charts Grid: Day-of-Week + Timeline Analytics */}
        <View className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 print-avoid-break">
          {/* 1. Day of Week Chart */}
          <DayOfWeekTrendChart
            data={effectiveTrends.dayOfWeekTrends}
            bestDayName={effectiveTrends.bestDayOfWeek?.dayName}
            totalSales={effectiveTrends.totalGrossSales}
          />

          {/* 2. Multi-Granularity Timeline Chart */}
          <MultiGranularitySalesChart
            dailyData={effectiveTrends.dailyTimeline}
            weeklyData={effectiveTrends.weeklyTimeline}
            monthlyData={effectiveTrends.monthlyTimeline}
            bestDate={effectiveTrends.bestDate}
            bestWeek={effectiveTrends.bestWeek}
            bestMonth={effectiveTrends.bestMonth}
          />
        </View>

        {/* Best Sellers Ranked Register Table */}
        <View className="mb-6 print-avoid-break">
          <BestSellersRankingTable
            items={effectiveTrends.bestSellers}
            availableCategories={effectiveTrends.availableCategories}
            totalGrossSales={effectiveTrends.totalGrossSales}
          />
        </View>

        {/* Print-Only Signature & Management Audit Block */}
        <View className="mt-8 pt-4 border-t-2 border-stone-900 print-only">
          <Text className="text-xs font-bold text-stone-800 uppercase tracking-wider mb-6">
            Executive Verification &amp; Auditor Sign-Off
          </Text>
          <View className="flex-row justify-between items-end gap-8">
            <View className="flex-1 border-t border-stone-400 pt-2">
              <Text className="text-xs font-bold text-stone-900">
                Prepared By (Duty Cashier / Staff):
              </Text>
              <Text className="text-[11px] text-stone-500 mt-0.5">
                Signature &amp; Printed Name
              </Text>
            </View>
            <View className="flex-1 border-t border-stone-400 pt-2">
              <Text className="text-xs font-bold text-stone-900">Reviewed By (Duty Manager):</Text>
              <Text className="text-[11px] text-stone-500 mt-0.5">
                Manager Signature &amp; Date
              </Text>
            </View>
            <View className="flex-1 border-t border-stone-400 pt-2">
              <Text className="text-xs font-bold text-stone-900">
                Approved By (General Manager / Owner):
              </Text>
              <Text className="text-[11px] text-stone-500 mt-0.5">
                Executive Signature &amp; Stamp
              </Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};
