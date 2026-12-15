import { supabase } from '@/features/shared/infrastructure/supabase';
import { toBusinessDate } from '@/features/shared/utils/businessDay';
import { isDoorChargeItem } from '@/features/checkout/utils/taxAndDiscountCalculator';
import { stationMatches } from './api/financialSummary.api';
import type {
  SalesTrendsReport,
  SalesTrendsFilterParams,
  DayOfWeekTrend,
  TimelineDataPoint,
  BestSellerTrendItem,
} from '../domain/trends.types';

const PAGE_SIZE = 1000;

async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: any }>
): Promise<{ data: T[]; error: any }> {
  const rows: T[] = [];
  let offset = 0;
  while (true) {
    const { data, error } = await fetchPage(offset, offset + PAGE_SIZE - 1);
    if (error) {
      return { data: rows, error };
    }
    const batch = data || [];
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }
  return { data: rows, error: null };
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const DAY_SHORT_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Standard restaurant week order: Monday (1) to Sunday (0)
const RESTAURANT_DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function getIsoWeekLabel(date: Date): { key: string; label: string; shortLabel: string } {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);

  // Compute Monday date of this week
  const monday = new Date(date);
  const diffToMon = (monday.getDay() + 6) % 7;
  monday.setDate(monday.getDate() - diffToMon);

  const sunday = new Date(monday);
  sunday.setDate(sunday.getDate() + 6);

  const mFmt = monday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const sFmt = sunday.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return {
    key: `${d.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`,
    label: `Week ${weekNo} (${mFmt} – ${sFmt})`,
    shortLabel: `W${weekNo}`,
  };
}

export const trendsApi = {
  /**
   * Generates a comprehensive Sales and Product Trends Report directly from PostgreSQL
   */
  async getSalesTrendsReport(params?: SalesTrendsFilterParams): Promise<SalesTrendsReport> {
    const filterOptions = params || {};

    // 1 & 2. Paginate payments and non-cancelled order items in parallel so
    // Monthly / YTD trends are never silently clipped at PostgREST's 1,000-row cap.
    const [paymentsRes, orderItemsRes] = await Promise.all([
      fetchAllPages<any>((from, to) => {
        let q = (supabase.from as any)('payments')
          .select(
            'id, amount, service_charge, discount_amount, payment_method, operating_mode, created_at, drawer_target, tab_id, group_tab_ids, tabs(order_channel, operating_mode)'
          )
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to);

        if (filterOptions.startDate) q = q.gte('created_at', filterOptions.startDate);
        if (filterOptions.endDate) q = q.lt('created_at', filterOptions.endDate);
        return q;
      }),
      fetchAllPages<any>((from, to) => {
        let q = (supabase.from as any)('order_items')
          .select(
            'id, product_id, quantity, unit_price, status, created_at, orders(id, tab_id, status, tabs(id, status, order_channel, operating_mode)), products(id, name, base_price, categories(id, name, slug))'
          )
          .neq('status', 'CANCELLED')
          .order('created_at', { ascending: true })
          .order('id', { ascending: true })
          .range(from, to);

        if (filterOptions.startDate) q = q.gte('created_at', filterOptions.startDate);
        if (filterOptions.endDate) q = q.lt('created_at', filterOptions.endDate);
        return q;
      }),
    ]);

    if (paymentsRes.error) {
      console.error('[trendsApi.getSalesTrendsReport] Payments query error:', paymentsRes.error);
      throw paymentsRes.error;
    }

    if (orderItemsRes.error) {
      console.warn(
        '[trendsApi.getSalesTrendsReport] Order items query error:',
        orderItemsRes.error
      );
    }

    const rawPayments = paymentsRes.data;
    const rawOrderItems = orderItemsRes.data;

    // Build per-tab Door Charge gross map so Event Door Charges (pass-through
    // artist cover charges) are excluded from F&B trends just like get_financial_summary.
    const dcByTab = new Map<string, number>();
    for (const item of rawOrderItems) {
      if (
        !isDoorChargeItem({
          productId: item.product_id,
          categorySlug: item.products?.categories?.slug,
          productName: item.products?.name,
        })
      ) {
        continue;
      }
      const tabId = item.orders?.tab_id || item.orders?.tabs?.id;
      if (!tabId) continue;
      const qty = Number(item.quantity) || 0;
      const price = Number(item.unit_price || item.products?.base_price || 0);
      if (qty > 0 && price > 0) {
        dcByTab.set(tabId, (dcByTab.get(tabId) || 0) + qty * price);
      }
    }

    // Filter payments by operating mode and station if specified
    const filteredPayments = rawPayments.filter((p) => {
      const mode = (p.operating_mode || p.tabs?.operating_mode || 'CAFE').toUpperCase();
      if (
        filterOptions.filterMode &&
        filterOptions.filterMode !== 'ALL' &&
        mode !== filterOptions.filterMode
      ) {
        return false;
      }
      return stationMatches(filterOptions.station || 'ALL', p.tabs?.order_channel, p.drawer_target);
    });

    // Group split-tender payment legs by check (tab_id || id) so multi-tender
    // checks deduct per-tab Door Charge exactly once and count as a single order.
    const groupedChecks = new Map<
      string,
      {
        createdAt: string;
        netAmt: number;
        grossAmt: number;
        hasNonComp: boolean;
        coveredTabs: Set<string>;
      }
    >();

    for (const p of filteredPayments) {
      const orderKey = p.tab_id || p.id;
      const amt = Number(p.amount) || 0;
      const sc = Number(p.service_charge) || 0;
      const netAmt = amt - sc;
      const grossAmt = netAmt + (Number(p.discount_amount) || 0);
      const isNonComp = String(p.payment_method || '').toUpperCase() !== 'COMP';

      const existing = groupedChecks.get(orderKey) || {
        createdAt: p.created_at,
        netAmt: 0,
        grossAmt: 0,
        hasNonComp: false,
        coveredTabs: new Set<string>(),
      };

      existing.netAmt += netAmt;
      existing.grossAmt += grossAmt;
      if (isNonComp) existing.hasNonComp = true;
      if (p.tab_id) existing.coveredTabs.add(p.tab_id);
      if (Array.isArray(p.group_tab_ids)) {
        for (const gid of p.group_tab_ids) {
          if (gid) existing.coveredTabs.add(gid);
        }
      }
      groupedChecks.set(orderKey, existing);
    }

    // Compute Totals — gross includes discounts, excludes Door Charge pass-through,
    // and counts split-tender checks once per tab_id.
    let totalGrossSales = 0;
    let totalNetSales = 0;
    const orderTabs = new Set<string>();
    const deductedDcTabs = new Set<string>();

    // Day of Week Accumulators: index 0 to 6
    const dayOfWeekData = Array.from({ length: 7 }, () => ({
      sales: 0,
      tabs: new Set<string>(),
      datesSeen: new Set<string>(),
    }));

    // Timeline Maps
    const dailyMap = new Map<string, { date: Date; sales: number; tabs: Set<string> }>();
    const weeklyMap = new Map<
      string,
      { label: string; shortLabel: string; date: Date; sales: number; tabs: Set<string> }
    >();
    const monthlyMap = new Map<
      string,
      { label: string; shortLabel: string; date: Date; sales: number; tabs: Set<string> }
    >();

    for (const [orderKey, check] of groupedChecks.entries()) {
      let checkDc = 0;
      if (check.hasNonComp) {
        for (const tid of check.coveredTabs) {
          if (!deductedDcTabs.has(tid)) {
            checkDc += dcByTab.get(tid) || 0;
            deductedDcTabs.add(tid);
          }
        }
      }

      const adjNet = Math.max(0, check.netAmt - checkDc);
      const adjGross = Math.max(0, check.grossAmt - checkDc);
      totalGrossSales += adjGross;
      totalNetSales += adjNet;
      if (orderKey) orderTabs.add(orderKey);

      // Attribute to the Manila 6:00 AM business date, never the device day.
      const dateKey = toBusinessDate(check.createdAt);
      const pDate = new Date(`${dateKey}T12:00:00`);
      if (isNaN(pDate.getTime())) continue;

      const dayIdx = pDate.getDay(); // 0-6
      const monthKey = dateKey.slice(0, 7); // "YYYY-MM"
      const weekInfo = getIsoWeekLabel(pDate);

      // Accumulate Day of Week
      dayOfWeekData[dayIdx].sales += adjGross;
      if (orderKey) dayOfWeekData[dayIdx].tabs.add(orderKey);
      dayOfWeekData[dayIdx].datesSeen.add(dateKey);

      // Accumulate Daily Timeline
      const curDaily = dailyMap.get(dateKey) || {
        date: pDate,
        sales: 0,
        tabs: new Set<string>(),
      };
      curDaily.sales += adjGross;
      if (orderKey) curDaily.tabs.add(orderKey);
      dailyMap.set(dateKey, curDaily);

      // Accumulate Weekly Timeline
      const curWeekly = weeklyMap.get(weekInfo.key) || {
        label: weekInfo.label,
        shortLabel: weekInfo.shortLabel,
        date: pDate,
        sales: 0,
        tabs: new Set<string>(),
      };
      curWeekly.sales += adjGross;
      if (orderKey) curWeekly.tabs.add(orderKey);
      weeklyMap.set(weekInfo.key, curWeekly);

      // Accumulate Monthly Timeline
      const monthLabel = pDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
      const monthShort = pDate.toLocaleDateString('en-US', { month: 'short' });
      const curMonthly = monthlyMap.get(monthKey) || {
        label: monthLabel,
        shortLabel: monthShort,
        date: pDate,
        sales: 0,
        tabs: new Set<string>(),
      };
      curMonthly.sales += adjGross;
      if (orderKey) curMonthly.tabs.add(orderKey);
      monthlyMap.set(monthKey, curMonthly);
    }

    const totalOrders = orderTabs.size;
    const averageTicket = totalOrders > 0 ? totalNetSales / totalOrders : 0;

    // Build Day of Week Trends in restaurant order (Mon -> Sun)
    let maxDaySales = 0;
    for (const d of dayOfWeekData) {
      if (d.sales > maxDaySales) maxDaySales = d.sales;
    }

    const dayOfWeekTrends: DayOfWeekTrend[] = RESTAURANT_DAY_ORDER.map((dayIdx) => {
      const raw = dayOfWeekData[dayIdx];
      const distinctDatesCount = Math.max(raw.datesSeen.size, 1);
      const avgSales = raw.sales / distinctDatesCount;
      const pctOfWeekly = totalGrossSales > 0 ? (raw.sales / totalGrossSales) * 100 : 0;
      const isBestDay = maxDaySales > 0 && raw.sales === maxDaySales;

      return {
        dayIndex: dayIdx,
        dayName: DAY_NAMES[dayIdx],
        shortName: DAY_SHORT_NAMES[dayIdx],
        totalSales: raw.sales,
        orderCount: raw.tabs.size,
        averageSales: avgSales,
        isBestDay,
        percentageOfWeeklyTotal: Math.round(pctOfWeekly * 10) / 10,
      };
    });

    const bestDay = dayOfWeekTrends.find((d) => d.isBestDay) || null;

    // Build Daily Timeline (sorted chronologically)
    const sortedDailyKeys = Array.from(dailyMap.keys()).sort();
    const maxDailySales = Math.max(...Array.from(dailyMap.values()).map((d) => d.sales), 0);

    const dailyTimeline: TimelineDataPoint[] = sortedDailyKeys.map((dateKey) => {
      const d = dailyMap.get(dateKey)!;
      const dateObj = new Date(dateKey + 'T00:00:00');
      const label = dateObj.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      const shortLabel = String(dateObj.getDate()).padStart(2, '0');
      const isPeak = maxDailySales > 0 && d.sales === maxDailySales;

      return {
        key: dateKey,
        label,
        shortLabel,
        sales: d.sales,
        orderCount: d.tabs.size,
        averageTicket: d.tabs.size > 0 ? d.sales / d.tabs.size : 0,
        isPeak,
        periodType: 'day',
      };
    });

    const peakDaily = dailyTimeline.find((d) => d.isPeak) || null;

    // Build Weekly Timeline (sorted chronologically)
    const sortedWeeklyKeys = Array.from(weeklyMap.keys()).sort();
    const maxWeeklySales = Math.max(...Array.from(weeklyMap.values()).map((w) => w.sales), 0);

    const weeklyTimeline: TimelineDataPoint[] = sortedWeeklyKeys.map((weekKey) => {
      const w = weeklyMap.get(weekKey)!;
      const isPeak = maxWeeklySales > 0 && w.sales === maxWeeklySales;

      return {
        key: weekKey,
        label: w.label,
        shortLabel: w.shortLabel,
        sales: w.sales,
        orderCount: w.tabs.size,
        averageTicket: w.tabs.size > 0 ? w.sales / w.tabs.size : 0,
        isPeak,
        periodType: 'week',
      };
    });

    const peakWeekly = weeklyTimeline.find((w) => w.isPeak) || null;

    // Build Monthly Timeline (sorted chronologically)
    const sortedMonthlyKeys = Array.from(monthlyMap.keys()).sort();
    const maxMonthlySales = Math.max(...Array.from(monthlyMap.values()).map((m) => m.sales), 0);

    const monthlyTimeline: TimelineDataPoint[] = sortedMonthlyKeys.map((monthKey) => {
      const m = monthlyMap.get(monthKey)!;
      const isPeak = maxMonthlySales > 0 && m.sales === maxMonthlySales;

      return {
        key: monthKey,
        label: m.label,
        shortLabel: m.shortLabel,
        sales: m.sales,
        orderCount: m.tabs.size,
        averageTicket: m.tabs.size > 0 ? m.sales / m.tabs.size : 0,
        isPeak,
        periodType: 'month',
      };
    });

    const peakMonthly = monthlyTimeline.find((m) => m.isPeak) || null;

    // 3. Aggregate Best Sellers Matrix
    const productAggregationMap = new Map<
      string,
      {
        id: string;
        name: string;
        category: string;
        soldCount: number;
        salesAmount: number;
        unitPrice: number;
      }
    >();

    const categoriesSet = new Set<string>();

    // Filter order items strictly to settled tabs matching station and mode
    const settledOrderItems = rawOrderItems.filter((item) => {
      const tabStatus = String(item.orders?.tabs?.status || '').toUpperCase();
      const orderStatus = String(item.orders?.status || '').toUpperCase();
      if (tabStatus !== 'BILLED' && tabStatus !== 'CLOSED' && orderStatus !== 'COMPLETED') {
        return false;
      }
      const itemMode = String(item.orders?.tabs?.operating_mode || 'CAFE').toUpperCase();
      if (
        filterOptions.filterMode &&
        filterOptions.filterMode !== 'ALL' &&
        itemMode !== filterOptions.filterMode
      ) {
        return false;
      }
      return stationMatches(filterOptions.station || 'ALL', item.orders?.tabs?.order_channel);
    });

    for (const item of settledOrderItems) {
      if (
        isDoorChargeItem({
          productId: item.product_id,
          categorySlug: item.products?.categories?.slug,
          productName: item.products?.name,
        })
      ) {
        continue;
      }

      const pid = item.product_id;
      const prodName = item.products?.name || 'Menu Item';
      const catName = item.products?.categories?.name || 'General';
      const qty = Number(item.quantity) || 0;
      if (qty <= 0) continue;
      const price = Number(item.unit_price || item.products?.base_price || 0);
      const totalItemSales = qty * price;

      categoriesSet.add(catName);

      const existing = productAggregationMap.get(pid) || {
        id: pid,
        name: prodName,
        category: catName,
        soldCount: 0,
        salesAmount: 0,
        unitPrice: price,
      };

      existing.soldCount += qty;
      existing.salesAmount += totalItemSales;
      if (price > 0) existing.unitPrice = price;

      productAggregationMap.set(pid, existing);
    }

    const aggregatedProducts = Array.from(productAggregationMap.values());
    const topRevenue = aggregatedProducts.reduce(
      (max, p) => (p.salesAmount > max ? p.salesAmount : max),
      0
    );
    const topSold = aggregatedProducts.reduce(
      (max, p) => (p.soldCount > max ? p.soldCount : max),
      0
    );

    // Default ranking by revenue
    const sortedProducts = aggregatedProducts.sort((a, b) => b.salesAmount - a.salesAmount);

    const bestSellers: BestSellerTrendItem[] = sortedProducts.map((p, idx) => {
      const progressPercent =
        topRevenue > 0
          ? Math.min(100, Math.max(10, Math.round((p.salesAmount / topRevenue) * 100)))
          : 10;
      const revenueShare =
        totalGrossSales > 0 ? Math.round((p.salesAmount / totalGrossSales) * 1000) / 10 : 0;

      return {
        id: p.id,
        rank: idx + 1,
        name: p.name,
        category: p.category,
        soldCount: p.soldCount,
        salesAmount: p.salesAmount,
        unitPrice: p.unitPrice,
        progressPercent,
        revenueSharePercent: revenueShare,
      };
    });

    const topSellingProduct = bestSellers.length > 0 ? bestSellers[0] : null;

    return {
      timeframeLabel: filterOptions.startDate ? 'Selected Filter' : 'Current Timeframe',
      totalGrossSales,
      totalOrders,
      averageTicket,
      bestDayOfWeek: bestDay
        ? {
            dayName: bestDay.dayName,
            totalSales: bestDay.totalSales,
            averageSales: bestDay.averageSales,
            orderCount: bestDay.orderCount,
            percentage: bestDay.percentageOfWeeklyTotal,
          }
        : null,
      bestDate: peakDaily
        ? {
            dateStr: peakDaily.key,
            formattedDate: peakDaily.label,
            sales: peakDaily.sales,
            orderCount: peakDaily.orderCount,
          }
        : null,
      bestWeek: peakWeekly
        ? {
            weekLabel: peakWeekly.label,
            sales: peakWeekly.sales,
            orderCount: peakWeekly.orderCount,
          }
        : null,
      bestMonth: peakMonthly
        ? {
            monthLabel: peakMonthly.label,
            sales: peakMonthly.sales,
            orderCount: peakMonthly.orderCount,
          }
        : null,
      topSellingProduct,
      dayOfWeekTrends,
      dailyTimeline,
      weeklyTimeline,
      monthlyTimeline,
      bestSellers,
      availableCategories: ['All Categories', ...Array.from(categoriesSet).sort()],
    };
  },
};
