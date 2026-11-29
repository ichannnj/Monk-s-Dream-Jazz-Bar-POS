import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView, TextInput, Platform } from 'react-native';
import { ShieldCheck, AlertTriangle, Download, Search } from 'lucide-react-native';
import {
  formatCurrency,
  formatResetCounter,
  type BirTerminalCounters,
  type HashChainVerificationResult,
} from '@monks/shared';
import { PosActionButton } from '@/features/shared';
import type {
  ActivityLogRow,
  BirSalesBookRow,
  EJournalRow,
} from '../../../data/api/birCompliance.api';

function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const EJournalSubView: React.FC<{
  entries: EJournalRow[];
  search: string;
  onSearchChange: (s: string) => void;
  entryType: string;
  onEntryTypeChange: (t: string) => void;
}> = ({ entries, search, onSearchChange, entryType, onEntryTypeChange }) => {
  const [selected, setSelected] = useState<EJournalRow | null>(null);
  const types = [
    'ALL',
    'SALES_INVOICE',
    'COMP_SLIP',
    'VOID_REFUND',
    'MANUAL_ATP',
    'REPRINT',
    'Z_READING',
  ];

  const handleExportTxt = () => {
    const lines = entries.map(
      (e) =>
        `[#${e.seq_no}] ${e.created_at} | ${e.entry_type} | ${e.document_number} | SEAL:${e.validation_seal}\n${e.rendered_text}\n---`
    );
    downloadTextFile(
      `e_journal_${new Date().toISOString().slice(0, 10)}.txt`,
      lines.join('\n'),
      'text/plain;charset=utf-8;'
    );
  };

  return (
    <View className="space-y-4">
      <View className="flex-row flex-wrap items-center gap-2">
        <View className="flex-1 min-w-[200px] flex-row items-center bg-white border border-stone-300 rounded-xl px-3 min-h-[44px]">
          <Search size={16} color="#706864" />
          <TextInput
            value={search}
            onChangeText={onSearchChange}
            placeholder="Search SI #, Seal, or Cashier..."
            className="flex-1 ml-2 text-[16px] text-[#1A1617]"
          />
        </View>
        <PosActionButton
          label="Export .TXT"
          variant="outline"
          icon={Download}
          onPress={handleExportTxt}
        />
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row">
        <View className="flex-row gap-2">
          {types.map((t) => (
            <Pressable
              key={t}
              onPress={() => onEntryTypeChange(t)}
              className={`px-3 py-2 rounded-xl border ${
                entryType === t ? 'bg-[#810021] border-[#810021]' : 'bg-white border-stone-300'
              }`}
            >
              <Text
                className={`text-xs font-bold ${entryType === t ? 'text-white' : 'text-[#1A1617]'}`}
              >
                {t.replace(/_/g, ' ')}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
        {entries.length === 0 ? (
          <Text className="p-6 text-center text-stone-500">No E-Journal entries match.</Text>
        ) : (
          entries.map((row) => (
            <Pressable
              key={row.id}
              onPress={() => setSelected(selected?.id === row.id ? null : row)}
              className="p-3.5"
            >
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-1">
                  <Text className="text-sm font-extrabold text-[#1A1617]">
                    #{row.seq_no} · {row.document_number} ({row.entry_type})
                  </Text>
                  <Text className="text-xs text-[#706864]">
                    {new Date(row.created_at).toLocaleString()} · {row.actor_name} · Seal:{' '}
                    {row.validation_seal}
                  </Text>
                </View>
                <Text className="text-sm font-black text-[#810021]">
                  {formatCurrency(Number(row.amount || 0))}
                </Text>
              </View>
              {selected?.id === row.id && (
                <View className="mt-2.5 p-3 rounded-xl bg-[#EFECE6] border border-stone-200">
                  <Text className="text-xs font-mono text-[#1A1617]">{row.rendered_text}</Text>
                  <Text className="text-[11px] font-mono text-[#706864] mt-1">
                    SHA-256: {row.record_hash}
                  </Text>
                </View>
              )}
            </Pressable>
          ))
        )}
      </View>
    </View>
  );
};

export const ActivityLogSubView: React.FC<{
  logs: ActivityLogRow[];
  category: string;
  onCategoryChange: (c: string) => void;
}> = ({ logs, category, onCategoryChange }) => {
  const categories = [
    'ALL',
    'AUTH',
    'VOID',
    'DISCOUNT',
    'REPRINT',
    'READING',
    'SETTINGS',
    'SECURITY',
  ];

  const handleExportCsv = () => {
    const header = 'Seq,Timestamp,Category,Action,Actor,Role,Document,Terminal,RecordHash\n';
    const body = logs
      .map((l) =>
        [
          l.seq_no,
          l.created_at,
          l.category,
          l.action,
          l.actor_name,
          l.actor_role || '',
          l.document_number || '',
          l.terminal_id,
          l.record_hash,
        ]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',')
      )
      .join('\n');
    downloadTextFile(`activity_logs_${new Date().toISOString().slice(0, 10)}.csv`, header + body);
  };

  return (
    <View className="space-y-4">
      <View className="flex-row items-center justify-between gap-2">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
          <View className="flex-row gap-2">
            {categories.map((c) => (
              <Pressable
                key={c}
                onPress={() => onCategoryChange(c)}
                className={`px-3 py-2 rounded-xl border ${
                  category === c ? 'bg-[#810021] border-[#810021]' : 'bg-white border-stone-300'
                }`}
              >
                <Text
                  className={`text-xs font-bold ${category === c ? 'text-white' : 'text-[#1A1617]'}`}
                >
                  {c}
                </Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
        <PosActionButton
          label="Export .CSV"
          variant="outline"
          icon={Download}
          onPress={handleExportCsv}
        />
      </View>

      <View className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
        {logs.length === 0 ? (
          <Text className="p-6 text-center text-stone-500">No activity logs recorded.</Text>
        ) : (
          logs.map((l) => (
            <View key={l.id} className="p-3.5">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-bold text-[#1A1617]">
                  [{l.category}] {l.action}
                </Text>
                <Text className="text-xs font-semibold text-[#706864]">
                  {l.document_number || l.terminal_id}
                </Text>
              </View>
              <Text className="text-xs text-[#706864] mt-0.5">
                {new Date(l.created_at).toLocaleString()} · {l.actor_name} (
                {l.actor_role || 'staff'})
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
};

export const IntegrityVerifierSubView: React.FC<{
  counters: BirTerminalCounters | null;
  verification: HashChainVerificationResult | null;
  isVerifying: boolean;
  onRunVerify: () => void;
}> = ({ counters, verification, isVerifying, onRunVerify }) => (
  <View className="space-y-4">
    <View className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
      <Text className="text-base font-extrabold text-[#1A1617]">
        TILL-1 Non-Resettable Fiscal Counters
      </Text>
      <View className="flex-row flex-wrap gap-3">
        <View className="flex-1 min-w-[160px] bg-[#EFECE6] p-3 rounded-xl">
          <Text className="text-xs font-bold text-[#706864]">ACCUMULATED GRAND TOTAL</Text>
          <Text className="text-lg font-black text-[#810021] mt-1">
            {formatCurrency(Number(counters?.accumulated_grand_total || 0))}
          </Text>
        </View>
        <View className="flex-1 min-w-[140px] bg-[#EFECE6] p-3 rounded-xl">
          <Text className="text-xs font-bold text-[#706864]">LAST SI # / RESET COUNTER</Text>
          <Text className="text-lg font-black text-[#1A1617] mt-1">
            {String(counters?.si_seq || 0).padStart(6, '0')} ·{' '}
            {formatResetCounter(counters?.reset_counter || 0)}
          </Text>
        </View>
        <View className="flex-1 min-w-[140px] bg-[#EFECE6] p-3 rounded-xl">
          <Text className="text-xs font-bold text-[#706864]">LAST Z-READING #</Text>
          <Text className="text-lg font-black text-[#1A1617] mt-1">
            Z-{counters?.last_z_number || 0}
          </Text>
        </View>
      </View>
    </View>

    <View className="bg-white rounded-2xl border border-stone-200 p-4 space-y-3">
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-base font-extrabold text-[#1A1617]">
            SHA-256 Tamper-Free Chain Audit
          </Text>
          <Text className="text-xs text-[#706864]">
            Verifies Payments, Z-Readings, Adjustments, E-Journal, and Activity Logs
          </Text>
        </View>
        <PosActionButton
          label="Verify Hash Chain"
          loadingLabel="Verifying…"
          icon={ShieldCheck}
          loading={isVerifying}
          onPress={onRunVerify}
        />
      </View>

      {verification && (
        <View
          className={`p-3.5 rounded-xl border flex-row items-center gap-2.5 ${
            verification.valid ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
          }`}
        >
          {verification.valid ? (
            <ShieldCheck size={20} color="#059669" />
          ) : (
            <AlertTriangle size={20} color="#B91C1C" />
          )}
          <View className="flex-1">
            <Text
              className={`text-sm font-extrabold ${verification.valid ? 'text-emerald-900' : 'text-red-900'}`}
            >
              {verification.valid
                ? `Integrity Verified — ${verification.checked_count} records intact`
                : `Tampering Detected in: ${verification.broken_tables.join(', ')}`}
            </Text>
            <Text className="text-xs text-stone-600">
              Verified at {new Date(verification.verified_at).toLocaleString()}
            </Text>
          </View>
        </View>
      )}
    </View>
  </View>
);

export const BirSalesBookSubView: React.FC<{ rows: BirSalesBookRow[] }> = ({ rows }) => {
  const handleExportCsv = () => {
    const header =
      'Z#,Date,ResetCounter,FirstSI,LastSI,GrossSales,VoidsRefunds,ManualATP,Discounts,NetSales,VATableSales,12%VAT,VATExempt,ServiceCharge,OldGrandTotal,NewGrandTotal,Seal\n';
    const body = rows
      .map((r) =>
        [
          r.z_number,
          r.closed_at,
          formatResetCounter(r.reset_counter),
          r.first_receipt_no || '',
          r.last_receipt_no || '',
          r.gross_sales,
          r.void_refund_total,
          r.manual_atp_deduction,
          r.discount_total,
          r.net_sales,
          r.vatable_sales,
          r.vat_amount,
          r.vat_exempt_sales,
          r.service_charge,
          r.old_grand_total,
          r.new_grand_total,
          r.validation_seal || '',
        ].join(',')
      )
      .join('\n');
    downloadTextFile(`bir_sales_book_${new Date().toISOString().slice(0, 10)}.csv`, header + body);
  };

  return (
    <View className="space-y-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-base font-extrabold text-[#1A1617]">
          BIR Backend Sales Book (Z-Readings)
        </Text>
        <PosActionButton
          label="Export Sales Book .CSV"
          variant="outline"
          icon={Download}
          onPress={handleExportCsv}
        />
      </View>
      <View className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
        {rows.length === 0 ? (
          <Text className="p-6 text-center text-stone-500">No Z-Readings closed yet.</Text>
        ) : (
          rows.map((r) => (
            <View key={r.id} className="p-3.5 space-y-1">
              <View className="flex-row items-center justify-between">
                <Text className="text-sm font-extrabold text-[#1A1617]">
                  Z-{r.z_number} (Reset {formatResetCounter(r.reset_counter)}) ·{' '}
                  {new Date(r.closed_at).toLocaleDateString()}
                </Text>
                <Text className="text-sm font-black text-[#810021]">
                  Net: {formatCurrency(Number(r.net_sales || 0))}
                </Text>
              </View>
              <Text className="text-xs text-[#706864]">
                SI: {r.first_receipt_no || '—'} → {r.last_receipt_no || '—'} · Gross{' '}
                {formatCurrency(Number(r.gross_sales))} · Voids{' '}
                {formatCurrency(Number(r.void_refund_total || 0))} · 12% VAT{' '}
                {formatCurrency(Number(r.vat_amount || 0))}
              </Text>
              <Text className="text-xs font-semibold text-[#1A1617]">
                Old GT: {formatCurrency(Number(r.old_grand_total || 0))} → New GT:{' '}
                {formatCurrency(Number(r.new_grand_total || 0))}
              </Text>
            </View>
          ))
        )}
      </View>
    </View>
  );
};
