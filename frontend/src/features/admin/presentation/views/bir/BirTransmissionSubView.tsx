import React, { useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Send, Download, CheckCircle2, AlertTriangle, Clock } from 'lucide-react-native';
import type { BirComplianceSettings } from '@monks/shared';
import { PosActionButton } from '@/features/shared';
import type {
  BirSalesBookRow,
  TransmissionLogRow,
  TransmissionQueueRow,
} from '../../../data/api/birCompliance.api';

function downloadFile(filename: string, content: string, mime: string) {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return;
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const BirTransmissionSubView: React.FC<{
  queue: TransmissionQueueRow[];
  logs: TransmissionLogRow[];
  salesBook: BirSalesBookRow[];
  profile: BirComplianceSettings | null;
  isPushing: boolean;
  onPushAll: () => void;
  onPushSingle: (item: TransmissionQueueRow) => void;
}> = ({ queue, logs, salesBook, profile, isPushing, onPushAll, onPushSingle }) => {
  const [selectedQueueId, setSelectedQueueId] = useState<string | null>(null);

  const handleExportESales = (format: 'csv' | 'json') => {
    const totals = salesBook.reduce(
      (acc, r) => ({
        vatable: acc.vatable + Number(r.vatable_sales || 0),
        vat: acc.vat + Number(r.vat_amount || 0),
        exempt: acc.exempt + Number(r.vat_exempt_sales || 0),
        gross: acc.gross + Number(r.gross_sales || 0),
        atp: acc.atp + Number(r.manual_atp_deduction || 0),
        net: acc.net + Number(r.net_sales || 0),
      }),
      { vatable: 0, vat: 0, exempt: 0, gross: 0, atp: 0, net: 0 }
    );
    const lastSi = salesBook[0]?.last_receipt_no || 'NONE';
    const payload = {
      tin: profile?.tin || '000-000-000',
      branchCode: profile?.branch_code || '00000',
      min: profile?.min_number || 'MIN-PENDING',
      period: new Date().toISOString().slice(0, 7),
      vatableSales: Number(totals.vatable.toFixed(2)),
      vatAmount: Number(totals.vat.toFixed(2)),
      vatExemptSales: Number(totals.exempt.toFixed(2)),
      zeroRatedSales: 0,
      grossSales: Number(totals.gross.toFixed(2)),
      manualAtpDeduction: Number(totals.atp.toFixed(2)),
      netSales: Number(totals.net.toFixed(2)),
      lastSiNumber: lastSi,
    };

    if (format === 'json') {
      downloadFile(
        `bir_esales_${payload.period}.json`,
        JSON.stringify(payload, null, 2),
        'application/json'
      );
      return;
    }

    const csv =
      'TIN,BranchCode,MIN,Period,VATableSales,VATAmount,VATExemptSales,ZeroRatedSales,GrossSales,ManualATPDeduction,NetSales,LastSINumber\n' +
      `${payload.tin},${payload.branchCode},${payload.min},${payload.period},${payload.vatableSales},${payload.vatAmount},${payload.vatExemptSales},0,${payload.grossSales},${payload.manualAtpDeduction},${payload.netSales},${payload.lastSiNumber}\n`;
    downloadFile(`bir_esales_${payload.period}.csv`, csv, 'text/csv;charset=utf-8;');
  };

  const pendingCount = queue.filter((q) => q.status !== 'SENT').length;

  return (
    <View className="space-y-4">
      <View className="bg-white rounded-2xl border border-stone-200 p-4 flex-row flex-wrap items-center justify-between gap-3">
        <View className="flex-1 min-w-[200px]">
          <Text className="text-base font-extrabold text-[#1A1617]">
            BIR EIS Push Outbox &amp; eSales Transmission
          </Text>
          <Text className="text-xs text-[#706864]">
            {profile?.eis_demo_mode !== false
              ? 'TWG Demo Sandbox Receiver Active'
              : `Endpoint: ${profile?.eis_endpoint_url || 'Not Configured'}`}{' '}
            · {pendingCount} pending
          </Text>
        </View>
        <View className="flex-row flex-wrap gap-2">
          <PosActionButton
            label="eSales .CSV"
            variant="outline"
            icon={Download}
            onPress={() => handleExportESales('csv')}
          />
          <PosActionButton
            label="eSales .JSON"
            variant="outline"
            icon={Download}
            onPress={() => handleExportESales('json')}
          />
          <PosActionButton
            label="Push Pending"
            loadingLabel="Pushing…"
            icon={Send}
            loading={isPushing}
            onPress={onPushAll}
          />
        </View>
      </View>

      <View className="bg-white rounded-2xl border border-stone-200 divide-y divide-stone-100">
        {queue.length === 0 ? (
          <Text className="p-6 text-center text-stone-500">
            Outbox is empty. Settle an invoice or close a Z-Reading to enqueue automatically.
          </Text>
        ) : (
          queue.map((item) => (
            <Pressable
              key={item.id}
              onPress={() => setSelectedQueueId(selectedQueueId === item.id ? null : item.id)}
              className="p-3.5"
            >
              <View className="flex-row items-center justify-between gap-2">
                <View className="flex-row items-center gap-2 flex-1">
                  {item.status === 'SENT' ? (
                    <CheckCircle2 size={18} color="#059669" />
                  ) : item.status === 'FAILED' ? (
                    <AlertTriangle size={18} color="#B91C1C" />
                  ) : (
                    <Clock size={18} color="#810021" />
                  )}
                  <View className="flex-1">
                    <Text className="text-sm font-extrabold text-[#1A1617]">
                      {item.document_number} · {item.event_type}
                    </Text>
                    <Text className="text-xs text-[#706864]">
                      Status: {item.status} · Attempts: {item.attempt_count}
                      {item.receiver_ack_id ? ` · Ack: ${item.receiver_ack_id}` : ''}
                    </Text>
                  </View>
                </View>
                {item.status !== 'SENT' && (
                  <Pressable
                    onPress={() => onPushSingle(item)}
                    className="px-3 py-1.5 rounded-lg bg-[#810021]"
                  >
                    <Text className="text-xs font-bold text-white">Push</Text>
                  </Pressable>
                )}
              </View>
              {selectedQueueId === item.id && (
                <View className="mt-2 p-3 rounded-xl bg-[#EFECE6] border border-stone-200">
                  <Text className="text-[11px] font-mono text-[#1A1617]">
                    {JSON.stringify(item.payload_json, null, 2)}
                  </Text>
                </View>
              )}
            </Pressable>
          ))
        )}
      </View>

      {logs.length > 0 && (
        <View className="bg-white rounded-2xl border border-stone-200 p-4 space-y-2">
          <Text className="text-sm font-extrabold text-[#1A1617]">
            Recent Delivery Receipts ({logs.length})
          </Text>
          {logs.slice(0, 10).map((log) => (
            <Text key={log.id} className="text-xs font-mono text-[#706864]">
              [{new Date(log.created_at).toLocaleTimeString()}] {log.document_number} → HTTP{' '}
              {log.http_status} · {log.ack_id || log.response_body}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
};
