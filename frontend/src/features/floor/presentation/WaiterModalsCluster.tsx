import React from 'react';
import { TableItem, OrderLineItem, CustomerTab, TakeoutOrder } from '@/types/floor';
import {
  TableActionModal,
  TableTransferModal,
  OpenTableTabModal,
  OpenTableDirectModal,
} from '@/features/table-service';
import { NewTakeoutModal } from '@/features/takeout';
import { OnlineDeliveryModal } from '@/features/delivery';
import { OrderEntryModal } from '@/features/orders';
import { BillSettlementModal } from '@/features/checkout';

export interface WaiterModalsClusterProps {
  tables: TableItem[];
  takeoutOrdersCount: number;

  // Table Action Modal
  selectedTable: TableItem | null;
  initialActionTabIndex?: number;
  isActionModalOpen: boolean;
  onCloseActionModal: () => void;
  onOpenOrderEntryFromModal: (table: TableItem, tabIndex: number, roundNumber?: number) => void;
  onOpenNewSplitTab: (table: TableItem) => void;
  onCheckoutFromModal: (table: TableItem, tabIndex: number) => void;
  onTransferTableFromModal: (table: TableItem) => void;

  // Table Transfer Modal
  tableToTransfer: TableItem | null;
  isTransferModalOpen: boolean;
  onCloseTransferModal: () => void;
  onConfirmTransfer: (
    originId: string,
    targetId: string,
    mode: 'entire' | 'tab',
    tabIndex?: number,
    reason?: string
  ) => void;

  // Open Table Tab Modal (Global + Tab from top bar)
  isOpenTabModalOpen: boolean;
  onCloseOpenTabModal: () => void;
  onConfirmOpenTab: (
    tableId: string,
    guestName: string,
    guestCount: number,
    includeDoorCharge?: boolean,
    doorChargePax?: number,
    doorChargePrice?: number
  ) => void;

  // Open Table Direct Modal (Direct click on table or + Split Tab)
  isOpenDirectModalOpen?: boolean;
  onCloseOpenDirectModal?: () => void;
  isSplitTabDirect?: boolean;

  // Takeout Modal
  isTakeoutModalOpen: boolean;
  onCloseTakeoutModal: () => void;
  onProceedTakeout: (customerName: string, isPrepaid: boolean, notes: string) => void;

  // Online Modal
  isOnlineModalOpen: boolean;
  onCloseOnlineModal: () => void;
  onProceedOnline: (
    platform: 'grabfood' | 'foodpanda',
    platformRef: string,
    riderName: string,
    customerName: string
  ) => void;

  // Order Entry Modal
  isOrderEntryOpen: boolean;
  orderEntryContext: {
    title: string;
    type?: 'dine_in' | 'takeout' | 'online';
    roundNumber?: number;
    initialItems?: OrderLineItem[];
    previousTabItems?: OrderLineItem[];
    hasExistingCorkage?: boolean;
  } | null;
  onCloseOrderEntry: () => void;
  onSendOrder: (items: OrderLineItem[], hasCorkageFee: boolean, corkageAmount: number) => void;

  // Checkout Modal
  isCheckoutOpen: boolean;
  checkoutContext: {
    table?: TableItem | null;
    activeTab?: CustomerTab | null;
    takeoutOrder?: TakeoutOrder | null;
    takeoutCollectAfterPay?: boolean;
    initialSelectAllOnTable?: boolean;
    openCrossTablePickerInitially?: boolean;
  } | null;
  onCloseCheckout: () => void;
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

export const WaiterModalsCluster: React.FC<WaiterModalsClusterProps> = ({
  tables,
  takeoutOrdersCount,
  selectedTable,
  initialActionTabIndex,
  isActionModalOpen,
  onCloseActionModal,
  onOpenOrderEntryFromModal,
  onOpenNewSplitTab,
  onCheckoutFromModal,
  onTransferTableFromModal,
  tableToTransfer,
  isTransferModalOpen,
  onCloseTransferModal,
  onConfirmTransfer,
  isOpenTabModalOpen,
  onCloseOpenTabModal,
  onConfirmOpenTab,
  isOpenDirectModalOpen = false,
  onCloseOpenDirectModal = () => {},
  isSplitTabDirect = false,
  isTakeoutModalOpen,
  onCloseTakeoutModal,
  onProceedTakeout,
  isOnlineModalOpen,
  onCloseOnlineModal,
  onProceedOnline,
  isOrderEntryOpen,
  orderEntryContext,
  onCloseOrderEntry,
  onSendOrder,
  isCheckoutOpen,
  checkoutContext,
  onCloseCheckout,
  onDeferTakeoutPayment,
  onConfirmPayment,
}) => {
  return (
    <>
      {/* MODAL 1: Table Action Hub Modal */}
      {selectedTable && (
        <TableActionModal
          visible={isActionModalOpen}
          table={selectedTable}
          initialTabIndex={initialActionTabIndex}
          onClose={onCloseActionModal}
          onTransferTable={onTransferTableFromModal}
          onOpenOrderEntry={onOpenOrderEntryFromModal}
          onOpenNewTab={onOpenNewSplitTab}
          onCheckout={onCheckoutFromModal}
        />
      )}

      {/* MODAL 2: Table & Tab Transfer Modal */}
      {tableToTransfer && (
        <TableTransferModal
          visible={isTransferModalOpen}
          originTable={tableToTransfer}
          allTables={tables}
          onClose={onCloseTransferModal}
          onConfirmTransfer={onConfirmTransfer}
        />
      )}

      {/* MODAL 3A: Open Table Tab Modal (Global + Tab from top command bar) */}
      <OpenTableTabModal
        visible={isOpenTabModalOpen}
        tables={tables}
        preselectedTable={selectedTable}
        onClose={onCloseOpenTabModal}
        onConfirmOpenTab={onConfirmOpenTab}
      />

      {/* MODAL 3B: Open Table Direct Modal (Empty Table Tap or + Split Tab inside TableActionModal) */}
      <OpenTableDirectModal
        visible={isOpenDirectModalOpen}
        table={selectedTable}
        isSplitTab={isSplitTabDirect}
        onClose={onCloseOpenDirectModal}
        onConfirmOpenTab={onConfirmOpenTab}
      />

      {/* MODAL 4: New Walk-In Takeout Modal */}
      <NewTakeoutModal
        visible={isTakeoutModalOpen}
        nextTicketNumber={`T-${107 + takeoutOrdersCount}`}
        onClose={onCloseTakeoutModal}
        onProceedToOrder={onProceedTakeout}
      />

      {/* MODAL 5: Online Delivery Intake Modal */}
      <OnlineDeliveryModal
        visible={isOnlineModalOpen}
        onClose={onCloseOnlineModal}
        onProceedToOrder={onProceedOnline}
      />

      {/* MODAL 6: Fullscreen Menu Catalog & Order Entry Modal */}
      <OrderEntryModal
        visible={isOrderEntryOpen}
        title={orderEntryContext?.title || 'Order Entry'}
        roundNumber={orderEntryContext?.roundNumber}
        orderType={orderEntryContext?.type}
        initialItems={orderEntryContext?.initialItems || []}
        previousTabItems={orderEntryContext?.previousTabItems || []}
        hasExistingCorkage={orderEntryContext?.hasExistingCorkage || false}
        onClose={onCloseOrderEntry}
        onSendOrder={onSendOrder}
      />

      {/* MODAL 7: Bill Settlement & Checkout Modal */}
      {Boolean(
        checkoutContext?.table ||
        checkoutContext?.takeoutOrder ||
        checkoutContext?.openCrossTablePickerInitially
      ) && (
        <BillSettlementModal
          visible={isCheckoutOpen}
          table={checkoutContext?.table || undefined}
          activeTab={checkoutContext?.activeTab}
          takeoutOrder={checkoutContext?.takeoutOrder}
          takeoutCollectAfterPay={checkoutContext?.takeoutCollectAfterPay}
          initialSelectAllOnTable={checkoutContext?.initialSelectAllOnTable}
          openCrossTablePickerInitially={checkoutContext?.openCrossTablePickerInitially}
          onClose={onCloseCheckout}
          onDeferTakeoutPayment={onDeferTakeoutPayment}
          onConfirmPayment={onConfirmPayment}
        />
      )}
    </>
  );
};
