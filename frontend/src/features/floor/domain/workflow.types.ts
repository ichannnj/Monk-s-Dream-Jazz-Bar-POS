import { TableItem, OrderLineItem, CustomerTab, TakeoutOrder } from '@/types/floor';

export interface OrderEntryContext {
  type: 'dine_in' | 'takeout' | 'online';
  title: string;
  tableId?: string;
  tabIndex?: number;
  roundNumber?: number;
  initialItems?: OrderLineItem[];
  previousTabItems?: OrderLineItem[];
  hasExistingCorkage?: boolean;
  takeoutOrderId?: string;
  takeoutCustomer?: string;
  takeoutPrepaid?: boolean;
  takeoutNotes?: string;
  onlineOrderId?: string;
  onlinePlatform?: 'grabfood' | 'foodpanda';
  onlineRef?: string;
  onlineRider?: string;
  onlineCustomer?: string;
}

export interface CheckoutContext {
  table?: TableItem | null;
  activeTab?: CustomerTab | null;
  takeoutOrder?: TakeoutOrder | null;
  takeoutCollectAfterPay?: boolean;
  initialSelectAllOnTable?: boolean;
  openCrossTablePickerInitially?: boolean;
}

export interface ConfirmFloorActionContext {
  type: 'takeout_collected' | 'online_courier';
  id: string;
  title: string;
  message: string;
}
