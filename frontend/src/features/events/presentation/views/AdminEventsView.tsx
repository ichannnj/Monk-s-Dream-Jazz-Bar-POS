import React, { useEffect } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { CalendarDays, Plus } from 'lucide-react-native';
import { useEventStore } from '../../application/useEventStore';
import { MonthCalendarGrid } from '../components/MonthCalendarGrid';
import { WeekScheduleView } from '../components/WeekScheduleView';
import { AgendaListView } from '../components/AgendaListView';
import { EventDetailModal } from '../components/EventDetailModal';
import { CreateEditEventModal } from '../components/CreateEditEventModal';
import { ShareCalendarModal } from '../components/ShareCalendarModal';
import { TodaysEventBanner } from '../components/TodaysEventBanner';
import { EventCalendarShell } from '../components/EventCalendarShell';
import { EventCalendarControls } from '../components/EventCalendarControls';
import { EventActionMenu } from '../components/EventActionMenu';
import { generateMonthScheduleIcs, triggerIcsDownload } from '../../utils/eventIcsExport';
import { toast } from '@/features/shared/toast/useToastStore';
import { printHtmlElement } from '@/features/shared/utils/printHelpers';
import { useWindowVisibilitySync, useResponsive } from '@/features/shared';
import { dedupeInFlight } from '@/features/shared/utils/inFlightDedupe';
import { formatMonthYearTitle, formatWeekPeriodTitle } from '../utils/eventFormatters';

export const AdminEventsView: React.FC = () => {
  const { isMobile } = useResponsive();
  const {
    events,
    currentDate,
    viewMode,
    selectedEvent,
    editingEvent,
    isCreateModalOpen,
    isDetailModalOpen,
    isShareModalOpen,
    initialCreateDate,
    isLoading,
    loadEvents,
    nextPeriod,
    prevPeriod,
    goToToday,
    setViewMode,
    openEventDetail,
    closeEventDetail,
    openCreateModal,
    openEditModal,
    closeCreateEditModal,
    openShareModal,
    closeShareModal,
    saveEvent,
    deleteEvent,
    initRealtimeSubscription,
  } = useEventStore();

  useWindowVisibilitySync(loadEvents);

  useEffect(() => {
    loadEvents();
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loadEvents();
    }, 60000);
    const unsub = initRealtimeSubscription();
    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [loadEvents, initRealtimeSubscription]);

  const currentPeriodTitle = () => {
    if (viewMode === 'week') {
      return formatWeekPeriodTitle(currentDate);
    }
    return formatMonthYearTitle(currentDate);
  };

  const handlePrint = () => {
    printHtmlElement('events-calendar-print-area', {
      title: `Monk's Dream Events - ${currentPeriodTitle()}`,
      pageSize: 'A4',
    });
  };

  const handleExportMonthIcs = () => {
    const monthYear = formatMonthYearTitle(currentDate);
    const ics = generateMonthScheduleIcs(events, `Monk's Dream Jazz Calendar - ${monthYear}`);
    triggerIcsDownload(ics, `Monks_Dream_Calendar_${monthYear.replace(/\s+/g, '_')}.ics`);
    toast.success(`Downloaded ${monthYear} schedule (.ics)`);
  };

  const handleExportExcel = async () => {
    try {
      await dedupeInFlight('events:export-excel', async () => {
        const { lazyExportEventsSchedule } =
          await import('@/features/admin/utils/readingExcelExport');
        await lazyExportEventsSchedule(events, currentPeriodTitle());
      });
      toast.success('Event run-of-show exported to Excel (.xlsx)', {
        title: 'Excel export ready',
      });
    } catch (err) {
      console.error('[AdminEventsView] Excel export error:', err);
      toast.error('Failed to export event spreadsheet', { title: 'Export error' });
    }
  };

  const handleOpenLiveView = () => {
    if (typeof window !== 'undefined') {
      window.open('?mode=events', '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <EventCalendarShell
      embedded
      isLoading={isLoading && events.length === 0}
      bannerSlot={<TodaysEventBanner />}
      headerSlot={
        <View className="hidden md:block border-b border-[#D8D2C5] bg-[#F5F3EB] px-6 py-3">
          <View className="max-w-[1440px] mx-auto flex-row items-center justify-between gap-3">
            <View className="flex-row items-center gap-2.5 min-w-0">
              <View className="h-10 w-10 items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#EAE6DA] flex-shrink-0">
                <CalendarDays size={18} color="#810021" aria-hidden={true} />
              </View>
              <Text
                className="text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617] leading-tight"
                numberOfLines={1}
              >
                Event Logistics
              </Text>
            </View>

            {/* Primary Action: Schedule Event (Tablet & Desktop >= 768px) */}
            <Pressable
              onPress={() => openCreateModal()}
              accessibilityRole="button"
              accessibilityLabel="Schedule new event"
              style={Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined}
              className="min-h-[48px] flex-row items-center justify-center gap-2 rounded-xl bg-[#810021] px-4 active:bg-[#600018]"
            >
              <Plus size={18} color="#F5F3EB" aria-hidden={true} />
              <Text className="text-base font-bold text-[#F5F3EB]">Add Event</Text>
            </Pressable>
          </View>
        </View>
      }
      controlsSlot={
        <EventCalendarControls
          currentPeriodTitle={currentPeriodTitle()}
          viewMode={viewMode}
          onPrevPeriod={prevPeriod}
          onNextPeriod={nextPeriod}
          onGoToToday={goToToday}
          onSetViewMode={setViewMode}
          actionMenuSlot={
            <EventActionMenu
              onPrint={handlePrint}
              onExportExcel={handleExportExcel}
              onExportIcs={handleExportMonthIcs}
              onShare={openShareModal}
              onOpenLiveView={handleOpenLiveView}
              showExcel={true}
              showLiveView={true}
            />
          }
          mobilePrimaryActionSlot={
            <Pressable
              onPress={() => openCreateModal()}
              accessibilityRole="button"
              accessibilityLabel="Schedule new event"
              style={Platform.OS === 'web' ? ({ touchAction: 'manipulation' } as any) : undefined}
              className="min-h-[48px] w-full flex-row items-center justify-center gap-2 rounded-xl bg-[#810021] px-4 active:bg-[#600018]"
            >
              <Plus size={18} color="#F5F3EB" aria-hidden={true} />
              <Text className="text-base font-bold text-[#F5F3EB]">Add Event</Text>
            </Pressable>
          }
        />
      }
    >
      {/* Calendar View Body */}
      {viewMode === 'month' && (
        <MonthCalendarGrid
          currentDate={currentDate}
          events={events}
          onSelectEvent={openEventDetail}
          onAddEvent={(dateStr) => openCreateModal(dateStr)}
          isAdmin={true}
        />
      )}

      {viewMode === 'week' && (
        <WeekScheduleView
          currentDate={currentDate}
          events={events}
          onSelectEvent={openEventDetail}
          onAddEvent={(dateStr) => openCreateModal(dateStr)}
          isAdmin={true}
        />
      )}

      {viewMode === 'agenda' && (
        <AgendaListView events={events} onSelectEvent={openEventDetail} isAdmin={true} />
      )}

      {/* Modals & Dialogs */}
      <CreateEditEventModal
        isOpen={isCreateModalOpen}
        event={editingEvent}
        initialDate={initialCreateDate}
        onClose={closeCreateEditModal}
        onSave={saveEvent}
      />

      <EventDetailModal
        isOpen={isDetailModalOpen}
        event={selectedEvent}
        onClose={closeEventDetail}
        onEdit={(ev) => openEditModal(ev)}
        onDelete={deleteEvent}
        isAdmin={true}
      />

      <ShareCalendarModal
        isOpen={isShareModalOpen}
        onClose={closeShareModal}
        events={events}
        currentDate={currentDate}
      />
    </EventCalendarShell>
  );
};
