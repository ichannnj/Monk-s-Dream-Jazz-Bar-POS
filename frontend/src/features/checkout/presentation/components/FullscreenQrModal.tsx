import React from 'react';
import { View, Text, Modal, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { Image } from 'expo-image';
import { X, QrCode, Check } from 'lucide-react-native';
import { formatCurrency } from '@monks/shared';
import { useBackOverlay } from '@/features/shared';
import type { QrPaymentChannel } from '../../data/qrPaymentChannels.api';

interface FullscreenQrModalProps {
  visible: boolean;
  channel: QrPaymentChannel | null;
  amount: number;
  onClose: () => void;
}

export const FullscreenQrModal: React.FC<FullscreenQrModalProps> = ({
  visible,
  channel,
  amount,
  onClose,
}) => {
  const { width, height } = useWindowDimensions();
  const isCompactHeight = height < 520;
  const isLandscape = width > height && isCompactHeight;

  useBackOverlay(visible && Boolean(channel), onClose, { label: 'FullscreenQrModal' });

  if (!visible || !channel) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        className={`flex-1 bg-black/75 justify-center items-center ${
          isCompactHeight ? 'p-2' : 'p-3 sm:p-5'
        }`}
      >
        <Pressable
          className="absolute inset-0"
          onPress={onClose}
          accessibilityLabel="Dismiss fullscreen QR scanner"
        />

        <View
          className={`w-full bg-ledger-surface rounded-3xl border border-ledger-border ${
            isLandscape ? 'max-w-[680px]' : 'max-w-[440px]'
          } ${isCompactHeight ? 'max-h-[98%] p-3.5' : 'max-h-[94%] p-4 sm:p-5'}`}
        >
          {/* Header */}
          <View className="w-full flex-row justify-between items-center gap-3 mb-3">
            <View className="flex-row items-center gap-2.5 flex-1 min-w-0">
              <View className="w-11 h-11 rounded-xl bg-ledger-canvas border border-ledger-border justify-center items-center shrink-0">
                <QrCode size={20} color="#810021" />
              </View>
              <View className="flex-1 min-w-0">
                <Text className="text-pos-lg font-extrabold text-ledger-ink" numberOfLines={1}>
                  {channel.name} Payment
                </Text>
                <Text className="text-pos-base font-medium text-ledger-muted" numberOfLines={1}>
                  Scan with your banking or wallet app
                </Text>
              </View>
            </View>

            <Pressable
              onPress={onClose}
              className="min-w-touch min-h-touch rounded-xl bg-ledger-canvas border border-ledger-border justify-center items-center active:scale-[0.98] active:opacity-90 shrink-0"
              accessibilityRole="button"
              accessibilityLabel="Close QR scanner"
            >
              <X size={20} color="#1A1617" />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            className="w-full"
            contentContainerClassName={isLandscape ? 'flex-row items-center gap-4' : 'items-center'}
          >
            {/* High-Resolution QR Card */}
            <View
              className={`bg-ledger-card rounded-2xl border border-ledger-border p-2.5 justify-center items-center max-w-full aspect-square ${
                isLandscape || isCompactHeight
                  ? 'w-40 h-40 sm:w-44 sm:h-44 mb-0'
                  : 'w-48 h-48 sm:w-60 sm:h-60 lg:w-72 lg:h-72 mb-3.5'
              }`}
            >
              <Image
                source={{ uri: channel.qr_image_url }}
                style={{ width: '100%', height: '100%' }}
                contentFit="contain"
                accessibilityLabel={`${channel.name} QR Code`}
              />
            </View>

            {/* Right Side / Bottom Details */}
            <View className={isLandscape ? 'flex-1 min-w-0 gap-2.5' : 'w-full'}>
              {/* Amount Due Banner */}
              <View
                className={`w-full bg-ledger-canvas rounded-xl border border-ledger-border px-3.5 items-center ${
                  isCompactHeight ? 'py-2 mb-2' : 'py-2.5 mb-3'
                }`}
              >
                <Text className="text-pos-base font-bold tracking-wider text-ledger-muted uppercase">
                  Exact Amount Due
                </Text>
                <Text
                  className={`font-black text-velvet tabular-nums mt-0.5 ${
                    isCompactHeight ? 'text-pos-xl' : 'text-pos-2xl'
                  }`}
                >
                  {formatCurrency(amount)}
                </Text>
              </View>

              {/* Account Details Box */}
              <View
                className={`w-full bg-ledger-canvas rounded-xl border border-ledger-border gap-1.5 ${
                  isCompactHeight ? 'p-2.5 mb-2.5' : 'p-3 mb-3.5'
                }`}
              >
                <View className="flex-row justify-between items-center gap-2">
                  <Text className="text-pos-base font-semibold text-ledger-muted shrink-0">
                    Account Name:
                  </Text>
                  <Text
                    className="text-pos-base font-bold text-ledger-ink flex-1 text-right"
                    numberOfLines={1}
                  >
                    {channel.account_name}
                  </Text>
                </View>
                <View className="flex-row justify-between items-center gap-2">
                  <Text className="text-pos-base font-semibold text-ledger-muted shrink-0">
                    Account / Mobile:
                  </Text>
                  <Text
                    className="text-pos-base font-extrabold text-velvet tabular-nums flex-1 text-right"
                    numberOfLines={1}
                  >
                    {channel.account_number}
                  </Text>
                </View>
              </View>

              {/* Action / Done Button */}
              <Pressable
                onPress={onClose}
                className="w-full min-h-touch bg-velvet rounded-2xl flex-row items-center justify-center gap-2 px-4 py-3 active:scale-[0.985] active:opacity-90"
                accessibilityRole="button"
                accessibilityLabel="Done scanning, return to checkout"
              >
                <Check size={20} color="#F5F3EB" strokeWidth={2.5} />
                <Text className="text-pos-base font-extrabold text-ledger-surface">
                  Done Scanning · Input Reference #
                </Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};
