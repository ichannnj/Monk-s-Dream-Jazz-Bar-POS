import React, { useState } from 'react';
import { View, Text, Pressable, Platform } from 'react-native';
import { Printer, Download, Receipt, FileText, FileSpreadsheet } from 'lucide-react-native';
import { VENUE_BRAND } from '@monks/shared';
import { toast } from '@/features/shared/toast/useToastStore';
import { printHtmlElement, downloadTextFile } from '@/features/shared';
import { usePrinterStationStore } from '@/features/printer/application/usePrinterStationStore';
import { AdminModal } from '../../components';
import { readingsApi, type ReadingData } from '../../../data/readings.api';
import { exportSingleReadingToExcel } from '../../../utils/readingExcelExport';
import { ReadingDocumentSheet } from './components/ReadingDocumentSheet';
import { ReadingThermalSheet } from './components/ReadingThermalSheet';

interface ReadingReportModalProps {
  visible: boolean;
  reading: ReadingData | null;
  onClose: () => void;
  isReadOnly?: boolean;
}

export const ReadingReportModal: React.FC<ReadingReportModalProps> = ({
  visible,
  reading,
  onClose,
  isReadOnly = false,
}) => {
  const [viewMode, setViewMode] = useState<'document' | 'thermal'>('document');
  const [isSendingToThermal, setIsSendingToThermal] = useState(false);
  const paperWidth = usePrinterStationStore((s) => s.paperWidth);
  const setPaperWidth = usePrinterStationStore((s) => s.setPaperWidth);
  const activeRollWidth: '57mm' | '80mm' = paperWidth === '80mm' ? '80mm' : '57mm';

  if (!reading) return null;

  const isZReading = reading.reading_type === 'Z_READING';
  const isYReading = reading.reading_type === 'Y_READING';
  const title = isZReading
    ? `Shift Z-Reading #${reading.z_number || 1}`
    : isYReading
      ? `Shift Handover Y-Reading #${reading.y_number || 1}`
      : 'Mid-Shift X-Reading (Interim)';

  const drawerLabel =
    reading.drawer_target === 'bar'
      ? 'Bar Station Till'
      : reading.drawer_target === 'main'
        ? 'Main Floor Till'
        : 'Consolidated Venue (All Tills)';

  const handleBrowserPrint = () => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const targetId =
        viewMode === 'thermal' ? 'monks-reading-thermal-area' : 'monks-reading-print-area';
      const isThermal = viewMode === 'thermal';
      printHtmlElement(targetId, {
        title: `${title} - Monk's Dream POS`,
        isThermal,
        pageSize: isThermal ? activeRollWidth : 'A4',
      });
    } else {
      toast.info('Printing is supported in web desktop view.');
    }
  };

  const handleSendToThermal = async () => {
    setIsSendingToThermal(true);
    try {
      await readingsApi.enqueueThermalPrintJob(reading);
      toast.success(`${title} sent to POS thermal printer!`, {
        title: 'Thermal Slip Enqueued',
      });
    } catch {
      toast.error('Failed to enqueue thermal print job', { title: 'Printer Error' });
    } finally {
      setIsSendingToThermal(false);
    }
  };

  const handleExportExcel = async () => {
    try {
      await exportSingleReadingToExcel(reading);
      toast.success('Reading report exported to Excel (.xlsx)', { title: 'Excel Export Ready' });
    } catch (err: any) {
      console.error('[ReadingReportModal] Excel export error:', err);
      toast.error('Failed to export report to Excel', { title: 'Export Error' });
    }
  };

  const handleDownloadText = () => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;

    const reportText = `================================================
${VENUE_BRAND.venueNameUpper}
${title.toUpperCase()}
================================================
Drawer Scope: ${drawerLabel}
Opened At:    ${new Date(reading.opened_at).toLocaleString()}
Generated At: ${new Date(reading.generated_at || reading.closed_at || Date.now()).toLocaleString()}
Staff:        ${reading.outgoing_staff_name || reading.performed_by_name || 'Manager'}
Invoice Range: ${reading.first_receipt_no} - ${reading.last_receipt_no}
Transactions: ${reading.transaction_count}

GROSS SALES:      ${reading.gross_sales.toFixed(2)}
DISCOUNTS:       -${reading.discount_total.toFixed(2)}
NET SALES:        ${reading.net_sales.toFixed(2)}

CASH TENDER:      ${reading.tender_cash.toFixed(2)}
CARD TENDER:      ${reading.tender_card.toFixed(2)}
${
  (reading.tender_gcash || 0) > 0 || (reading.tender_bank_transfer || 0) > 0
    ? `GCASH TENDER:     ${(reading.tender_gcash || 0).toFixed(2)}
BANK TRANSFER QR: ${(reading.tender_bank_transfer || 0).toFixed(2)}${
        (reading.tender_digital_other || 0) > 0
          ? `\nOTHER DIGITAL:    ${(reading.tender_digital_other || 0).toFixed(2)}`
          : ''
      }`
    : `DIGITAL TENDER:   ${reading.tender_digital.toFixed(2)}`
}
DELIVERY TENDER:  ${reading.tender_delivery.toFixed(2)}
TOTAL TENDER:     ${reading.total_tender.toFixed(2)}

STARTING FLOAT:   ${reading.opening_float.toFixed(2)}
EXPECTED CASH:    ${reading.expected_cash.toFixed(2)}
${reading.counted_cash !== undefined ? `COUNTED CASH:     ${reading.counted_cash.toFixed(2)}\nVARIANCE:         ${(reading.variance || 0).toFixed(2)}` : ''}
================================================`;

    const filename = `${reading.reading_type}_${reading.drawer_target}_${new Date().toISOString().slice(0, 10)}.txt`;
    downloadTextFile(reportText, filename, 'text/plain;charset=utf-8');

    toast.success('Reading report downloaded as text file', { title: 'Downloaded' });
  };

  return (
    <AdminModal
      visible={visible}
      onClose={onClose}
      title={title}
      subtitle={`${drawerLabel} • Non-resettable Fiscal Audit`}
      icon={
        isZReading ? <Receipt size={22} color="#810021" /> : <FileText size={22} color="#810021" />
      }
      size="full"
      contentClassName="bg-[#EAE6DA]"
      footer={
        <View className="flex-col md:flex-row items-stretch md:items-center justify-between w-full gap-3">
          <View className="flex-row items-center gap-2 flex-wrap">
            <Pressable
              onPress={handleBrowserPrint}
              className="flex-1 sm:flex-initial flex-row items-center justify-center gap-2 px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:opacity-85 min-h-[48px]"
            >
              <Printer size={18} color="#1A1617" />
              <Text className="text-base font-bold text-[#1A1617]">
                {viewMode === 'thermal' ? `Print ${activeRollWidth} Slip` : 'Print A4'}
              </Text>
            </Pressable>

            {!isReadOnly ? (
              <Pressable
                onPress={handleSendToThermal}
                disabled={isSendingToThermal}
                className="flex-1 sm:flex-initial flex-row items-center justify-center gap-2 px-4 rounded-xl bg-[#810021] active:opacity-90 min-h-[48px]"
              >
                <Receipt size={18} color="#F5F3EB" />
                <Text className="text-base font-bold text-white">
                  {isSendingToThermal ? 'Sending...' : `Thermal ${activeRollWidth}`}
                </Text>
              </Pressable>
            ) : null}
          </View>

          <View className="flex-row items-center gap-2 flex-wrap">
            <Pressable
              onPress={handleExportExcel}
              className="flex-1 sm:flex-initial flex-row items-center justify-center gap-2 px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:bg-[#F5F3EB] min-h-[48px]"
            >
              <FileSpreadsheet size={18} color="#810021" />
              <Text className="text-base font-bold text-[#1A1617]">Excel (.xlsx)</Text>
            </Pressable>

            <Pressable
              onPress={handleDownloadText}
              className="flex-row items-center justify-center gap-2 px-4 rounded-xl bg-[#F5F3EB] border border-[#E2DED6] active:bg-[#F5F3EB] min-h-[48px]"
            >
              <Download size={18} color="#1A1617" />
              <Text className="text-base font-bold text-[#1A1617]">Text</Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              className="px-5 rounded-xl bg-[#1A1617] active:opacity-90 min-h-[48px] items-center justify-center"
            >
              <Text className="text-base font-bold text-white">Close</Text>
            </Pressable>
          </View>
        </View>
      }
    >
      {/* Format Switcher */}
      <View className="flex-row bg-[#E2DED6]/60 p-1 rounded-xl self-start mb-4">
        <Pressable
          onPress={() => setViewMode('document')}
          className={`px-4 rounded-lg min-h-[48px] flex-row items-center ${
            viewMode === 'document' ? 'bg-[#F5F3EB] border border-[#E2DED6]' : ''
          }`}
        >
          <Text
            className={`text-base font-bold ${
              viewMode === 'document' ? 'text-[#1A1617]' : 'text-[#706864]'
            }`}
          >
            A4 Report
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('thermal')}
          className={`px-4 rounded-lg min-h-[48px] flex-row items-center ${
            viewMode === 'thermal' ? 'bg-[#F5F3EB] border border-[#E2DED6]' : ''
          }`}
        >
          <Text
            className={`text-base font-bold ${
              viewMode === 'thermal' ? 'text-[#1A1617]' : 'text-[#706864]'
            }`}
          >
            {activeRollWidth} Thermal
          </Text>
        </Pressable>
      </View>

      {/* Report Body (A4/thermal <= 14px print sizing scoped strictly inside sheet components) */}
      {viewMode === 'document' ? (
        <ReadingDocumentSheet
          reading={reading}
          title={title}
          drawerLabel={drawerLabel}
          isYReading={isYReading}
        />
      ) : (
        <ReadingThermalSheet
          reading={reading}
          title={title}
          drawerLabel={drawerLabel}
          isYReading={isYReading}
          paperWidth={activeRollWidth}
          onPaperWidthChange={setPaperWidth}
        />
      )}
    </AdminModal>
  );
};
