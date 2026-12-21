import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import {
  Settings,
  Percent,
  Receipt,
  Printer,
  Check,
  Save,
  Building,
  ExternalLink,
  Clock,
} from 'lucide-react-native';
import { toast } from '@/features/shared/toast/useToastStore';
import { realtimeGateway, useWindowVisibilitySync, isTabletApkRuntime } from '@/features/shared';
import { adminApi, type VenueSettings } from '../../data/admin.api';
import { PairedTerminalsPanel } from '../components/PairedTerminalsPanel';
import { AdminInput } from '../components/AdminInput';
import { AdminNumberInput } from '../components/AdminNumberInput';
import { FEATURE_FLAGS } from '@/features/shared';
import { AdminQrPaymentManager } from '../components/AdminQrPaymentManager';
import { PosActionButton } from '@/features/shared/ui/PosActionButton';

interface AdminSettingsViewProps {
  onRefresh?: () => void;
}

export const AdminSettingsView: React.FC<AdminSettingsViewProps> = ({ onRefresh }) => {
  const [settings, setSettings] = useState<VenueSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Form State
  const [venueName, setVenueName] = useState("Monk's Dream Jazz Bar");
  const [dailyOverhead, setDailyOverhead] = useState('150.00');
  const [openingCashFloat, setOpeningCashFloat] = useState('200.00');
  const [vatRate, setVatRate] = useState('12.00');
  const [vatInclusive, setVatInclusive] = useState(true);
  const [serviceChargeRate, setServiceChargeRate] = useState('10.00');
  const [cafeFoodServiceChargeRate, setCafeFoodServiceChargeRate] = useState('10.00');
  const [eventServiceChargeRate, setEventServiceChargeRate] = useState('10.00');
  const [serviceChargeEnabled, setServiceChargeEnabled] = useState(true);
  const [showVatOnReceipt, setShowVatOnReceipt] = useState(false);
  const [nonVatCostingEnabled, setNonVatCostingEnabled] = useState(false);
  const [isRecalculatingCosting, setIsRecalculatingCosting] = useState(false);

  // Discounts & Comps State
  const [seniorPwdPercent, setSeniorPwdPercent] = useState('20');
  const [musicianCompPercent, setMusicianCompPercent] = useState('100');
  const [staffDiscountPercent, setStaffDiscountPercent] = useState('50');

  // Printer Hardware Routing
  const [barPrinterIp, setBarPrinterIp] = useState('192.168.1.101');
  const [kitchenPrinterIp, setKitchenPrinterIp] = useState('192.168.1.102');
  const [runnerPrinterIp, setRunnerPrinterIp] = useState('192.168.1.103');

  // Attendance & Overtime Policy
  const [standardShiftHours, setStandardShiftHours] = useState('8.00');
  const [overtimeGraceMinutes, setOvertimeGraceMinutes] = useState('15');
  const [overtimeRateMode, setOvertimeRateMode] = useState<'MULTIPLIER' | 'FLAT_HOURLY'>(
    'MULTIPLIER'
  );
  const [overtimeMultiplier, setOvertimeMultiplier] = useState('1.25');
  const [overtimeFlatHourlyRate, setOvertimeFlatHourlyRate] = useState('100.00');

  const fetchSettings = useCallback(async () => {
    setIsLoading(true);
    try {
      const s = await adminApi.getVenueSettings();
      setSettings(s);
      setVenueName(s.venue_name || "Monk's Dream Jazz Bar");
      setDailyOverhead((s.daily_overhead_cost || 150).toString());
      setOpeningCashFloat((s.opening_cash_float ?? 200).toString());
      setVatRate((s.vat_rate ?? 12).toString());
      setVatInclusive(s.vat_inclusive ?? true);
      setServiceChargeRate((s.service_charge_rate ?? 10).toString());
      setCafeFoodServiceChargeRate((s.cafe_food_service_charge_rate ?? 10).toString());
      setEventServiceChargeRate((s.event_service_charge_rate ?? 10).toString());
      setServiceChargeEnabled(s.service_charge_enabled ?? true);
      setShowVatOnReceipt(Boolean(s.show_vat_on_receipt));
      setNonVatCostingEnabled(Boolean((s as any).non_vat_costing_enabled));

      if (s.discounts_config) {
        setSeniorPwdPercent((s.discounts_config.senior_pwd_percent ?? 20).toString());
        setMusicianCompPercent((s.discounts_config.musician_comp_percent ?? 100).toString());
        setStaffDiscountPercent((s.discounts_config.staff_discount_percent ?? 50).toString());
      }

      if (s.printer_routing_config) {
        setBarPrinterIp(s.printer_routing_config.bar_printer_ip || '192.168.1.101');
        setKitchenPrinterIp(s.printer_routing_config.kitchen_printer_ip || '192.168.1.102');
        setRunnerPrinterIp(s.printer_routing_config.runner_printer_ip || '192.168.1.103');
      }

      setStandardShiftHours((s.standard_shift_hours ?? 8).toString());
      setOvertimeGraceMinutes((s.overtime_grace_minutes ?? 15).toString());
      setOvertimeRateMode(s.overtime_rate_mode === 'FLAT_HOURLY' ? 'FLAT_HOURLY' : 'MULTIPLIER');
      setOvertimeMultiplier((s.overtime_multiplier ?? 1.25).toString());
      setOvertimeFlatHourlyRate((s.overtime_flat_hourly_rate ?? 100).toString());
    } catch {
      toast.error('Failed to load venue configurations', { title: 'Load Error' });
    } finally {
      setIsLoading(false);
    }
  }, []);

  useWindowVisibilitySync(fetchSettings);

  useEffect(() => {
    fetchSettings();

    const interval = setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      fetchSettings();
    }, 60000);

    const unsub = realtimeGateway.subscribeGlobalPOSRealtime({
      onPosSyncNeeded: () => fetchSettings(),
    });

    return () => {
      clearInterval(interval);
      unsub();
    };
  }, [fetchSettings]);

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const rate = parseFloat(serviceChargeRate) || 10;
      await adminApi.updateVenueSettings({
        venue_name: venueName.trim(),
        daily_overhead_cost: parseFloat(dailyOverhead) || 150,
        opening_cash_float: Math.max(0, parseFloat(openingCashFloat) || 200),
        vat_rate: parseFloat(vatRate) || 12,
        vat_inclusive: vatInclusive,
        service_charge_rate: rate,
        cafe_food_service_charge_rate: rate,
        event_service_charge_rate: rate,
        service_charge_enabled: serviceChargeEnabled,
        show_vat_on_receipt: showVatOnReceipt,
        non_vat_costing_enabled: nonVatCostingEnabled,
        discounts_config: {
          senior_pwd_percent: parseFloat(seniorPwdPercent) || 20,
          musician_comp_percent: parseFloat(musicianCompPercent) || 100,
          staff_discount_percent: parseFloat(staffDiscountPercent) || 50,
        },
        printer_routing_config: {
          bar_printer_ip: barPrinterIp.trim(),
          kitchen_printer_ip: kitchenPrinterIp.trim(),
          runner_printer_ip: runnerPrinterIp.trim(),
        },
        standard_shift_hours: parseFloat(standardShiftHours) || 8,
        overtime_grace_minutes: parseInt(overtimeGraceMinutes, 10) || 15,
        overtime_rate_mode: overtimeRateMode,
        overtime_multiplier: parseFloat(overtimeMultiplier) || 1.25,
        overtime_flat_hourly_rate: parseFloat(overtimeFlatHourlyRate) || 100,
      });

      toast.success('Venue taxes, discounts, and printer settings updated', {
        title: 'Settings Saved',
      });
      onRefresh?.();
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update venue settings', { title: 'Save Error' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-[#EAE6DA] p-4 sm:p-6 lg:p-8"
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View className="mb-5 flex-row items-center justify-end md:justify-between gap-3 flex-wrap">
        <Text className="hidden md:block text-xl sm:text-2xl font-bold tracking-tight text-[#1A1617]">
          Venue Settings
        </Text>

        <PosActionButton
          label="Save Settings"
          loadingLabel="Saving…"
          variant="primary"
          icon={Save}
          loading={isSaving}
          onPress={handleSaveAll}
          accessibilityLabel="Save venue settings"
        />
      </View>

      <View className="space-y-5">
        {/* SECTION 0: GENERAL VENUE IDENTITY */}
        <View className="rounded-2xl border border-stone-200/80 bg-[#F5F3EB] p-4 sm:p-5 shadow-xs space-y-3">
          <View className="flex-row items-center gap-2 border-b border-stone-100 pb-2.5">
            <Building size={18} color="#810021" />
            <Text className="text-base font-bold text-stone-900">
              Venue Identity &amp; Overhead
            </Text>
          </View>

          <View className="flex-col md:flex-row gap-4">
            <View className="w-full md:flex-1">
              <AdminInput
                label="Registered Business / Venue Name"
                value={venueName}
                onChangeText={setVenueName}
                placeholder="Monk's Dream Jazz Bar"
              />
            </View>
            <View className="w-full md:w-64">
              <AdminNumberInput
                label="Daily Overhead Allocation"
                mode="currency"
                value={dailyOverhead}
                onChangeText={setDailyOverhead}
                placeholder="150.00"
                helperText="Fixed venue utilities per day"
              />
            </View>
            <View className="w-full md:w-64">
              <AdminNumberInput
                label="Opening Cash Float"
                mode="currency"
                value={openingCashFloat}
                onChangeText={setOpeningCashFloat}
                placeholder="200.00"
                helperText="Default Store Till starting float"
              />
            </View>
          </View>
        </View>

        {/* SECTION 1: SERVICE CHARGE POLICY (VAT COMMENTED OUT PRE-BIR) */}
        <View className="rounded-2xl border border-stone-200/80 bg-[#F5F3EB] p-4 sm:p-5 shadow-xs space-y-3">
          <View className="flex-row items-center gap-2 border-b border-stone-100 pb-2.5">
            <Percent size={18} color="#810021" />
            <Text className="text-base font-bold text-stone-900">Service Charge</Text>
          </View>

          {/* TODO(BIR): Uncomment VAT Rate & Tax-Inclusive controls once BIR-registered
          <View className="flex-col md:flex-row items-start gap-4">
            <View className="md:flex-1 w-full">
              <AdminNumberInput
                label="VAT Rate"
                mode="decimal"
                value={vatRate}
                onChangeText={setVatRate}
                placeholder="12.00"
                suffix="%"
                helperText="Standard Philippine BIR VAT"
              />
            </View>
            <View className="md:flex-1 w-full md:pt-6">
              <Pressable onPress={() => setVatInclusive(!vatInclusive)}>...</Pressable>
            </View>
          </View>
          */}

          <View className="flex-col md:flex-row items-start gap-4">
            <View className="md:flex-1 w-full">
              <AdminNumberInput
                label="Standard Service Charge Rate"
                mode="decimal"
                value={serviceChargeRate}
                onChangeText={setServiceChargeRate}
                placeholder="10.00"
                suffix="%"
                helperText="Applied to Net-of-VAT Food & Beverage subtotal (Subtotal ÷ 1.12) before discounts when staff selects With Service Charge at Bill Settlement."
              />
            </View>

            <View className="md:flex-1 w-full">
              <Pressable
                onPress={() => setShowVatOnReceipt(!showVatOnReceipt)}
                className={`min-h-[56px] rounded-xl border p-3.5 flex-row items-center justify-between gap-3 ${
                  showVatOnReceipt
                    ? 'bg-[#F5EBEF] border-[#810021]/40'
                    : 'bg-[#F5F3EB] border-stone-200'
                }`}
              >
                <View className="flex-1">
                  <Text className="text-base font-bold text-[#1A1617]">
                    Print 4-Line VAT Breakdown on Customer Receipts
                  </Text>
                  <Text className="text-base text-[#706864] mt-0.5">
                    {showVatOnReceipt
                      ? 'Enabled: Prints (V) VATable, 12% VAT, (E) Exempt, (Z) Zero-Rated + Name/Address/TIN.'
                      : 'Pre-BIR Safe: VAT is tracked internally; customer slips stay non-VAT until BIR PTU.'}
                  </Text>
                </View>
                <View
                  className={`w-6 h-6 rounded-md items-center justify-center border ${
                    showVatOnReceipt
                      ? 'bg-[#810021] border-[#810021]'
                      : 'bg-[#F5F3EB] border-stone-300'
                  }`}
                >
                  {showVatOnReceipt && <Check size={14} color="#F5F3EB" strokeWidth={3} />}
                </View>
              </Pressable>
            </View>
          </View>
        </View>

        {/* SECTION 1B: INVENTORY COSTING BASIS */}
        {FEATURE_FLAGS.COSTING_ENABLED && (
          <View className="rounded-2xl border border-stone-200/80 bg-[#F5F3EB] p-4 sm:p-5 shadow-xs space-y-3">
            <View className="flex-row items-center justify-between gap-2 border-b border-stone-100 pb-2.5 flex-wrap">
              <View className="flex-row items-center gap-2">
                <Receipt size={18} color="#810021" />
                <Text className="text-base font-bold text-stone-900">
                  Inventory Costing Formula
                </Text>
              </View>
              <Pressable
                disabled={isRecalculatingCosting}
                onPress={async () => {
                  setIsRecalculatingCosting(true);
                  try {
                    const res = await adminApi.recalculateInventoryCosting(nonVatCostingEnabled);
                    toast.success(
                      `Recalculated ${res.updatedCount} inventory items using ${res.nonVatCostingEnabled ? 'Net-of-VAT' : 'Gross'} pricing.`,
                      { title: 'Costing Recalculated' }
                    );
                    onRefresh?.();
                  } catch (err: any) {
                    toast.error(err?.message || 'Failed to recalculate inventory costing');
                  } finally {
                    setIsRecalculatingCosting(false);
                  }
                }}
                className="min-h-[48px] px-4 rounded-xl border border-[#810021] bg-[#810021]/10 items-center justify-center active:opacity-80"
              >
                <Text className="text-base font-bold text-[#810021]">
                  {isRecalculatingCosting ? 'Recalculating…' : 'Recalculate All Unit Costs'}
                </Text>
              </Pressable>
            </View>

            <View className="flex-row rounded-xl bg-stone-100 p-1">
              {(
                [
                  { key: false, label: 'Gross Price ÷ (Pack × Yield) [Default]' },
                  { key: true, label: 'Net-of-VAT Price (÷ 1.12) ÷ (Pack × Yield)' },
                ] as const
              ).map((opt) => {
                const isSel = nonVatCostingEnabled === opt.key;
                return (
                  <Pressable
                    key={String(opt.key)}
                    onPress={() => setNonVatCostingEnabled(opt.key)}
                    className={`flex-1 min-h-[48px] items-center justify-center rounded-lg px-3 ${
                      isSel ? 'bg-[#F5F3EB] border border-[#E2DED6]' : 'active:bg-stone-200'
                    }`}
                  >
                    <Text
                      className={`text-base font-bold text-center ${
                        isSel ? 'text-[#810021]' : 'text-stone-600'
                      }`}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {/* SECTION 2: ATTENDANCE & OVERTIME POLICY */}
        <View className="rounded-2xl border border-stone-200/80 bg-[#F5F3EB] p-4 sm:p-5 shadow-xs space-y-3">
          <View className="flex-row items-center gap-2 border-b border-stone-100 pb-2.5">
            <Clock size={18} color="#810021" />
            <Text className="text-base font-bold text-stone-900">
              Attendance &amp; Overtime Policy
            </Text>
          </View>

          <View className="flex-col md:flex-row gap-4">
            <View className="w-full md:flex-1">
              <AdminNumberInput
                label="Standard Shift Hours"
                mode="decimal"
                value={standardShiftHours}
                onChangeText={setStandardShiftHours}
                placeholder="8.00"
                suffix="hrs"
                helperText="Hours before overtime applies"
              />
            </View>
            <View className="w-full md:flex-1">
              <AdminNumberInput
                label="Overtime Grace Period"
                mode="decimal"
                value={overtimeGraceMinutes}
                onChangeText={setOvertimeGraceMinutes}
                placeholder="15"
                suffix="min"
                helperText="Buffer minutes before OT triggers"
              />
            </View>
          </View>
        </View>

        {/* SECTION 2: DISCOUNTS & OPERATIONAL COMPS */}
        <View className="rounded-2xl border border-stone-200/80 bg-[#F5F3EB] p-4 sm:p-5 shadow-xs space-y-3">
          <View className="flex-row items-center gap-2 border-b border-stone-100 pb-2.5">
            <Receipt size={18} color="#810021" />
            <Text className="text-base font-bold text-stone-900">Discounts &amp; Comps</Text>
          </View>

          <View className="flex-col md:flex-row gap-4">
            <View className="w-full md:flex-1">
              <AdminNumberInput
                label="Senior / PWD (RA 9994)"
                mode="integer"
                value={seniorPwdPercent}
                onChangeText={setSeniorPwdPercent}
                placeholder="20"
                suffix="%"
                helperText="Mandatory 20% + VAT exemption"
              />
            </View>

            <View className="w-full md:flex-1">
              <AdminNumberInput
                label="Musician / Artist Comp"
                mode="integer"
                value={musicianCompPercent}
                onChangeText={setMusicianCompPercent}
                placeholder="100"
                suffix="%"
                helperText="100% comp for stage performers"
              />
            </View>

            <View className="w-full md:flex-1">
              <AdminNumberInput
                label="Staff Meal Discount"
                mode="integer"
                value={staffDiscountPercent}
                onChangeText={setStaffDiscountPercent}
                placeholder="50"
                suffix="%"
                helperText="Duty meal allowance deduction"
              />
            </View>
          </View>
        </View>

        {/* SECTION 3: DIGITAL WALLET & QR PAYMENT METHODS */}
        <AdminQrPaymentManager />

        {/* SECTION 4: PRINTER & HARDWARE ROUTING */}
        <View className="rounded-2xl border border-stone-200/80 bg-[#F5F3EB] p-4 sm:p-5 shadow-xs space-y-3">
          <View className="flex-row items-center gap-2 border-b border-stone-100 pb-2.5">
            <Printer size={18} color="#810021" />
            <Text className="text-base font-bold text-stone-900">Printer Routing</Text>
          </View>

          {/* Dedicated Web Serial Station Tab Banner (Desktop Counter PC only) */}
          {!isTabletApkRuntime() ? (
            <View className="p-3.5 rounded-xl bg-[#EAE6DA] border border-stone-200 flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <View className="w-full sm:flex-1">
                <Text className="text-base font-bold text-stone-900">
                  Hardware Print &amp; Cash Drawer Station (?mode=printer)
                </Text>
                <Text className="text-base text-stone-500 mt-0.5">
                  Background terminal for USB thermal printer and RJ11 cash drawer kicks.
                </Text>
              </View>
              <Pressable
                onPress={() => window.open('?mode=printer', '_blank', 'noopener,noreferrer')}
                className="min-h-[48px] px-4 rounded-xl bg-[#810021] active:bg-[#600018] flex-row items-center"
              >
                <Printer size={16} color="#F5F3EB" />
                <Text className="ml-2 text-base font-bold text-white">Open Station</Text>
                <ExternalLink size={14} color="#F5F3EB" className="ml-1.5" />
              </Pressable>
            </View>
          ) : null}

          <PairedTerminalsPanel />

          <View className="flex-col md:flex-row gap-4">
            <View className="w-full md:flex-1">
              <AdminInput
                label="Bar Printer (Cocktails & Cafe)"
                value={barPrinterIp}
                onChangeText={setBarPrinterIp}
                placeholder="192.168.1.101"
                className="font-mono"
                helperText="Prints bar beverage chits"
              />
            </View>

            <View className="w-full md:flex-1">
              <AdminInput
                label="Kitchen Food Printer"
                value={kitchenPrinterIp}
                onChangeText={setKitchenPrinterIp}
                placeholder="192.168.1.102"
                className="font-mono"
                helperText="Prints chef tickets & modifiers"
              />
            </View>

            <View className="w-full md:flex-1">
              <AdminInput
                label="Runner Pass / Tray Printer"
                value={runnerPrinterIp}
                onChangeText={setRunnerPrinterIp}
                placeholder="192.168.1.103"
                className="font-mono"
                helperText="Consolidated order dispatch slip"
              />
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );
};
