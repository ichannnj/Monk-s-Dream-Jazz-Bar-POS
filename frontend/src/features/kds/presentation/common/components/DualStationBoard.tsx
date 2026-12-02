import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native';
import { Coffee, UtensilsCrossed } from 'lucide-react-native';
import { useResponsive } from '@/features/shared/hooks/useResponsive';
import { BarItemLine, BarTicket } from '../../barista/types';
import { BaristaTicketCard } from '../../barista/components/BaristaTicketCard';

export type DualStationStage = 'new' | 'preparing' | 'ready';

export interface DualStationQueue {
  newTickets: BarTicket[];
  preparingTickets: BarTicket[];
  readyTickets: BarTicket[];
  activeTicketsCount: number;
  onStartTicket: (ticket: BarTicket) => void;
  onReadyTicket: (ticket: BarTicket) => void;
  onDismissReadyTicket: (ticket: BarTicket) => void;
  onDismissTicket: (ticket: BarTicket) => void;
  onRecallTicket: (ticket: BarTicket) => void;
  onToggleItem: (ticketId: string, itemId: string) => void;
  onVoidTicket: (ticket: BarTicket) => void;
  onVoidItem: (ticket: BarTicket, item: BarItemLine) => void;
  onViewFohStatus: (ticket: BarTicket) => void;
}

export interface DualStationBoardProps {
  barQueue: DualStationQueue;
  kitchenQueue: DualStationQueue;
}

interface DualStationPaneProps {
  title: string;
  stationKey: 'bar' | 'kitchen';
  queue: DualStationQueue;
  isCompactHeight: boolean;
}

const DualStationPane: React.FC<DualStationPaneProps> = ({
  title,
  stationKey,
  queue,
  isCompactHeight,
}) => {
  const [stage, setStage] = useState<DualStationStage>('new');

  const visibleTickets = useMemo(() => {
    if (stage === 'preparing') return queue.preparingTickets;
    if (stage === 'ready') return queue.readyTickets;
    return queue.newTickets;
  }, [stage, queue.newTickets, queue.preparingTickets, queue.readyTickets]);

  const tabs: { key: DualStationStage; label: string; count: number }[] = [
    { key: 'new', label: 'New', count: queue.newTickets.length },
    { key: 'preparing', label: 'Prep', count: queue.preparingTickets.length },
    { key: 'ready', label: 'Ready', count: queue.readyTickets.length },
  ];

  const Icon = stationKey === 'bar' ? Coffee : UtensilsCrossed;

  return (
    <View style={[styles.paneContainer, isCompactHeight && styles.paneContainerCompact]}>
      {/* Pane Header */}
      <View style={[styles.paneHeader, isCompactHeight && styles.paneHeaderCompact]}>
        <View style={styles.paneTitleRow}>
          <View style={styles.paneIconBadge}>
            <Icon size={16} color="#810021" strokeWidth={2.4} />
          </View>
          <Text style={styles.paneTitle}>{title}</Text>
        </View>
        <View style={styles.activeCountPill}>
          <Text style={styles.activeCountText}>{queue.activeTicketsCount} Active</Text>
        </View>
      </View>

      {/* Stage Filter Tabs */}
      <View style={[styles.stageTabsRow, isCompactHeight && styles.stageTabsRowCompact]}>
        {tabs.map((tab) => {
          const isSelected = stage === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setStage(tab.key)}
              style={({ pressed }) => [
                styles.stageTab,
                isSelected && styles.stageTabActive,
                pressed && styles.pressed,
              ]}
            >
              <Text
                style={[styles.stageTabText, isSelected && styles.stageTabTextActive]}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              <View style={[styles.stageBadge, isSelected && styles.stageBadgeActive]}>
                <Text style={[styles.stageBadgeText, isSelected && styles.stageBadgeTextActive]}>
                  {tab.count}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Vertical Ticket Queue */}
      <ScrollView
        style={styles.ticketsScroll}
        contentContainerStyle={[
          styles.ticketsContent,
          isCompactHeight && styles.ticketsContentCompact,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {visibleTickets.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>
              No {stage} {stationKey === 'bar' ? 'cafe & bar' : 'kitchen'} tickets
            </Text>
          </View>
        ) : (
          visibleTickets.map((ticket) => (
            <BaristaTicketCard
              key={ticket.id}
              ticket={ticket}
              onStart={queue.onStartTicket}
              onReady={queue.onReadyTicket}
              onRecall={queue.onRecallTicket}
              onDismiss={
                ticket.stage === 'ready' ? queue.onDismissReadyTicket : queue.onDismissTicket
              }
              onViewFohStatus={queue.onViewFohStatus}
              onReadyBlockedPress={queue.onViewFohStatus}
              onToggleItem={queue.onToggleItem}
              onVoidTicket={queue.onVoidTicket}
              onVoidItem={queue.onVoidItem}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
};

export const DualStationBoard: React.FC<DualStationBoardProps> = ({ barQueue, kitchenQueue }) => {
  const { isMobile, height } = useResponsive();
  const [mobileStation, setMobileStation] = useState<'bar' | 'kitchen'>('bar');
  const isCompactHeight = height < 800;

  if (isMobile) {
    return (
      <View style={styles.mobileWrapper}>
        <View style={styles.mobileStationToggle}>
          <Pressable
            onPress={() => setMobileStation('bar')}
            style={[
              styles.mobileToggleBtn,
              mobileStation === 'bar' && styles.mobileToggleBtnActive,
            ]}
          >
            <Coffee size={16} color={mobileStation === 'bar' ? '#F7F5F2' : '#1A1617'} />
            <Text
              style={[
                styles.mobileToggleText,
                mobileStation === 'bar' && styles.mobileToggleTextActive,
              ]}
            >
              CAFE & BAR ({barQueue.activeTicketsCount})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setMobileStation('kitchen')}
            style={[
              styles.mobileToggleBtn,
              mobileStation === 'kitchen' && styles.mobileToggleBtnActive,
            ]}
          >
            <UtensilsCrossed
              size={16}
              color={mobileStation === 'kitchen' ? '#F7F5F2' : '#1A1617'}
            />
            <Text
              style={[
                styles.mobileToggleText,
                mobileStation === 'kitchen' && styles.mobileToggleTextActive,
              ]}
            >
              KITCHEN ({kitchenQueue.activeTicketsCount})
            </Text>
          </Pressable>
        </View>

        {mobileStation === 'bar' ? (
          <DualStationPane
            title="CAFE & BAR"
            stationKey="bar"
            queue={barQueue}
            isCompactHeight={isCompactHeight}
          />
        ) : (
          <DualStationPane
            title="KITCHEN"
            stationKey="kitchen"
            queue={kitchenQueue}
            isCompactHeight={isCompactHeight}
          />
        )}
      </View>
    );
  }

  return (
    <View style={styles.splitContainer}>
      <DualStationPane
        title="CAFE & BAR"
        stationKey="bar"
        queue={barQueue}
        isCompactHeight={isCompactHeight}
      />

      {/* Center Vertical Divider */}
      <View style={styles.centerDivider} />

      <DualStationPane
        title="KITCHEN"
        stationKey="kitchen"
        queue={kitchenQueue}
        isCompactHeight={isCompactHeight}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  splitContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 10,
  },
  centerDivider: {
    width: 2,
    backgroundColor: '#DED8CE',
    borderRadius: 1,
    marginVertical: 4,
  },
  paneContainer: {
    flex: 1,
    minWidth: 0,
    backgroundColor: '#F7F5F2',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E8E2D9',
    padding: 12,
  },
  paneContainerCompact: {
    padding: 10,
    borderRadius: 16,
  },
  paneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EFECE6',
  },
  paneHeaderCompact: {
    paddingBottom: 6,
    marginBottom: 6,
  },
  paneTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paneIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#F5EBEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paneTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: '#1A1617',
    letterSpacing: 0.4,
  },
  activeCountPill: {
    backgroundColor: '#EFECE6',
    borderRadius: 10,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#E2DED6',
  },
  activeCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A1617',
  },
  stageTabsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  stageTabsRowCompact: {
    gap: 4,
    marginBottom: 8,
  },
  stageTab: {
    flex: 1,
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#EFECE6',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E2DED6',
  },
  stageTabActive: {
    backgroundColor: '#810021',
    borderColor: '#810021',
  },
  stageTabText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#1A1617',
  },
  stageTabTextActive: {
    color: '#F7F5F2',
  },
  stageBadge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: '#F7F5F2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  stageBadgeActive: {
    backgroundColor: 'rgba(247, 245, 242, 0.22)',
  },
  stageBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#1A1617',
  },
  stageBadgeTextActive: {
    color: '#F7F5F2',
  },
  ticketsScroll: {
    flex: 1,
  },
  ticketsContent: {
    paddingBottom: 24,
  },
  ticketsContentCompact: {
    paddingBottom: 16,
  },
  emptyState: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#706864',
  },
  mobileWrapper: {
    flex: 1,
    gap: 8,
  },
  mobileStationToggle: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#EFECE6',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2DED6',
  },
  mobileToggleBtn: {
    flex: 1,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 10,
    paddingHorizontal: 8,
  },
  mobileToggleBtnActive: {
    backgroundColor: '#810021',
  },
  mobileToggleText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1A1617',
  },
  mobileToggleTextActive: {
    color: '#F7F5F2',
  },
  pressed: {
    opacity: 0.85,
  },
});
