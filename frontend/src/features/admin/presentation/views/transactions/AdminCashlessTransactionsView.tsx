import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { View, Text, TextInput, Pressable, FlatList, ActivityIndicator } from 'react-native';
import { Search, X, QrCode, RotateCw, FileSpreadsheet } from 'lucide-react-native';
import { checksApi } from '@/features/check-history/data/checks.api';
import type { SettledCheckItem } from '@/features/check-history/domain/check.types';
import { toast } from '@/features/shared/toast/useToastStore';
import { PosDropdown, PosDropdownOption } from '@/features/shared';
import { supabase } from '@/features/shared/infrastructure/supabase';
import { exportCashlessRegisterToExcel } from '../../../utils/readingExcelExport';
import { CashlessKpiCardsRow } from './cashless/CashlessKpiCardsRow';
import { CashlessTransactionCard } from './cashless/CashlessTransactionCard';
import {
  computeCashlessMetrics,
  filterCashlessTransactions,
  reprintCustomerCheck,
} from './cashless/cashlessUtils';

interface AdminCashlessTransactionsViewProps {
  startDate?: string;
  endDate?: string;
  station?: string;
  timeframeLabel?: string;
  mode?: 'ALL' | 'CAFE' | 'EVENT';
  isReadOnly?: boolean;
}

type ChannelFilter = 'ALL' | 'GCash' | 'Maya' | 'Bank Transfer' | 'QRPH' | 'CARD' | 'COMP';

const channelOptions: PosDropdownOption<ChannelFilter>[] = [
  { value: 'ALL', label: 'All Channels' },
  { value: 'GCash', label: 'GCash' },
  { value: 'Bank Transfer', label: 'Bank Transfer (QR)' },
  { value: 'QRPH', label: 'BPI / QRPH' },
  { value: 'Maya', label: 'Maya / Other' },
  { value: 'CARD', label: 'Credit / Debit Card' },
  { value: 'COMP', label: 'House / VIP Comp' },
];

export const AdminCashlessTransactionsView: React.FC<AdminCashlessTransactionsViewProps> = ({
  startDate,
  endDate,
  station = 'ALL',
  timeframeLabel = 'Selected Period',
  mode = 'ALL',
  isReadOnly = false,
}) => {
  const [transactions, setTransactions] = useState<SettledCheckItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<ChannelFilter>('ALL');
  const [selectedMode, setSelectedMode] = useState<'ALL' | 'CAFE' | 'EVENT'>(mode);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [expandedCheckId, setExpandedCheckId] = useState<string | null>(null);
  const [reprintingId, setReprintingId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedMode(mode);
  }, [mode]);

  const fetchTransactions = useCallback(async () => {
    try {
      const modeParam = selectedMode === 'ALL' ? undefined : selectedMode;
      const data = await checksApi.fetchSettledChecks({
        startDate,
        endDate,
        station: station === 'ALL' ? undefined : station,
        mode: modeParam,
      });

      const cashlessOnly = data.filter((chk) => {
        if (Array.isArray(chk.tenders) && chk.tenders.length > 0) {
          return chk.tenders.some((leg) => String(leg.method || '').toUpperCase() !== 'CASH');
        }
        const method = (chk.paymentMethod || '').toUpperCase();
        const hasChannel = Boolean(chk.paymentChannel);
        const hasRef = Boolean(chk.referenceNumber);
        return method !== 'CASH' || hasChannel || hasRef;
      });

      setTransactions(cashlessOnly);
    } catch (err) {
      console.error('[AdminCashlessTransactionsView] Error fetching transactions:', err);
      toast.error('Failed to load cashless transactions', { title: 'Fetch Error' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [startDate, endDate, station, selectedMode]);

  useEffect(() => {
    fetchTransactions();

    const channel = supabase
      .channel('cashless_transactions_live_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, () => {
        fetchTransactions();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchTransactions]);

  const handleCopyRef = (ref: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(ref);
      setCopiedRef(ref);
      toast.success(`Reference #${ref} copied to clipboard`, { title: 'Copied' });
      setTimeout(() => setCopiedRef(null), 2000);
    }
  };

  const handleReprint = async (chk: SettledCheckItem) => {
    setReprintingId(chk.id);
    try {
      await reprintCustomerCheck(chk);
      toast.success(`Receipt enqueued for print: Check ${chk.checkNumber}`, {
        title: 'Reprint Queued',
      });
    } catch {
      toast.error('Failed to trigger reprint', { title: 'Reprint Failed' });
    } finally {
      setReprintingId(null);
    }
  };

  const filteredTransactions = useMemo(
    () => filterCashlessTransactions(transactions, selectedChannel, searchQuery),
    [transactions, selectedChannel, searchQuery]
  );

  const metrics = useMemo(() => computeCashlessMetrics(transactions), [transactions]);

  return (
    <View className="flex-1 bg-[#EAE6DA]">
      <View className="flex-1 w-full max-w-[1440px] mx-auto p-4 sm:p-6 lg:p-8">
        {/* 1. Header & Actions */}
        <View className="mb-5 flex-row items-center justify-between gap-3 flex-wrap">
          <Text className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
            Cashless Payments
          </Text>

          <Pressable
            onPress={() => void exportCashlessRegisterToExcel(filteredTransactions, timeframeLabel)}
            className="min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] active:bg-[#F5F3EB]"
          >
            <FileSpreadsheet size={18} color="#810021" />
            <Text className="ml-2 text-base font-bold text-[#1A1617]">Export</Text>
          </Pressable>
        </View>

        {/* 2. KPI Cards Row */}
        <CashlessKpiCardsRow metrics={metrics} />

        {/* 3. Filter & Search Toolbar */}
        <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 mb-6">
          <View className="flex-col md:flex-row md:items-center justify-between gap-3">
            <View className="w-full md:flex-1 relative">
              <View className="flex-row items-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] px-3.5 min-h-[48px]">
                <Search size={18} color="#706864" />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder="Search reference # (e.g. 1234), check #, customer, or table..."
                  placeholderTextColor="#706864"
                  className="ml-2.5 flex-1 text-base font-semibold text-[#1A1617] outline-none"
                />
                {searchQuery ? (
                  <Pressable
                    onPress={() => setSearchQuery('')}
                    className="min-h-[48px] min-w-[48px] items-center justify-center -mr-2"
                  >
                    <X size={18} color="#706864" />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View className="w-full md:w-64">
              <PosDropdown
                options={channelOptions}
                value={selectedChannel}
                onChange={setSelectedChannel}
                sheetTitle="Filter by Channel"
              />
            </View>
          </View>
        </View>

        {/* 4. Transactions List */}
        <View className="flex-1">
          {isLoading ? (
            <View className="flex-1 items-center justify-center p-12">
              <ActivityIndicator size="large" color="#810021" />
              <Text className="mt-3 text-base font-bold text-[#706864]">
                Loading cashless transactions...
              </Text>
            </View>
          ) : filteredTransactions.length === 0 ? (
            <View className="flex-1 items-center justify-center rounded-2xl border border-dashed border-[#E2DED6] bg-[#F5F3EB] p-12">
              <QrCode size={48} color="#706864" />
              <Text className="mt-4 text-lg font-bold text-[#1A1617]">
                No Cashless Transactions Found
              </Text>
              <Text className="mt-1 text-center text-base text-[#706864] max-w-md">
                {searchQuery
                  ? `No results matched "${searchQuery}". Try searching a different 4-digit reference number or clearing your filter.`
                  : 'Settled GCash, Maya, and QRPH payments will appear here with their 4-digit tracking numbers.'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredTransactions}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ paddingBottom: 32 }}
              renderItem={({ item }) => (
                <CashlessTransactionCard
                  item={item}
                  isExpanded={expandedCheckId === item.id}
                  copiedRef={copiedRef}
                  reprintingId={reprintingId}
                  isReadOnly={isReadOnly}
                  onToggleExpand={() =>
                    setExpandedCheckId(expandedCheckId === item.id ? null : item.id)
                  }
                  onCopyRef={handleCopyRef}
                  onReprint={handleReprint}
                />
              )}
            />
          )}
        </View>
      </View>
    </View>
  );
};
