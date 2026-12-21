import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import {
  LayoutGrid,
  Plus,
  Edit,
  Trash2,
  X,
  Users,
  Coffee,
  Wine,
  CheckCircle,
  Unlock,
} from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import {
  ConfirmationModal,
  PosDropdown,
  PosDropdownOption,
  realtimeGateway,
  useWindowVisibilitySync,
} from '@/features/shared';
import { adminApi, type TableAdmin } from '../../data/admin.api';
import { AdminModal, AdminInput, AdminNumberInput } from '../components';

type ZoneFilterType = 'ALL' | 'CAFE_AREA' | 'BAR_AREA';
type StatusFilterType = 'ALL' | 'AVAILABLE' | 'OCCUPIED';

export const AdminTableLayoutView: React.FC = () => {
  const [tables, setTables] = useState<TableAdmin[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [zoneFilter, setZoneFilter] = useState<ZoneFilterType>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState<TableAdmin | null>(null);
  const [tableToRelease, setTableToRelease] = useState<TableAdmin | null>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [zone, setZone] = useState<'CAFE_AREA' | 'BAR_AREA'>('CAFE_AREA');
  const [capacity, setCapacity] = useState('4');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadTables = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await adminApi.getTables();
      setTables(data);
    } catch {
      toast.error('Failed to load table floor plan', { title: 'Load Error' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleConfirmRelease = async () => {
    if (!tableToRelease) return;
    try {
      await adminApi.releaseTable(tableToRelease.id);
      toast.success(`Table "${tableToRelease.table_number}" released and marked Available.`, {
        title: 'Table Released',
      });
      setTableToRelease(null);
      loadTables();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to release table', { title: 'Release Error' });
    }
  };

  // Instant auto-fetch when window/tab is focused or tablet screen wakes up
  useWindowVisibilitySync(loadTables);

  useEffect(() => {
    loadTables();

    // 60-second silent background self-healing heartbeat
    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loadTables();
    }, 60000);

    // Instant Realtime WebSocket CDC subscription
    const unsub = realtimeGateway.subscribeGlobalPOSRealtime({
      onTableChange: () => {
        loadTables();
      },
      onPosSyncNeeded: () => {
        loadTables();
      },
    });

    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [loadTables]);

  const handleOpenAdd = () => {
    setEditingTable(null);
    setTableNumber(`T-${(tables.length + 1).toString().padStart(2, '0')}`);
    setZone('CAFE_AREA');
    setCapacity('4');
    setIsModalOpen(true);
  };

  const handleOpenEdit = (table: TableAdmin) => {
    setEditingTable(table);
    setTableNumber(table.table_number);
    setZone(table.zone);
    setCapacity(table.capacity.toString());
    setIsModalOpen(true);
  };

  const handleDelete = async (table: TableAdmin) => {
    if (table.is_occupied) {
      toast.error('Cannot delete an occupied table with an active tab', { title: 'Delete Error' });
      return;
    }
    try {
      await adminApi.deleteTable(table.id);
      toast.success(`Removed table "${table.table_number}"`, { title: 'Table Deleted' });
      loadTables();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to delete table', { title: 'Delete Error' });
    }
  };

  const handleSubmit = async () => {
    if (!tableNumber.trim()) {
      toast.error('Table number / identifier is required', { title: 'Validation Error' });
      return;
    }
    const capNum = parseInt(capacity, 10) || 2;

    setIsSubmitting(true);
    try {
      if (editingTable) {
        await adminApi.updateTable(editingTable.id, {
          table_number: tableNumber.trim(),
          zone,
          capacity: capNum,
        });
        toast.success(`Updated table "${tableNumber}"`, { title: 'Table Saved' });
      } else {
        await adminApi.createTable({
          table_number: tableNumber.trim(),
          zone,
          capacity: capNum,
        });
        toast.success(`Created table "${tableNumber}"`, { title: 'Table Added' });
      }
      setIsModalOpen(false);
      loadTables();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save table', { title: 'Error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredTables = tables.filter((t) => {
    if (zoneFilter !== 'ALL' && t.zone !== zoneFilter) return false;
    if (statusFilter === 'AVAILABLE' && t.is_occupied) return false;
    if (statusFilter === 'OCCUPIED' && !t.is_occupied) return false;
    return true;
  });

  const cafeTables = filteredTables.filter((t) => t.zone === 'CAFE_AREA');
  const barTables = filteredTables.filter((t) => t.zone === 'BAR_AREA');

  const zoneOptions: PosDropdownOption<ZoneFilterType>[] = [
    {
      value: 'ALL',
      label: 'All Floor Zones',
      badge: tables.length,
      icon: LayoutGrid,
    },
    {
      value: 'CAFE_AREA',
      label: 'Cafe Area',
      badge: tables.filter((t) => t.zone === 'CAFE_AREA').length,
      icon: Coffee,
    },
    {
      value: 'BAR_AREA',
      label: 'Music Lounge',
      badge: tables.filter((t) => t.zone === 'BAR_AREA').length,
      icon: Wine,
    },
  ];

  const statusOptions: PosDropdownOption<StatusFilterType>[] = [
    { value: 'ALL', label: 'All Statuses', badge: tables.length },
    {
      value: 'AVAILABLE',
      label: 'Available',
      badge: tables.filter((t) => !t.is_occupied).length,
      dotColor: '#706864',
    },
    {
      value: 'OCCUPIED',
      label: 'Occupied',
      badge: tables.filter((t) => t.is_occupied).length,
      dotColor: '#810021',
    },
  ];

  const renderTableCard = (t: TableAdmin) => (
    <View
      key={t.id}
      className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 justify-between"
    >
      <View>
        <View className="flex-row items-center justify-between gap-2 mb-2">
          <Text className="text-lg font-bold uppercase text-[#1A1617]">{t.table_number}</Text>
          <View
            className={`px-3 py-1 rounded-full border ${
              t.is_occupied ? 'bg-[#F5F3EB] border-[#810021]/40' : 'bg-[#F5F3EB] border-[#E2DED6]'
            }`}
          >
            <Text
              className={`text-base font-semibold ${
                t.is_occupied ? 'text-[#810021]' : 'text-[#706864]'
              }`}
            >
              {t.is_occupied ? 'Occupied' : 'Free'}
            </Text>
          </View>
        </View>
        <View className="flex-row items-center gap-2">
          <Users size={16} color="#706864" />
          <Text
            className="text-base font-medium text-[#706864]"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {t.capacity} Seats
          </Text>
        </View>
      </View>

      <View className="flex-row items-center justify-end gap-2 mt-4 pt-3 border-t border-[#E2DED6]">
        {t.is_occupied && (
          <Pressable
            onPress={() => setTableToRelease(t)}
            className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85"
            accessibilityLabel={`Release table ${t.table_number}`}
          >
            <Unlock size={18} color="#810021" />
          </Pressable>
        )}
        <Pressable
          onPress={() => handleOpenEdit(t)}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85"
          accessibilityLabel={`Edit table ${t.table_number}`}
        >
          <Edit size={18} color="#1A1617" />
        </Pressable>
        <Pressable
          onPress={() => handleDelete(t)}
          className="min-h-[48px] min-w-[48px] items-center justify-center rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85"
          accessibilityLabel={`Delete table ${t.table_number}`}
        >
          <Trash2 size={18} color="#706864" />
        </Pressable>
      </View>
    </View>
  );

  return (
    <ScrollView className="flex-1 min-w-0 bg-[#EAE6DA]" showsVerticalScrollIndicator={false}>
      <View className="w-full min-w-0 max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8">
        {/* Header & Dropdown Controls */}
        <View className="mb-5 flex-col md:flex-row md:items-center justify-between gap-3">
          <Text className="hidden md:block text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
            Table Layout
          </Text>

          <View className="flex-row flex-wrap items-center gap-2">
            <PosDropdown
              options={zoneOptions}
              value={zoneFilter}
              onChange={setZoneFilter}
              sheetTitle="Filter by Zone"
              className="flex-1 sm:flex-initial min-w-[150px]"
            />

            <PosDropdown
              options={statusOptions}
              value={statusFilter}
              onChange={setStatusFilter}
              sheetTitle="Filter by Occupancy"
              className="flex-1 sm:flex-initial min-w-[140px]"
            />

            <Pressable
              onPress={handleOpenAdd}
              className="min-h-[48px] flex-row items-center justify-center rounded-xl bg-[#810021] px-4 active:opacity-90 w-full sm:w-auto"
            >
              <Plus size={18} color="#F5F3EB" />
              <Text className="ml-2 text-base font-bold text-[#F5F3EB]">Add Table</Text>
            </Pressable>
          </View>
        </View>

        {/* Grid of Tables by Zone */}
        <View className="space-y-5">
          {/* CAFE AREA */}
          {(zoneFilter === 'ALL' || zoneFilter === 'CAFE_AREA') && (
            <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5">
              <View className="flex-row items-center justify-between border-b border-[#E2DED6] pb-3 mb-4">
                <View className="flex-row items-center gap-2">
                  <Coffee size={20} color="#810021" />
                  <Text
                    className="text-lg font-bold text-[#1A1617]"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    Cafe Area ({cafeTables.length})
                  </Text>
                </View>
              </View>

              <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {cafeTables.map(renderTableCard)}
              </View>
            </View>
          )}

          {/* MUSIC LOUNGE */}
          {(zoneFilter === 'ALL' || zoneFilter === 'BAR_AREA') && (
            <View className="rounded-2xl border border-[#E2DED6] bg-[#F5F3EB] p-4 sm:p-5">
              <View className="flex-row items-center justify-between border-b border-[#E2DED6] pb-3 mb-4">
                <View className="flex-row items-center gap-2">
                  <Wine size={20} color="#810021" />
                  <Text
                    className="text-lg font-bold text-[#1A1617]"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    Music Lounge ({barTables.length})
                  </Text>
                </View>
              </View>

              <View className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {barTables.map(renderTableCard)}
              </View>
            </View>
          )}
        </View>

        {/* ADD / EDIT MODAL */}
        <AdminModal
          visible={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          isBusy={isSubmitting}
          title={editingTable ? 'Edit Table' : 'Add Physical Table'}
          subtitle="Manage table numbers, room zones, and seating capacity"
          icon={<LayoutGrid size={22} color="#810021" />}
          size="md"
          footer={
            <>
              <Pressable
                onPress={() => setIsModalOpen(false)}
                disabled={isSubmitting}
                className={`min-h-[48px] px-6 items-center justify-center rounded-xl border border-[#E2DED6] bg-[#F5F3EB] ${
                  isSubmitting ? 'opacity-40' : 'active:opacity-85'
                }`}
              >
                <Text className="text-base font-bold text-[#1A1617]">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleSubmit}
                disabled={isSubmitting}
                className={`min-h-[48px] px-6 items-center justify-center rounded-xl bg-[#810021] flex-row gap-2 ${
                  isSubmitting ? 'opacity-70' : 'active:opacity-90'
                }`}
              >
                {isSubmitting ? <ActivityIndicator size="small" color="#F5F3EB" /> : null}
                <Text className="text-base font-bold text-white">
                  {isSubmitting ? 'Saving…' : editingTable ? 'Save Changes' : 'Create Table'}
                </Text>
              </Pressable>
            </>
          }
        >
          <View className="space-y-4">
            <AdminInput
              label="Table Number / Identifier"
              required
              value={tableNumber}
              onChangeText={setTableNumber}
              placeholder="e.g. T-07, BAR-2, STAGE-1"
              className="font-bold uppercase"
            />

            <View>
              <Text className="text-base font-semibold text-[#1A1617] mb-2">Venue Zone</Text>
              <View className="flex-row gap-3">
                <Pressable
                  onPress={() => setZone('CAFE_AREA')}
                  className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border ${
                    zone === 'CAFE_AREA'
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#F5F3EB] border-[#E2DED6] active:opacity-85'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      zone === 'CAFE_AREA' ? 'text-white' : 'text-[#1A1617]'
                    }`}
                  >
                    Cafe Area
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setZone('BAR_AREA')}
                  className={`min-h-[48px] flex-1 items-center justify-center rounded-xl border ${
                    zone === 'BAR_AREA'
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#F5F3EB] border-[#E2DED6] active:opacity-85'
                  }`}
                >
                  <Text
                    className={`text-base font-bold ${
                      zone === 'BAR_AREA' ? 'text-white' : 'text-[#1A1617]'
                    }`}
                  >
                    Music Lounge
                  </Text>
                </Pressable>
              </View>
            </View>

            <AdminNumberInput
              label="Seating Capacity (Guests)"
              mode="integer"
              value={capacity}
              onChangeText={setCapacity}
              placeholder="4"
              suffix="seats"
            />
          </View>
        </AdminModal>

        <ConfirmationModal
          visible={!!tableToRelease}
          title={`Release Table ${tableToRelease?.table_number || ''}?`}
          message="This will close any open tabs associated with this table and immediately reset its status to Available."
          confirmText="Force Release"
          cancelText="Cancel"
          variant="warning"
          onConfirm={handleConfirmRelease}
          onCancel={() => setTableToRelease(null)}
        />
      </View>
    </ScrollView>
  );
};
