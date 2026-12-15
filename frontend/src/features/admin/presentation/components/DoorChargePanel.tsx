import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { CheckCircle2 } from 'lucide-react-native';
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
    <View className="min-w-0 pt-5 border-t border-[#E2DED6] space-y-3">
      <View className="flex-row items-center justify-between flex-wrap gap-2">
        <Text className="text-base font-bold text-[#810021] uppercase tracking-wide">
          {ACCOUNTING_LABELS.doorChargeTitle}
        </Text>
        <View
          className={`px-3 py-1 rounded-full border ${
            hasUnsettled ? 'bg-[#810021] border-[#810021]' : 'bg-[#F5F3EB] border-[#E2DED6]'
          }`}
        >
          <Text
            className={`text-base font-bold tabular-nums ${
              hasUnsettled ? 'text-white' : 'text-[#1A1617]'
            }`}
          >
            {hasUnsettled
              ? `Unsettled ${fmtPhp(bandUnsettled)}`
              : hasAnyDc && bandShare > 0
                ? 'Band Paid'
                : 'Band vs. Venue'}
          </Text>
        </View>
      </View>

      <View className="divide-y divide-[#E2DED6]">
        <View className="flex-row items-baseline justify-between py-2.5 gap-2 flex-wrap">
          <Text className="text-base font-semibold text-[#706864]">
            {ACCOUNTING_LABELS.doorChargeGross}
          </Text>
          <View className="flex-row items-baseline gap-2">
            <Text className="text-pos-lg font-bold text-[#1A1617] tabular-nums">
              {fmtPhp(gross)}
            </Text>
            <Text className="text-base text-[#706864] tabular-nums">
              ({tickets} ticket{tickets === 1 ? '' : 's'})
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between py-2.5 gap-2">
          <Text className="text-base font-semibold text-[#810021] flex-1">
            Owed to Band (Excluded from Total Due)
          </Text>
          <Text className="text-base font-bold text-[#810021] tabular-nums shrink-0">
            {fmtPhp(bandShare)}
          </Text>
        </View>

        {bandPaid > 0 && (
          <View className="flex-row items-center justify-between py-2.5 gap-2">
            <Text className="text-base text-[#706864] flex-1">Settled / Paid to Band</Text>
            <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
              {fmtPhp(bandPaid)}
            </Text>
          </View>
        )}

        <View className="flex-row items-center justify-between py-2.5 gap-2">
          <Text className="text-base text-[#706864] flex-1">Venue Share (In Total Due)</Text>
          <Text className="text-base font-bold text-[#1A1617] tabular-nums shrink-0">
            {fmtPhp(venueShare)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between py-2.5 gap-2 flex-wrap">
          <Text className="text-base text-[#706864] tabular-nums">
            Pending Open Tabs: {pendingTickets}
          </Text>
          <Text className="text-base font-bold text-[#1A1617] tabular-nums">
            {fmtPhp(pendingGross)}
            {pendingBand > 0 ? ` (Band ${fmtPhp(pendingBand)})` : ''}
          </Text>
        </View>
      </View>

      {!isReadOnly && unsettledEvents.length > 0 && (
        <View className="pt-2 space-y-2">
          {unsettledEvents.slice(0, 2).map((ev) => (
            <Pressable
              key={ev.event_id || ev.title}
              onPress={() => setSettlingEvent(ev)}
              accessibilityRole="button"
              className="min-h-[48px] flex-row items-center justify-between px-4 py-2.5 rounded-xl bg-[#810021] active:bg-[#630019]"
            >
              <View className="flex-1 min-w-0 pr-2">
                <Text className="text-base font-bold text-white" numberOfLines={1}>
                  Settle {ev.performer_name || ev.title}
                </Text>
              </View>
              <View className="flex-row items-center gap-1.5 shrink-0">
                <CheckCircle2 size={16} color="#F5F3EB" />
                <Text className="text-base font-bold text-white tabular-nums">
                  {fmtPhp(ev.paid_band_share)}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      )}

      {settlingEvent && (
        <SettleBandPayoutModal
          isOpen={Boolean(settlingEvent)}
          eventId={settlingEvent.event_id}
          eventTitle={settlingEvent.title}
          performerName={settlingEvent.performer_name}
          paidTickets={settlingEvent.paid_tickets}
          paidGross={settlingEvent.paid_gross}
          artistShare={settlingEvent.paid_band_share}
          pendingTickets={settlingEvent.pending_tickets}
          pendingGross={settlingEvent.pending_gross}
          onClose={() => setSettlingEvent(null)}
          onSettled={() => {
            setSettlingEvent(null);
            onPayoutSettled?.();
          }}
        />
      )}
    </View>
  );
};
