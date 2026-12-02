import React, { useState, useEffect } from 'react';
import { View, Text, Pressable } from 'react-native';
import { Clock } from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { AdminModal, AdminNumberInput } from '../../components';
import { adminApi } from '../../../data/admin.api';
import type { OvertimePolicy } from './attendanceOvertimeUtils';

interface OvertimePolicyQuickModalProps {
  visible: boolean;
  onClose: () => void;
  policy: OvertimePolicy;
  onSaved: () => void;
}

export const OvertimePolicyQuickModal: React.FC<OvertimePolicyQuickModalProps> = ({
  visible,
  onClose,
  policy,
  onSaved,
}) => {
  const [stdHours, setStdHours] = useState('9.00');
  const [graceMins, setGraceMins] = useState('15');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setStdHours(String(policy.standardShiftHours));
      setGraceMins(String(policy.graceMinutes));
    }
  }, [visible, policy]);

  const handleSave = async () => {
    const parsedStdHours = parseFloat(stdHours);
    const parsedGraceMins = parseInt(graceMins, 10);

    if (!Number.isFinite(parsedStdHours) || parsedStdHours <= 0) {
      toast.error('Standard shift hours must be greater than 0');
      return;
    }

    setIsSaving(true);
    try {
      await adminApi.updateVenueSettings({
        standard_shift_hours: parsedStdHours,
        overtime_grace_minutes:
          Number.isFinite(parsedGraceMins) && parsedGraceMins >= 0 ? parsedGraceMins : 0,
      });
      toast.success('Shift & overtime time policy updated', { title: 'Policy Saved' });
      onSaved();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update overtime policy');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminModal
      visible={visible}
      onClose={onClose}
      isBusy={isSaving}
      title="Shift & Overtime Time Policy"
      subtitle="Configure standard shift length and overtime grace buffer"
      icon={<Clock size={20} color="#810021" />}
      size="md"
      footer={
        <>
          <Pressable
            onPress={onClose}
            disabled={isSaving}
            className="min-h-[48px] px-5 items-center justify-center rounded-xl bg-stone-100 active:bg-stone-200"
          >
            <Text className="text-base font-semibold text-stone-700">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            disabled={isSaving}
            className="min-h-[48px] px-6 items-center justify-center rounded-xl bg-[#810021] active:opacity-90"
          >
            <Text className="text-base font-bold text-white">
              {isSaving ? 'Saving…' : 'Save Policy'}
            </Text>
          </Pressable>
        </>
      }
    >
      <View className="gap-4">
        <View className="flex-row gap-3">
          <View className="flex-1">
            <AdminNumberInput
              label="Standard Shift Hours"
              mode="decimal"
              value={stdHours}
              onChangeText={setStdHours}
              suffix="hrs"
            />
          </View>
          <View className="flex-1">
            <AdminNumberInput
              label="Grace Period"
              mode="decimal"
              value={graceMins}
              onChangeText={setGraceMins}
              suffix="min"
            />
          </View>
        </View>
      </View>
    </AdminModal>
  );
};
