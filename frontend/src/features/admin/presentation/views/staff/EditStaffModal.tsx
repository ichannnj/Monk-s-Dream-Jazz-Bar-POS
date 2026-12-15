import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { authApi } from '../../../../auth/data/auth.api';
import {
  Edit3,
  Shield,
  Briefcase,
  Phone,
  Mail,
  AtSign,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { adminApi, type StaffMemberAdmin, type StaffRoleType } from '../../../data/admin.api';
import { AdminModal } from '../../components/AdminModal';
import { AdminInput } from '../../components/AdminInput';
import { AdminNumberInput } from '../../components/AdminNumberInput';
import { POS_SYSTEM_ROLES } from './CreateUserAccountModal';
import { VENUE_STAFF_PRESETS } from './CreateNonWorkflowStaffModal';

interface EditStaffModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
  staff: StaffMemberAdmin | null;
}

export const EditStaffModal: React.FC<EditStaffModalProps> = ({
  visible,
  onClose,
  onSuccess,
  staff,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [role, setRole] = useState<StaffRoleType>('waiter');
  const [jobTitle, setJobTitle] = useState('');
  const [baseDailyRate, setBaseDailyRate] = useState('645.00');
  const [overtimeRateOverride, setOvertimeRateOverride] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isAdmin = staff?.role === 'admin';
  const isAccountant = staff?.role === 'accountant';
  const isOwner = staff?.role === 'owner';
  const isPasswordRole = isAdmin || isAccountant || isOwner;

  useEffect(() => {
    if (staff && visible) {
      setDisplayName(staff.display_name || '');
      setUsername(staff.username || '');
      setRole((staff.role as StaffRoleType) || 'waiter');
      setJobTitle(staff.job_title || '');
      setBaseDailyRate(isPasswordRole ? '0.00' : Number(staff.base_daily_rate ?? 645).toFixed(2));
      setOvertimeRateOverride(
        !isPasswordRole && staff.overtime_hourly_rate_override != null
          ? Number(staff.overtime_hourly_rate_override).toFixed(2)
          : ''
      );
      setPhone(staff.phone || '');
      setEmail(staff.email || '');
      setIsActive(staff.is_active ?? true);
      setAdminPassword('');
      setShowAdminPassword(false);
    }
  }, [staff, visible]);

  const handleSubmit = async () => {
    if (!staff) return;
    if (!displayName.trim()) {
      toast.error('Full display name is required', { title: 'Validation Error' });
      return;
    }

    const parsedRate = isPasswordRole ? 0 : parseFloat(baseDailyRate);
    if (!isPasswordRole && (isNaN(parsedRate) || parsedRate < 0)) {
      toast.error('Please enter a valid daily shift rate', { title: 'Validation Error' });
      return;
    }

    if (isPasswordRole && adminPassword.trim().length > 0 && adminPassword.trim().length < 8) {
      toast.error('New password must be at least 8 characters long', {
        title: 'Password Too Short',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await adminApi.updateStaffMember(staff.id, {
        display_name: displayName.trim(),
        username: username.trim() || staff.username,
        role: staff.is_workflow_staff
          ? isPasswordRole
            ? (staff.role as StaffRoleType)
            : role
          : (staff.role as StaffRoleType),
        job_title: jobTitle.trim() || null,
        base_daily_rate: isPasswordRole ? 0 : parsedRate,
        overtime_hourly_rate_override:
          isPasswordRole || !overtimeRateOverride.trim()
            ? null
            : Math.max(0, parseFloat(overtimeRateOverride) || 0),
        phone: phone.trim() || null,
        email: email.trim() || null,
        is_active: isActive,
      });

      if (isPasswordRole && adminPassword.trim().length >= 8) {
        await adminApi.resetAdminPassword(staff.id, adminPassword.trim());
      }

      toast.success(`Updated profile for ${displayName.trim()}`, {
        title: 'Staff Profile Saved',
      });
      onSuccess();
      onClose();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update staff profile', {
        title: 'Update Error',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!staff) return null;

  return (
    <AdminModal
      visible={visible}
      onClose={onClose}
      title={`Edit Profile: ${staff.display_name}`}
      subtitle={
        staff.is_workflow_staff
          ? 'POS App User Account — Edit role, rate, and contact details'
          : 'Venue Personnel (Non-User) — Edit designation, rate, and contact details'
      }
      icon={<Edit3 size={20} color="#810021" />}
      size="lg"
      footer={
        <>
          <Pressable
            onPress={onClose}
            disabled={isSubmitting}
            className="min-h-[48px] px-5 items-center justify-center rounded-xl border border-stone-200 bg-[#F5F3EB] active:bg-stone-50"
          >
            <Text className="text-base font-bold text-stone-600">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSubmit}
            disabled={isSubmitting}
            className={`min-h-[48px] px-6 items-center justify-center rounded-xl bg-[#810021] active:opacity-90 ${
              isSubmitting ? 'opacity-50' : ''
            }`}
          >
            <Text className="text-base font-bold text-white">
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </Text>
          </Pressable>
        </>
      }
    >
      <View className="space-y-4">
        <View className="flex-col sm:flex-row gap-4">
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Full Display Name"
              required
              value={displayName}
              onChangeText={setDisplayName}
            />
          </View>
          <View className="w-full sm:flex-1">
            <AdminInput
              label={staff.is_workflow_staff ? 'Staff ID / Username' : 'Staff Reference ID'}
              required
              autoCapitalize="none"
              value={username}
              onChangeText={(val) => setUsername(val.toLowerCase().replace(/\s+/g, '_'))}
              leftElement={<AtSign size={16} color="#78716c" />}
            />
          </View>
        </View>

        {isPasswordRole ? (
          <View className="rounded-xl border border-[#810021]/30 bg-[#F5F3EB] p-3.5">
            <View className="flex-row items-center gap-2">
              <Shield size={16} color="#810021" />
              <Text className="text-base font-bold text-[#810021]">
                Back-Office Account:{' '}
                {isOwner
                  ? 'Owner (Read-Only Overview)'
                  : isAccountant
                    ? 'Accountant (Read-Only Audit)'
                    : 'Administrator / Manager'}
              </Text>
            </View>
            <Text className="mt-1 text-base text-[#706864]">
              {isOwner
                ? 'Scoped Back-Office Account for read-only Sales, Receipts, and Daily Time Record (DTR) overview. Role is locked.'
                : isAccountant
                  ? 'Scoped Back-Office Account for Sales, Receipts, and Daily Time Record (DTR) audit. Role is locked.'
                  : 'Privileged Back-Office Account with management and supervisor oversight. Role is locked.'}
            </Text>
          </View>
        ) : staff.is_workflow_staff ? (
          <View>
            <View className="mb-2 flex-row items-center">
              <Shield size={16} color="#1A1617" />
              <Text className="ml-1.5 text-base font-semibold text-[#1A1617]">
                Operational Staff Role
              </Text>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {POS_SYSTEM_ROLES.filter(
                (item) =>
                  item.value !== 'admin' && item.value !== 'accountant' && item.value !== 'owner'
              ).map((item) => {
                const isSelected = role === item.value;
                return (
                  <Pressable
                    key={item.value}
                    onPress={() => setRole(item.value)}
                    className={`min-h-[48px] items-center justify-center rounded-xl border px-4 ${
                      isSelected
                        ? 'border-[#810021] bg-[#F5F3EB]'
                        : 'border-[#E2DED6] bg-[#F5F3EB] active:opacity-85'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-[#810021]' : 'text-[#1A1617]'
                      }`}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : (
          <View>
            <Text className="mb-2 text-base font-semibold text-[#1A1617]">
              Quick Select Venue Designation
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {VENUE_STAFF_PRESETS.map((preset) => {
                const isSelected = jobTitle.toLowerCase() === preset.toLowerCase();
                return (
                  <Pressable
                    key={preset}
                    onPress={() => setJobTitle(preset)}
                    className={`min-h-[48px] items-center justify-center rounded-xl border px-4 ${
                      isSelected
                        ? 'border-[#810021] bg-[#810021]'
                        : 'border-[#E2DED6] bg-[#F5F3EB] active:opacity-85'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-white' : 'text-[#1A1617]'
                      }`}
                    >
                      {preset}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        <AdminInput
          label="Job Title / Designation"
          placeholder="e.g. Head Bartender, Dishwasher, Sound Tech"
          value={jobTitle}
          onChangeText={setJobTitle}
          leftElement={<Briefcase size={16} color="#706864" />}
        />

        {/* Back-Office Password Reset Section */}
        {isPasswordRole && (
          <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 space-y-2">
            <View className="flex-row items-center gap-2">
              <Lock size={16} color="#810021" />
              <Text className="text-base font-bold text-[#1A1617]">
                Reset {isOwner ? 'Owner' : isAccountant ? 'Accountant' : 'Administrator'} Password
                (Optional)
              </Text>
            </View>
            <View className="flex-row items-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] px-3.5 min-h-[48px]">
              <TextInput
                value={adminPassword}
                onChangeText={setAdminPassword}
                placeholder="Leave blank to keep unchanged, or min 8 chars"
                placeholderTextColor="#706864"
                secureTextEntry={!showAdminPassword}
                autoCapitalize="none"
                style={{ fontSize: 16, flex: 1, color: '#1A1617' }}
              />
              <Pressable
                onPress={() => setShowAdminPassword(!showAdminPassword)}
                className="min-h-[48px] min-w-[48px] items-center justify-center"
              >
                {showAdminPassword ? (
                  <EyeOff size={18} color="#706864" />
                ) : (
                  <Eye size={18} color="#706864" />
                )}
              </Pressable>
            </View>
            <Text className="text-base text-[#706864]">
              Enter at least 8 characters to rotate this Back-Office Account password.
            </Text>
          </View>
        )}

        <View className="flex-col sm:flex-row gap-4">
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Contact Phone"
              placeholder="+63 917 000 0000"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              leftElement={<Phone size={16} color="#706864" />}
            />
          </View>
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Email Address"
              placeholder="staff@monksdream.com"
              keyboardType="email-address"
              autoCapitalize="none"
              value={email}
              onChangeText={setEmail}
              leftElement={<Mail size={16} color="#706864" />}
            />
          </View>
        </View>

        {/* Active / Inactive Toggle */}
        <View className="flex-row items-center justify-between rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5 gap-3">
          <View className="flex-1">
            <Text className="text-base font-bold text-[#1A1617]">Active Roster Status</Text>
            <Text className="text-base text-[#706864]">
              Inactive staff are hidden from active shift logins while preserving historical DTR
              records.
            </Text>
          </View>
          <Pressable
            onPress={() => setIsActive(!isActive)}
            className={`min-h-[48px] items-center justify-center rounded-xl px-4 ${
              isActive ? 'bg-[#1F7A4C]' : 'bg-[#706864]'
            }`}
          >
            <Text className="text-base font-bold text-white">
              {isActive ? 'Active' : 'Inactive'}
            </Text>
          </Pressable>
        </View>

        <View className="flex-row items-center justify-between pt-3 border-t border-[#E2DED6] gap-3">
          <View className="flex-1">
            <Text className="text-base font-semibold text-[#1A1617]">Login Lockout</Text>
            <Text className="text-base text-[#706864]">
              Clear failed-attempt throttling for this account.
            </Text>
          </View>
          <Pressable
            onPress={async () => {
              const res = await authApi.unlockAccount(staff.id);
              if (res.success) {
                toast.success(`Account unlocked for ${staff.display_name}.`, {
                  title: 'Account Unlocked',
                });
              } else {
                toast.error(res.error || 'Failed to unlock account.');
              }
            }}
            className="min-h-[48px] px-4 items-center justify-center rounded-xl bg-[#810021] active:opacity-85"
          >
            <Text className="text-base font-bold text-white">Unlock Account</Text>
          </Pressable>
        </View>
      </View>
    </AdminModal>
  );
};
