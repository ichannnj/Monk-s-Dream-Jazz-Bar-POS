import { TableItem, CustomerTab, TakeoutOrder } from '@/types/floor';
import { DiscountType } from '../../../utils/taxAndDiscountCalculator';
import { QrPaymentChannel } from '../../../data/qrPaymentChannels.api';

export interface BillSettlementModalProps {
  visible: boolean;
  table?: TableItem | null;
  activeTab?: CustomerTab | null;
  takeoutOrder?: TakeoutOrder | null;
  takeoutCollectAfterPay?: boolean;
  initialSelectAllOnTable?: boolean;
  openCrossTablePickerInitially?: boolean;
  onClose: () => void;
  onDeferTakeoutPayment?: () => void;
  onConfirmPayment: (
    mode: 'single_tab' | 'entire_table' | 'selected_tabs' | 'takeout',
    tabIndex: number,
    method:
      | 'cash'
      | 'card'
      | 'gcash'
      | 'bank_transfer'
      | 'digital_wallet'
      | 'platform_prepaid'
      | 'comp'
      | 'split',
    tenderedAmount?: number,
    paymentChannel?: string,
    referenceNumber?: string,
    billingDetails?: any
  ) => void;
}

export type PaymentMethodType =
  | 'cash'
  | 'card'
  | 'gcash'
  | 'bank_transfer'
  | 'digital_wallet'
  | 'platform_prepaid'
  | 'comp'
  | 'split';
export type SettlementModeType = 'single_tab' | 'entire_table' | 'selected_tabs' | 'takeout';
export type ServiceChargeChoice = 'with' | 'without' | null;
