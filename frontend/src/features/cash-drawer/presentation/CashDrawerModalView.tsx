import React, { useState, useMemo, useEffect } from 'react';
import { View } from 'react-native';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Vault,
  Calculator,
  Zap,
  FileText,
  ArrowRightLeft,
  Lock,
} from 'lucide-react-native';
import { printerApi } from '@/features/printer';
import { useOrderStore } from '../../orders/application/useOrderStore';
import { useAuthStore } from '../../auth/application/useAuthStore';
import { venueSettingsApi } from '../../admin/data/api/venueSettings.api';
import { readingsApi } from '../../admin/data/readings.api';
import type { ReadingData, YReadingRecord, ZReadingRecord } from '../../admin/data/readings.types';
import { formatCurrency } from '@monks/shared';
import { toast } from '../../shared/toast/useToastStore';
import { PosDropdown, PosDropdownOption } from '../../shared/ui/PosDropdown';
import { FloorSectionHeader } from '../../shared';
import { CashDrawerMetricsGrid } from './cash-drawer/CashDrawerMetricsGrid';
import { CashDrawerLedger } from './cash-drawer/CashDrawerLedger';
import { CashDrawerActionModal, CashActionType } from './cash-drawer/CashDrawerActionModal';
import { ReadingReportModal } from '../../admin/presentation/views/readings/ReadingReportModal';
import { YCloseShiftModal } from '../../admin/presentation/views/readings/YCloseShiftModal';
import { ZCloseShiftModal } from '../../admin/presentation/views/readings/ZCloseShiftModal';

export interface CashDrawerModalViewProps {
  initialDrawer?: 'main' | 'bar';
}

export const CashDrawerModalView: React.FC<CashDrawerModalViewProps> = () => {
  const { drawerEntries, addDrawerEntry } = useOrderStore();
  const { currentUser } = useAuthStore();

  const activeDrawer = 'main' as const;
  const [defaultOpeningFloat, setDefaultOpeningFloat] = useState<number>(200.0);

  useEffect(() => {
    let mounted = true;
    venueSettingsApi
      .getVenueSettings()
      .then((settings) => {
        if (mounted && typeof settings.opening_cash_float === 'number') {
          setDefaultOpeningFloat(settings.opening_cash_float);
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  // Dialog State
  const [activeModal, setActiveModal] = useState<'none' | 'cash_in' | 'cash_out' | 'drop'>('none');
  const [modalAmount, setModalAmount] = useState('');
  const [modalReason, setModalReason] = useState('');

  // Real X/Y/Z Reading Modals State
  const [activeReport, setActiveReport] = useState<ReadingData | null>(null);
  const [isYCloseOpen, setIsYCloseOpen] = useState(false);
  const [isZCloseOpen, setIsZCloseOpen] = useState(false);
  const [prefetchedX, setPrefetchedX] = useState<ReadingData | null>(null);

  const staffDisplayName = currentUser?.displayName || 'Store Cashier';

  // Unified Store Till: fold all historical ('main', 'bar', 'consolidated') entries
  const activeEntries = useMemo(() => drawerEntries, [drawerEntries]);

  // Compute live drawer balance for the unified Store Till
  const metrics = useMemo(() => {
    let startingFloat = defaultOpeningFloat;
    let cashSales = 0;
    let cashIn = 0;
    let cashOut = 0;
    let cashDrops = 0;

    activeEntries.forEach((entry) => {
      if (entry.type === 'float') startingFloat = entry.amount;
      else if (entry.type === 'sale') cashSales += entry.amount;
      else if (entry.type === 'cash_in') cashIn += entry.amount;
      else if (entry.type === 'cash_out') cashOut += Math.abs(entry.amount);
      else if (entry.type === 'drop') cashDrops += Math.abs(entry.amount);
    });

    const expectedBalance = startingFloat + cashSales + cashIn - cashOut - cashDrops;

    return {
      startingFloat,
      cashSales,
      cashIn,
      cashOut,
      cashDrops,
      expectedBalance,
    };
  }, [activeEntries, defaultOpeningFloat]);

  const drawerLabel = 'Store Till';

  const handleConfirmAction = async () => {
    const amt = parseFloat(modalAmount) || 0;
    if (amt <= 0) {
      toast.warning(`Please enter a valid cash amount greater than ${formatCurrency(0)}`, {
        title: 'Invalid Amount',
      });
      return;
    }

    if (activeModal === 'cash_in') {
      const reason = modalReason.trim() || 'Change restock';
      addDrawerEntry('cash_in', amt, reason, staffDisplayName, activeDrawer);
      toast.success(`Cash In: ${formatCurrency(amt)} added to ${drawerLabel} (${reason})`, {
        title: 'Cash In Recorded',
      });
    } else if (activeModal === 'cash_out') {
      const reason = modalReason.trim() || 'Petty cash expense';
      addDrawerEntry('cash_out', -amt, reason, staffDisplayName, activeDrawer);
      toast.warning(
        `Petty Cash Out: ${formatCurrency(amt)} recorded from ${drawerLabel} (${reason})`,
        { title: 'Paid Out Recorded' }
      );
    } else if (activeModal === 'drop') {
      const reason = modalReason.trim() || 'Mid-shift safe cash drop';
      addDrawerEntry('drop', -amt, reason, staffDisplayName, activeDrawer);
      toast.info(
        `Safe Drop: ${formatCurrency(amt)} transferred from ${drawerLabel} to floor safe`,
        { title: 'Safe Drop Confirmed' }
      );
    }

    // Auto-kick physical cash drawer on cash operations
    try {
      await printerApi.kickCashDrawer(activeDrawer);
    } catch (err) {
      console.warn('[CashDrawer] Auto-kick drawer signal error:', err);
    }

    setModalAmount('');
    setModalReason('');
    setActiveModal('none');
  };

  const handleOpenXReading = async () => {
    try {
      const x = await readingsApi.fetchCurrentXReading('main', 'shift');
      setActiveReport(x);
    } catch {
      toast.error('Failed to generate X-Reading', { title: 'Reading Error' });
    }
  };

  const handleOpenYClose = async () => {
    try {
      const x = await readingsApi.fetchCurrentXReading('main', 'shift');
      setPrefetchedX(x);
      setIsYCloseOpen(true);
    } catch {
      toast.error('Failed to load shift expected cash', { title: 'Y-Reading Error' });
    }
  };

  const handleOpenZClose = async () => {
    try {
      const x = await readingsApi.fetchCurrentXReading('main', 'day');
      setPrefetchedX(x);
      setIsZCloseOpen(true);
    } catch {
      toast.error('Failed to load day expected cash', { title: 'Z-Reading Error' });
    }
  };

  const drawerActions: PosDropdownOption<
    'cash_in' | 'cash_out' | 'drop' | 'kick' | 'x_reading' | 'y_reading' | 'z_reading'
  >[] = [
    {
      value: 'kick',
      label: 'Open Cash Drawer',
      icon: Zap,
    },
    {
      value: 'cash_in',
      label: 'Cash In (Change Float)',
      icon: ArrowDownCircle,
    },
    {
      value: 'cash_out',
      label: 'Petty Cash Paid-Out',
      icon: ArrowUpCircle,
    },
    {
      value: 'drop',
      label: 'Safe Drop Transfer',
      icon: Vault,
    },
    {
      value: 'x_reading',
      label: 'Preview Interim X-Reading',
      icon: FileText,
    },
    {
      value: 'y_reading',
      label: 'Close Shift (Y-Reading)',
      icon: ArrowRightLeft,
    },
    {
      value: 'z_reading',
      label: 'End-of-Day Close (Z-Reading)',
      icon: Lock,
    },
  ];

  return (
    <View className="flex-1 bg-[#EAE6DA]">
      <FloorSectionHeader
        title="Store Till & Cash Drawer"
        rightSlot={
          <>
            <PosDropdown
              mode="action"
              options={drawerActions}
              onChange={(act) => {
                if (act === 'kick') {
                  printerApi.kickCashDrawer(activeDrawer);
                  toast.success('Cash drawer pulse signal sent', { title: 'Drawer Solenoid' });
                } else if (act === 'x_reading') {
                  handleOpenXReading();
                } else if (act === 'y_reading') {
                  handleOpenYClose();
                } else if (act === 'z_reading') {
                  handleOpenZClose();
                } else {
                  setActiveModal(act);
                }
              }}
              triggerLabel="Drawer Actions"
              triggerIcon={Calculator}
              variant="wine"
              sheetTitle="Cash Drawer Operations"
              className="flex-1 sm:flex-initial min-w-[160px]"
            />
          </>
        }
      />

      {/* KPI Metrics Grid */}
      <CashDrawerMetricsGrid metrics={metrics} />

      {/* Ledger for the active drawer */}
      <CashDrawerLedger entries={activeEntries} />

      {/* Action Modals */}
      <CashDrawerActionModal
        visible={activeModal === 'cash_in' || activeModal === 'cash_out' || activeModal === 'drop'}
        actionType={
          activeModal === 'cash_in' || activeModal === 'cash_out' || activeModal === 'drop'
            ? (activeModal as CashActionType)
            : null
        }
        amount={modalAmount}
        reason={modalReason}
        onAmountChange={setModalAmount}
        onReasonChange={setModalReason}
        onClose={() => setActiveModal('none')}
        onConfirm={handleConfirmAction}
      />

      <ReadingReportModal
        visible={Boolean(activeReport)}
        reading={activeReport}
        onClose={() => setActiveReport(null)}
      />

      <YCloseShiftModal
        visible={isYCloseOpen}
        activeReading={prefetchedX}
        drawerScope="main"
        onClose={() => setIsYCloseOpen(false)}
        onYReadingSuccess={() => {
          setIsYCloseOpen(false);
        }}
      />

      <ZCloseShiftModal
        visible={isZCloseOpen}
        activeReading={prefetchedX}
        drawerScope="main"
        onClose={() => setIsZCloseOpen(false)}
        onZReadingSuccess={() => {
          setIsZCloseOpen(false);
        }}
      />
    </View>
  );
};
