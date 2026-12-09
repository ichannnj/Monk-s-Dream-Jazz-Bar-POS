import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator } from 'react-native';
import { AlertTriangle, Trash2 } from 'lucide-react-native';
import { ResponsiveModal, useAsyncAction } from '@/features/shared';
import { OrderLineItem } from '../../../../types/floor';
import { formatCurrency } from '@monks/shared';
import { toast } from '../../../shared/toast/useToastStore';
import { posApi } from '../../../shared/infrastructure/api';
import { useAuthStore } from '@/features/auth';
import { ManagerOverridePinSection } from '@/features/auth/presentation/components/ManagerOverridePinSection';

interface TableActionVoidModalProps {
  visible: boolean;
  item: OrderLineItem;
  onClose: () => void;
  onConfirmVoid: (reason: string, overrideToken?: string) => void | Promise<void>;
}

export const TableActionVoidModal: React.FC<TableActionVoidModalProps> = ({
  visible,
  item,
  onClose,
  onConfirmVoid,
}) => {
  const currentUser = useAuthStore((s) => s.currentUser);
  const [voidReason, setVoidReason] = useState<string>('Customer Changed Mind');
  const [selectedManagerId, setSelectedManagerId] = useState<string>('');
  const [managerPin, setManagerPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const isDoorCharge =
    item.categorySlug === 'door_charge' ||
    item.productId === 'd1000001-0000-0000-0000-000000000001' ||
    item.productName?.toLowerCase().includes('door charge');

  const isPostPrep =
    !isDoorCharge &&
    (item.status === 'preparing' || item.status === 'ready' || item.status === 'served');

  useEffect(() => {
    if (visible) {
      setManagerPin('');
      setPinError('');
    }
  }, [visible]);

  const { execute: executeVoid, isLoading: isSubmitting } = useAsyncAction(async () => {
    let overrideToken: string | undefined;
    if (isPostPrep) {
      if (!selectedManagerId) {
        setPinError('Please select an approving Admin.');
        return;
      }
      const pinResult = await posApi.verifyManagerPin(managerPin, {
        managerId: selectedManagerId,
        staffUserId: currentUser?.id,
        targetAction: 'post_prep_void',
      });
      if (!pinResult.success) {
        setPinError(pinResult.error || 'Invalid Manager PIN. Contact Supervisor.');
        toast.error(pinResult.error || 'Invalid Manager PIN. Action denied.', {
          title: 'Supervisor PIN Required',
        });
        return;
      }
      overrideToken = pinResult.overrideToken;
    }
    await onConfirmVoid(voidReason, overrideToken);
  });

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const footer = (
    <View className="flex-row gap-3">
      <Pressable
        onPress={handleClose}
        disabled={isSubmitting}
        className={`flex-1 min-h-[48px] rounded-xl bg-ledger-card border border-ledger-border items-center justify-center px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-40' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Cancel void"
      >
        <Text className="text-pos-base font-bold text-ledger-ink">Cancel</Text>
      </Pressable>

      <Pressable
        onPress={() => executeVoid()}
        disabled={isSubmitting}
        className={`flex-1 min-h-[48px] rounded-xl bg-velvet flex-row items-center justify-center gap-2 px-4 active:scale-[0.985] active:opacity-90 ${
          isSubmitting ? 'opacity-70' : ''
        }`}
        accessibilityRole="button"
        accessibilityLabel="Confirm void item"
      >
        {isSubmitting ? <ActivityIndicator size="small" color="#F5F3EB" /> : null}
        <Text className="text-pos-base font-extrabold text-ledger-surface">
          {isSubmitting ? 'Voiding…' : 'Void Item'}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <ResponsiveModal
      visible={visible}
      onClose={handleClose}
      title="Void Item"
      headerIcon={
        <View className="w-10 h-10 rounded-xl bg-ledger-canvas border border-ledger-border items-center justify-center">
          <Trash2 size={18} color="#810021" />
        </View>
      }
      footer={footer}
      size="md"
      closeDisabled={isSubmitting}
    >
      <View className="gap-3.5">
        {/* Item details */}
        <View className="bg-ledger-canvas rounded-2xl p-3.5 border border-ledger-border">
          <Text className="text-pos-base font-bold text-ledger-ink">
            {item.quantity}x {item.productName}
          </Text>
          <Text className="text-pos-base text-ledger-muted font-medium mt-0.5 tabular-nums">
            {formatCurrency(item.unitPrice * item.quantity)} · Round {item.roundNumber || 1}
          </Text>
        </View>

        {/* Notice */}
        {isDoorCharge ? (
          <View className="bg-ledger-canvas border border-ledger-border rounded-xl p-3.5">
            <Text className="text-pos-base text-ledger-muted font-medium">
              Door cover will be removed from tab without waste logging.
            </Text>
          </View>
        ) : isPostPrep ? (
          <View className="bg-velvet-subtle border border-velvet/30 rounded-xl p-3.5 flex-row items-center gap-2.5">
            <AlertTriangle size={18} color="#810021" />
            <Text className="text-pos-base text-velvet font-semibold flex-1">
              Item in prep ({item.status}). Waste recorded; Manager PIN required.
            </Text>
          </View>
        ) : null}

        {/* Reason Selector */}
        <View>
          <Text className="text-pos-base font-bold text-ledger-ink mb-2">Reason:</Text>
          <View className="gap-2">
            {[
              'Customer Changed Mind',
              'Accidental Entry',
              'Preparation Error',
              'Customer Return',
            ].map((r) => {
              const active = voidReason === r;
              return (
                <Pressable
                  key={r}
                  onPress={() => setVoidReason(r)}
                  className={`min-h-[48px] py-2.5 px-3.5 rounded-xl border justify-center active:scale-[0.99] active:opacity-90 ${
                    active
                      ? 'border-velvet bg-velvet-subtle'
                      : 'border-ledger-border bg-ledger-card'
                  }`}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                >
                  <Text
                    className={`text-pos-base font-semibold ${
                      active ? 'text-velvet font-bold' : 'text-ledger-ink'
                    }`}
                  >
                    {r}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Manager PIN */}
        {isPostPrep ? (
          <ManagerOverridePinSection
            active={visible && isPostPrep}
            selectedManagerId={selectedManagerId}
            onSelectManagerId={setSelectedManagerId}
            managerPin={managerPin}
            onChangeManagerPin={setManagerPin}
            pinError={pinError}
            onClearPinError={() => setPinError('')}
          />
        ) : null}
      </View>
    </ResponsiveModal>
  );
};
