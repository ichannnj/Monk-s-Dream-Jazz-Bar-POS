import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Wine, ChefHat, Trash2, Ticket, Edit3, Plus, Check } from 'lucide-react-native';
import { OrderLineItem, CustomerTab } from '../../../../types/floor';
import { formatCurrency } from '@monks/shared';
import { useLiveNow, getItemElapsedMetrics } from '../../../shared/utils/elapsedTime';
import { useKeyedCooldown } from '../../../shared/hooks/useAsyncAction';

export interface RoundGroup {
  roundNum: number;
  items: OrderLineItem[];
  roundTotal: number;
  statusText: string;
  statusBg: string;
  statusColor: string;
}

interface TableActionRoundListProps {
  currentTab?: CustomerTab;
  tabTotal: number;
  selectedTabIndex: number;
  rounds: RoundGroup[];
  onOpenVoidModal: (item: OrderLineItem) => void;
  onServeItem?: (item: OrderLineItem) => void;
  onServeRoundReady?: (roundNum: number) => void;
  onEditDoorCharge?: () => void;
  onAddDoorCharge?: () => void;
}

export const TableActionRoundList: React.FC<TableActionRoundListProps> = ({
  currentTab,
  tabTotal,
  selectedTabIndex,
  rounds,
  onOpenVoidModal,
  onServeItem,
  onServeRoundReady,
  onEditDoorCharge,
  onAddDoorCharge,
}) => {
  const nowMs = useLiveNow(true);
  const { lock } = useKeyedCooldown(500);
  const doorChargeItem = currentTab?.items.find(
    (i) =>
      i.status !== 'cancelled' &&
      (i.categorySlug === 'door_charge' ||
        i.productId === 'd1000001-0000-0000-0000-000000000001' ||
        i.productName?.toLowerCase().includes('door charge'))
  );

  return (
    <View className="bg-ledger-canvas border border-ledger-border rounded-2xl p-3.5 sm:p-4 mb-4">
      {/* Header Row */}
      <View className="flex-row flex-wrap justify-between items-center gap-2 pb-3 border-b border-ledger-border mb-3">
        <Text className="text-pos-base font-extrabold text-ledger-ink flex-1 min-w-[180px]">
          Tab #{selectedTabIndex}: {currentTab?.guestName || 'Guest'} ·{' '}
          {currentTab?.items.length || 0} items
        </Text>
        <Text className="text-pos-md font-black text-velvet tabular-nums">
          {formatCurrency(tabTotal)}
        </Text>
      </View>

      {/* Door Charge Admission Banner */}
      <View className="bg-ledger-card rounded-xl border border-ledger-border p-3 mb-3">
        {doorChargeItem ? (
          <View className="flex-row flex-wrap justify-between items-center gap-2">
            <View className="flex-row items-center gap-2.5 flex-1 min-w-[160px]">
              <View className="w-9 h-9 rounded-lg bg-ledger-canvas border border-ledger-border items-center justify-center">
                <Ticket size={16} color="#810021" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-pos-base font-bold text-ledger-ink tabular-nums">
                  Cover: {doorChargeItem.quantity} Pax ·{' '}
                  {formatCurrency(doorChargeItem.unitPrice * doorChargeItem.quantity)}
                </Text>
                <Text className="text-pos-base text-ledger-muted font-medium tabular-nums">
                  {formatCurrency(doorChargeItem.unitPrice)} / head
                </Text>
              </View>
            </View>

            <View className="flex-row items-center gap-2">
              {onEditDoorCharge ? (
                <Pressable
                  onPress={onEditDoorCharge}
                  className="flex-row items-center gap-1.5 px-3.5 rounded-xl bg-ledger-canvas border border-ledger-border min-h-[48px] active:scale-[0.98]"
                  accessibilityRole="button"
                  accessibilityLabel="Edit door cover"
                >
                  <Edit3 size={16} color="#810021" />
                  <Text className="text-pos-base font-bold text-velvet">Edit</Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() => onOpenVoidModal(doorChargeItem)}
                className="rounded-xl bg-ledger-surface border border-ledger-border min-h-[48px] min-w-[48px] items-center justify-center active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel="Void Door Charge"
              >
                <Trash2 size={16} color="#706864" />
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="flex-row flex-wrap justify-between items-center gap-2">
            <View className="flex-row items-center gap-2">
              <Ticket size={16} color="#706864" />
              <Text className="text-pos-base text-ledger-muted font-semibold">No door cover</Text>
            </View>
            {onAddDoorCharge ? (
              <Pressable
                onPress={onAddDoorCharge}
                className="flex-row items-center gap-1.5 px-3.5 rounded-xl bg-ledger-canvas border border-ledger-border min-h-[48px] active:scale-[0.98]"
                accessibilityRole="button"
                accessibilityLabel="Add door cover"
              >
                <Plus size={16} color="#810021" />
                <Text className="text-pos-base font-bold text-velvet">Add Cover</Text>
              </Pressable>
            ) : null}
          </View>
        )}
      </View>

      {/* Rounds list or Empty */}
      {rounds.length > 0 ? (
        <View className="gap-3.5">
          {rounds.map((round) => (
            <View
              key={round.roundNum}
              className="bg-ledger-card rounded-2xl border border-ledger-border p-3.5"
            >
              {/* Round Header */}
              <View className="flex-row flex-wrap justify-between items-center gap-2 mb-3 pb-2.5 border-b border-ledger-border">
                <View className="flex-row items-center gap-2.5">
                  <View className="w-9 h-9 rounded-lg bg-ledger-canvas border border-ledger-border items-center justify-center">
                    <Text className="text-pos-base font-black text-velvet tabular-nums">
                      R{round.roundNum}
                    </Text>
                  </View>
                  <View>
                    <Text className="text-pos-base font-bold text-ledger-ink">
                      Round {round.roundNum}
                    </Text>
                    <Text className="text-pos-base text-ledger-muted font-medium tabular-nums">
                      {round.items.length} item{round.items.length > 1 ? 's' : ''} ·{' '}
                      {formatCurrency(round.roundTotal)}
                    </Text>
                  </View>
                </View>

                <View className="flex-row flex-wrap items-center gap-2">
                  {onServeRoundReady &&
                  round.items.filter((i) => i.status === 'ready').length > 0 ? (
                    <Pressable
                      onPress={() => {
                        if (!lock(`table:round-serve:${round.roundNum}`)) return;
                        onServeRoundReady(round.roundNum);
                      }}
                      className="flex-row items-center gap-1.5 px-3.5 rounded-xl bg-velvet min-h-[48px] active:scale-[0.98] active:opacity-90"
                      accessibilityRole="button"
                      accessibilityLabel={`Serve ready items in Round ${round.roundNum}`}
                    >
                      <Check size={16} color="#F7F5F2" strokeWidth={2.5} />
                      <Text className="text-pos-base font-bold text-ledger-surface tabular-nums">
                        Serve Ready ({round.items.filter((i) => i.status === 'ready').length})
                      </Text>
                    </Pressable>
                  ) : null}

                  <View
                    className="px-3 py-1 rounded-full"
                    style={{ backgroundColor: round.statusBg }}
                  >
                    <Text
                      className="text-pos-base font-bold uppercase tracking-wider"
                      style={{ color: round.statusColor }}
                    >
                      {round.statusText}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Round Items */}
              <View className="gap-2.5">
                {round.items.map((item, idx) => {
                  const isVoided = item.status === 'cancelled';
                  const isReady = item.status === 'ready';
                  const metrics = getItemElapsedMetrics(item, nowMs);
                  return (
                    <View
                      key={item.id || idx}
                      className="flex-row flex-wrap justify-between items-center gap-2 py-2 border-b border-ledger-border"
                    >
                      <View className="flex-row items-start gap-2.5 flex-1 min-w-[180px]">
                        <View className="mt-1">
                          {item.stationTarget === 'bar' ? (
                            <Wine size={16} color={isVoided ? '#8C857E' : '#810021'} />
                          ) : (
                            <ChefHat size={16} color={isVoided ? '#8C857E' : '#1A1617'} />
                          )}
                        </View>
                        <View className="flex-1 min-w-0">
                          <Text
                            className={`text-pos-base font-semibold ${
                              isVoided ? 'line-through text-ledger-subtle' : 'text-ledger-ink'
                            }`}
                          >
                            {item.quantity}x {item.productName}
                          </Text>
                          {item.variantSelections && item.variantSelections.length > 0 ? (
                            <Text className="text-pos-base text-ledger-muted font-bold mt-0.5">
                              {item.variantSelections
                                .map((s) => s.optionNameSnapshot)
                                .filter(Boolean)
                                .join(', ')}
                            </Text>
                          ) : null}
                          {item.modifiers && item.modifiers.length > 0 ? (
                            <Text className="text-pos-base text-velvet font-semibold mt-0.5">
                              + {item.modifiers.join(', ')}
                            </Text>
                          ) : null}
                          {item.notes ? (
                            <Text className="text-pos-base text-ledger-muted italic mt-0.5">
                              &ldquo;{item.notes}&rdquo;
                            </Text>
                          ) : null}
                          {metrics.breakdown.summaryText ? (
                            <Text className="text-pos-base text-ledger-subtle font-medium mt-0.5 tabular-nums">
                              {metrics.breakdown.summaryText}
                            </Text>
                          ) : null}

                          <View className="flex-row flex-wrap items-center gap-2 mt-1.5">
                            {!isVoided ? (
                              <View
                                className={`px-2.5 py-0.5 rounded-lg ${
                                  metrics.isFrozen
                                    ? 'bg-ledger-canvas'
                                    : metrics.urgency === 'late'
                                      ? 'bg-status-error-subtle'
                                      : metrics.urgency === 'warning'
                                        ? 'bg-status-prep-subtle'
                                        : 'bg-ledger-canvas'
                                }`}
                              >
                                <Text
                                  className={`text-pos-base font-bold tabular-nums ${
                                    metrics.isFrozen
                                      ? 'text-ledger-muted'
                                      : metrics.urgency === 'late'
                                        ? 'text-status-error'
                                        : metrics.urgency === 'warning'
                                          ? 'text-status-prep'
                                          : 'text-ledger-ink'
                                  }`}
                                >
                                  {metrics.displayTimer}
                                </Text>
                              </View>
                            ) : null}

                            <View
                              className={`px-2.5 py-0.5 rounded-lg ${
                                isReady
                                  ? 'bg-velvet'
                                  : isVoided
                                    ? 'bg-ledger-canvas'
                                    : 'bg-ledger-canvas border border-ledger-border'
                              }`}
                            >
                              <Text
                                className={`text-pos-base font-bold uppercase ${
                                  isReady
                                    ? 'text-ledger-surface'
                                    : isVoided
                                      ? 'text-ledger-subtle'
                                      : 'text-ledger-ink'
                                }`}
                              >
                                {isVoided ? 'VOIDED' : item.status}
                              </Text>
                            </View>
                          </View>
                        </View>
                      </View>

                      <View className="flex-row items-center gap-2">
                        <Text
                          className={`text-pos-base font-bold tabular-nums ${
                            isVoided ? 'line-through text-ledger-subtle' : 'text-ledger-ink'
                          }`}
                        >
                          {formatCurrency(item.unitPrice * item.quantity)}
                        </Text>

                        {isReady && onServeItem ? (
                          <Pressable
                            onPress={() => {
                              if (!lock(`table:item-serve:${item.id}`)) return;
                              onServeItem(item);
                            }}
                            className="min-h-[48px] px-3.5 rounded-xl bg-velvet flex-row items-center justify-center gap-1.5 active:scale-[0.98]"
                            accessibilityRole="button"
                            accessibilityLabel={`Serve ${item.productName}`}
                          >
                            <Check size={16} color="#F7F5F2" strokeWidth={2.5} />
                            <Text className="text-pos-base font-bold text-ledger-surface">
                              Serve
                            </Text>
                          </Pressable>
                        ) : null}

                        {!isVoided ? (
                          <Pressable
                            onPress={() => onOpenVoidModal(item)}
                            className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.98]"
                            accessibilityRole="button"
                            accessibilityLabel={`Void ${item.productName}`}
                          >
                            <Trash2 size={16} color="#706864" />
                          </Pressable>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      ) : (
        <Text className="text-pos-base text-ledger-muted text-center py-4 italic">
          No items added yet to this tab.
        </Text>
      )}
    </View>
  );
};
