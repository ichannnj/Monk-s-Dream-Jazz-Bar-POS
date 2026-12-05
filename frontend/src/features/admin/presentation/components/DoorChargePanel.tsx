import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ticket, CheckCircle2 } from 'lucide-react-native';
import { ACCOUNTING_LABELS } from '@monks/shared';
import type {
  DoorChargeLedger,
  DoorChargeLedgerEventItem,
} from '@/features/events/domain/event.types';
import { SettleBandPayoutModal } from '@/features/events/presentation/components/SettleBandPayoutModal';

interface DoorChargePanelProps {
  doorChargeGross?: number;
  doorChargeBandShare?: number;
  doorChargeVenueShare?: number;
  doorChargeTickets?: number;
  doorChargeBandPaid?: number;
  doorChargeBandUnsettled?: number;
  pendingDoorChargeGross?: number;
  pendingDoorChargeBandShare?: number;
  pendingDoorChargeTickets?: number;
  ledger?: DoorChargeLedger | null;
  isReadOnly?: boolean;
  onPayoutSettled?: () => void;
}

function fmtPhp(value: number): string {
  return `₱${Number(value || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const DoorChargePanel: React.FC<DoorChargePanelProps> = ({
  doorChargeGross = 0,
  doorChargeBandShare = 0,
  doorChargeVenueShare = 0,
  doorChargeTickets = 0,
  doorChargeBandPaid = 0,
  doorChargeBandUnsettled = 0,
  pendingDoorChargeGross = 0,
  pendingDoorChargeBandShare = 0,
  pendingDoorChargeTickets = 0,
  ledger,
  isReadOnly = false,
  onPayoutSettled,
}) => {
  const [settlingEvent, setSettlingEvent] = useState<DoorChargeLedgerEventItem | null>(null);

  const gross = ledger?.paid_gross ?? doorChargeGross;
  const bandShare = ledger?.paid_band_share ?? doorChargeBandShare;
  const venueShare = ledger?.paid_venue_share ?? doorChargeVenueShare;
  const tickets = ledger?.paid_tickets ?? doorChargeTickets;
  const bandUnsettled = ledger?.band_unsettled_amount ?? doorChargeBandUnsettled;
  const bandPaid = ledger?.band_paid_amount ?? doorChargeBandPaid;

  const pendingGross = ledger?.pending_gross ?? pendingDoorChargeGross;
  const pendingBand = ledger?.pending_band_share ?? pendingDoorChargeBandShare;
  const pendingTickets = ledger?.pending_tickets ?? pendingDoorChargeTickets;

  const unsettledEvents = (ledger?.events || []).filter(
    (ev) => ev.event_id && ev.artist_payout_status !== 'paid' && ev.paid_band_share > 0
  );

  const hasUnsettled = bandUnsettled > 0.005;
  const hasAnyDc = gross > 0 || pendingGross > 0;

  return (
    <View className="flex-1 min-w-0 rounded-xl border border-stone-200/80 bg-[#F7F5F2] p-3.5 sm:p-4">
      <View className="flex-row items-center justify-between flex-wrap gap-2 mb-3">
        <View className="flex-row items-center gap-1.5">
          <Ticket size={14} color="#810021" />
          <Text className="text-xs font-extrabold uppercase tracking-wider text-[#810021]">
            {ACCOUNTING_LABELS.doorChargeTitle}
          </Text>
        </View>
        <View
          className={`px-2 py-0.5 rounded-full border ${
            hasUnsettled ? 'bg-[#810021] border-[#810021]' : 'bg-white border-stone-200'
          }`}
        >
          <Text
            className={`text-[11px] font-bold ${hasUnsettled ? 'text-white' : 'text-[#1A1617]'}`}
          >
            {hasUnsettled
              ? `Unsettled ${fmtPhp(bandUnsettled)}`
              : hasAnyDc && bandShare > 0
                ? 'Band Paid'
                : 'Band vs. Venue'}
          </Text>
        </View>
      </View>

      <View className="rounded-xl bg-white border border-stone-200 p-3.5 space-y-2.5">
        <View className="flex-row items-baseline justify-between gap-2">
          <View>
            <Text className="text-xs font-semibold text-[#706864]">
              {ACCOUNTING_LABELS.doorChargeGross}
            </Text>
            <Text className="mt-0.5 text-2xl font-black text-[#1A1617] tracking-tight">
              {fmtPhp(gross)}
            </Text>
          </View>
          <Text className="text-xs font-bold text-[#706864]">
            {tickets} paid ticket{tickets === 1 ? '' : 's'}
          </Text>
        </View>

        {/* Band vs Venue Split */}
        <View className="pt-2 border-t border-stone-100 space-y-1">
          <View className="flex-row items-center justify-between">
            <Text className="text-xs font-semibold text-[#810021]">
              Owed to Band (Excluded from Sales)
            </Text>
            <Text className="text-xs font-black text-[#810021]">{fmtPhp(bandShare)}</Text>
          </View>
          {bandPaid > 0 && (
            <View className="flex-row items-center justify-between pl-2">
              <Text className="text-[11px] text-[#706864]">• Settled / Paid</Text>
              <Text className="text-[11px] font-bold text-[#1A1617]">{fmtPhp(bandPaid)}</Text>
            </View>
          )}
          <View className="flex-row items-center justify-between">
            <Text className="text-xs text-[#706864]">Venue Share (In Sales)</Text>
            <Text className="text-xs font-bold text-[#1A1617]">{fmtPhp(venueShare)}</Text>
          </View>
        </View>

        {/* Pending Open Tabs */}
        <View className="pt-2 border-t border-stone-100 flex-row items-center justify-between">
          <Text className="text-[11px] font-semibold text-[#706864]">
            Pending (Open Tabs): {pendingTickets}
          </Text>
          <Text className="text-[11px] font-bold text-[#1A1617]">
            {fmtPhp(pendingGross)}
            {pendingBand > 0 ? ` (Band ${fmtPhp(pendingBand)})` : ''}
          </Text>
        </View>

        {/* 1-Tap Settle Action for Unsettled Events (Admin Only) */}
        {!isReadOnly && unsettledEvents.length > 0 && (
          <View className="pt-2 border-t border-stone-100 space-y-1.5">
            {unsettledEvents.slice(0, 2).map((ev) => (
              <Pressable
                key={ev.event_id || ev.title}
                onPress={() => setSettlingEvent(ev)}
                className="min-h-[40px] flex-row items-center justify-between px-3 py-1.5 rounded-lg bg-[#810021] active:bg-[#600018]"
              >
                <View className="flex-1 min-w-0 pr-2">
                  <Text className="text-xs font-bold text-white" numberOfLines={1}>
                    Settle {ev.performer_name || ev.title}
                  </Text>
                </View>
                <View className="flex-row items-center gap-1 shrink-0">
                  <CheckCircle2 size={13} color="#F7F5F2" />
                  <Text className="text-xs font-black text-white">
                    {fmtPhp(ev.paid_band_share)}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <SettleBandPayoutModal
        isOpen={Boolean(settlingEvent)}
        eventId={settlingEvent?.event_id || null}
        eventTitle={settlingEvent?.title || ''}
        performerName={settlingEvent?.performer_name}
        paidTickets={settlingEvent?.paid_tickets ?? 0}
        paidGross={settlingEvent?.paid_gross ?? 0}
        artistShare={settlingEvent?.paid_band_share ?? 0}
        pendingTickets={settlingEvent?.pending_tickets ?? 0}
        pendingGross={settlingEvent?.pending_gross ?? 0}
        onClose={() => setSettlingEvent(null)}
        onSettled={onPayoutSettled}
      />
    </View>
  );
};
