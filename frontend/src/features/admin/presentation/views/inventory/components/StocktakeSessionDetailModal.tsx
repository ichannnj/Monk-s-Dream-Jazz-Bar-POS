import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView } from 'react-native';
import { ClipboardCheck } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { FEATURE_FLAGS } from '@/features/shared';
import {
  adminApi,
  type StocktakeItemAdmin,
  type StocktakeSessionAdmin,
} from '../../../../data/admin.api';
import { AdminModal } from '../../../components/AdminModal';

interface StocktakeSessionDetailModalProps {
  visible: boolean;
  sessionId: string | null;
  onClose: () => void;
}

export const StocktakeSessionDetailModal: React.FC<StocktakeSessionDetailModalProps> = ({
  visible,
  sessionId,
  onClose,
}) => {
  const [session, setSession] = useState<StocktakeSessionAdmin | null>(null);
  const [items, setItems] = useState<StocktakeItemAdmin[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible || !sessionId) return;
    setLoading(true);
    adminApi
      .getStocktakeSessionDetail(sessionId)
      .then((res) => {
        setSession(res.session);
        setItems(res.items);
      })
      .catch(() => {
        setSession(null);
        setItems([]);
      })
      .finally(() => setLoading(false));
  }, [visible, sessionId]);

  return (
    <AdminModal
      visible={visible}
      onClose={onClose}
      title="Stocktake Audit Detail"
      subtitle={
        session
          ? `${session.department || 'ALL'} • ${session.status} • ${new Date(session.created_at).toLocaleString()}`
          : 'Loading audit session...'
      }
      icon={<ClipboardCheck size={20} color="#810021" />}
      size="xl"
    >
      <View className="gap-3">
        {session && (
          <View className="flex-row flex-wrap gap-3 rounded-xl bg-[#EAE6DA] p-3.5 border border-[#E2DED6]">
            {FEATURE_FLAGS.COSTING_ENABLED && (
              <View className="flex-1 min-w-[140px]">
                <Text className="text-base text-[#706864]">Total Variance Cost</Text>
                <Text
                  className={`text-lg font-extrabold tabular-nums ${
                    session.total_variance_cost < 0 ? 'text-[#810021]' : 'text-[#1A1617]'
                  }`}
                >
                  {formatCurrency(session.total_variance_cost)}
                </Text>
              </View>
            )}
            <View className="flex-1 min-w-[140px]">
              <Text className="text-base text-[#706864]">Counted Items</Text>
              <Text className="text-lg font-extrabold text-[#1A1617] tabular-nums">
                {items.length}
              </Text>
            </View>
          </View>
        )}

        <ScrollView className="max-h-[420px]">
          <View className="gap-2">
            {loading && <Text className="text-base text-[#706864] p-4">Loading lines...</Text>}
            {!loading &&
              items.map((line) => (
                <View
                  key={line.id}
                  className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 gap-1"
                >
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-base font-bold text-[#1A1617] flex-1" numberOfLines={1}>
                      {line.inventory_item?.name || line.inventory_item_id}
                    </Text>
                    <Text
                      className={`text-base font-bold tabular-nums ${
                        line.variance_cost < 0 ? 'text-[#810021]' : 'text-[#1A1617]'
                      }`}
                    >
                      {line.variance_quantity >= 0 ? '+' : ''}
                      {Number(line.variance_quantity).toFixed(2)} {line.inventory_item?.unit || ''}
                      {FEATURE_FLAGS.COSTING_ENABLED
                        ? ` (${formatCurrency(line.variance_cost)})`
                        : ''}
                    </Text>
                  </View>
                  <Text className="text-base text-[#706864] tabular-nums">
                    Expected: {Number(line.expected_quantity).toFixed(2)} • Actual:{' '}
                    {Number(line.actual_quantity).toFixed(2)}
                    {line.variance_reason ? ` • Reason: ${line.variance_reason}` : ''}
                  </Text>
                </View>
              ))}
          </View>
        </ScrollView>
      </View>
    </AdminModal>
  );
};
