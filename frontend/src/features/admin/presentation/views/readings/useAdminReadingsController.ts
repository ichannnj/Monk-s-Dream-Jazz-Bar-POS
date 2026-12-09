import { useState, useCallback, useMemo, useEffect } from 'react';
import { toast } from '@/features/shared/toast/useToastStore';
import {
  readingsApi,
  zRecordToReadingData,
  yRecordToReadingData,
  type ReadingData,
  type ZReadingRecord,
  type YReadingRecord,
  type ShiftVariancePoint,
} from '../../../data/readings.api';
import {
  exportSingleReadingToExcel,
  exportReadingsArchiveToExcel,
} from '../../../utils/readingExcelExport';

export const useAdminReadingsController = () => {
  const [drawerScope, setDrawerScope] = useState<'consolidated' | 'main' | 'bar'>('consolidated');
  const [activeReading, setActiveReading] = useState<ReadingData | null>(null);
  const [zHistory, setZHistory] = useState<ZReadingRecord[]>([]);
  const [yHistory, setYHistory] = useState<YReadingRecord[]>([]);
  const [varianceTrend, setVarianceTrend] = useState<ShiftVariancePoint[]>([]);
  const [historyTab, setHistoryTab] = useState<'z_readings' | 'y_handovers'>('z_readings');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [archiveSearch, setArchiveSearch] = useState('');
  const [archiveDrawer, setArchiveDrawer] = useState<'all' | 'consolidated' | 'main' | 'bar'>(
    'all'
  );

  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedReport, setSelectedReport] = useState<ReadingData | null>(null);
  const [zCloseModalVisible, setZCloseModalVisible] = useState(false);
  const [yCloseModalVisible, setYCloseModalVisible] = useState(false);
  const [yShiftReading, setYShiftReading] = useState<ReadingData | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [reading, zList, yList, variancePoints] = await Promise.all([
        readingsApi.fetchCurrentXReading(drawerScope),
        readingsApi.fetchZReadingHistory(),
        readingsApi.fetchYReadingHistory(),
        readingsApi.fetchShiftVarianceHistory(),
      ]);
      setActiveReading(reading);
      setZHistory(zList);
      setYHistory(yList);
      setVarianceTrend(variancePoints);
    } catch (err: any) {
      console.error('[AdminReadingsView] Error loading readings data:', err);
      toast.error('Failed to load readings data from database', { title: 'Fetch Error' });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [drawerScope]);

  useEffect(() => {
    setIsLoading(true);
    loadData();
  }, [loadData]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    loadData();
  };

  const handleOpenXReading = () => {
    if (!activeReading) return;
    setSelectedReport(activeReading);
    setReportModalVisible(true);
  };

  const handleOpenYClose = async () => {
    try {
      const shiftReading = await readingsApi.fetchCurrentXReading(drawerScope, 'shift');
      setYShiftReading(shiftReading);
    } catch (err) {
      console.warn('[AdminReadingsView] Could not pre-fetch shift reading:', err);
      setYShiftReading(activeReading);
    }
    setYCloseModalVisible(true);
  };

  const handleOpenZClose = () => {
    if (!activeReading) return;
    setZCloseModalVisible(true);
  };

  const handleZSuccess = (zRecord: ZReadingRecord) => {
    loadData();
    setSelectedReport(zRecordToReadingData(zRecord));
    setReportModalVisible(true);
  };

  const handleYSuccess = (yRecord: YReadingRecord) => {
    loadData();
    setSelectedReport(yRecordToReadingData(yRecord));
    setReportModalVisible(true);
  };

  const handleExportExcel = async () => {
    if (!activeReading) return;
    try {
      await exportSingleReadingToExcel(activeReading);
      toast.success('Reading exported to Excel (.xlsx)', { title: 'Export Ready' });
    } catch (err: any) {
      console.error('[AdminReadingsView] Excel export error:', err);
      toast.error('Failed to export reading to Excel', { title: 'Export Error' });
    }
  };

  const filteredZHistory = useMemo(() => {
    return zHistory.filter((rec) => {
      if (archiveDrawer !== 'all' && rec.drawer_target !== archiveDrawer) return false;
      if (archiveSearch.trim()) {
        const q = archiveSearch.toLowerCase().trim();
        const matchNum =
          `z-${rec.z_number}`.toLowerCase().includes(q) || String(rec.z_number).includes(q);
        const matchStaff = (rec.performed_by_name || '').toLowerCase().includes(q);
        const matchNotes = (rec.notes || '').toLowerCase().includes(q);
        const matchDate = new Date(rec.closed_at).toLocaleDateString().includes(q);
        return matchNum || matchStaff || matchNotes || matchDate;
      }
      return true;
    });
  }, [zHistory, archiveDrawer, archiveSearch]);

  const filteredYHistory = useMemo(() => {
    return yHistory.filter((rec) => {
      if (archiveDrawer !== 'all' && rec.drawer_target !== archiveDrawer) return false;
      if (archiveSearch.trim()) {
        const q = archiveSearch.toLowerCase().trim();
        const matchNum =
          `y-${rec.y_number}`.toLowerCase().includes(q) || String(rec.y_number).includes(q);
        const matchOut = (rec.outgoing_staff_name || '').toLowerCase().includes(q);
        const matchIn = (rec.incoming_staff_name || '').toLowerCase().includes(q);
        const matchNotes = (rec.notes || '').toLowerCase().includes(q);
        const matchDate = new Date(rec.closed_at).toLocaleDateString().includes(q);
        return matchNum || matchOut || matchIn || matchNotes || matchDate;
      }
      return true;
    });
  }, [yHistory, archiveDrawer, archiveSearch]);

  const handleExportArchive = async () => {
    try {
      if (historyTab === 'z_readings') {
        await exportReadingsArchiveToExcel('Z_READING', filteredZHistory);
        toast.success(`Exported ${filteredZHistory.length} Z-Readings to Excel (.xlsx)`, {
          title: 'Archive Exported',
        });
      } else {
        await exportReadingsArchiveToExcel('Y_READING', filteredYHistory);
        toast.success(`Exported ${filteredYHistory.length} Y-Handovers to Excel (.xlsx)`, {
          title: 'Archive Exported',
        });
      }
    } catch (err: any) {
      console.error('[AdminReadingsView] Archive export error:', err);
      toast.error('Failed to export archive to Excel', { title: 'Export Error' });
    }
  };

  return {
    drawerScope,
    setDrawerScope,
    activeReading,
    yShiftReading,
    varianceTrend,
    historyTab,
    setHistoryTab,
    isLoading,
    isRefreshing,
    archiveSearch,
    setArchiveSearch,
    archiveDrawer,
    setArchiveDrawer,
    reportModalVisible,
    setReportModalVisible,
    selectedReport,
    setSelectedReport,
    zCloseModalVisible,
    setZCloseModalVisible,
    yCloseModalVisible,
    setYCloseModalVisible,
    handleRefresh,
    handleOpenXReading,
    handleOpenYClose,
    handleOpenZClose,
    handleZSuccess,
    handleYSuccess,
    handleExportExcel,
    filteredZHistory,
    filteredYHistory,
    handleExportArchive,
  };
};
