import React, { useMemo, useState } from 'react';
import { useBackOverlay } from '@/features/shared';
import { View, Text, Modal, Pressable, ScrollView, Platform } from 'react-native';
import { X, Printer, FileSpreadsheet, Users, User } from 'lucide-react-native';
import { VENUE_BRAND } from '@monks/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import { printHtmlElement } from '@/features/shared/utils/printHelpers';
import {
  exportDailyTimeRecordToExcel,
  type AttendanceExportItem,
  type AttendanceExportTotals,
} from '../../../utils/readingExcelExport';
import type { AttendanceDailyLogEntry } from './attendance.types';
import { enumerateDatesInRange } from './attendanceDateUtils';
import { buildEmployeeDtrTimeline, getManilaDayInfo } from './dtrReportMetrics';

export interface AttendanceReportModalProps {
  visible: boolean;
  onClose: () => void;
  dateRangeLabel: string;
  startDate?: string;
  endDate?: string;
  isSingleDay: boolean;
  items: AttendanceExportItem[];
  dailyLogs?: AttendanceDailyLogEntry[];
  totals: AttendanceExportTotals;
}

type DtrReportMode = 'consolidated' | 'per_employee';

const createHtmlTag = (tag: string) => {
  const TagComponent: React.FC<React.HTMLAttributes<HTMLElement> & { colSpan?: number }> = ({
    children,
    ...props
  }) => React.createElement(tag, props, children);
  return TagComponent;
};

const HtmlTable = createHtmlTag('table');
const HtmlThead = createHtmlTag('thead');
const HtmlTbody = createHtmlTag('tbody');
const HtmlTfoot = createHtmlTag('tfoot');
const HtmlTr = createHtmlTag('tr');
const HtmlTh = createHtmlTag('th');
const HtmlTd = createHtmlTag('td');

export const AttendanceReportModal: React.FC<AttendanceReportModalProps> = ({
  visible,
  onClose,
  dateRangeLabel,
  startDate,
  endDate,
  isSingleDay,
  items,
  dailyLogs = [],
  totals,
}) => {
  useBackOverlay(visible, onClose, { label: 'AttendanceReportModal' });
  const [reportMode, setReportMode] = useState<DtrReportMode>('consolidated');

  const calendarDates = useMemo(() => {
    if (!isSingleDay && startDate && endDate) {
      return enumerateDatesInRange(startDate, endDate, 31);
    }
    if (!isSingleDay && items[0]?.dailyHours) {
      return items[0].dailyHours.map((d) => d.date);
    }
    return startDate ? [startDate] : [];
  }, [isSingleDay, startDate, endDate, items]);

  const showCutoffs = useMemo(() => {
    if (isSingleDay || calendarDates.length <= 1) return false;
    const has1st = calendarDates.some((d) => getManilaDayInfo(d).halfMonth === '1st');
    const has2nd = calendarDates.some((d) => getManilaDayInfo(d).halfMonth === '2nd');
    return has1st && has2nd;
  }, [isSingleDay, calendarDates]);

  const employeeGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        username: string;
        role: string;
        isPosUser: boolean;
        regularHours: number;
        overtimeHours: number;
        hoursWorked: number;
        logs: AttendanceDailyLogEntry[];
      }
    >();

    dailyLogs.forEach((log) => {
      const key = log.userId || log.username;
      const existing = map.get(key) || {
        key,
        name: log.name,
        username: log.username,
        role: log.role,
        isPosUser: log.isPosUser,
        regularHours: 0,
        overtimeHours: 0,
        hoursWorked: 0,
        logs: [],
      };
      existing.regularHours = Math.round((existing.regularHours + log.regularHours) * 10) / 10;
      existing.overtimeHours = Math.round((existing.overtimeHours + log.overtimeHours) * 10) / 10;
      existing.hoursWorked = Math.round((existing.hoursWorked + log.hoursWorked) * 10) / 10;
      existing.logs.push(log);
      map.set(key, existing);
    });

    return Array.from(map.values());
  }, [dailyLogs]);

  if (!visible) return null;

  const handleBrowserPrint = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const modeTitle =
        reportMode === 'per_employee' ? 'Per-Employee DTR' : 'Consolidated DTR Summary';
      printHtmlElement('monks-attendance-printable-doc', {
        title: `${modeTitle} (${dateRangeLabel}) - Monk's Dream POS`,
        pageSize: 'A4',
      });
    } else {
      toast.info('Printing is supported on desktop web browsers.');
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportDailyTimeRecordToExcel({
        dateRangeLabel,
        startDate,
        endDate,
        isSingleDay,
        items,
        totals,
        dailyLogs,
      });
      toast.success('Daily Time Record exported to Excel (.xlsx)', { title: 'Excel Export Ready' });
    } catch (err: any) {
      console.error('[AttendanceReportModal] Excel export error:', err);
      toast.error('Failed to export report to Excel', { title: 'Export Error' });
    }
  };

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View className="flex-1 bg-black/60 justify-center items-center p-2 sm:p-4 md:p-6">
        <View className="bg-[#F5F3EB] rounded-2xl w-full max-w-5xl max-h-[92vh] flex-col overflow-hidden border border-[#D8D2C5]">
          {/* Modal Header */}
          <View className="flex-col lg:flex-row lg:items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[#D8D2C5] bg-[#F5F3EB] gap-3">
            <View className="flex-row items-center justify-between gap-3">
              <View className="flex-row items-center gap-3 w-full lg:flex-1 min-w-0">
                <View className="w-11 h-11 rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] items-center justify-center">
                  <Printer size={20} color="#810021" />
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-lg sm:text-xl font-extrabold text-[#1A1617]">
                    Daily Time Record (DTR)
                  </Text>
                  <Text
                    className="text-base text-[#706864] font-medium"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {dateRangeLabel} · {totals.presentCount} Staff Present
                  </Text>
                </View>
              </View>

              <Pressable
                onPress={onClose}
                className="lg:hidden min-w-[48px] min-h-[48px] rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] items-center justify-center active:opacity-85"
                accessibilityLabel="Close report modal"
              >
                <X size={20} color="#1A1617" />
              </Pressable>
            </View>

            <View className="flex-row flex-wrap items-center gap-2">
              {/* Dual-Mode Switcher */}
              <View className="flex-row flex-wrap rounded-xl border border-[#D8D2C5] bg-[#EAE6DA] p-1 gap-1 flex-1 sm:flex-initial">
                <Pressable
                  onPress={() => setReportMode('consolidated')}
                  className={`min-h-[48px] px-3.5 rounded-lg flex-row items-center justify-center gap-1.5 flex-1 sm:flex-initial ${
                    reportMode === 'consolidated' ? 'bg-[#810021]' : 'bg-transparent'
                  }`}
                >
                  <Users size={16} color={reportMode === 'consolidated' ? '#F5F3EB' : '#1A1617'} />
                  <Text
                    className={`text-base font-bold ${
                      reportMode === 'consolidated' ? 'text-white' : 'text-[#1A1617]'
                    }`}
                  >
                    Consolidated
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setReportMode('per_employee')}
                  className={`min-h-[48px] px-3.5 rounded-lg flex-row items-center justify-center gap-1.5 flex-1 sm:flex-initial ${
                    reportMode === 'per_employee' ? 'bg-[#810021]' : 'bg-transparent'
                  }`}
                >
                  <User size={16} color={reportMode === 'per_employee' ? '#F5F3EB' : '#1A1617'} />
                  <Text
                    className={`text-base font-bold ${
                      reportMode === 'per_employee' ? 'text-white' : 'text-[#1A1617]'
                    }`}
                  >
                    Per-Employee
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={onClose}
                className="hidden lg:flex min-w-[48px] min-h-[48px] rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] items-center justify-center active:opacity-85"
                accessibilityLabel="Close report modal"
              >
                <X size={20} color="#1A1617" />
              </Pressable>
            </View>
          </View>

          {/* Modal Scrollable Body */}
          <ScrollView className="flex-1 p-3 sm:p-6 bg-[#EAE6DA]" showsVerticalScrollIndicator>
            {/* PRINTABLE DOCUMENT AREA */}
            <View
              nativeID="monks-attendance-printable-doc"
              {...({ id: 'monks-attendance-printable-doc' } as any)}
              className="bg-white rounded-2xl border border-[#E2DED6] p-4 sm:p-6 max-w-4xl mx-auto w-full"
            >
              {/* Document Letterhead */}
              <View className="items-center pb-3 border-b-2 border-stone-800 mb-4 print-avoid-break">
                <Text className="text-xs font-bold tracking-widest text-[#810021] uppercase">
                  {VENUE_BRAND.venueNameUpper}
                </Text>
                <Text className="text-2xl font-black text-[#1A1617] mt-0.5">
                  {reportMode === 'per_employee'
                    ? 'PER-EMPLOYEE DAILY TIME RECORD (DTR)'
                    : 'CONSOLIDATED DAILY TIME RECORD (DTR)'}
                </Text>
                <Text className="text-sm font-medium text-[#706864] mt-0.5">
                  Official Workforce Time &amp; Shift Hours Audit
                </Text>

                <View className="flex-row items-center gap-2 mt-2 flex-wrap justify-center">
                  <Text className="text-sm text-[#1A1617] font-bold">Period: {dateRangeLabel}</Text>
                  <Text className="text-stone-300">•</Text>
                  <Text className="text-sm text-stone-600 font-medium">
                    Printed: {new Date().toLocaleString()}
                  </Text>
                  <Text className="text-stone-300">•</Text>
                  <Text className="text-sm text-[#1A1617] font-bold">
                    Staff: {items.length} total ({totals.presentCount} present)
                  </Text>
                </View>
              </View>

              {/* 4-Metric Summary KPI Strip */}
              <View className="flex-row flex-wrap gap-2.5 mb-5 print-avoid-break report-grid-4col">
                <View className="flex-1 min-w-[140px] p-3 rounded-xl border border-stone-200 bg-stone-50">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Staff Present
                  </Text>
                  <Text
                    className="text-xl font-black text-[#1A1617] mt-1"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {totals.presentCount}
                  </Text>
                </View>

                <View className="flex-1 min-w-[140px] p-3 rounded-xl border border-stone-200 bg-stone-50">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Total DTR Hours
                  </Text>
                  <Text
                    className="text-xl font-black text-[#1A1617] mt-1"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {totals.totalHoursLogged.toFixed(1)}h
                  </Text>
                </View>

                <View className="flex-1 min-w-[140px] p-3 rounded-xl border border-stone-200 bg-stone-50">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-stone-500">
                    Regular Hours
                  </Text>
                  <Text
                    className="text-xl font-black text-[#1A1617] mt-1"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {totals.regularHoursTotal.toFixed(1)}h
                  </Text>
                </View>

                <View className="flex-1 min-w-[140px] p-3 rounded-xl border border-[#810021]/20 bg-rose-50/50">
                  <Text className="text-xs font-semibold uppercase tracking-wider text-[#810021]">
                    Overtime Hours
                  </Text>
                  <Text
                    className="text-xl font-black text-[#810021] mt-1"
                    style={{ fontVariant: ['tabular-nums'] }}
                  >
                    {totals.overtimeHoursTotal.toFixed(1)}h
                  </Text>
                </View>
              </View>

              {reportMode === 'consolidated' ? (
                <>
                  {/* Semantic Table with Repeating thead across A4 Pages */}
                  {Platform.OS === 'web' ? (
                    <View className="border border-stone-200 rounded-xl overflow-hidden mb-4">
                      <HtmlTable className="monks-print-table w-full border-collapse text-left">
                        <HtmlThead>
                          <HtmlTr className="bg-stone-100 border-b border-stone-300">
                            <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700">
                              Staff Member
                            </HtmlTh>
                            <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700">
                              Role / Type
                            </HtmlTh>
                            <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700">
                              Status
                            </HtmlTh>
                            {isSingleDay && (
                              <>
                                <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700 text-center">
                                  In
                                </HtmlTh>
                                <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700 text-center">
                                  Out
                                </HtmlTh>
                              </>
                            )}
                            <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700 text-right">
                              Regular
                            </HtmlTh>
                            <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-stone-700 text-right">
                              Overtime
                            </HtmlTh>
                            <HtmlTh className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[#810021] text-right">
                              Total
                            </HtmlTh>
                          </HtmlTr>
                        </HtmlThead>

                        <HtmlTbody>
                          {items.length === 0 ? (
                            <HtmlTr>
                              <HtmlTd
                                colSpan={isSingleDay ? 8 : 6}
                                className="p-8 text-center text-base text-stone-500 font-medium"
                              >
                                No DTR records found for this period.
                              </HtmlTd>
                            </HtmlTr>
                          ) : (
                            items.map((item, idx) => (
                              <HtmlTr
                                key={`${item.username}-${idx}`}
                                className={`border-b border-stone-100 ${
                                  idx % 2 === 1 ? 'bg-stone-50/40' : 'bg-white'
                                }`}
                              >
                                <HtmlTd className="px-3 py-2">
                                  <Text className="text-sm font-bold text-[#1A1617]">
                                    {item.name}
                                  </Text>
                                  <Text className="text-xs text-stone-500">@{item.username}</Text>
                                </HtmlTd>
                                <HtmlTd className="px-3 py-2">
                                  <Text className="text-sm font-medium text-stone-700">
                                    {item.role}
                                  </Text>
                                  <Text className="text-xs text-stone-400">
                                    {item.isPosUser ? 'POS' : 'Support'}
                                  </Text>
                                </HtmlTd>
                                <HtmlTd className="px-3 py-2">
                                  <Text
                                    className={`text-xs font-bold ${
                                      item.status === 'Clocked In'
                                        ? 'text-emerald-700'
                                        : item.status === 'Completed' ||
                                            item.status.includes('shifts')
                                          ? 'text-stone-700'
                                          : 'text-stone-400'
                                    }`}
                                  >
                                    {item.status}
                                  </Text>
                                </HtmlTd>
                                {isSingleDay && (
                                  <>
                                    <HtmlTd className="px-3 py-2 text-center text-xs font-medium text-stone-600">
                                      {item.clockIn || '—'}
                                    </HtmlTd>
                                    <HtmlTd className="px-3 py-2 text-center text-xs font-medium text-stone-600">
                                      {item.clockOut || '—'}
                                    </HtmlTd>
                                  </>
                                )}
                                <HtmlTd className="px-3 py-2 text-right text-xs font-medium text-stone-700 tabular-nums">
                                  {item.regularHours > 0 ? `${item.regularHours.toFixed(1)}h` : '—'}
                                </HtmlTd>
                                <HtmlTd
                                  className={`px-3 py-2 text-right text-xs font-medium tabular-nums ${
                                    item.overtimeHours > 0
                                      ? 'text-[#810021] font-bold'
                                      : 'text-stone-400'
                                  }`}
                                >
                                  {item.overtimeHours > 0
                                    ? `${item.overtimeHours.toFixed(1)}h`
                                    : '0.0h'}
                                </HtmlTd>
                                <HtmlTd className="px-3 py-2 text-right text-xs font-bold text-[#810021] tabular-nums">
                                  {item.hoursWorked > 0 ? `${item.hoursWorked.toFixed(1)}h` : '—'}
                                </HtmlTd>
                              </HtmlTr>
                            ))
                          )}
                        </HtmlTbody>

                        <HtmlTfoot>
                          <HtmlTr className="bg-stone-100 border-t-2 border-stone-300">
                            <HtmlTd
                              colSpan={isSingleDay ? 5 : 3}
                              className="px-3 py-2.5 text-sm font-extrabold text-[#1A1617]"
                            >
                              Total Hours ({totals.presentCount} staff present)
                            </HtmlTd>
                            <HtmlTd className="px-3 py-2.5 text-right text-sm font-bold text-[#1A1617] tabular-nums">
                              {totals.regularHoursTotal.toFixed(1)}h
                            </HtmlTd>
                            <HtmlTd className="px-3 py-2.5 text-right text-sm font-bold text-[#810021] tabular-nums">
                              {totals.overtimeHoursTotal.toFixed(1)}h
                            </HtmlTd>
                            <HtmlTd className="px-3 py-2.5 text-right text-sm font-black text-[#810021] tabular-nums">
                              {totals.totalHoursLogged.toFixed(1)}h
                            </HtmlTd>
                          </HtmlTr>
                        </HtmlTfoot>
                      </HtmlTable>
                    </View>
                  ) : null}

                  {/* Document Signatures Strip */}
                  <View className="mt-8 pt-4 border-t border-stone-200 flex-row justify-between print-avoid-break">
                    <View className="items-center">
                      <View className="w-44 border-b border-stone-400 mb-1" />
                      <Text className="text-xs text-stone-500 font-medium">
                        Prepared By / Shift Manager
                      </Text>
                    </View>
                    <View className="items-center">
                      <View className="w-44 border-b border-stone-400 mb-1" />
                      <Text className="text-xs text-stone-500 font-medium">
                        Approved By / General Manager
                      </Text>
                    </View>
                  </View>
                </>
              ) : (
                /* Per-Employee DTR Cards (Unbroken A4 Page Blocks) */
                <View className="space-y-4">
                  {employeeGroups.length === 0 ? (
                    <View className="p-8 items-center justify-center border border-stone-200 rounded-xl">
                      <Text className="text-base text-stone-500 font-medium">
                        No daily punch logs found for this period.
                      </Text>
                    </View>
                  ) : (
                    employeeGroups.map((emp) => {
                      const timeline = buildEmployeeDtrTimeline({
                        dates: calendarDates,
                        logs: emp.logs,
                      });
                      return (
                        <View
                          key={emp.key}
                          className="print-avoid-break rounded-xl border border-stone-300 bg-white p-4 mb-4"
                        >
                          {/* Employee Header */}
                          <View className="flex-row items-center justify-between border-b border-stone-200 pb-2.5 mb-3">
                            <View>
                              <Text className="text-lg font-black text-[#1A1617]">{emp.name}</Text>
                              <Text className="text-xs font-medium text-stone-600">
                                @{emp.username} · {emp.role} (
                                {emp.isPosUser ? 'POS User' : 'Support Staff'})
                              </Text>
                            </View>
                            <View className="items-end">
                              <Text
                                className="text-base font-black text-[#810021]"
                                style={{ fontVariant: ['tabular-nums'] }}
                              >
                                Total: {timeline.grandTotal.totalHours.toFixed(1)}h
                              </Text>
                              <Text
                                className="text-xs font-semibold text-stone-600"
                                style={{ fontVariant: ['tabular-nums'] }}
                              >
                                Reg: {timeline.grandTotal.regularHours.toFixed(1)}h · OT:{' '}
                                {timeline.grandTotal.overtimeHours.toFixed(1)}h · ND:{' '}
                                {timeline.grandTotal.nightDiffHours.toFixed(1)}h
                              </Text>
                            </View>
                          </View>

                          {/* Date-by-date Mon-Sun Punch Table */}
                          {Platform.OS === 'web' && (
                            <HtmlTable className="monks-print-table w-full border-collapse text-left mb-4">
                              <HtmlThead>
                                <HtmlTr className="bg-stone-100 border-b border-stone-300">
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700">
                                    Date
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700">
                                    Day
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700 text-center">
                                    In
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700 text-center">
                                    Out
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700">
                                    Split Punches
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700 text-right">
                                    Reg
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700 text-right">
                                    OT
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-stone-700 text-right">
                                    ND
                                  </HtmlTh>
                                  <HtmlTh className="px-2 py-1.5 text-[11px] font-bold uppercase text-[#810021] text-right">
                                    Total
                                  </HtmlTh>
                                </HtmlTr>
                              </HtmlThead>
                              <HtmlTbody>
                                {timeline.rows.map((tRow, rIdx) => {
                                  if (tRow.kind === 'day') {
                                    const log = tRow.log;
                                    return (
                                      <HtmlTr
                                        key={`${tRow.dayInfo.isoDate}-${rIdx}`}
                                        className={`border-b border-stone-100 ${
                                          tRow.isWeekend || !tRow.isPresent ? 'bg-stone-50/70' : ''
                                        }`}
                                      >
                                        <HtmlTd className="px-2 py-1.5 text-xs font-semibold text-[#1A1617] tabular-nums">
                                          {tRow.dayInfo.isoDate}
                                        </HtmlTd>
                                        <HtmlTd
                                          className={`px-2 py-1.5 text-xs font-bold ${
                                            tRow.isWeekend ? 'text-[#810021]' : 'text-stone-600'
                                          }`}
                                        >
                                          {tRow.dayInfo.dayShort}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs text-stone-700 text-center tabular-nums">
                                          {log?.firstIn || '—'}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs text-stone-700 text-center tabular-nums">
                                          {log?.lastOut || '—'}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs text-stone-600">
                                          {log?.splitPunches ||
                                            (tRow.isPresent ? '—' : 'OFF / Absent')}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs text-stone-700 text-right tabular-nums">
                                          {log ? `${log.regularHours.toFixed(1)}h` : '—'}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs text-[#810021] font-semibold text-right tabular-nums">
                                          {log && log.overtimeHours > 0
                                            ? `${log.overtimeHours.toFixed(1)}h`
                                            : '—'}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs text-stone-600 text-right tabular-nums">
                                          {log && (log.nightDiffHours || 0) > 0
                                            ? `${(log.nightDiffHours || 0).toFixed(1)}h`
                                            : '—'}
                                        </HtmlTd>
                                        <HtmlTd className="px-2 py-1.5 text-xs font-bold text-[#1A1617] text-right tabular-nums">
                                          {log ? `${log.hoursWorked.toFixed(1)}h` : '—'}
                                        </HtmlTd>
                                      </HtmlTr>
                                    );
                                  }
                                  return (
                                    <HtmlTr
                                      key={`sub-${tRow.label}-${rIdx}`}
                                      className="bg-stone-100/90 border-y border-stone-300"
                                    >
                                      <HtmlTd
                                        colSpan={5}
                                        className="px-2 py-1.5 text-xs font-extrabold text-[#1A1617]"
                                      >
                                        {tRow.label} ({tRow.daysWorked}d)
                                      </HtmlTd>
                                      <HtmlTd className="px-2 py-1.5 text-xs font-bold text-[#1A1617] text-right tabular-nums">
                                        {tRow.regularHours.toFixed(1)}h
                                      </HtmlTd>
                                      <HtmlTd className="px-2 py-1.5 text-xs font-bold text-[#810021] text-right tabular-nums">
                                        {tRow.overtimeHours.toFixed(1)}h
                                      </HtmlTd>
                                      <HtmlTd className="px-2 py-1.5 text-xs font-bold text-stone-700 text-right tabular-nums">
                                        {tRow.nightDiffHours.toFixed(1)}h
                                      </HtmlTd>
                                      <HtmlTd className="px-2 py-1.5 text-xs font-black text-[#810021] text-right tabular-nums">
                                        {tRow.totalHours.toFixed(1)}h
                                      </HtmlTd>
                                    </HtmlTr>
                                  );
                                })}
                              </HtmlTbody>
                            </HtmlTable>
                          )}

                          {/* Employee + Supervisor Signature Lines */}
                          <View className="mt-4 pt-3 border-t border-stone-200 flex-row justify-between">
                            <View className="items-center">
                              <View className="w-40 border-b border-stone-400 mb-1" />
                              <Text className="text-xs text-stone-500 font-medium">
                                Employee Signature
                              </Text>
                            </View>
                            <View className="items-center">
                              <View className="w-40 border-b border-stone-400 mb-1" />
                              <Text className="text-xs text-stone-500 font-medium">
                                Supervisor / Manager Signature
                              </Text>
                            </View>
                          </View>
                        </View>
                      );
                    })
                  )}
                </View>
              )}
            </View>
          </ScrollView>

          {/* Modal Action Footer */}
          <View className="flex-col sm:flex-row sm:items-center justify-between px-4 sm:px-5 py-3 border-t border-[#D8D2C5] bg-[#F5F3EB] gap-2.5">
            <View className="flex-row flex-wrap items-center gap-2">
              <Pressable
                onPress={handleBrowserPrint}
                className="flex-1 sm:flex-initial flex-row items-center justify-center gap-2 px-4 rounded-xl bg-[#1A1617] active:opacity-90 min-h-[48px]"
                accessibilityLabel="Print Daily Time Record to A4"
              >
                <Printer size={18} color="#F5F3EB" />
                <Text className="text-base font-bold text-white">Print (A4)</Text>
              </Pressable>

              <Pressable
                onPress={handleExportExcel}
                className="flex-1 sm:flex-initial flex-row items-center justify-center gap-2 px-4 rounded-xl bg-[#F5F3EB] border border-[#D8D2C5] active:opacity-85 min-h-[48px]"
                accessibilityLabel="Export Daily Time Record to Excel"
              >
                <FileSpreadsheet size={18} color="#810021" />
                <Text className="text-base font-bold text-[#1A1617]">Export Excel</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={onClose}
              className="w-full sm:w-auto px-5 rounded-xl border border-[#D8D2C5] bg-[#F5F3EB] active:opacity-85 min-h-[48px] items-center justify-center"
            >
              <Text className="text-base font-bold text-[#1A1617]">Close</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};
