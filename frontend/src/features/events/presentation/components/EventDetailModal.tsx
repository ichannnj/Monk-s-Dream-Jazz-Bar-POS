import React, { useState, useEffect } from 'react';
import { Image } from 'expo-image';
import { useBackOverlay } from '@/features/shared';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  Modal,
  Platform,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import {
  X,
  Calendar,
  Clock,
  Music,
  Download,
  Printer,
  Edit2,
  Trash2,
  ChevronDown,
  ChevronUp,
  Ticket,
  CheckCircle2,
} from 'lucide-react-native';
import type { VenueEvent, EventDoorChargeSummary } from '../../domain/event.types';
import { generateEventIcs, triggerIcsDownload } from '../../utils/eventIcsExport';
import { toast } from '@/features/shared/toast/useToastStore';
import { printHtmlElement } from '@/features/shared/utils/printHelpers';
import { formatFullDate, formatShowtimeRange } from '../utils/eventFormatters';
import { eventsApi } from '../../data/events.api';
import { useEventStore } from '../../application/useEventStore';
import { SettleBandPayoutModal } from './SettleBandPayoutModal';

interface EventDetailModalProps {
  isOpen: boolean;
  event: VenueEvent | null;
  onClose: () => void;
  onEdit?: (event: VenueEvent) => void;
  onDelete?: (id: string, storagePath?: string | null) => void;
  isAdmin?: boolean;
}

export const EventDetailModal: React.FC<EventDetailModalProps> = ({
  isOpen,
  event,
  onClose,
  onEdit,
  onDelete,
  isAdmin = false,
}) => {
  useBackOverlay(isOpen, () => handleCloseModal(), { label: 'EventDetailModal' });
  const [showLogistics, setShowLogistics] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Door Charge & Settlement
  const [summary, setSummary] = useState<EventDoorChargeSummary | null>(null);
  const [isLoadingSummary, setIsLoadingSummary] = useState(false);
  const [isPayoutModalOpen, setIsPayoutModalOpen] = useState(false);
  const [isReopeningPayout, setIsReopeningPayout] = useState(false);
  const reopenArtistPayout = useEventStore((s) => s.reopenArtistPayout);

  useEffect(() => {
    if (isOpen && event && event.has_door_charge) {
      setIsLoadingSummary(true);
      eventsApi
        .getEventDoorChargeSummary(event.id)
        .then((res) => setSummary(res))
        .catch((err) => console.warn('Failed to load door charge summary:', err))
        .finally(() => setIsLoadingSummary(false));
    } else {
      setSummary(null);
    }
  }, [isOpen, event?.id, event?.has_door_charge, event?.artist_payout_status]);

  if (!isOpen || !event) return null;

  const showtime = formatShowtimeRange(event.start_time, event.end_time);

  const handleDownloadIcs = () => {
    try {
      const ics = generateEventIcs(event);
      triggerIcsDownload(ics, `${event.title.replace(/[^a-zA-Z0-9]/g, '_')}.ics`);
      toast.success('Downloaded calendar event (.ics)');
    } catch {
      toast.error('Failed to download calendar file');
    }
  };

  const handlePrint = () => {
    printHtmlElement('event-detail-print-area', {
      title: event.title,
      pageSize: 'A4',
    });
  };

  const handleDelete = async () => {
    if (isDeleting) return;
    setIsDeleting(true);
    try {
      await onDelete?.(event.id, event.poster_storage_path);
      setIsConfirmingDelete(false);
    } catch (err) {
      // Error handled by store
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCloseModal = () => {
    if (isDeleting || isReopeningPayout) return;
    onClose();
  };

  const hasLogistics = Boolean(
    event.sound_check_time ||
    event.gear_requirements ||
    event.reserved_tables ||
    event.special_requests
  );

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={handleCloseModal}>
      <View className="flex-1 items-center justify-end sm:justify-center bg-black/60 p-0 sm:p-4">
        {/* Backdrop dismiss */}
        <Pressable
          className="absolute inset-0"
          onPress={handleCloseModal}
          disabled={isDeleting || isReopeningPayout}
          accessibilityLabel="Dismiss event details"
        />

        {/* Modal / Sheet Container */}
        <View
          className="relative max-h-[92vh] sm:max-h-[85vh] w-full max-w-xl overflow-hidden rounded-t-3xl sm:rounded-3xl border border-stone-200 bg-[#F5F3EB] shadow-2xl flex-col"
          style={Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as any) : undefined}
        >
          {/* Header Close button */}
          <View className="absolute top-3 right-3 z-20">
            <Pressable
              onPress={handleCloseModal}
              disabled={isDeleting || isReopeningPayout}
              accessibilityRole="button"
              accessibilityLabel="Close event details"
              className={`h-12 w-12 items-center justify-center rounded-full bg-black/60 hover:bg-black/80 active:bg-black/90 ${
                isDeleting || isReopeningPayout ? 'opacity-40' : ''
              }`}
            >
              <X size={18} color="#F5F3EB" aria-hidden={true} />
            </Pressable>
          </View>

          {/* Hero Poster Header (if poster exists) */}
          {event.poster_url ? (
            <View className="relative h-44 sm:h-56 w-full overflow-hidden bg-stone-100 flex-shrink-0">
              <Image
                source={{ uri: event.poster_url }}
                style={{ width: '100%', height: '100%' }}
                contentFit="cover"
                accessibilityLabel={`${event.title} poster`}
              />
              <View className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <View className="absolute bottom-3 left-4 right-4 flex-row items-center justify-between">
                <View className="bg-[#810021] px-2.5 py-0.5 rounded-md">
                  <Text className="text-[10px] font-bold text-white uppercase tracking-wider">
                    {event.status.replace('_', ' ')}
                  </Text>
                </View>

                {event.genre ? (
                  <View className="bg-[#F5F3EB]/95 px-2.5 py-1 rounded-md border border-[#E2DED6]">
                    <Text className="text-[11px] font-semibold text-stone-800">{event.genre}</Text>
                  </View>
                ) : null}
              </View>
            </View>
          ) : (
            <View className="p-5 pb-3 border-b border-stone-100 flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="h-10 w-10 rounded-xl bg-rose-50 border border-rose-200 items-center justify-center">
                  <Music size={20} color="#810021" aria-hidden={true} />
                </View>
                <View>
                  <Text className="text-base font-bold text-[#810021] uppercase tracking-wider">
                    {event.status.replace('_', ' ')}
                  </Text>
                  {event.genre ? (
                    <Text className="text-base text-stone-500 font-medium">{event.genre}</Text>
                  ) : null}
                </View>
              </View>
            </View>
          )}

          {/* Content Body */}
          <ScrollView className="flex-1 p-5 space-y-4" showsVerticalScrollIndicator={false}>
            {/* Title & Performer */}
            <View>
              <Text className="text-xl sm:text-2xl font-extrabold text-stone-900 leading-snug">
                {event.title}
              </Text>
              {event.performer_name ? (
                <Text className="text-base sm:text-base font-semibold text-[#810021] mt-0.5">
                  {event.performer_name}
                </Text>
              ) : null}
            </View>

            {/* Date & Showtime Info Pills */}
            <View className="flex-row flex-wrap items-center gap-2">
              <View className="flex-row items-center gap-1.5 bg-stone-50 border border-stone-200/80 px-3 py-1.5 rounded-xl">
                <Calendar size={13} color="#78716c" aria-hidden={true} />
                <Text className="text-base font-bold text-stone-800">
                  {formatFullDate(event.event_date)}
                </Text>
              </View>

              {showtime ? (
                <View className="flex-row items-center gap-1.5 bg-rose-50/70 border border-rose-200 px-3 py-1.5 rounded-xl">
                  <Clock size={13} color="#810021" aria-hidden={true} />
                  <Text className="text-base font-bold text-[#810021]">{showtime}</Text>
                </View>
              ) : null}
            </View>

            {/* Description */}
            {event.description ? (
              <View className="pt-2">
                <Text className="text-base text-stone-700 leading-relaxed">
                  {event.description}
                </Text>
              </View>
            ) : null}

            {/* Production Details (Collapsible, Admin only or venue operational staff) */}
            {isAdmin && hasLogistics ? (
              <View className="pt-2 border-t border-stone-100">
                <Pressable
                  onPress={() => setShowLogistics(!showLogistics)}
                  accessibilityRole="button"
                  accessibilityLabel="Toggle production details"
                  className="flex-row items-center justify-between py-2 text-stone-700 active:opacity-75"
                >
                  <Text className="text-base font-bold text-stone-900 uppercase tracking-wider">
                    Production details
                  </Text>
                  {showLogistics ? (
                    <ChevronUp size={16} color="#78716c" aria-hidden={true} />
                  ) : (
                    <ChevronDown size={16} color="#78716c" aria-hidden={true} />
                  )}
                </Pressable>

                {showLogistics ? (
                  <View className="space-y-2.5 pt-2 pl-1 bg-stone-50/80 p-3 rounded-xl border border-stone-200/60 mt-1">
                    {event.sound_check_time ? (
                      <View className="flex-row items-center justify-between">
                        <Text className="text-base font-medium text-stone-500">Sound check</Text>
                        <Text className="text-base font-bold text-stone-800">
                          {event.sound_check_time.slice(0, 5)}
                        </Text>
                      </View>
                    ) : null}

                    {event.gear_requirements ? (
                      <View>
                        <Text className="text-base font-medium text-stone-500 mb-0.5">
                          Gear / Backline
                        </Text>
                        <Text className="text-base text-stone-800 leading-normal">
                          {event.gear_requirements}
                        </Text>
                      </View>
                    ) : null}

                    {event.reserved_tables ? (
                      <View>
                        <Text className="text-base font-medium text-stone-500 mb-0.5">
                          Reserved tables
                        </Text>
                        <Text className="text-base text-stone-800 leading-normal">
                          {event.reserved_tables}
                        </Text>
                      </View>
                    ) : null}

                    {event.special_requests ? (
                      <View>
                        <Text className="text-base font-medium text-stone-500 mb-0.5">
                          Special requests / Rider
                        </Text>
                        <Text className="text-base text-stone-800 leading-normal">
                          {event.special_requests}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                ) : null}
              </View>
            ) : null}

            {/* Door Charge & Artist Settlement Card */}
            {event.has_door_charge ? (
              <View className="pt-2 border-t border-stone-100 space-y-2.5">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1.5">
                    <Ticket size={15} color="#810021" />
                    <Text className="text-base font-extrabold text-stone-900 uppercase tracking-wider">
                      Door Charge & Artist Settlement
                    </Text>
                  </View>
                  <View
                    className={`px-2.5 py-0.5 rounded-full ${
                      event.artist_payout_status === 'paid' ? 'bg-emerald-100' : 'bg-amber-100'
                    }`}
                  >
                    <Text
                      className={`text-[11px] font-bold ${
                        event.artist_payout_status === 'paid'
                          ? 'text-emerald-800'
                          : 'text-amber-800'
                      }`}
                    >
                      {event.artist_payout_status === 'paid' ? 'PAID TO ARTIST' : 'UNSETTLED'}
                    </Text>
                  </View>
                </View>

                <View className="rounded-2xl border border-stone-200 bg-stone-50/80 p-3.5 space-y-3">
                  <View className="flex-row items-center justify-between">
                    <Text className="text-base text-stone-500 font-medium">Admission Price</Text>
                    <Text className="text-base font-bold text-stone-900">
                      ₱{Number(event.door_charge_amount || 0).toFixed(2)} / head
                    </Text>
                  </View>

                  <View className="flex-row items-center justify-between">
                    <Text className="text-base text-stone-500 font-medium">Agreement Split</Text>
                    <Text className="text-base font-bold text-stone-800">
                      {event.split_type === 'percentage'
                        ? `${event.artist_split_value}% Artist · ${event.venue_split_value}% Monk's Dream`
                        : `₱${event.artist_split_value} Artist · ₱${event.venue_split_value} Monk's Dream`}
                    </Text>
                  </View>

                  {/* Dynamic Metrics: Collected (Paid) */}
                  <View className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-stone-200/60">
                    <View className="bg-[#F5F3EB] p-2 rounded-xl border border-stone-200/60 items-center">
                      <Text className="text-[10px] uppercase font-bold text-stone-400">
                        Paid Tickets
                      </Text>
                      <Text className="text-base font-extrabold text-stone-900 mt-0.5">
                        {isLoadingSummary ? '…' : (summary?.tickets_sold ?? 0)}
                      </Text>
                    </View>
                    <View className="bg-[#F5F3EB] p-2 rounded-xl border border-stone-200/60 items-center">
                      <Text className="text-[10px] uppercase font-bold text-stone-400">
                        Paid Gross
                      </Text>
                      <Text className="text-base font-extrabold text-stone-900 mt-0.5">
                        {isLoadingSummary
                          ? '…'
                          : `₱${Number(summary?.gross_sales || 0).toLocaleString()}`}
                      </Text>
                    </View>
                    <View className="bg-rose-50/70 p-2 rounded-xl border border-rose-200/60 items-center">
                      <Text className="text-[10px] uppercase font-bold text-[#810021]">
                        Band Share
                      </Text>
                      <Text className="text-base font-extrabold text-[#810021] mt-0.5">
                        {isLoadingSummary
                          ? '…'
                          : `₱${Number(summary?.artist_share || 0).toLocaleString()}`}
                      </Text>
                    </View>
                    <View className="bg-[#F5F3EB] p-2 rounded-xl border border-stone-200/60 items-center">
                      <Text className="text-[10px] uppercase font-bold text-stone-500">
                        Venue Share
                      </Text>
                      <Text className="text-base font-extrabold text-stone-900 mt-0.5">
                        {isLoadingSummary
                          ? '…'
                          : `₱${Number(summary?.venue_share || 0).toLocaleString()}`}
                      </Text>
                    </View>
                  </View>

                  {/* Pending (Open Tabs) Row */}
                  {(summary?.pending_tickets ?? 0) > 0 && (
                    <View className="flex-row items-center justify-between px-3 py-2 rounded-xl bg-[#F5F3EB] border border-stone-200">
                      <Text className="text-base font-semibold text-stone-600">
                        Pending (Open Tabs): {summary?.pending_tickets} ticket(s)
                      </Text>
                      <Text className="text-base font-bold text-[#1A1617]">
                        ₱{Number(summary?.pending_gross_sales || 0).toLocaleString()} (Band ₱
                        {Number(summary?.pending_artist_share || 0).toLocaleString()})
                      </Text>
                    </View>
                  )}

                  {/* Settle button or Paid Confirmation */}
                  {isAdmin && (
                    <View className="pt-1">
                      {event.artist_payout_status === 'paid' ? (
                        <View className="flex-row items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                          <CheckCircle2 size={16} color="#059669" />
                          <View className="flex-1">
                            <Text className="text-base font-bold text-emerald-900">
                              Payout Settled
                              {event.artist_payout_method
                                ? ` (${
                                    event.artist_payout_method === 'CASH_MAIN'
                                      ? 'Main Drawer Cash'
                                      : event.artist_payout_method === 'CASH_BAR'
                                        ? 'Bar Drawer Cash'
                                        : 'External / Transfer'
                                  })`
                                : ''}
                            </Text>
                            {event.artist_payout_notes ? (
                              <Text className="text-[11px] text-emerald-700 mt-0.5">
                                {event.artist_payout_notes}
                              </Text>
                            ) : null}
                          </View>
                          <Pressable
                            disabled={isReopeningPayout}
                            onPress={async () => {
                              setIsReopeningPayout(true);
                              try {
                                await reopenArtistPayout(event.id);
                                const updated = await eventsApi.getEventDoorChargeSummary(event.id);
                                setSummary(updated);
                              } finally {
                                setIsReopeningPayout(false);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-[#F5F3EB] active:bg-emerald-100"
                          >
                            <Text className="text-[11px] font-bold text-emerald-800">
                              {isReopeningPayout ? '…' : 'Reopen'}
                            </Text>
                          </Pressable>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => setIsPayoutModalOpen(true)}
                          className="w-full min-h-[44px] py-2 px-3 rounded-xl bg-[#810021] active:bg-[#66001a] items-center justify-center flex-row gap-1.5 shadow-xs"
                        >
                          <Ticket size={14} color="#F5F3EB" />
                          <Text className="text-base font-bold text-white">
                            Settle Band Payout (₱
                            {Number(summary?.artist_share || 0).toLocaleString()})
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  )}
                </View>
              </View>
            ) : null}
          </ScrollView>

          {/* Destructive Confirmation Bar (if confirming delete) */}
          {isConfirmingDelete ? (
            <View className="p-4 border-t border-rose-200 bg-rose-50/90 space-y-2">
              <Text className="text-base font-bold text-rose-900">
                Cancel and remove “{event.title}” from calendar?
              </Text>
              <View className="flex-row items-center gap-2 justify-end">
                <Pressable
                  onPress={() => setIsConfirmingDelete(false)}
                  disabled={isDeleting}
                  accessibilityRole="button"
                  accessibilityLabel="Keep event"
                  className={`min-h-[44px] px-3.5 py-2 rounded-xl border border-stone-300 bg-[#F5F3EB] items-center justify-center ${
                    isDeleting ? 'opacity-40' : 'active:bg-stone-100'
                  }`}
                >
                  <Text className="text-base font-semibold text-stone-700">Keep event</Text>
                </Pressable>
                <Pressable
                  onPress={handleDelete}
                  disabled={isDeleting}
                  accessibilityRole="button"
                  accessibilityLabel="Confirm cancel event"
                  className={`min-h-[44px] px-4 py-2 rounded-xl bg-rose-700 items-center justify-center flex-row gap-2 ${
                    isDeleting ? 'opacity-70' : 'active:bg-rose-800'
                  }`}
                >
                  {isDeleting ? (
                    <ActivityIndicator size="small" color="#F5F3EB" />
                  ) : (
                    <Trash2 size={16} color="#F5F3EB" />
                  )}
                  <Text className="text-base font-bold text-white">
                    {isDeleting ? 'Cancelling…' : 'Yes, cancel event'}
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : (
            /* Modal Footer Action Bar */
            <View className="p-3 sm:p-4 border-t border-stone-200 bg-stone-50/80 flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-2">
                <Pressable
                  onPress={handleDownloadIcs}
                  accessibilityRole="button"
                  accessibilityLabel="Add to calendar (.ics)"
                  className="flex-row items-center gap-1.5 rounded-xl border border-stone-200 bg-[#F5F3EB] px-3 py-2 active:bg-stone-100"
                >
                  <Download size={14} color="#57534e" aria-hidden={true} />
                  <Text className="text-base font-semibold text-stone-700">Add to calendar</Text>
                </Pressable>

                <Pressable
                  onPress={handlePrint}
                  accessibilityRole="button"
                  accessibilityLabel="Print event details"
                  className="hidden sm:flex flex-row items-center gap-1.5 rounded-xl border border-stone-200 bg-[#F5F3EB] px-3 py-2 active:bg-stone-100"
                >
                  <Printer size={14} color="#57534e" aria-hidden={true} />
                  <Text className="text-base font-semibold text-stone-700">Print</Text>
                </Pressable>
              </View>

              {isAdmin ? (
                <View className="flex-row items-center gap-2">
                  <Pressable
                    onPress={() => setIsConfirmingDelete(true)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete event"
                    className="h-9 w-9 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 active:bg-rose-100"
                  >
                    <Trash2 size={15} color="#e11d48" aria-hidden={true} />
                  </Pressable>

                  {onEdit ? (
                    <Pressable
                      onPress={() => {
                        onClose();
                        onEdit(event);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Edit event"
                      className="flex-row items-center gap-1.5 rounded-xl bg-[#810021] px-4 py-2 text-[#F5F3EB] active:bg-[#66001a]"
                    >
                      <Edit2 size={14} color="#F5F3EB" aria-hidden={true} />
                      <Text className="text-base font-bold text-white">Edit event</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : (
                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close event modal"
                  className="rounded-xl bg-stone-900 px-5 py-2 text-white active:bg-stone-800"
                >
                  <Text className="text-base font-bold text-white">Close</Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      </View>

      <SettleBandPayoutModal
        isOpen={isPayoutModalOpen}
        eventId={event.id}
        eventTitle={event.title}
        performerName={event.performer_name}
        paidTickets={summary?.tickets_sold ?? 0}
        paidGross={summary?.gross_sales ?? 0}
        artistShare={summary?.artist_share ?? 0}
        pendingTickets={summary?.pending_tickets ?? 0}
        pendingGross={summary?.pending_gross_sales ?? 0}
        onClose={() => setIsPayoutModalOpen(false)}
        onSettled={async () => {
          const updatedSummary = await eventsApi.getEventDoorChargeSummary(event.id);
          setSummary(updatedSummary);
        }}
      />
    </Modal>
  );
};
