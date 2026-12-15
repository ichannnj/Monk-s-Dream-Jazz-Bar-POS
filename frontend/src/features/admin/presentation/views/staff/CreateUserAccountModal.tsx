import React, { useState, useEffect } from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import {
  UserCheck,
  Shield,
  KeyRound,
  Mail,
  Phone,
  Briefcase,
  AtSign,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { adminApi, type StaffRoleType } from '../../../data/admin.api';
import { AdminModal } from '../../components/AdminModal';
import { AdminInput } from '../../components/AdminInput';
import { AdminNumberInput } from '../../components/AdminNumberInput';

interface CreateUserAccountModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export const POS_SYSTEM_ROLES: { value: StaffRoleType; label: string; desc: string }[] = [
  {
    value: 'waiter',
    label: 'Waiter & FOH Server',
    desc: 'Floor service, expediting & firing chits',
  },
  { value: 'cashier', label: 'Cashier', desc: 'Billing, tender settlement & drawer' },
  { value: 'station_bar', label: 'Bar Station', desc: 'Cocktail & beverage prep queue' },
  { value: 'station_cafe', label: 'Cafe Station', desc: 'Espresso, coffee & pastry queue' },
  { value: 'station_food', label: 'Kitchen Station', desc: 'Food & culinary prep queue' },
  {
    value: 'accountant',
    label: 'Accountant',
    desc: 'Read-only sales, receipts & DTR attendance audit',
  },
  {
    value: 'owner',
    label: 'Owner',
    desc: 'Read-only sales, receipts & DTR attendance overview',
  },
  { value: 'admin', label: 'Manager / Admin', desc: 'Full back-office & POS oversight' },
];

export const CreateUserAccountModal: React.FC<CreateUserAccountModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<StaffRoleType>('waiter');
  const [jobTitle, setJobTitle] = useState('');
  const [baseDailyRate, setBaseDailyRate] = useState('645.00');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (visible) {
      setDisplayName('');
      setUsername('');
      setPin('');
      setRole('waiter');
      setJobTitle('');
      setBaseDailyRate('645.00');
      setPhone('');
      setEmail('');
      setAdminPassword('');
      setShowAdminPassword(false);
    }
  }, [visible]);

  const handleDisplayNameChange = (val: string) => {
    setDisplayName(val);
    // Auto-suggest username if username hasn't been manually customized heavily
    if (
      !username ||
      username ===
        displayName
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
    ) {
      const suggested = val
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      setUsername(suggested);
    }
  };

  const handlePinChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 4);
    setPin(digitsOnly);
  };

  const handleSubmit = async () => {
    if (!displayName.trim()) {
      toast.error('Full display name is required', { title: 'Validation Error' });
      return;
    }
    if (!username.trim()) {
      toast.error('Staff ID / Username is required for POS login', { title: 'Validation Error' });
      return;
    }
    const isPasswordRole = role === 'admin' || role === 'accountant' || role === 'owner';
    if (role !== 'accountant' && role !== 'owner' && !/^\d{4}$/.test(pin.trim())) {
      toast.error('A 4-digit numeric PIN is required for POS login', {
        title: 'Invalid PIN',
      });
      return;
    }

    if (isPasswordRole && adminPassword.length < 8) {
      toast.error('Back-Office accounts require an initial password of at least 8 characters', {
        title: 'Password Required',
      });
      return;
    }

    const parsedRate = isPasswordRole ? 0 : parseFloat(baseDailyRate);
    if (!isPasswordRole && (isNaN(parsedRate) || parsedRate < 0)) {
      toast.error('Please enter a valid daily shift rate', { title: 'Validation Error' });
      return;
    }

    setIsSubmitting(true);
    try {
      await adminApi.createStaffUser({
        display_name: displayName.trim(),
        username: username.trim(),
        pin: role === 'accountant' || role === 'owner' ? '' : pin.trim(),
        role,
        job_title:
          jobTitle.trim() ||
          (role === 'admin'
            ? 'Administrator'
            : role === 'accountant'
              ? 'Accountant'
              : role === 'owner'
                ? 'Owner'
                : null),
        base_daily_rate: isPasswordRole ? 0 : parsedRate,
        phone: phone.trim() || null,
        email: email.trim() || null,
        password: isPasswordRole ? adminPassword : null,
      });

      toast.success(
        `Created POS user account for ${displayName.trim()} (@${username.trim().toLowerCase()})`,
        { title: 'User Account Created' }
      );
      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err?.message?.includes('duplicate key')
        ? 'That Staff ID / Username is already taken. Please choose another.'
        : err?.message || 'Failed to create staff user account';
      toast.error(msg, { title: 'Creation Failed' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AdminModal
      visible={visible}
      onClose={onClose}
      title="Create POS Staff User Account"
      subtitle="Grant app login credentials (Username + 4-digit PIN) and assign a terminal role"
      icon={<UserCheck size={20} color="#810021" />}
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
              {isSubmitting ? 'Creating Account...' : 'Create User Account'}
            </Text>
          </Pressable>
        </>
      }
    >
      <View className="space-y-4">
        {/* Identity & Login Credentials Banner */}
        <View className="rounded-xl border border-[#E2DED6] bg-[#F5F3EB] p-3.5">
          <Text className="text-base font-bold text-[#1A1617]">
            Operational Staff &amp; Back-Office Account
          </Text>
          <Text className="mt-1 text-base text-[#706864]">
            Operational Staff sign into POS terminals using their Staff ID and 4-digit Staff Login
            PIN. Back-Office Accounts use a password.
          </Text>
        </View>

        <View className="flex-col sm:flex-row gap-4">
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Full Display Name"
              required
              placeholder="e.g. Dizzy (Cashier) or Dizzy Gillespie"
              value={displayName}
              onChangeText={handleDisplayNameChange}
            />
          </View>
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Staff ID / Login Username"
              required
              autoCapitalize="none"
              placeholder="e.g. dizzy_cashier"
              value={username}
              onChangeText={(val) => setUsername(val.toLowerCase().replace(/\s+/g, '_'))}
              leftElement={<AtSign size={16} color="#706864" />}
              helperText="Lowercase letters, numbers, and underscores"
            />
          </View>
        </View>

        <View className="flex-col sm:flex-row gap-4">
          {role !== 'accountant' && role !== 'owner' && (
            <View className="w-full sm:flex-1">
              <AdminInput
                label={
                  role === 'admin' ? '4-Digit Manager Override PIN' : '4-Digit Staff Login PIN'
                }
                required
                keyboardType="number-pad"
                maxLength={4}
                placeholder="e.g. 4321"
                value={pin}
                onChangeText={handlePinChange}
                leftElement={<KeyRound size={16} color="#810021" />}
                helperText={
                  role === 'admin'
                    ? `${pin.length}/4 digits — For Floor POS overrides & supervisor approvals`
                    : `${pin.length}/4 digits — Required for POS login`
                }
              />
            </View>
          )}
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Job Title / Designation (Optional)"
              placeholder="e.g. Head Bartender"
              value={jobTitle}
              onChangeText={setJobTitle}
            />
          </View>
        </View>

        {(role === 'admin' || role === 'accountant' || role === 'owner') && (
          <View className="rounded-xl border border-[#810021]/30 bg-[#F5F3EB] p-3.5 space-y-2">
            <View className="flex-row items-center gap-2">
              <Lock size={16} color="#810021" />
              <Text className="text-base font-bold text-[#1A1617]">
                {role === 'owner'
                  ? 'Initial Owner Password'
                  : role === 'accountant'
                    ? 'Initial Accountant Password'
                    : 'Initial Administrator Password'}{' '}
                <Text className="text-[#9F1239] font-bold">*</Text>
              </Text>
            </View>
            <View className="flex-row items-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] px-3.5 min-h-[48px]">
              <TextInput
                value={adminPassword}
                onChangeText={setAdminPassword}
                placeholder="Minimum 8 characters (e.g. MonksDream9999!)"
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
            <Text className="text-base font-medium text-[#706864]">
              Required for signing in to the Back-Office console. Stored as Blowfish bcrypt hash.
            </Text>
          </View>
        )}

        {/* System Role Selector */}
        <View>
          <View className="mb-2 flex-row items-center">
            <Shield size={16} color="#1A1617" />
            <Text className="ml-1.5 text-base font-semibold text-[#1A1617]">
              System Terminal Role <Text className="text-[#9F1239] font-bold">*</Text>
            </Text>
          </View>
          <View className="flex-row flex-wrap gap-2.5">
            {POS_SYSTEM_ROLES.map((item) => {
              const isSelected = role === item.value;
              return (
                <Pressable
                  key={item.value}
                  onPress={() => setRole(item.value)}
                  className={`min-w-[150px] min-h-[48px] flex-1 rounded-xl border p-3.5 ${
                    isSelected
                      ? 'border-[#810021] bg-[#F5F3EB]'
                      : 'border-[#E2DED6] bg-[#F5F3EB] active:opacity-85'
                  }`}
                >
                  <View className="flex-row items-center justify-between">
                    <Text
                      className={`text-base font-bold ${
                        isSelected ? 'text-[#810021]' : 'text-[#1A1617]'
                      }`}
                    >
                      {item.label}
                    </Text>
                    <View
                      className={`h-4 w-4 rounded-full border items-center justify-center ${
                        isSelected
                          ? 'border-[#810021] bg-[#810021]'
                          : 'border-[#E2DED6] bg-[#F5F3EB]'
                      }`}
                    >
                      {isSelected && <View className="h-1.5 w-1.5 rounded-full bg-[#F5F3EB]" />}
                    </View>
                  </View>
                  <Text className="mt-1 text-base text-[#706864]">{item.desc}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Custom Job Title & Contact Info */}
        <AdminInput
          label="Custom Job Title / Designation (Optional)"
          placeholder="e.g. Lead Mixologist, Senior Floor Server, Night Manager"
          value={jobTitle}
          onChangeText={setJobTitle}
          leftElement={<Briefcase size={16} color="#78716c" />}
        />

        <View className="flex-col sm:flex-row gap-4">
          <View className="w-full sm:flex-1">
            <AdminInput
              label="Contact Phone"
              placeholder="+63 917 000 0000"
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
              leftElement={<Phone size={16} color="#78716c" />}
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
              leftElement={<Mail size={16} color="#78716c" />}
            />
          </View>
        </View>
      </View>
    </AdminModal>
  );
};
