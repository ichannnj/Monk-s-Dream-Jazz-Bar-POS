import React, { useState, useEffect } from 'react';
import { useBackOverlay } from '@/features/shared';
import {
  View,
  Text,
  Pressable,
  Modal,
  TextInput,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import { AlertTriangle, Trash2, X } from 'lucide-react-native';
import { OrderLineItem } from '../../../../types/floor';
import { formatCurrency } from '@monks/shared';
import { toast } from '../../../shared/toast/useToastStore';
import { posApi } from '../../../shared/infrastructure/api';
import { useAuthStore } from '@/features/auth';
import { useAsyncAction } from '../../../shared';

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
  const [admins, setAdmins] = useState<
    Array<{ id: string; displayName: string; username: string }>
  >([]);
  const [selectedManagerId, setSelectedManagerId] = useState<string>('');
  const [managerPin, setManagerPin] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');

  const isDoorCharge =
    item.categorySlug === 'door_charge' ||
    item.productId === 'd1000001-0000-0000-0000-000000000001' ||
    item.productName?.toLowerCase().includes('door charge');

  // Door charge is admission cover, not kitchen/bar prep: no waste logging & no manager PIN required
  const isPostPrep =
    !isDoorCharge &&
    (item.status === 'preparing' || item.status === 'ready' || item.status === 'served');

  useEffect(() => {
    if (visible && isPostPrep) {
      posApi.listActiveAdmins().then((list) => {
        setAdmins(list);
        if (list.length > 0) {
          setSelectedManagerId((prev) =>
            prev && list.some((a) => a.id === prev) ? prev : list[0].id
          );
        }
      });
    }
  }, [visible, isPostPrep]);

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

  const handleConfirm = () => {
    executeVoid();
  };

  const { height } = useWindowDimensions();
  const isCompactHeight = height < 520;

  useBackOverlay(visible, handleClose, { label: 'TableActionVoidModal' });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View
        className={`flex-1 bg-wine-950/75 justify-center items-center ${isCompactHeight ? 'p-2' : 'p-5'}`}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          disabled={isSubmitting}
          accessibilityLabel="Close void modal"
        />
        <View
          className={`w-full max-w-md bg-white rounded-3xl ${isCompactHeight ? 'p-4 max-h-[96%]' : 'p-5 sm:p-6 max-h-[92%]'} shadow-2xl flex-col`}
        >
          {/* Header */}
          <View
            className={`flex-row items-center justify-between ${isCompactHeight ? 'mb-2' : 'mb-4'}`}
          >
            <View className="flex-row items-center gap-3">
              <View className="w-10 h-10 rounded-2xl bg-[#EFECE6] border border-stone-200 items-center justify-center">
                <Trash2 size={18} color="#810021" />
              </View>
              <Text className="text-xl font-extrabold text-stone-900">Void Item</Text>
            </View>
            <Pressable
              onPress={onClose}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-[#EFECE6] border border-stone-200 items-center justify-center active:bg-stone-100"
              accessibilityRole="button"
              accessibilityLabel="Close void dialog"
            >
              <X size={18} color="#1A1617" />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 8 }}
          >
            {/* Item details */}
            <View className="bg-[#EFECE6] rounded-2xl p-3.5 border border-stone-200 mb-3.5">
              <Text className="text-base font-bold text-stone-900">
                {item.quantity}x {item.productName}
              </Text>
              <Text className="text-sm text-stone-500 font-medium mt-0.5">
                {formatCurrency(item.unitPrice * item.quantity)} · Round {item.roundNumber || 1}
              </Text>
            </View>

            {/* Notice */}
            {isDoorCharge ? (
              <View className="bg-[#EFECE6] border border-stone-200 rounded-xl p-3 mb-3.5">
                <Text className="text-xs text-stone-600 font-medium">
                  Door cover will be removed from tab without waste logging.
                </Text>
              </View>
            ) : isPostPrep ? (
              <View className="bg-[#EFECE6] border border-stone-200 rounded-xl p-3 mb-3.5 flex-row items-center gap-2">
                <AlertTriangle size={15} color="#810021" />
                <Text className="text-xs text-[#810021] font-semibold flex-1">
                  Item in prep ({item.status}). Waste recorded; Manager PIN required.
                </Text>
              </View>
            ) : null}

            {/* Reason Selector */}
            <Text className="text-sm font-bold text-stone-800 mb-1.5">Reason:</Text>
            <View className="gap-1.5 mb-3.5">
              {[
                'Customer Changed Mind',
                'Accidental Entry',
                'Preparation Error',
                'Customer Return',
              ].map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setVoidReason(r)}
                  className={`min-h-[44px] py-2 px-3.5 rounded-xl border justify-center active:opacity-90 ${
                    voidReason === r
                      ? 'border-[#810021] bg-[#810021]/5'
                      : 'border-stone-200 bg-[#EFECE6]'
                  }`}
                >
                  <Text
                    className={`text-sm font-semibold ${
                      voidReason === r ? 'text-[#810021]' : 'text-stone-700'
                    }`}
                  >
                    {r}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Manager PIN */}
            {isPostPrep ? (
              <View className="mb-4">
                <Text className="text-sm font-bold text-stone-800 mb-1.5">
                  Approving Admin & PIN:
                </Text>
                {admins.length > 0 && (
                  <View className="flex-row flex-wrap gap-2 mb-2.5">
                    {admins.map((admin) => {
                      const isSelected = selectedManagerId === admin.id;
                      return (
                        <Pressable
                          key={admin.id}
                          onPress={() => {
                            setSelectedManagerId(admin.id);
                            setPinError('');
                          }}
                          className={`px-3 py-1.5 rounded-xl border min-h-[36px] justify-center ${
                            isSelected
                              ? 'bg-[#810021] border-[#810021]'
                              : 'bg-stone-50 border-stone-300'
                          }`}
                        >
                          <Text
                            className={`text-xs font-bold ${
                              isSelected ? 'text-white' : 'text-stone-800'
                            }`}
                          >
                            {admin.displayName}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
                <TextInput
                  value={managerPin}
                  onChangeText={(txt) => {
                    setManagerPin(txt);
                    setPinError('');
                  }}
                  keyboardType="number-pad"
                  maxLength={4}
                  secureTextEntry
                  placeholder="••••"
                  placeholderTextColor="#a8a29e"
                  className={`min-h-[48px] border-[1.5px] rounded-xl px-4 text-center text-lg font-bold tracking-widest bg-white ${
                    pinError ? 'border-rose-500' : 'border-stone-300'
                  }`}
                />
                {pinError ? <Text className="text-xs text-rose-600 mt-1">{pinError}</Text> : null}
              </View>
            ) : null}
          </ScrollView>

          {/* Action buttons */}
          <View className="flex-row gap-2.5 pt-2">
            <Pressable
              onPress={handleClose}
              disabled={isSubmitting}
              className={`flex-1 min-h-[48px] py-3 rounded-2xl bg-[#EFECE6] border border-stone-200 items-center justify-center ${
                isSubmitting ? 'opacity-40' : 'active:bg-stone-100'
              }`}
            >
              <Text className="text-base font-bold text-stone-700">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={handleConfirm}
              disabled={isSubmitting}
              className={`flex-1 min-h-[48px] py-3 rounded-2xl bg-[#810021] flex-row items-center justify-center gap-2 ${
                isSubmitting ? 'opacity-70' : 'active:opacity-90'
              } shadow-xs`}
            >
              {isSubmitting ? <ActivityIndicator size="small" color="#F7F5F2" /> : null}
              <Text className="text-base font-extrabold text-white">
                {isSubmitting ? 'Voiding…' : 'Void Item'}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
