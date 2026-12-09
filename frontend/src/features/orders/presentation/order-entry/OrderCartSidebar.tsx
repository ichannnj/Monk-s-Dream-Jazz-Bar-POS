import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { Send, Trash2, Minus, Plus, History, ChevronDown, ChevronUp } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { OrderLineItem } from '../../../../types/floor';
import { useLiveNow, getItemElapsedMetrics } from '@/features/shared/utils/elapsedTime';

export interface OrderCartSidebarProps {
  cartItems: OrderLineItem[];
  previousTabItems?: OrderLineItem[];
  roundNumber?: number;
  hasCorkage: boolean;
  corkageAmount: number;
  itemsSubtotal: number;
  serviceCharge: number;
  serviceChargeLabel?: string;
  vatAmount: number;
  vatableSales?: number;
  grandTotal: number;
  onUpdateQuantity: (index: number, delta: number) => void;
  onToggleCorkage: (val: boolean) => void;
  onSend: () => void;
}

export const OrderCartSidebar: React.FC<OrderCartSidebarProps> = ({
  cartItems,
  previousTabItems = [],
  roundNumber,
  hasCorkage,
  corkageAmount,
  itemsSubtotal,
  vatAmount,
  grandTotal,
  onUpdateQuantity,
  onSend,
}) => {
  const [showHistory, setShowHistory] = useState(false);
  const nowMs = useLiveNow(showHistory && previousTabItems.length > 0);
  const totalCount = cartItems.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <View className="flex-1 md:flex-none w-full md:w-[360px] lg:w-[400px] xl:w-[420px] bg-ledger-surface border-t md:border-t-0 md:border-l border-ledger-border flex-col min-h-0">
      {/* Basket Header */}
      <View className="px-4 py-3.5 border-b border-ledger-border bg-ledger-card flex-row items-center justify-between gap-2">
        <View className="flex-1 min-w-0">
          <Text className="text-pos-md font-extrabold text-ledger-ink" numberOfLines={1}>
            {roundNumber ? `Round ${roundNumber} Basket` : 'Current Order Basket'}
          </Text>
          {roundNumber && roundNumber > 1 ? (
            <Text className="text-base font-bold text-status-prep mt-0.5" numberOfLines={1}>
              Add-on Round · In-flight orders locked
            </Text>
          ) : null}
        </View>

        <View className="px-3 py-1.5 rounded-xl bg-velvet-subtle border border-velvet/20 shrink-0">
          <Text className="text-base font-extrabold text-velvet tabular-nums">
            {totalCount} {totalCount === 1 ? 'item' : 'items'}
          </Text>
        </View>
      </View>

      {/* Previous Tab Orders Accordion (for Add-On Rounds) */}
      {previousTabItems && previousTabItems.length > 0 ? (
        <View className="border-b border-ledger-border px-4 py-3 bg-ledger-surface">
          <Pressable
            onPress={() => setShowHistory(!showHistory)}
            className="min-h-[48px] flex-row items-center justify-between bg-ledger-card px-3.5 py-2.5 rounded-xl border border-ledger-border active:opacity-85"
            accessibilityRole="button"
            accessibilityLabel={`Previously Sent Items (${previousTabItems.length})`}
          >
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
              <History size={18} color="#706864" strokeWidth={2.2} />
              <View className="flex-1 min-w-0">
                <Text className="text-base font-bold text-ledger-ink" numberOfLines={1}>
                  Previously Sent Items ({previousTabItems.length})
                </Text>
                <Text className="text-base text-ledger-muted" numberOfLines={1}>
                  Already sent to KDS
                </Text>
              </View>
            </View>
            {showHistory ? (
              <ChevronUp size={18} color="#706864" />
            ) : (
              <ChevronDown size={18} color="#706864" />
            )}
          </Pressable>

          {showHistory ? (
            <View className="mt-2 gap-1.5">
              {previousTabItems.map((prevItem, pIdx) => {
                const metrics = getItemElapsedMetrics(prevItem, nowMs);
                const isCancelled = prevItem.status === 'cancelled';
                const statusColorClass =
                  prevItem.status === 'ready'
                    ? 'text-status-ready'
                    : prevItem.status === 'preparing'
                      ? 'text-status-prep'
                      : isCancelled
                        ? 'text-status-error'
                        : 'text-ledger-muted';

                return (
                  <View
                    key={prevItem.id || pIdx}
                    className={`min-h-[48px] flex-row items-center justify-between px-3 py-2 rounded-xl border gap-2 ${
                      isCancelled
                        ? 'bg-status-error-subtle border-status-error/25'
                        : 'bg-ledger-card border-ledger-border'
                    }`}
                  >
                    <Text
                      className={`flex-1 text-base font-semibold ${
                        isCancelled ? 'text-status-error line-through' : 'text-ledger-ink'
                      }`}
                      numberOfLines={2}
                    >
                      {prevItem.quantity}x {prevItem.productName}
                    </Text>
                    <View className="flex-row items-center gap-2 shrink-0">
                      {!isCancelled ? (
                        <Text className="text-base font-bold text-ledger-muted tabular-nums">
                          {metrics.displayTimer}
                        </Text>
                      ) : null}
                      <Text className={`text-base font-bold uppercase ${statusColorClass}`}>
                        {metrics.stageLabel}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : null}
        </View>
      ) : null}

      {/* Cart Items List */}
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 14, gap: 10 }}
        showsVerticalScrollIndicator={false}
      >
        {cartItems.length === 0 ? (
          <View className="py-10 px-5 rounded-2xl bg-ledger-card border border-ledger-border items-center justify-center">
            <Text className="text-pos-md font-extrabold text-ledger-ink text-center">
              No items selected
            </Text>
            <Text className="text-base text-ledger-muted text-center mt-1.5 leading-relaxed">
              Tap products on the catalog to add them to this order.
            </Text>
          </View>
        ) : (
          cartItems.map((cartItem, idx) => (
            <View
              key={cartItem.id || idx}
              className="rounded-xl bg-ledger-card border border-ledger-border p-3.5 gap-2.5"
            >
              <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 min-w-0">
                  <View className="flex-row items-center gap-2">
                    <View
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        cartItem.stationTarget === 'bar' ? 'bg-ledger-ink' : 'bg-velvet'
                      }`}
                    />
                    <Text
                      className="text-base font-extrabold text-ledger-ink flex-1"
                      numberOfLines={2}
                    >
                      {cartItem.productName}
                    </Text>
                  </View>

                  {cartItem.variantSelections && cartItem.variantSelections.length > 0 ? (
                    <Text className="text-base font-semibold text-status-prep mt-1">
                      Flavor:{' '}
                      {cartItem.variantSelections
                        .map((s) => s.optionNameSnapshot)
                        .filter(Boolean)
                        .join(', ')}
                    </Text>
                  ) : null}

                  {cartItem.modifiers && cartItem.modifiers.length > 0 ? (
                    <Text className="text-base text-ledger-muted mt-0.5">
                      + {cartItem.modifiers.join(', ')}
                    </Text>
                  ) : null}

                  {cartItem.notes ? (
                    <Text className="text-base italic text-ledger-muted mt-0.5">
                      Note: &ldquo;{cartItem.notes}&rdquo;
                    </Text>
                  ) : null}

                  <Text className="text-base text-ledger-muted tabular-nums mt-1">
                    {formatCurrency(cartItem.unitPrice)} each
                  </Text>
                </View>

                <Text className="text-base font-extrabold text-ledger-ink tabular-nums shrink-0">
                  {formatCurrency(cartItem.unitPrice * cartItem.quantity)}
                </Text>
              </View>

              {/* Quantity Stepper */}
              <View className="flex-row items-center justify-end gap-2 pt-1 border-t border-ledger-border">
                <Pressable
                  onPress={() => onUpdateQuantity(idx, -1)}
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.985] active:opacity-80"
                  accessibilityRole="button"
                  accessibilityLabel={`Decrease quantity of ${cartItem.productName}`}
                >
                  {cartItem.quantity === 1 ? (
                    <Trash2 size={18} color="#9F1239" strokeWidth={2.2} />
                  ) : (
                    <Minus size={18} color="#1A1617" strokeWidth={2.2} />
                  )}
                </Pressable>

                <Text className="text-base font-extrabold text-ledger-ink tabular-nums min-w-[36px] text-center">
                  {cartItem.quantity}
                </Text>

                <Pressable
                  onPress={() => onUpdateQuantity(idx, 1)}
                  className="min-h-[48px] min-w-[48px] rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center active:scale-[0.985] active:opacity-80"
                  accessibilityRole="button"
                  accessibilityLabel={`Increase quantity of ${cartItem.productName}`}
                >
                  <Plus size={18} color="#1A1617" strokeWidth={2.2} />
                </Pressable>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Summary & Pricing Breakdown */}
      <View className="px-4 py-3.5 border-t border-ledger-border bg-ledger-card gap-1.5">
        <View className="flex-row items-center justify-between">
          <Text className="text-base text-ledger-muted">Items Subtotal</Text>
          <Text className="text-base font-bold text-ledger-ink tabular-nums">
            {formatCurrency(itemsSubtotal)}
          </Text>
        </View>

        {hasCorkage ? (
          <View className="flex-row items-center justify-between">
            <Text className="text-base font-semibold text-velvet">Outside Corkage (20%)</Text>
            <Text className="text-base font-bold text-velvet tabular-nums">
              +{formatCurrency(corkageAmount)}
            </Text>
          </View>
        ) : null}

        <View className="flex-row items-center justify-between">
          <Text className="text-base text-ledger-muted">VAT (12% Included)</Text>
          <Text className="text-base font-semibold text-ledger-muted tabular-nums">
            {formatCurrency(vatAmount)}
          </Text>
        </View>

        <View className="flex-row items-center justify-between pt-2 mt-1 border-t border-ledger-border">
          <Text className="text-pos-md font-extrabold text-ledger-ink">Order Total</Text>
          <Text className="text-pos-lg font-extrabold text-velvet tabular-nums">
            {formatCurrency(grandTotal)}
          </Text>
        </View>

        <Text className="text-base text-ledger-muted mt-1">
          Discounts &amp; optional Service Charge are selected at bill settlement.
        </Text>
      </View>

      {/* Send Order Action */}
      <View className="p-4 pt-2 bg-ledger-card">
        <Pressable
          onPress={onSend}
          disabled={cartItems.length === 0}
          className={`min-h-[52px] rounded-xl bg-velvet active:bg-velvet-strong px-4 flex-row items-center justify-center gap-2.5 active:scale-[0.985] ${
            cartItems.length === 0 ? 'opacity-45' : ''
          }`}
          accessibilityRole="button"
          accessibilityLabel={
            roundNumber ? `Send Round ${roundNumber} to Stations` : 'Send Order to Stations'
          }
        >
          <Send size={18} color="#F7F5F2" strokeWidth={2.4} />
          <Text className="text-base font-extrabold text-ledger-surface">
            {roundNumber ? `Send Round ${roundNumber} to Stations` : 'Send Order to Stations'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
};
