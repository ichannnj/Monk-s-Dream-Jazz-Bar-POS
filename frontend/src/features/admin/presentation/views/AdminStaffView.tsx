import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, ScrollView, Platform } from 'react-native';
import {
  Users,
  UserPlus,
  Search,
  Edit3,
  KeyRound,
  Power,
  Trash2,
  ExternalLink,
  Clock,
  Shield,
  Briefcase,
} from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { adminApi, type StaffMemberAdmin } from '../../data/admin.api';
import { AdminInput } from '../components';
import { AdminModal } from '../components/AdminModal';
import { CreateUserAccountModal } from './staff/CreateUserAccountModal';
import { CreateNonWorkflowStaffModal } from './staff/CreateNonWorkflowStaffModal';
import { EditStaffModal } from './staff/EditStaffModal';
import { ResetPinModal } from './staff/ResetPinModal';
import {
  PosDropdown,
  PosDropdownOption,
  realtimeGateway,
  useWindowVisibilitySync,
} from '@/features/shared';

interface AdminStaffViewProps {
  onRefresh?: () => void;
  onNavigateToAttendance?: () => void;
}

type DirectoryFilter = 'all' | 'pos_users' | 'non_users' | 'inactive';

const ROLE_LABELS: Record<string, string> = {
  admin: 'Admin / Manager',
  accountant: 'Accountant',
  owner: 'Owner',
  cashier: 'Cashier',
  waiter: 'Waiter',
  station_bar: 'Bar Station',
  station_cafe: 'Cafe Station',
  station_food: 'Kitchen Station',
  printer_station: 'Printer Service',
};

export const AdminStaffView: React.FC<AdminStaffViewProps> = ({
  onRefresh,
  onNavigateToAttendance,
}) => {
  const [staffList, setStaffList] = useState<StaffMemberAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [directoryFilter, setDirectoryFilter] = useState<DirectoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [showCreateUserModal, setShowCreateUserModal] = useState(false);
  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMemberAdmin | null>(null);
  const [resetPinStaff, setResetPinStaff] = useState<StaffMemberAdmin | null>(null);
  const [deletingStaff, setDeletingStaff] = useState<StaffMemberAdmin | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadStaff = async () => {
    setIsLoading(true);
    try {
      const data = await adminApi.getStaffRoster();
      setStaffList(data);
    } catch (e) {
      console.warn('Failed to load staff roster:', e);
      toast.error('Failed to load staff roster', { title: 'Network Notice' });
    } finally {
      setIsLoading(false);
    }
  };

  // Auto-refresh when tab/screen is focused
  useWindowVisibilitySync(loadStaff);

  useEffect(() => {
    loadStaff();

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loadStaff();
    }, 60000);

    const unsub = realtimeGateway.subscribeGlobalPOSRealtime({
      onUserChange: () => loadStaff(),
      onAttendanceChange: () => loadStaff(),
      onPosSyncNeeded: () => loadStaff(),
    });

    return () => {
      clearInterval(interval);
      unsub();
    };
  }, []);

  const handleToggleActiveStatus = async (member: StaffMemberAdmin) => {
    try {
      await adminApi.updateStaffMember(member.id, {
        is_active: !member.is_active,
      });
      realtimeGateway.broadcastPosSync('staff_status_toggled');
      toast.success(
        `${member.display_name} has been ${member.is_active ? 'deactivated' : 'reactivated'}.`,
        { title: 'Staff Status' }
      );
      loadStaff();
      onRefresh?.();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update active status', { title: 'Error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingStaff) return;
    setIsDeleting(true);
    try {
      await adminApi.deleteStaffMember(deletingStaff.id);
      toast.success(`${deletingStaff.display_name} has been deleted.`, {
        title: 'Staff Deleted',
      });
      setDeletingStaff(null);
      loadStaff();
      onRefresh?.();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete staff member', { title: 'Delete Error' });
    } finally {
      setIsDeleting(false);
    }
  };

  const filteredStaff = useMemo(() => {
    return staffList.filter((s) => {
      if (directoryFilter === 'pos_users' && !s.is_workflow_staff) return false;
      if (directoryFilter === 'non_users' && s.is_workflow_staff) return false;
      if (directoryFilter === 'inactive' && s.is_active) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = s.display_name?.toLowerCase().includes(q);
        const matchUsername = s.username?.toLowerCase().includes(q);
        const matchRole = s.role?.toLowerCase().includes(q);
        const matchJobTitle = s.job_title?.toLowerCase().includes(q);
        return matchName || matchUsername || matchRole || matchJobTitle;
      }
      return true;
    });
  }, [staffList, directoryFilter, searchQuery]);

  const counts = useMemo(() => {
    const activeAll = staffList.filter((s) => s.is_active).length;
    const posUsers = staffList.filter((s) => s.is_active && s.is_workflow_staff).length;
    const nonUsers = staffList.filter((s) => s.is_active && !s.is_workflow_staff).length;
    const inactive = staffList.filter((s) => !s.is_active).length;
    return { activeAll, posUsers, nonUsers, inactive };
  }, [staffList]);

  const directoryFilterOptions: PosDropdownOption<DirectoryFilter>[] = [
    { value: 'all', label: `All Staff (${counts.activeAll})`, icon: Users },
    { value: 'pos_users', label: `Operational Staff (${counts.posUsers})`, icon: Shield },
    { value: 'non_users', label: `Support Personnel (${counts.nonUsers})`, icon: Briefcase },
    { value: 'inactive', label: `Inactive (${counts.inactive})`, icon: Users },
  ];

  const createStaffActions: PosDropdownOption<'create_user' | 'create_staff'>[] = [
    {
      value: 'create_user',
      label: 'New Operational Staff / Back-Office',
      description: 'Cashiers, Waiters, Baristas, Chefs, Back-Office Accounts with station logins',
      icon: Shield,
    },
    {
      value: 'create_staff',
      label: 'New Support Personnel',
      description: 'Dishwashers, Security, Sound Techs, Cleaners with Staff Login PINs',
      icon: Briefcase,
    },
  ];

  return (
    <ScrollView className="flex-1 min-w-0 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
      <View className="w-full min-w-0 max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* Header Bar */}
        <View className="mb-4 flex-col md:flex-row md:items-center justify-between gap-3">
          <View className="flex-row flex-wrap items-center gap-2.5">
            <Text className="hidden md:block text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
              Staff Roster
            </Text>
            <View className="rounded-full bg-[#F5F3EB] border border-[#D8D2C5] px-3 py-1">
              <Text
                className="text-base font-bold text-[#1A1617]"
                style={{ fontVariant: ['tabular-nums'] }}
              >
                {counts.activeAll} Active
              </Text>
            </View>
          </View>

          {/* Action Shortcuts */}
          <View className="flex-row flex-wrap items-center gap-2">
            {Platform.OS === 'web' && (
              <Pressable
                onPress={() => window.open('?mode=timeclock', '_blank', 'noopener,noreferrer')}
                className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
                accessibilityLabel="Launch Timeclock Kiosk in new tab"
              >
                <ExternalLink size={16} color="#810021" />
                <Text className="ml-2 text-base font-bold text-[#810021]">Timeclock ↗</Text>
              </Pressable>
            )}

            {onNavigateToAttendance && (
              <Pressable
                onPress={onNavigateToAttendance}
                className="flex-1 sm:flex-none min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85"
                accessibilityLabel="Go to Daily Time Record"
              >
                <Clock size={16} color="#1A1617" />
                <Text className="ml-2 text-base font-bold text-[#1A1617]">DTR →</Text>
              </Pressable>
            )}

            <PosDropdown
              mode="action"
              options={createStaffActions}
              onChange={(act) => {
                if (act === 'create_user') setShowCreateUserModal(true);
                else setShowCreateStaffModal(true);
              }}
              triggerLabel="Add Staff"
              triggerIcon={UserPlus}
              variant="wine"
              sheetTitle="Add Team Member"
              className="w-full sm:w-auto min-w-[140px]"
            />
          </View>
        </View>

        {/* Streamlined Search & Filter Row (Directly on canvas, zero wrapper box) */}
        <View className="mb-4 flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <PosDropdown
            options={directoryFilterOptions}
            value={directoryFilter}
            onChange={setDirectoryFilter}
            prefixLabel="Filter:"
            sheetTitle="Filter Staff Directory"
            className="w-full sm:w-64"
          />

          <View className="w-full sm:flex-1 min-w-0">
            <AdminInput
              placeholder="Search by name, role, @username..."
              value={searchQuery}
              onChangeText={setSearchQuery}
              leftElement={<Search size={18} color="#706864" />}
            />
          </View>
        </View>

        {/* Stacked Ledger Staff Directory */}
        <View className="rounded-2xl border border-[#D8D2C5] bg-[#F5F3EB] px-4 py-1 sm:px-5">
          {filteredStaff.length === 0 ? (
            <View className="py-12 items-center justify-center">
              <Users size={36} color="#706864" />
              <Text className="mt-3 text-lg font-bold text-[#1A1617]">No staff found</Text>
              <Text className="mt-1 text-base text-[#706864] text-center">
                Try adjusting your filter or search terms.
              </Text>
            </View>
          ) : (
            <View className="divide-y divide-[#D8D2C5]">
              {filteredStaff.map((member) => {
                const isPosUser = member.is_workflow_staff;
                const isBackOffice =
                  member.role === 'admin' ||
                  member.role === 'accountant' ||
                  member.role === 'owner';
                const isAdmin = member.role === 'admin';
                const roleDisplay = isPosUser
                  ? ROLE_LABELS[member.role] || member.role
                  : member.job_title || 'Support Personnel';
                const accountTierLabel = isBackOffice
                  ? 'Back-Office Account'
                  : isPosUser
                    ? 'Operational Staff'
                    : 'Support Personnel';

                const initials =
                  (member.display_name || '')
                    .split(' ')
                    .filter(Boolean)
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')
                    .toUpperCase() || 'MD';

                return (
                  <View
                    key={member.id}
                    className={`flex-col md:flex-row md:items-center justify-between py-4 gap-3 ${
                      member.is_active ? '' : 'opacity-70'
                    }`}
                  >
                    {/* Left: Identity & Metadata */}
                    <View className="flex-row items-start sm:items-center gap-3 flex-1 min-w-0">
                      <View
                        className={`h-12 w-12 items-center justify-center rounded-xl border shrink-0 ${
                          isAdmin
                            ? 'bg-[#810021] border-[#810021]'
                            : isPosUser
                              ? 'bg-[#1A1617] border-[#1A1617]'
                              : 'bg-[#EAE6DA] border-[#D8D2C5]'
                        }`}
                      >
                        <Text
                          className={`text-base font-bold ${
                            isAdmin || isPosUser ? 'text-[#F5F3EB]' : 'text-[#1A1617]'
                          }`}
                        >
                          {initials}
                        </Text>
                      </View>

                      <View className="flex-1 min-w-0">
                        <View className="flex-row flex-wrap items-center gap-2">
                          <Text className="text-base font-bold text-[#1A1617]">
                            {member.display_name}
                          </Text>

                          <View
                            className={`rounded-full px-2.5 py-0.5 border ${
                              isAdmin
                                ? 'bg-[#F5F3EB] border-[#810021]/40'
                                : 'bg-[#F5F3EB] border-[#E2DED6]'
                            }`}
                          >
                            <Text
                              className={`text-base font-semibold ${
                                isAdmin ? 'text-[#810021]' : 'text-[#1A1617]'
                              }`}
                            >
                              {roleDisplay}
                            </Text>
                          </View>

                          <View className="rounded-full bg-[#EAE6DA] border border-[#E2DED6] px-2.5 py-0.5">
                            <Text className="text-base font-medium text-[#706864]">
                              {accountTierLabel}
                            </Text>
                          </View>

                          {!member.is_active && (
                            <View className="rounded-full bg-[#EAE6DA] border border-[#E2DED6] px-2.5 py-0.5">
                              <Text className="text-base font-bold text-[#706864]">Inactive</Text>
                            </View>
                          )}
                        </View>

                        <Text className="text-base text-[#706864] mt-1">
                          @{member.username}
                          {member.phone ? ` · ${member.phone}` : ''}
                        </Text>
                      </View>
                    </View>

                    {/* Right: Quick Actions */}
                    <View className="flex-row items-center justify-between md:justify-end gap-2 pt-2.5 md:pt-0 border-t border-[#D8D2C5]/60 md:border-t-0">
                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => setEditingStaff(member)}
                          className="min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60"
                        >
                          <Edit3 size={16} color="#1A1617" />
                          <Text className="ml-1.5 text-base font-semibold text-[#1A1617]">
                            Edit
                          </Text>
                        </Pressable>

                        {member.role !== 'accountant' && member.role !== 'owner' && (
                          <Pressable
                            onPress={() => setResetPinStaff(member)}
                            className="min-h-[48px] px-4 flex-row items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60"
                            accessibilityLabel={
                              isAdmin
                                ? `Reset Manager Override PIN for ${member.display_name}`
                                : `Reset Staff Login PIN for ${member.display_name}`
                            }
                          >
                            <KeyRound size={16} color="#810021" />
                            <Text className="ml-1.5 text-base font-semibold text-[#810021]">
                              PIN
                            </Text>
                          </Pressable>
                        )}
                      </View>

                      <Pressable
                        onPress={() => handleToggleActiveStatus(member)}
                        className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60"
                        accessibilityLabel={
                          member.is_active ? 'Deactivate staff' : 'Activate staff'
                        }
                      >
                        <Power size={18} color={member.is_active ? '#706864' : '#810021'} />
                      </Pressable>

                      <Pressable
                        onPress={() => setDeletingStaff(member)}
                        className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#810021]/10"
                        accessibilityLabel={`Delete ${member.display_name}`}
                      >
                        <Trash2 size={18} color="#810021" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>

        {/* Modals */}
        <CreateUserAccountModal
          visible={showCreateUserModal}
          onClose={() => setShowCreateUserModal(false)}
          onSuccess={() => {
            loadStaff();
            onRefresh?.();
          }}
        />

        <CreateNonWorkflowStaffModal
          visible={showCreateStaffModal}
          onClose={() => setShowCreateStaffModal(false)}
          onSuccess={() => {
            loadStaff();
            onRefresh?.();
          }}
        />

        {editingStaff && (
          <EditStaffModal
            visible={!!editingStaff}
            staff={editingStaff}
            onClose={() => setEditingStaff(null)}
            onSuccess={() => {
              loadStaff();
              onRefresh?.();
            }}
          />
        )}

        {resetPinStaff && (
          <ResetPinModal
            visible={!!resetPinStaff}
            staff={resetPinStaff}
            onClose={() => setResetPinStaff(null)}
            onSuccess={() => {
              loadStaff();
              onRefresh?.();
            }}
          />
        )}

        {deletingStaff && (
          <AdminModal
            visible={!!deletingStaff}
            onClose={() => !isDeleting && setDeletingStaff(null)}
            title="Delete Staff Member"
            subtitle={`@${deletingStaff.username}`}
          >
            <View className="gap-5">
              <Text className="text-base text-[#1A1617] leading-relaxed">
                Are you sure you want to permanently delete{' '}
                <Text className="font-bold">{deletingStaff.display_name}</Text>? This action cannot
                be undone.
              </Text>

              <View className="flex-row items-center justify-end gap-3 pt-2">
                <Pressable
                  onPress={() => setDeletingStaff(null)}
                  disabled={isDeleting}
                  className="min-h-[48px] px-5 items-center justify-center rounded-xl border border-[#D8D2C5] bg-transparent active:bg-[#EAE6DA]/60"
                >
                  <Text className="text-base font-semibold text-[#1A1617]">Cancel</Text>
                </Pressable>

                <Pressable
                  onPress={handleConfirmDelete}
                  disabled={isDeleting}
                  className="min-h-[48px] px-5 items-center justify-center rounded-xl bg-[#810021] active:opacity-85 disabled:opacity-50"
                >
                  <Text className="text-base font-semibold text-[#F5F3EB]">
                    {isDeleting ? 'Deleting...' : 'Delete'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </AdminModal>
        )}
      </View>
    </ScrollView>
  );
};
