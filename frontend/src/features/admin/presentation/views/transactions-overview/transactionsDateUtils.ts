import {
  getReportBounds,
  formatHumanDateLabel,
  formatHumanRangeLabel,
  type DateBounds,
  type ReportPeriod,
} from '@/features/shared/utils/businessDay';
import { type TimeframePeriod } from './transactionsOverview.types';

/**
 * Delegates to the shared Asia/Manila 6:00 AM business-day contract.
 * Every Reports & Fiscal Hub view uses this single implementation.
 */
export function calculateDateBounds(
  selectedPeriod: TimeframePeriod,
  specificDate: string,
  selectedWeekRange: { startStr: string; endStr: string } | null,
  selectedMonthYear: { year: number; month: number },
  customRange?: { startDate: string; endDate: string } | null
): DateBounds {
  return getReportBounds(
    selectedPeriod as ReportPeriod,
    specificDate,
    selectedWeekRange,
    selectedMonthYear,
    new Date(),
    customRange
  );
}

export function formatTimeframeDisplayLabel(
  selectedPeriod: TimeframePeriod,
  specificDate: string,
  selectedWeekRange: { startStr: string; endStr: string } | null,
  selectedMonthYear: { year: number; month: number },
  customRange?: { startDate: string; endDate: string } | null
): string {
  const bounds = calculateDateBounds(
    selectedPeriod,
    specificDate,
    selectedWeekRange,
    selectedMonthYear,
    customRange
  );

  switch (selectedPeriod) {
    case 'daily':
      return bounds.businessStartDate
        ? `Today · ${formatHumanDateLabel(bounds.businessStartDate)}`
        : 'Today (Daily)';
    case 'yesterday':
      return bounds.businessStartDate
        ? `Yesterday · ${formatHumanDateLabel(bounds.businessStartDate)}`
        : 'Yesterday';
    case 'last_7_days':
      return 'Last 7 Days';
    case 'weekly':
      return 'This Week (WTD)';
    case 'select_week': {
      if (!bounds.businessStartDate || !bounds.businessEndDate) return 'Specific Week';
      return formatHumanRangeLabel(bounds.businessStartDate, bounds.businessEndDate);
    }
    case 'monthly':
      return 'This Month (MTD)';
    case 'select_month': {
      const d = new Date(selectedMonthYear.year, selectedMonthYear.month, 1);
      return d.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    }
    case 'yearly':
      return 'This Year (YTD)';
    case 'custom':
      return specificDate ? formatHumanDateLabel(specificDate) : 'Specific Date';
    case 'custom_range':
      return customRange
        ? formatHumanRangeLabel(customRange.startDate, customRange.endDate)
        : 'Custom Range';
    default:
      return 'Today (Daily)';
  }
}
