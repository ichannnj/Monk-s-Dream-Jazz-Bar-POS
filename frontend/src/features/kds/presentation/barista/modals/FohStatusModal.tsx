import React, { useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Pressable, TextInput, ScrollView, Modal } from 'react-native';
import { X, AlertTriangle, Send, CheckCircle2, User } from 'lucide-react-native';
import { BarTicket } from '../types';

interface FohStatusModalProps {
  visible: boolean;
  onClose: () => void;
  ticket: BarTicket | null;
  onSendSubstitutionRequest: (ticketId: string, suggestion: string) => void;
  onForceUnblock?: (ticketId: string) => void;
  stationTarget?: 'bar' | 'kitchen';
}

const KITCHEN_PRESETS = [
  'Swap for seasonal pasta',
  'Substitute with Margherita Pizza',
  'Offer artisan side dish',
  'Void & refund item',
];

const BAR_PRESETS = [
  'House Red Wine or Asahi Super Dry',
  'Single Origin Pour Over',
  'Monk’s Mocktail',
  'Void & refund drink',
];

export const FohStatusModal: React.FC<FohStatusModalProps> = ({
  visible,
  onClose,
  ticket,
  onSendSubstitutionRequest,
  onForceUnblock,
  stationTarget = 'bar',
}) => {
  useBackOverlay(visible, onClose, { label: 'FohStatusModal' });
  const isKitchen = stationTarget === 'kitchen';
  const presets = isKitchen ? KITCHEN_PRESETS : BAR_PRESETS;
  const [suggestion, setSuggestion] = useState(presets[0]);

  if (!ticket) return null;

  const defaultStatusMessage = isKitchen
    ? 'Kitchen item is out of stock. Floor waiter has been alerted to consult the guest for a chef substitution or refund.'
    : 'Craft beverage is out of stock. Waiter has been notified to consult the table for a drink swap or refund.';

  const handleSendPrompt = () => {
    onSendSubstitutionRequest(
      ticket.id,
      `Suggested alternative: ${suggestion.trim() || presets[0]}`
    );
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View className="flex-1 bg-black/50 justify-center items-center p-4">
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Close FOH status modal"
        />
        <View className="w-full max-w-[520px] bg-[#F7F5F2] rounded-[20px] p-5 border border-[#E2DED6]">
          {/* Header */}
          <View className="flex-row items-center justify-between mb-3.5">
            <View className="flex-1">
              <Text className="text-xl font-extrabold text-[#1A1617]">
                {isKitchen ? 'Chef FOH Coordination' : 'FOH Coordination Status'}
              </Text>
              <Text className="text-base font-semibold text-[#706864]">
                {ticket.orderNumber} · {ticket.tableOrSource}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-h-[48px] min-w-[48px] rounded-full bg-[#EFECE6] border border-[#E2DED6] items-center justify-center active:opacity-80"
            >
              <X size={20} color="#706864" />
            </Pressable>
          </View>

          {/* Issue Summary Card */}
          <View className="flex-row items-start gap-2.5 bg-rose-50 border border-rose-200 rounded-xl p-3 mb-3">
            <AlertTriangle size={20} color="#9F1239" />
            <View className="flex-1">
              <Text className="text-base font-extrabold text-[#9F1239]">
                Action Required: 86'd {isKitchen ? 'Dish' : 'Item'} Ordered
              </Text>
              <Text className="text-base font-medium text-[#1A1617] mt-0.5">
                {ticket.fohStatusMessage || defaultStatusMessage}
              </Text>
            </View>
          </View>

          {/* Waiter Info Card */}
          <View className="flex-row items-center gap-3 bg-[#FFFFFF] border border-[#E2DED6] rounded-xl p-3 mb-3">
            <View className="w-10 h-10 rounded-full bg-[#810021]/10 items-center justify-center">
              <User size={18} color="#810021" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-bold text-[#1A1617]">
                Assigned Floor Server: {ticket.serverName || 'Floor Waiter'}
              </Text>
              <Text className="text-base font-medium text-[#706864]">
                Status: Tablet notified · Awaiting guest preference
              </Text>
            </View>
          </View>

          {/* Ticket Items Overview */}
          <View className="bg-[#FFFFFF] border border-[#E2DED6] rounded-xl p-3 mb-3">
            <Text className="text-base font-extrabold text-[#706864] mb-1.5">ORDER ITEMS</Text>
            {ticket.items.map((item) => (
              <View key={item.id} className="flex-row items-center gap-2 py-0.5">
                <Text className="text-base font-black text-[#1A1617] tabular-nums">
                  {item.quantity}×
                </Text>
                <Text className="text-base font-semibold text-[#1A1617] flex-1">
                  {item.productName}
                  {item.is86 ? (
                    <Text className="text-base font-bold text-[#9F1239]"> · Out of Stock</Text>
                  ) : null}
                  {item.isVoided ? (
                    <Text className="text-base font-bold text-[#9F1239]"> (Voided)</Text>
                  ) : null}
                </Text>
              </View>
            ))}
          </View>

          {/* Chef / Bartender Suggestion Section */}
          <View className="mb-3.5">
            <Text className="text-base font-extrabold text-[#706864] mb-1.5">
              {isKitchen ? "CHEF'S SUGGESTED SWAP" : 'STATION SUGGESTED ALTERNATIVE'}
            </Text>
            <TextInput
              value={suggestion}
              onChangeText={setSuggestion}
              placeholder={
                isKitchen ? 'Type custom dish substitution...' : 'Type custom drink swap...'
              }
              placeholderTextColor="#706864"
              className="min-h-[48px] bg-[#FFFFFF] border border-[#E2DED6] rounded-xl px-3.5 py-2.5 text-base font-medium text-[#1A1617] mb-2"
            />

            {/* Quick Preset Pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {presets.map((preset) => {
                const isSelected = suggestion === preset;
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setSuggestion(preset)}
                    className={`min-h-[48px] px-3.5 py-2 rounded-xl border justify-center active:opacity-85 ${
                      isSelected ? 'bg-[#810021] border-[#810021]' : 'bg-[#FFFFFF] border-[#E2DED6]'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-[#F7F5F2]' : 'text-[#1A1617]'
                      }`}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Action Buttons */}
          <View className="gap-2.5">
            <Pressable
              onPress={handleSendPrompt}
              className="min-h-[48px] bg-[#810021] rounded-xl flex-row items-center justify-center gap-2 px-4 active:opacity-85 active:scale-[0.98]"
            >
              <Send size={18} color="#F7F5F2" />
              <Text className="text-base font-extrabold text-[#F7F5F2]">
                Prompt Floor Waiter with Suggestion
              </Text>
            </Pressable>

            {onForceUnblock ? (
              <Pressable
                onPress={() => {
                  onForceUnblock(ticket.id);
                  onClose();
                }}
                className="min-h-[48px] bg-emerald-50 border border-emerald-200 rounded-xl flex-row items-center justify-center gap-2 px-4 active:opacity-85 active:scale-[0.98]"
              >
                <CheckCircle2 size={18} color="#1F7A4C" />
                <Text className="text-base font-extrabold text-[#1F7A4C]">
                  Guest Accepted Alternative · Unblock Order
                </Text>
              </Pressable>
            ) : null}
          </View>
        </View>
      </View>
    </Modal>
  );
};
