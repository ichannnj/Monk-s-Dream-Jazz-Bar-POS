/**
 * Floor POS, Station Routing & Tab Domain Types for Monk's Dream Jazz Bar
 */

export interface StaffUser {
  id: string;
  username: string;
  displayName: string;
  role:
    | 'admin'
    | 'waiter'
    | 'cashier'
    | 'barista'
    | 'kitchen'
    | 'bartender'
    | 'station_bar'
    | 'station_cafe'
    | 'station_food'
    | 'printer_station';
  pin: string;
}

export type TableArea = 'bar' | 'cafe';
export type TableStatus = 'empty' | 'occupied' | 'preparing' | 'ready' | 'served';
export type ChannelCategory = 'all' | 'cafe' | 'bar' | 'takeout' | 'online';
export type BeverageTemperature = 'HOT' | 'COLD' | 'ROOM' | 'NONE';

export interface ProductVariant {
  id: string;
  productId: string;
  temperature: BeverageTemperature;
  sizeLabel: string;
  price: number;
  isAvailable: boolean;
  sku?: string;
  sortOrder?: number;
}

export interface ProductVariantOption {
  id: string;
  groupId: string;
  code: string;
  name: string;
  priceDelta: number;
  isDefault?: boolean;
  isAvailable?: boolean;
  sortOrder?: number;
}

export interface ProductVariantGroup {
  id: string;
  code: string;
  name: string;
  minSelections: number;
  maxSelections: number;
  isRequired: boolean;
  allowsDuplicates: boolean;
  sortOrder: number;
  options: ProductVariantOption[];
}

export interface OrderItemVariantSelection {
  groupId: string;
  optionId: string;
  groupNameSnapshot?: string;
  optionNameSnapshot?: string;
  priceDeltaSnapshot?: number;
}

export interface OrderLineItem {
  id: string;
  productId: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  stationTarget: 'bar' | 'kitchen';
  variantId?: string;
  temperature?: BeverageTemperature;
  sizeLabel?: string;
  modifiers?: string[];
  notes?: string;
  status: 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';
  roundNumber?: number;
  voidReason?: string;
  createdAt?: string;
  preparingAt?: string;
  readyAt?: string;
  servedAt?: string;
  stateChangedAt?: string;
  variantSelections?: OrderItemVariantSelection[];
  categorySlug?: string;
  eventId?: string;
}

export interface CustomerTab {
  id: string;
  tabIndex: number;
  billNumber?: string;
  guestName: string;
  status: 'open' | 'billed' | 'closed';
  hasCorkageFee?: boolean;
  corkageAmount?: number;
  discountType?: 'staff' | 'promo' | 'comp';
  discountAmount?: number;
  items: OrderLineItem[];
  totalAmount: number;
  openedAt?: string;
  openedAtIso?: string;
  operatingMode?: 'CAFE' | 'EVENT';
  transferredFrom?: {
    tableCode: string;
    transferredAt?: string;
  };
}

export interface TableItem {
  id: string;
  code: string;
  area: TableArea;
  seats: number;
  guests: number;
  status: TableStatus;
  elapsedTime: string;
  occupiedSinceIso?: string;
  stateChangedAt?: string;
  assignedStaff?: {
    initials: string;
    name: string;
  };
  totalAmount?: number;
  hasOpenCheck: boolean;
  activeTabs: number[];
  maxTabs: number;
  isMyTable: boolean;
  tabs?: CustomerTab[];
}

export type MenuCategory =
  | 'coffee'
  | 'cocktails_wine'
  | 'mains_pasta'
  | 'small_plates'
  | 'desserts'
  | 'door_charge'
  | (string & {});

export interface MenuCategoryItem {
  id: string;
  label: string;
  Icon?: any;
  sortOrder?: number;
}

export interface MenuItem {
  id: string;
  name: string;
  imageUrl?: string;
  category: MenuCategory;
  categoryId?: string;
  categoryName?: string;
  price: number;
  stationTarget: 'bar' | 'kitchen';
  eventId?: string;
  description: string;
  allergens: string[]; // Dairy, Gluten, Peanuts, Tree Nuts, Eggs, Soy, etc.
  dietary: string[]; // Vegan, Vegetarian, Gluten-Free
  isAvailable: boolean;
  auto86: boolean;
  outOfStockReason?: string;
  stockStatus?: 'in_stock' | 'low_stock' | 'depleted';
  stockAlertMessage?: string;
  lowestStockIngredient?: {
    name: string;
    currentStock: number;
    unit: string;
    minAlertLevel: number;
  };
  isResoldOutsideFood?: boolean;
  originalCost?: number;
  isOpenPrice?: boolean;
  modifiers: {
    id: string;
    name: string;
    priceDelta: number;
  }[];
  variants?: ProductVariant[];
  variantGroups?: ProductVariantGroup[];
}

export interface TakeoutOrder {
  id: string;
  tabId?: string;
  billNumber?: string;
  ticketNumber: string; // e.g. "T-105"
  customerName: string;
  items: OrderLineItem[];
  total: number;
  status: 'preparing' | 'ready' | 'completed';
  elapsedTime: string;
  createdAt?: string;
  stateChangedAt?: string;
  isPrepaid: boolean;
  paymentMethod?: 'cash' | 'card' | 'digital_wallet' | 'platform_prepaid' | 'comp';
  operatingMode?: 'CAFE' | 'EVENT';
  notes?: string;
}

export interface OnlineDeliveryOrder {
  id: string;
  tabId?: string;
  platform: 'grabfood' | 'foodpanda';
  platformOrderRef: string; // e.g. "GF-8842" or "FP-3012"
  riderName: string;
  customerName: string;
  items: OrderLineItem[];
  total: number;
  status: 'preparing' | 'ready' | 'completed';
  elapsedTime: string;
  createdAt?: string;
  stateChangedAt?: string;
  operatingMode?: 'CAFE' | 'EVENT';
  paymentStatus: 'PAID_ONLINE_GRAB' | 'PAID_ONLINE_FOODPANDA';
}

export interface CheckItem {
  id: string;
  checkNumber: string;
  billNumber?: string;
  orderType: 'dine_in' | 'takeout' | 'online_delivery';
  tableOrRef: string;
  guestName: string;
  itemsCount: number;
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'digital_wallet' | 'platform_prepaid' | 'comp' | 'split';
  paymentChannel?: string;
  referenceNumber?: string;
  status: 'open' | 'billed' | 'paid' | 'voided';
  timestamp: string;
  cashierName: string;
  itemsSummary: string;
  tendersSummary?: string;
}

export interface DrawerEntry {
  id: string;
  type: 'float' | 'cash_in' | 'cash_out' | 'drop' | 'sale';
  amount: number;
  reason: string;
  performedBy: string;
  timestamp: string;
  drawerTarget?: 'main' | 'bar';
}

export interface FloorAlert {
  id: string;
  title: string;
  description: string;
  type: 'station_ready' | 'auto_86' | 'transfer' | 'system' | 'spoilage_alert';
  time: string;
  isRead: boolean;
  targetRef?: string;
}

export interface ChatMessage {
  id: string;
  channel: 'all' | 'bar' | 'kitchen';
  senderName: string;
  senderRole: string;
  message: string;
  timestamp: string;
}
