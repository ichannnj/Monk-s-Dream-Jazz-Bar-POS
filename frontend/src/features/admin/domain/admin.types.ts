import type { DoorChargeLedger } from '@/features/events/domain/event.types';

export type AdminRoute =
  | 'dashboard'
  | 'stations'
  | 'chats'
  | 'menu'
  | 'inventory'
  | 'events'
  | 'staff'
  | 'sales'
  | 'attendance'
  | 'tables'
  | 'settings'
  | 'profile';

export const READ_ONLY_AUDIT_ROUTES: AdminRoute[] = ['dashboard', 'sales', 'attendance'];
export const ACCOUNTANT_ALLOWED_ROUTES: AdminRoute[] = READ_ONLY_AUDIT_ROUTES;

export function isReadOnlyAuditRole(role?: string | null): boolean {
  const normalized = (role || '').toLowerCase();
  return normalized === 'accountant' || normalized === 'owner';
}

export function isRouteAllowedForRole(route: AdminRoute, role?: string | null): boolean {
  if (isReadOnlyAuditRole(role)) {
    return READ_ONLY_AUDIT_ROUTES.includes(route);
  }
  return true;
}

export interface BestSellerItem {
  id: string;
  rank: number;
  name: string;
  category: string;
  soldCount: number;
  salesAmount: number;
  progressPercent: number; // 0 to 100
}

export interface StationTelemetry {
  stationKey: 'bar' | 'kitchen' | 'runner' | 'floor';
  name: string;
  isOnline: boolean;
  targetTicketTime: string;
  activeTickets: number;
  avgTicketTime: string;
  avgTicketSeconds?: number;
  completedTickets?: number;
  onTimeRate?: number;
  lateTickets: number;
  stockoutCount: number;
  activeTicketTimestamps?: string[];
}

export interface TableTurnoverTelemetry {
  avgMinutes: number;
  avgFormatted: string;
  totalTablesTurned: number;
  activeOccupiedTables: number;
}

export interface StationsOverviewTelemetry {
  totalCompletedTickets: number;
  overallSlaPercent: number;
  fastestStation: string;
  busiestStation: string;
}

export interface CategorySalesItem {
  category: string;
  amount: number;
  percentage: number;
  itemCount?: number;
}

export interface AttentionAlert {
  id: string;
  type: 'void' | 'low_stock' | 'clock_out' | 'ticket_late';
  badgeLabel: string;
  title: string;
  description: string;
  targetRoute: AdminRoute;
  createdAt: string;
}

export interface HourlySalesPoint {
  hourLabel: string; // e.g. "7 AM", "1 PM"
  sales: number;
  isPeak?: boolean;
}

export type TimeframeFilter = 'today' | 'yesterday' | 'week' | 'month' | 'all';

export interface SalesTaxAndScBreakdown {
  grossSales: number;
  discountTotal: number;
  discountSeniorPwd: number;
  discountPromoCustom: number;
  discountComp: number;
  discountOther: number;
  netSalesVatInc: number;
  fnbNetSales: number;
  corkageTotal: number;
  legacyCorkageTotal?: number;
  itemizedCorkageTotal?: number;
  tipTotal: number;
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  netSalesExVat: number;
  isVatEstimated: boolean;
  serviceChargeTotal: number;
  cafeServiceCharge: number;
  eventServiceCharge: number;
  scAppliedOrderCount: number;
  scWaivedOrderCount: number;
  totalCollected: number;
  doorChargeGross?: number;
  doorChargeBandShare?: number;
  doorChargeVenueShare?: number;
  doorChargeTickets?: number;
  doorChargeBandPaid?: number;
  doorChargeBandUnsettled?: number;
  pendingDoorChargeGross?: number;
  pendingDoorChargeBandShare?: number;
  pendingDoorChargeVenueShare?: number;
  pendingDoorChargeTickets?: number;
}

export interface DashboardTelemetry {
  liveSalesTotal: number;
  grossSales?: number;
  discountTotal?: number;
  serviceCharge?: number;
  totalTender?: number;
  financialBreakdown?: SalesTaxAndScBreakdown;
  doorChargeLedger?: DoorChargeLedger;
  salesGrowthPercent: number;
  orderCount: number;
  ordersGrowthPercent: number;
  ordersPerHour: number;
  averageCheck: number;
  averageCheckGrowthPercent: number;
  guestCount: number;
  guestGrowthPercent: number;
  spendPerGuest: number;

  // Operational Floor & Payment Mix (Direct from DB)
  cashSales: number;
  digitalSales: number;
  gcashSales?: number;
  bankTransferSales?: number;
  digitalOtherSales?: number;
  cardSales: number;
  deliverySales?: number;

  // Staff Attendance Time Telemetry (Direct from attendance_records DB — no payroll/pay)
  totalHoursLogged?: number;
  overtimeHoursTotal?: number;
  estimatedCogs: number;
  estimatedNetProfit: number;
  clockedInStaffCount: number;
  completedShiftsCount: number;
  presentStaffCount: number;
  totalActiveStaffCount: number;
  needsReviewCount?: number;
  activeOnShiftStaff?: Array<{
    userId: string;
    displayName: string;
    roleOrTitle: string;
    clockInAt: string;
    elapsedHours: number;
  }>;

  // Operating Mode Revenue Split (Cafe vs Event vs Total)
  cafeSales: number;
  eventSales: number;
  cafePercentage: number;
  eventPercentage: number;
  cafeOrdersCount: number;
  eventOrdersCount: number;
  cafeAvgCheck: number;
  eventAvgCheck: number;
  activeOperatingMode: 'CAFE' | 'EVENT';
  totalTables: number;
  occupiedTables: number;
  activeOpenTabs: number;
  occupancyPercent: number;
  timeframe: TimeframeFilter;
  timeframeLabel: string;
  benchmarkLabel: string;

  hourlySales: HourlySalesPoint[];
  peakHourLabel: string;
  bestSellers: BestSellerItem[];
  stations: StationTelemetry[];
  tableTurnover?: TableTurnoverTelemetry;
  stationsOverview?: StationsOverviewTelemetry;
  stationMetricsResetAt?: string | null;
  categorySales: CategorySalesItem[];
  alerts: AttentionAlert[];
  lastUpdated: string;
}
