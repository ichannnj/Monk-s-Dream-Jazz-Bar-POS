import React, { useState, useEffect } from 'react';
import { Image } from 'expo-image';
import {
  useBackOverlay,
  PosDatePickerModal,
  PosTimePickerModal,
  formatTime12h,
  formatHumanDateLabel,
} from '@/features/shared';
import {
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  ActivityIndicator,
  Platform,
} from 'react-native';
import {
  X,
  Upload,
  Calendar,
  Clock,
  Mic,
  Check,
  Trash2,
  Ticket,
  Percent,
  DollarSign,
} from 'lucide-react-native';
import type {
  VenueEvent,
  CreateEventInput,
  UpdateEventInput,
  EventStatus,
  EventSplitType,
} from '../../domain/event.types';
import { eventsApi } from '../../data/events.api';
import { toast } from '@/features/shared/toast/useToastStore';
import { getManilaTodayDateString } from '../utils/eventFormatters';

interface CreateEditEventModalProps {
  isOpen: boolean;
  event: VenueEvent | null;
  initialDate?: string | null;
  onClose: () => void;
  onSave: (input: CreateEventInput | UpdateEventInput, id?: string) => Promise<any>;
}

const GENRE_PRESETS = [
  'Hard Bop',
  'Bebop',
  'Vocal Jazz',
  'Latin Jazz',
  'Acoustic Trio',
  'Post-Bop',
  'Brass & Bourbon',
  'Open Jam',
];

const STATUS_OPTIONS: { id: EventStatus; label: string }[] = [
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'in_progress', label: 'In progress' },
  { id: 'completed', label: 'Completed' },
  { id: 'cancelled', label: 'Cancelled' },
];

export const CreateEditEventModal: React.FC<CreateEditEventModalProps> = ({
  isOpen,
  event,
  initialDate,
  onClose,
  onSave,
}) => {
  useBackOverlay(isOpen, () => handleClose(), { label: 'CreateEditEventModal' });
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [startTime, setStartTime] = useState('20:00');
  const [endTime, setEndTime] = useState('23:30');
  const [posterUrl, setPosterUrl] = useState('');
  const [posterStoragePath, setPosterStoragePath] = useState<string | null>(null);
  const [performerName, setPerformerName] = useState('');
  const [genre, setGenre] = useState('Hard Bop');
  const [description, setDescription] = useState('');
  const [soundCheckTime, setSoundCheckTime] = useState('');
  const [gearRequirements, setGearRequirements] = useState('');
  const [reservedTables, setReservedTables] = useState('');
  const [specialRequests, setSpecialRequests] = useState('');
  const [status, setStatus] = useState<EventStatus>('scheduled');

  // Door Charge & Revenue Split
  const [hasDoorCharge, setHasDoorCharge] = useState(false);
  const [doorChargeAmount, setDoorChargeAmount] = useState('300');
  const [splitType, setSplitType] = useState<EventSplitType>('percentage');
  const [artistSplitValue, setArtistSplitValue] = useState('50');
  const [venueSplitValue, setVenueSplitValue] = useState('50');

  const [activeTab, setActiveTab] = useState<'info' | 'poster' | 'logistics' | 'door_charge'>(
    'info'
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEventDatePickerOpen, setIsEventDatePickerOpen] = useState(false);
  const [timePickerTarget, setTimePickerTarget] = useState<'startTime' | 'endTime' | null>(null);
  const [errors, setErrors] = useState<{ title?: string; eventDate?: string; startTime?: string }>(
    {}
  );

  useEffect(() => {
    if (event) {
      setTitle(event.title || '');
      setEventDate(event.event_date || '');
      setStartTime(event.start_time ? event.start_time.slice(0, 5) : '20:00');
      setEndTime(event.end_time ? event.end_time.slice(0, 5) : '23:30');
      setPosterUrl(event.poster_url || '');
      setPosterStoragePath(event.poster_storage_path || null);
      setPerformerName(event.performer_name || '');
      setGenre(event.genre || 'Hard Bop');
      setDescription(event.description || '');
      setSoundCheckTime(event.sound_check_time ? event.sound_check_time.slice(0, 5) : '');
      setGearRequirements(event.gear_requirements || '');
      setReservedTables(event.reserved_tables || '');
      setSpecialRequests(event.special_requests || '');
      setStatus(event.status || 'scheduled');
      setHasDoorCharge(Boolean(event.has_door_charge));
      setDoorChargeAmount(String(event.door_charge_amount ?? 300));
      setSplitType(event.split_type || 'percentage');
      setArtistSplitValue(String(event.artist_split_value ?? 50));
      setVenueSplitValue(String(event.venue_split_value ?? 50));
    } else {
      const defaultDate = initialDate || getManilaTodayDateString();
      setTitle('');
      setEventDate(defaultDate);
      setStartTime('20:00');
      setEndTime('23:30');
      setPosterUrl('');
      setPosterStoragePath(null);
      setPerformerName('');
      setGenre('Hard Bop');
      setDescription('');
      // Clean defaults: no fabricated gear or reserved table notes
      setSoundCheckTime('');
      setGearRequirements('');
      setReservedTables('');
      setSpecialRequests('');
      setStatus('scheduled');
      setHasDoorCharge(false);
      setDoorChargeAmount('300');
      setSplitType('percentage');
      setArtistSplitValue('50');
      setVenueSplitValue('50');
    }
    setErrors({});
    setActiveTab('info');
  }, [event, initialDate, isOpen]);

  if (!isOpen) return null;

  const triggerFileBrowser = () => {
    if (typeof document !== 'undefined') {
      const fileInput = document.createElement('input');
      fileInput.type = 'file';
      fileInput.accept = 'image/jpeg,image/png,image/webp';
      fileInput.style.display = 'none';
      fileInput.onchange = async (e: any) => {
        const file = e.target?.files?.[0];
        if (file) {
          setIsUploading(true);
          try {
            const result = await eventsApi.uploadEventPoster(file);
            setPosterUrl(result.publicUrl);
            setPosterStoragePath(result.storagePath);
            toast.success('Event poster uploaded');
          } catch (err: any) {
            console.error('Failed to upload poster:', err);
            toast.error('Failed to upload poster image');
          } finally {
            setIsUploading(false);
          }
        }
      };
      document.body.appendChild(fileInput);
      fileInput.click();
      document.body.removeChild(fileInput);
    }
  };

  const handleRemovePoster = () => {
    setPosterUrl('');
    setPosterStoragePath(null);
  };

  const validate = () => {
    const newErrors: { title?: string; eventDate?: string; startTime?: string } = {};
    if (!title.trim()) {
      newErrors.title = 'Title is required';
    }
    if (!eventDate.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(eventDate.trim())) {
      newErrors.eventDate = 'Valid date required (YYYY-MM-DD)';
    }
    if (!startTime.trim()) {
      newErrors.startTime = 'Start time is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;
    if (!validate()) {
      setActiveTab('info');
      toast.error('Please complete required fields');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload: CreateEventInput = {
        title: title.trim(),
        event_date: eventDate.trim(),
        start_time: startTime.trim().length === 5 ? `${startTime.trim()}:00` : startTime.trim(),
        end_time: endTime.trim()
          ? endTime.trim().length === 5
            ? `${endTime.trim()}:00`
            : endTime.trim()
          : null,
        poster_url: posterUrl || null,
        poster_storage_path: posterStoragePath || null,
        performer_name: performerName.trim() || null,
        genre: genre.trim() || null,
        description: description.trim() || null,
        sound_check_time: soundCheckTime.trim()
          ? soundCheckTime.trim().length === 5
            ? `${soundCheckTime.trim()}:00`
            : soundCheckTime.trim()
          : null,
        gear_requirements: gearRequirements.trim() || null,
        reserved_tables: reservedTables.trim() || null,
        special_requests: specialRequests.trim() || null,
        status,
        has_door_charge: hasDoorCharge,
        door_charge_amount: hasDoorCharge ? Math.max(0, parseFloat(doorChargeAmount) || 0) : 0,
        split_type: splitType,
        artist_split_value: Math.max(0, parseFloat(artistSplitValue) || 0),
        venue_split_value: Math.max(0, parseFloat(venueSplitValue) || 0),
      };

      await onSave(payload, event?.id);
      onClose();
    } catch {
      // Error handled by store
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting || isUploading) return;
    onClose();
  };

  return (
    <>
      <Modal visible={isOpen} transparent animationType="fade" onRequestClose={handleClose}>
        <View className="flex-1 items-center justify-end sm:justify-center bg-black/60 p-0 sm:p-4">
          <Pressable
            className="absolute inset-0"
            onPress={handleClose}
            disabled={isSubmitting || isUploading}
            accessibilityLabel="Dismiss event form"
          />

          <View
            className="relative max-h-[94vh] sm:max-h-[88vh] w-full max-w-xl overflow-hidden rounded-t-3xl sm:rounded-3xl border border-stone-200 bg-[#F5F3EB] shadow-2xl flex-col"
            style={Platform.OS === 'web' ? ({ overscrollBehavior: 'contain' } as any) : undefined}
          >
            {/* Header */}
            <View className="p-4 sm:p-5 border-b border-stone-200 flex-row items-center justify-between">
              <View>
                <Text className="text-lg font-bold text-stone-900">
                  {event ? 'Edit event' : 'Schedule event'}
                </Text>
                <Text className="text-base text-stone-500">
                  {event
                    ? 'Update event details and run-of-show'
                    : 'Add new jazz gig or venue performance'}
                </Text>
              </View>

              <Pressable
                onPress={handleClose}
                disabled={isSubmitting || isUploading}
                accessibilityRole="button"
                accessibilityLabel="Close dialog"
                className={`h-8 w-8 items-center justify-center rounded-full bg-stone-100 hover:bg-stone-200 active:bg-stone-300 ${
                  isSubmitting || isUploading ? 'opacity-40' : ''
                }`}
              >
                <X size={16} color="#44403c" aria-hidden={true} />
              </Pressable>
            </View>

            {/* Section Tabs */}
            <View className="flex-row border-b border-stone-100 bg-stone-50/70 px-4 pt-2">
              <Pressable
                onPress={() => setActiveTab('info')}
                accessibilityRole="tab"
                accessibilityLabel="General details tab"
                className={`pb-2.5 px-3 border-b-2 mr-2 ${
                  activeTab === 'info'
                    ? 'border-[#810021] text-[#810021]'
                    : 'border-transparent text-stone-500'
                }`}
              >
                <Text
                  className={`text-base font-bold ${
                    activeTab === 'info' ? 'text-[#810021]' : 'text-stone-600'
                  }`}
                >
                  General details
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveTab('poster')}
                accessibilityRole="tab"
                accessibilityLabel="Poster artwork tab"
                className={`pb-2.5 px-3 border-b-2 mr-2 ${
                  activeTab === 'poster'
                    ? 'border-[#810021] text-[#810021]'
                    : 'border-transparent text-stone-500'
                }`}
              >
                <Text
                  className={`text-base font-bold ${
                    activeTab === 'poster' ? 'text-[#810021]' : 'text-stone-600'
                  }`}
                >
                  Poster artwork
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveTab('logistics')}
                accessibilityRole="tab"
                accessibilityLabel="Production and logistics tab"
                className={`pb-2.5 px-3 border-b-2 mr-2 ${
                  activeTab === 'logistics'
                    ? 'border-[#810021] text-[#810021]'
                    : 'border-transparent text-stone-500'
                }`}
              >
                <Text
                  className={`text-base font-bold ${
                    activeTab === 'logistics' ? 'text-[#810021]' : 'text-stone-600'
                  }`}
                >
                  Production notes
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setActiveTab('door_charge')}
                accessibilityRole="tab"
                accessibilityLabel="Door charge and split tab"
                className={`pb-2.5 px-3 border-b-2 ${
                  activeTab === 'door_charge'
                    ? 'border-[#810021] text-[#810021]'
                    : 'border-transparent text-stone-500'
                }`}
              >
                <View className="flex-row items-center gap-1.5">
                  <Text
                    className={`text-base font-bold ${
                      activeTab === 'door_charge' ? 'text-[#810021]' : 'text-stone-600'
                    }`}
                  >
                    Door charge & split
                  </Text>
                  {hasDoorCharge && <View className="h-2 w-2 rounded-full bg-emerald-500" />}
                </View>
              </Pressable>
            </View>

            {/* Form Body */}
            <ScrollView
              className="flex-1 p-4 sm:p-5 space-y-4"
              showsVerticalScrollIndicator={false}
            >
              {activeTab === 'info' && (
                <View className="space-y-3.5">
                  {/* Event Title */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Event title <Text className="text-rose-600">*</Text>
                    </Text>
                    <TextInput
                      value={title}
                      onChangeText={setTitle}
                      placeholder="e.g., Thelonious Monk Birthday Set"
                      placeholderTextColor="#706864"
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Event title"
                    />
                    {errors.title ? (
                      <Text className="text-base text-rose-600 mt-1">{errors.title}</Text>
                    ) : null}
                  </View>

                  {/* Performer / Ensemble */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Performer or band
                    </Text>
                    <TextInput
                      value={performerName}
                      onChangeText={setPerformerName}
                      placeholder="e.g., Manila Bebop Collective"
                      placeholderTextColor="#706864"
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Performer or band name"
                    />
                  </View>

                  {/* Date & Showtime Row */}
                  <View className="flex-col sm:flex-row gap-3">
                    <View className="w-full sm:flex-1">
                      <Text className="text-base font-bold text-[#1A1617] mb-1">
                        Event date <Text className="text-[#9F1239]">*</Text>
                      </Text>
                      <Pressable
                        onPress={() => setIsEventDatePickerOpen(true)}
                        className="w-full min-h-[48px] rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 py-2.5 flex-row items-center gap-2 active:opacity-80"
                        accessibilityRole="button"
                        accessibilityLabel="Select event date"
                      >
                        <Calendar size={18} color="#810021" aria-hidden={true} />
                        <Text
                          className="text-base font-bold text-[#1A1617]"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {eventDate ? formatHumanDateLabel(eventDate) : 'Select date'}
                        </Text>
                      </Pressable>
                      {errors.eventDate ? (
                        <Text className="text-base text-[#9F1239] mt-1">{errors.eventDate}</Text>
                      ) : null}
                    </View>

                    <View className="w-full sm:flex-1">
                      <Text className="text-base font-bold text-[#1A1617] mb-1">
                        Start time <Text className="text-[#9F1239]">*</Text>
                      </Text>
                      <Pressable
                        onPress={() => setTimePickerTarget('startTime')}
                        className="w-full min-h-[48px] rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 py-2.5 flex-row items-center gap-2 active:opacity-80"
                        accessibilityRole="button"
                        accessibilityLabel="Select start time"
                      >
                        <Clock size={18} color="#810021" aria-hidden={true} />
                        <Text
                          className="text-base font-bold text-[#1A1617]"
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {startTime ? formatTime12h(startTime) : 'Select time'}
                        </Text>
                      </Pressable>
                      {errors.startTime ? (
                        <Text className="text-base text-[#9F1239] mt-1">{errors.startTime}</Text>
                      ) : null}
                    </View>

                    <View className="w-full sm:flex-1">
                      <Text className="text-base font-bold text-[#1A1617] mb-1">End time</Text>
                      <Pressable
                        onPress={() => setTimePickerTarget('endTime')}
                        className="w-full min-h-[48px] rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] px-3.5 py-2.5 flex-row items-center gap-2 active:opacity-80"
                        accessibilityRole="button"
                        accessibilityLabel="Select end time"
                      >
                        <Clock size={18} color="#706864" aria-hidden={true} />
                        <Text
                          className={`text-base font-bold ${
                            endTime ? 'text-[#1A1617]' : 'text-[#706864]'
                          }`}
                          style={{ fontVariant: ['tabular-nums'] }}
                        >
                          {endTime ? formatTime12h(endTime) : 'Optional'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {/* Genre Selector */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1.5">Musical style</Text>
                    <View className="flex-row flex-wrap gap-1.5">
                      {GENRE_PRESETS.map((p) => {
                        const isSel = genre === p;
                        return (
                          <Pressable
                            key={p}
                            onPress={() => setGenre(p)}
                            className={`rounded-lg px-2.5 py-1 border text-base font-medium ${
                              isSel
                                ? 'bg-[#810021] border-[#810021] text-[#F5F3EB]'
                                : 'bg-stone-50 border-stone-200 text-stone-700 hover:bg-stone-100'
                            }`}
                          >
                            <Text
                              className={`text-base ${
                                isSel ? 'text-white font-bold' : 'text-stone-700'
                              }`}
                            >
                              {p}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {/* Status Selector */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1.5">Status</Text>
                    <View className="flex-row gap-2">
                      {STATUS_OPTIONS.map((opt) => {
                        const isSel = status === opt.id;
                        return (
                          <Pressable
                            key={opt.id}
                            onPress={() => setStatus(opt.id)}
                            className={`flex-1 items-center justify-center py-2 rounded-xl border ${
                              isSel
                                ? 'bg-rose-50 border-[#810021] text-[#810021]'
                                : 'bg-[#F5F3EB] border-stone-200 text-stone-700'
                            }`}
                          >
                            <Text
                              className={`text-base font-bold ${
                                isSel ? 'text-[#810021]' : 'text-stone-700'
                              }`}
                            >
                              {opt.label}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>

                  {/* Description */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Event summary / bio
                    </Text>
                    <TextInput
                      value={description}
                      onChangeText={setDescription}
                      placeholder="Short description of the performance or tasting evening…"
                      placeholderTextColor="#706864"
                      multiline
                      numberOfLines={3}
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Event description"
                    />
                  </View>
                </View>
              )}

              {activeTab === 'poster' && (
                <View className="space-y-4">
                  <Text className="text-base text-stone-500">
                    Upload an event flyer or stage poster. Recommended aspect ratio 16:9 or 4:3.
                  </Text>

                  {posterUrl ? (
                    <View className="space-y-3">
                      <View className="h-48 w-full rounded-2xl overflow-hidden border border-stone-200 bg-stone-100">
                        <Image
                          source={{ uri: posterUrl }}
                          style={{ width: '100%', height: '100%' }}
                          contentFit="cover"
                          accessibilityLabel="Current poster preview"
                        />
                      </View>
                      <View className="flex-row items-center justify-between">
                        <Pressable
                          onPress={triggerFileBrowser}
                          disabled={isUploading}
                          className="flex-row items-center gap-1.5 rounded-xl border border-stone-200 bg-[#F5F3EB] px-3 py-2"
                        >
                          <Upload size={14} color="#44403c" aria-hidden={true} />
                          <Text className="text-base font-semibold text-stone-700">
                            Change image
                          </Text>
                        </Pressable>

                        <Pressable
                          onPress={handleRemovePoster}
                          className="flex-row items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700"
                        >
                          <Trash2 size={14} color="#e11d48" aria-hidden={true} />
                          <Text className="text-base font-bold text-rose-700">Remove poster</Text>
                        </Pressable>
                      </View>
                    </View>
                  ) : (
                    <Pressable
                      onPress={triggerFileBrowser}
                      disabled={isUploading}
                      className="h-44 w-full rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 items-center justify-center p-6 hover:bg-stone-100 active:bg-stone-200 transition-colors"
                    >
                      {isUploading ? (
                        <View className="items-center gap-2">
                          <ActivityIndicator color="#810021" />
                          <Text className="text-base font-semibold text-stone-600">
                            Uploading poster…
                          </Text>
                        </View>
                      ) : (
                        <View className="items-center gap-2">
                          <View className="h-10 w-10 rounded-full bg-stone-200 items-center justify-center">
                            <Upload size={18} color="#57534e" aria-hidden={true} />
                          </View>
                          <Text className="text-base font-bold text-stone-800">
                            Click to select poster image
                          </Text>
                          <Text className="text-[11px] text-stone-400">
                            JPEG, PNG, or WebP up to 5&nbsp;MB
                          </Text>
                        </View>
                      )}
                    </Pressable>
                  )}
                </View>
              )}

              {activeTab === 'logistics' && (
                <View className="space-y-3.5">
                  <Text className="text-base text-stone-500">
                    Optional production and backstage details for staff and sound engineers.
                  </Text>

                  {/* Sound check time */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Sound check call time
                    </Text>
                    <TextInput
                      value={soundCheckTime}
                      onChangeText={setSoundCheckTime}
                      placeholder="HH:MM (e.g. 18:00)"
                      placeholderTextColor="#706864"
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Sound check time"
                    />
                  </View>

                  {/* Gear / Backline */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Backline & gear requirements
                    </Text>
                    <TextInput
                      value={gearRequirements}
                      onChangeText={setGearRequirements}
                      placeholder="e.g. Grand Piano, drum kit, 2x vocal mics…"
                      placeholderTextColor="#706864"
                      multiline
                      numberOfLines={2}
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Backline and gear requirements"
                    />
                  </View>

                  {/* Reserved tables */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Reserved VIP tables / Guest list
                    </Text>
                    <TextInput
                      value={reservedTables}
                      onChangeText={setReservedTables}
                      placeholder="e.g. T1 and T2 reserved for artist guests…"
                      placeholderTextColor="#706864"
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Reserved tables note"
                    />
                  </View>

                  {/* Special requests */}
                  <View>
                    <Text className="text-base font-bold text-stone-700 mb-1">
                      Hospitality rider & special requests
                    </Text>
                    <TextInput
                      value={specialRequests}
                      onChangeText={setSpecialRequests}
                      placeholder="e.g. Sparkling water, bourbon on ice during sound check…"
                      placeholderTextColor="#706864"
                      multiline
                      numberOfLines={2}
                      className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] px-3.5 py-2.5 text-base text-stone-900 focus:border-[#810021]"
                      accessibilityLabel="Hospitality rider or special requests"
                    />
                  </View>
                </View>
              )}

              {/* Door Charge & Split Tab */}
              {activeTab === 'door_charge' && (
                <View className="space-y-4">
                  {/* Enable Door Charge Toggle */}
                  <Pressable
                    onPress={() => setHasDoorCharge(!hasDoorCharge)}
                    className={`p-4 rounded-2xl border flex-row items-center justify-between ${
                      hasDoorCharge
                        ? 'border-[#810021] bg-rose-50/60'
                        : 'border-stone-200 bg-stone-50/60'
                    }`}
                  >
                    <View className="flex-row items-center gap-3 flex-1 pr-3">
                      <View
                        className={`h-10 w-10 rounded-xl items-center justify-center ${
                          hasDoorCharge ? 'bg-[#810021]' : 'bg-stone-200'
                        }`}
                      >
                        <Ticket size={20} color={hasDoorCharge ? '#F5F3EB' : '#57534e'} />
                      </View>
                      <View className="flex-1">
                        <Text className="text-base font-extrabold text-stone-900">
                          Enable Door Charge (Admission Cover Fee)
                        </Text>
                        <Text className="text-base text-stone-500 mt-0.5">
                          Priced per person; automatically populates Floor POS when active
                        </Text>
                      </View>
                    </View>
                    <View
                      className={`h-6 w-11 rounded-full p-0.5 transition-colors ${
                        hasDoorCharge ? 'bg-[#810021]' : 'bg-stone-300'
                      }`}
                    >
                      <View
                        className={`h-5 w-5 rounded-full bg-[#F5F3EB] shadow-xs transition-transform ${
                          hasDoorCharge ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </View>
                  </Pressable>

                  {hasDoorCharge && (
                    <>
                      {/* Ticket Price */}
                      <View className="space-y-1.5">
                        <Text className="text-base font-bold text-stone-700">
                          Door Charge Price per Guest (₱)
                        </Text>
                        <View className="relative flex-row items-center">
                          <Text className="absolute left-3.5 text-stone-500 font-bold text-base z-10">
                            ₱
                          </Text>
                          <TextInput
                            value={doorChargeAmount}
                            onChangeText={(val) => {
                              setDoorChargeAmount(val.replace(/[^0-9.]/g, ''));
                              if (splitType === 'flat_per_ticket') {
                                const total = parseFloat(val) || 0;
                                const artist = parseFloat(artistSplitValue) || 0;
                                setVenueSplitValue(String(Math.max(0, total - artist)));
                              }
                            }}
                            keyboardType="numeric"
                            placeholder="300"
                            className="w-full rounded-xl border border-stone-300 bg-[#F5F3EB] pl-8 pr-3.5 py-2.5 text-base font-bold text-stone-900 focus:border-[#810021]"
                            accessibilityLabel="Door charge price per guest"
                          />
                        </View>

                        {/* Quick price presets */}
                        <View className="flex-row items-center gap-2 pt-1">
                          {['200', '300', '500', '800'].map((preset) => (
                            <Pressable
                              key={preset}
                              onPress={() => {
                                setDoorChargeAmount(preset);
                                if (splitType === 'flat_per_ticket') {
                                  const total = parseFloat(preset);
                                  const artist = parseFloat(artistSplitValue) || 0;
                                  setVenueSplitValue(String(Math.max(0, total - artist)));
                                }
                              }}
                              className={`px-2.5 py-1 rounded-lg border text-base font-semibold ${
                                doorChargeAmount === preset
                                  ? 'border-[#810021] bg-rose-50 text-[#810021]'
                                  : 'border-stone-200 bg-[#F5F3EB] text-stone-600'
                              }`}
                            >
                              <Text
                                className={`text-base font-bold ${
                                  doorChargeAmount === preset ? 'text-[#810021]' : 'text-stone-600'
                                }`}
                              >
                                ₱{preset}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>

                      {/* Revenue Split Model Selector */}
                      <View className="space-y-1.5 pt-1">
                        <Text className="text-base font-bold text-stone-700">
                          Revenue Split Agreement
                        </Text>
                        <View className="flex-row rounded-xl border border-stone-200 bg-stone-100 p-1">
                          <Pressable
                            onPress={() => {
                              setSplitType('percentage');
                              setArtistSplitValue('50');
                              setVenueSplitValue('50');
                            }}
                            className={`flex-1 py-2 rounded-lg items-center justify-center ${
                              splitType === 'percentage'
                                ? 'bg-[#F5F3EB] shadow-xs'
                                : 'bg-transparent'
                            }`}
                          >
                            <Text
                              className={`text-base font-bold ${
                                splitType === 'percentage' ? 'text-[#810021]' : 'text-stone-600'
                              }`}
                            >
                              Percentage Split (%)
                            </Text>
                          </Pressable>
                          <Pressable
                            onPress={() => {
                              setSplitType('flat_per_ticket');
                              const total = parseFloat(doorChargeAmount) || 300;
                              const half = Math.round(total / 2);
                              setArtistSplitValue(String(half));
                              setVenueSplitValue(String(total - half));
                            }}
                            className={`flex-1 py-2 rounded-lg items-center justify-center ${
                              splitType === 'flat_per_ticket'
                                ? 'bg-[#F5F3EB] shadow-xs'
                                : 'bg-transparent'
                            }`}
                          >
                            <Text
                              className={`text-base font-bold ${
                                splitType === 'flat_per_ticket'
                                  ? 'text-[#810021]'
                                  : 'text-stone-600'
                              }`}
                            >
                              Flat ₱ per Ticket
                            </Text>
                          </Pressable>
                        </View>
                      </View>

                      {/* Split Details Inputs */}
                      {splitType === 'percentage' ? (
                        <View className="space-y-2">
                          {/* Quick Split Presets */}
                          <View className="flex-row flex-wrap items-center gap-1.5">
                            {[
                              { label: '100% Band', artist: '100', venue: '0' },
                              { label: '70/30 Band', artist: '70', venue: '30' },
                              { label: '50/50 Split', artist: '50', venue: '50' },
                              { label: '100% Venue', artist: '0', venue: '100' },
                            ].map((preset) => {
                              const isActive = artistSplitValue === preset.artist;
                              return (
                                <Pressable
                                  key={preset.label}
                                  onPress={() => {
                                    setArtistSplitValue(preset.artist);
                                    setVenueSplitValue(preset.venue);
                                  }}
                                  className={`px-2.5 py-1 rounded-lg border ${
                                    isActive
                                      ? 'border-[#810021] bg-rose-50'
                                      : 'border-stone-200 bg-[#F5F3EB]'
                                  }`}
                                >
                                  <Text
                                    className={`text-base font-bold ${
                                      isActive ? 'text-[#810021]' : 'text-stone-600'
                                    }`}
                                  >
                                    {preset.label}
                                  </Text>
                                </Pressable>
                              );
                            })}
                          </View>

                          <View className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-stone-200 bg-stone-50/60">
                            <View className="space-y-1">
                              <Text className="text-base font-bold text-stone-700">
                                Artist / Performer %
                              </Text>
                              <View className="flex-row items-center">
                                <TextInput
                                  value={artistSplitValue}
                                  onChangeText={(val) => {
                                    const clean = val.replace(/[^0-9]/g, '');
                                    const num = Math.min(100, Math.max(0, parseInt(clean) || 0));
                                    setArtistSplitValue(String(num));
                                    setVenueSplitValue(String(100 - num));
                                  }}
                                  keyboardType="numeric"
                                  className="w-full rounded-lg border border-stone-300 bg-[#F5F3EB] px-3 py-2 text-base font-bold text-stone-900 focus:border-[#810021]"
                                />
                                <Text className="ml-2 font-bold text-stone-600">%</Text>
                              </View>
                            </View>
                            <View className="space-y-1">
                              <Text className="text-base font-bold text-stone-700">
                                Monk's Dream Jazz Bar %
                              </Text>
                              <View className="flex-row items-center">
                                <TextInput
                                  value={venueSplitValue}
                                  editable={false}
                                  className="w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-base font-bold text-stone-500"
                                />
                                <Text className="ml-2 font-bold text-stone-600">%</Text>
                              </View>
                            </View>
                          </View>
                        </View>
                      ) : (
                        <View className="grid grid-cols-2 gap-3 p-3.5 rounded-xl border border-stone-200 bg-stone-50/60">
                          <View className="space-y-1">
                            <Text className="text-base font-bold text-stone-700">
                              Artist Share (₱ / head)
                            </Text>
                            <View className="flex-row items-center">
                              <Text className="mr-1.5 font-bold text-stone-600">₱</Text>
                              <TextInput
                                value={artistSplitValue}
                                onChangeText={(val) => {
                                  const clean = val.replace(/[^0-9.]/g, '');
                                  const artistAmt = parseFloat(clean) || 0;
                                  const total = parseFloat(doorChargeAmount) || 0;
                                  setArtistSplitValue(clean);
                                  setVenueSplitValue(String(Math.max(0, total - artistAmt)));
                                }}
                                keyboardType="numeric"
                                className="w-full rounded-lg border border-stone-300 bg-[#F5F3EB] px-3 py-2 text-base font-bold text-stone-900 focus:border-[#810021]"
                              />
                            </View>
                          </View>
                          <View className="space-y-1">
                            <Text className="text-base font-bold text-stone-700">
                              Venue Share (₱ / head)
                            </Text>
                            <View className="flex-row items-center">
                              <Text className="mr-1.5 font-bold text-stone-600">₱</Text>
                              <TextInput
                                value={venueSplitValue}
                                editable={false}
                                className="w-full rounded-lg border border-stone-200 bg-stone-100 px-3 py-2 text-base font-bold text-stone-500"
                              />
                            </View>
                          </View>
                        </View>
                      )}

                      {/* Pro-forma Payout Simulation */}
                      {(() => {
                        const price = parseFloat(doorChargeAmount) || 0;
                        const simAttendees = 50;
                        const simGross = price * simAttendees;
                        const simArtist =
                          splitType === 'percentage'
                            ? Math.round(simGross * ((parseFloat(artistSplitValue) || 0) / 100))
                            : Math.round((parseFloat(artistSplitValue) || 0) * simAttendees);
                        const simVenue = Math.max(0, simGross - simArtist);

                        return (
                          <View className="p-3.5 rounded-xl border border-rose-200 bg-rose-50/50 space-y-2">
                            <View className="flex-row items-center justify-between">
                              <Text className="text-base font-bold text-stone-800">
                                Pro-Forma Settlement (Example: 50 Guests)
                              </Text>
                              <Text className="text-base font-extrabold text-[#810021]">
                                Gross: ₱{simGross.toLocaleString()}
                              </Text>
                            </View>
                            <View className="flex-row items-center justify-between pt-1 border-t border-rose-200/60">
                              <Text className="text-base text-stone-600">
                                Artist Payout:{' '}
                                <Text className="font-bold text-stone-900">
                                  ₱{simArtist.toLocaleString()}
                                </Text>
                              </Text>
                              <Text className="text-base text-stone-600">
                                Monk's Dream Net:{' '}
                                <Text className="font-bold text-stone-900">
                                  ₱{simVenue.toLocaleString()}
                                </Text>
                              </Text>
                            </View>
                          </View>
                        );
                      })()}

                      {/* Statutory Policy Box */}
                      <View className="p-3 rounded-xl bg-stone-100 border border-stone-200">
                        <Text className="text-base leading-relaxed text-stone-600">
                          <Text className="font-bold text-stone-800">Venue Accounting Rule:</Text>{' '}
                          Door Charge is a Non-VAT / VAT-Exempt admission cover fee, excluded from
                          Senior/PWD &amp; Promo discounts, with optional 10% SC at settlement. Band
                          share is excluded from Venue Sales.
                        </Text>
                      </View>
                    </>
                  )}
                </View>
              )}
            </ScrollView>

            {/* Footer Action Buttons */}
            <View className="p-4 border-t border-stone-200 bg-stone-50/80 flex-row items-center justify-end gap-2.5">
              <Pressable
                onPress={handleClose}
                disabled={isSubmitting || isUploading}
                accessibilityRole="button"
                accessibilityLabel="Cancel editing"
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border border-stone-300 bg-[#F5F3EB] items-center justify-center ${
                  isSubmitting || isUploading ? 'opacity-40' : 'active:bg-stone-100'
                }`}
              >
                <Text className="text-base font-semibold text-stone-700">Cancel</Text>
              </Pressable>

              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting || isUploading}
                accessibilityRole="button"
                accessibilityLabel={event ? 'Save changes' : 'Schedule event'}
                className={`min-h-[48px] flex-row items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#810021] ${
                  isSubmitting || isUploading ? 'opacity-70' : 'active:bg-[#66001a]'
                } shadow-xs`}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#F5F3EB" />
                ) : (
                  <Check size={18} color="#F5F3EB" aria-hidden={true} />
                )}
                <Text className="text-base font-bold text-white">
                  {isSubmitting ? 'Saving…' : event ? 'Save changes' : 'Schedule event'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <PosDatePickerModal
        visible={isEventDatePickerOpen}
        onClose={() => setIsEventDatePickerOpen(false)}
        title="Select Event Date"
        subtitle="Choose the performance date"
        allowedModes={['day']}
        initialMode="day"
        selectedDate={eventDate}
        allowFutureDates={true}
        onApply={(sel) => {
          if (sel.date) setEventDate(sel.date);
        }}
      />

      <PosTimePickerModal
        visible={timePickerTarget !== null}
        onClose={() => setTimePickerTarget(null)}
        title={timePickerTarget === 'endTime' ? 'Event End Time' : 'Event Start Time'}
        value={timePickerTarget === 'endTime' ? endTime : startTime}
        allowClear={timePickerTarget === 'endTime'}
        onClear={() => setEndTime('')}
        presets={[
          { label: '5:00 PM', value24: '17:00' },
          { label: '7:00 PM', value24: '19:00' },
          { label: '8:00 PM', value24: '20:00' },
          { label: '9:30 PM', value24: '21:30' },
          { label: '11:30 PM', value24: '23:30' },
          { label: '12:30 AM', value24: '00:30' },
        ]}
        onApply={(time24) => {
          if (timePickerTarget === 'startTime') setStartTime(time24);
          else if (timePickerTarget === 'endTime') setEndTime(time24);
        }}
      />
    </>
  );
};
