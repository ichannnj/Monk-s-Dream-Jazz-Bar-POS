import React, { useState } from 'react';
import { View, Modal, Pressable, ScrollView, Text } from 'react-native';
import { Receipt, CreditCard } from 'lucide-react-native';
import {
  useResponsive,
  useVirtualKeyboard,
  useDeviceSafeArea,
  useBackOverlay,
} from '@/features/shared';
import { BillSettlementModalProps } from './components/billSettlement.types';
import { useBillSettlementController } from './components/useBillSettlementController';
import { BillModalHeaderAndScope } from './components/BillModalHeaderAndScope';
import { BillSeniorPwdDiscountSection } from './components/BillSeniorPwdDiscountSection';
import { BillServiceChargeSection } from './components/BillServiceChargeSection';
import { BillPaymentMethodPane } from './components/BillPaymentMethodPane';
import { BillThermalReceiptMockup } from './components/BillThermalReceiptMockup';
import { BillConfirmSettlementDialog } from './components/BillConfirmSettlementDialog';
import type { QrPaymentChannel } from '../../data/qrPaymentChannels.api';

export const BillSettlementModal: React.FC<BillSettlementModalProps> = ({
  visible,
  table,
  activeTab,
  takeoutOrder,
  takeoutCollectAfterPay = false,
  initialSelectAllOnTable = false,
  openCrossTablePickerInitially = false,
  onClose,
  onDeferTakeoutPayment,
  onConfirmPayment,
}) => {
  const { isMobile, width, height } = useResponsive();
  const isShortHeight = height < 520;
  const canShowSideBySideReceipt = !isMobile && width >= 900 && height >= 520;
  const [isNarrowReceiptOpen, setIsNarrowReceiptOpen] = useState(false);
  const { isKeyboardOpen, keyboardHeight, viewportHeight, dismissKeyboard } = useVirtualKeyboard();
  const insets = useDeviceSafeArea();
  const [fullscreenQrTarget, setFullscreenQrTarget] = useState<{
    channel: QrPaymentChannel;
    amount: number;
  } | null>(null);

  const ctrl = useBillSettlementController({
    visible,
    table,
    activeTab,
    takeoutOrder,
    initialSelectAllOnTable,
    openCrossTablePickerInitially,
    onClose,
    onConfirmPayment,
  });

  useBackOverlay(
    visible && Boolean(table || takeoutOrder || openCrossTablePickerInitially),
    onClose,
    { disabled: ctrl.isSubmitting, label: 'BillSettlementModal' }
  );

  if (!table && !takeoutOrder && !openCrossTablePickerInitially) return null;

  const handleBackdropPress = () => {
    if (ctrl.isSubmitting) return;
    if (isKeyboardOpen) {
      dismissKeyboard();
    }
    onClose();
  };

  const handleRequestClose = () => {
    if (ctrl.isSubmitting) return;
    onClose();
  };

  const handleOpenSplitQr = (channel: QrPaymentChannel, amount: number) => {
    setFullscreenQrTarget({ channel, amount });
    ctrl.setIsFullscreenQrOpen(true);
  };

  const handleCloseFullscreenQr = (open: boolean) => {
    ctrl.setIsFullscreenQrOpen(open);
    if (!open) {
      setFullscreenQrTarget(null);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleRequestClose}>
      <View
        className={`flex-1 bg-black/60 items-center ${
          isKeyboardOpen ? 'justify-start' : 'justify-center'
        }`}
        style={{
          paddingTop: Math.max(isKeyboardOpen ? 8 : isMobile || isShortHeight ? 8 : 16, insets.top),
          paddingBottom: isKeyboardOpen
            ? Math.min(keyboardHeight, 320) + Math.max(16, insets.bottom)
            : Math.max(isMobile || isShortHeight ? 8 : 16, insets.bottom),
          paddingLeft: Math.max(isMobile || isShortHeight ? 8 : 16, insets.left),
          paddingRight: Math.max(isMobile || isShortHeight ? 8 : 16, insets.right),
        }}
      >
        <Pressable
          className="absolute inset-0"
          onPress={handleBackdropPress}
          accessibilityLabel="Close modal"
        />
        <View
          className={`w-full max-w-[1040px] flex-1 bg-ledger-card rounded-3xl border border-ledger-border overflow-hidden ${
            isMobile || isShortHeight ? 'p-3' : 'p-5'
          } ${isShortHeight ? 'max-h-[98%]' : 'max-h-[95%]'}`}
          style={isKeyboardOpen ? { maxHeight: Math.max(260, viewportHeight - 20) } : undefined}
        >
          <BillModalHeaderAndScope
            isTakeout={ctrl.isTakeout}
            takeoutOrder={takeoutOrder}
            table={table}
            activeTab={ctrl.resolvedActiveTab}
            allFloorTables={ctrl.allFloorTables}
            selectedTabKeys={ctrl.selectedTabKeys}
            selectedTabEntries={ctrl.selectedTabEntries}
            isCrossTablePickerOpen={ctrl.isCrossTablePickerOpen}
            onToggleCrossTablePicker={() =>
              ctrl.setIsCrossTablePickerOpen((prev: boolean) => !prev)
            }
            onToggleTabSelection={ctrl.handleToggleTabSelection}
            onToggleAllOnTable={ctrl.handleToggleAllOnTable}
            grandTotal={ctrl.grandTotal}
            onClose={onClose}
            isShortHeight={isShortHeight}
          />

          {/* Narrow Viewport On-Demand Receipt Preview Toggle */}
          {!canShowSideBySideReceipt ? (
            <View className="flex-row bg-ledger-canvas rounded-xl p-1 mb-3 border border-ledger-border gap-1">
              <Pressable
                onPress={() => setIsNarrowReceiptOpen(false)}
                className={`flex-1 min-h-touch flex-row items-center justify-center gap-2 rounded-lg px-3 active:scale-[0.985] active:opacity-90 ${
                  !isNarrowReceiptOpen ? 'bg-velvet' : 'bg-transparent'
                }`}
                accessibilityRole="button"
                accessibilityState={{ selected: !isNarrowReceiptOpen }}
                accessibilityLabel="Show payment and discount controls"
              >
                <CreditCard size={18} color={!isNarrowReceiptOpen ? '#F5F3EB' : '#706864'} />
                <Text
                  className={`text-pos-base font-extrabold ${
                    !isNarrowReceiptOpen ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  Payment
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setIsNarrowReceiptOpen(true)}
                className={`flex-1 min-h-touch flex-row items-center justify-center gap-2 rounded-lg px-3 active:scale-[0.985] active:opacity-90 ${
                  isNarrowReceiptOpen ? 'bg-velvet' : 'bg-transparent'
                }`}
                accessibilityRole="button"
                accessibilityState={{ selected: isNarrowReceiptOpen }}
                accessibilityLabel="Preview Receipt"
              >
                <Receipt size={18} color={isNarrowReceiptOpen ? '#F5F3EB' : '#706864'} />
                <Text
                  className={`text-pos-base font-extrabold ${
                    isNarrowReceiptOpen ? 'text-ledger-surface' : 'text-ledger-muted'
                  }`}
                >
                  Preview Receipt
                </Text>
              </Pressable>
            </View>
          ) : null}

          <ScrollView
            className="flex-1"
            contentContainerClassName={isKeyboardOpen ? 'pb-12' : 'pb-2'}
            showsVerticalScrollIndicator={false}
          >
            <View
              className={
                canShowSideBySideReceipt ? 'flex-row gap-5 items-start' : 'flex-col gap-3.5'
              }
            >
              {/* Left Column: Discounts & Payment Method */}
              {canShowSideBySideReceipt || !isNarrowReceiptOpen ? (
                <View className="flex-1 min-w-0 w-full">
                  <BillSeniorPwdDiscountSection
                    discountType={ctrl.discountType}
                    setDiscountType={ctrl.setDiscountType}
                    totalDiscountAmount={ctrl.billing.totalDiscountAmount}
                    seniorPwdId={ctrl.seniorPwdId}
                    setSeniorPwdId={ctrl.setSeniorPwdId}
                    seniorPwdName={ctrl.seniorPwdName}
                    setSeniorPwdName={ctrl.setSeniorPwdName}
                    seniorItemSelectionMode={ctrl.seniorItemSelectionMode}
                    setSeniorItemSelectionMode={ctrl.setSeniorItemSelectionMode}
                    selectedSeniorItemIds={ctrl.selectedSeniorItemIds}
                    setSelectedSeniorItemIds={ctrl.setSelectedSeniorItemIds}
                    customDiscountValue={ctrl.customDiscountValue}
                    setCustomDiscountValue={ctrl.setCustomDiscountValue}
                    customDiscountMode={ctrl.customDiscountMode}
                    setCustomDiscountMode={ctrl.setCustomDiscountMode}
                    rawItems={ctrl.rawItems}
                  />

                  <BillServiceChargeSection
                    serviceChargeChoice={ctrl.serviceChargeChoice}
                    onSelectChoice={ctrl.setServiceChargeChoice}
                    serviceChargeRate={ctrl.effectiveServiceChargeRate}
                    previewServiceChargeAmount={ctrl.previewServiceChargeAmount}
                    isComp={ctrl.isComp}
                  />

                  <BillPaymentMethodPane
                    tenderTabMode={ctrl.tenderTabMode}
                    setTenderTabMode={ctrl.setTenderTabMode}
                    selectedMethod={ctrl.selectedMethod}
                    setSelectedMethod={ctrl.setSelectedMethod}
                    splitTenders={ctrl.splitTenders}
                    splitBalance={ctrl.splitBalance}
                    splitValidation={ctrl.splitValidation}
                    onAddTender={ctrl.handleAddTender}
                    onUpdateTender={ctrl.handleUpdateTender}
                    onRemoveTender={ctrl.handleRemoveTender}
                    onFillRemaining={ctrl.handleFillRemaining}
                    onOpenFullscreenQr={handleOpenSplitQr}
                    quickCashOptions={ctrl.quickCashOptions}
                    numericTendered={ctrl.numericTendered}
                    tenderedCash={ctrl.tenderedCash}
                    setTenderedCash={ctrl.setTenderedCash}
                    grandTotal={ctrl.grandTotal}
                    isPaymentValid={ctrl.isPaymentValid}
                    changeDue={ctrl.changeDue}
                    isLoadingQrChannels={ctrl.isLoadingQrChannels}
                    qrChannels={ctrl.qrChannels}
                    allQrChannels={ctrl.allQrChannels}
                    selectedQrChannel={ctrl.selectedQrChannel}
                    setSelectedQrChannel={ctrl.setSelectedQrChannel}
                    setIsFullscreenQrOpen={ctrl.setIsFullscreenQrOpen}
                    referenceNumber={ctrl.referenceNumber}
                    setReferenceNumber={ctrl.setReferenceNumber}
                    isRefNumberValid={ctrl.isRefNumberValid}
                    shouldPrintReceipt={ctrl.shouldPrintReceipt}
                    setShouldPrintReceipt={ctrl.setShouldPrintReceipt}
                  />
                </View>
              ) : null}

              {/* Right Column: Thermal Receipt Preview (Desktop side-by-side OR Narrow on-demand) */}
              {canShowSideBySideReceipt || isNarrowReceiptOpen ? (
                <BillThermalReceiptMockup
                  isTakeout={ctrl.isTakeout}
                  settlementMode={ctrl.settlementMode}
                  takeoutOrder={takeoutOrder}
                  activeTab={ctrl.resolvedActiveTab}
                  table={table}
                  operatingMode={ctrl.effectiveOperatingMode}
                  currentUserDisplayName={ctrl.currentUser?.displayName}
                  rawItems={ctrl.rawItems}
                  subtotal={ctrl.subtotal}
                  billing={ctrl.billing}
                  discountType={ctrl.discountType}
                  discountLabel={ctrl.discountLabel}
                  serviceCharge={ctrl.serviceCharge}
                  serviceChargeChoice={ctrl.serviceChargeChoice}
                  grandTotal={ctrl.grandTotal}
                  tenderTabMode={ctrl.tenderTabMode}
                  splitTenders={ctrl.splitTenders}
                  selectedMethod={ctrl.selectedMethod}
                  selectedQrChannel={ctrl.selectedQrChannel}
                  isRefNumberValid={ctrl.isRefNumberValid}
                  referenceNumber={ctrl.referenceNumber}
                  numericTendered={ctrl.numericTendered}
                  changeDue={ctrl.changeDue}
                  vatableSales={ctrl.vatableSales}
                  vatAmount={ctrl.vatAmount}
                  vatExemptSales={ctrl.vatExemptSales}
                  seniorPwdId={ctrl.seniorPwdId}
                  seniorPwdName={ctrl.seniorPwdName}
                />
              ) : null}
            </View>
          </ScrollView>

          {/* Dialogs and Actions */}
          <BillConfirmSettlementDialog
            isTakeout={ctrl.isTakeout}
            takeoutOrder={takeoutOrder}
            takeoutCollectAfterPay={takeoutCollectAfterPay}
            onDeferTakeoutPayment={onDeferTakeoutPayment}
            onClose={onClose}
            handleOpenConfirm={ctrl.handleOpenConfirm}
            isPaymentValid={ctrl.isPaymentValid}
            isServiceChargeChosen={ctrl.isServiceChargeChosen}
            grandTotal={ctrl.grandTotal}
            isConfirmModalOpen={ctrl.isConfirmModalOpen}
            setIsConfirmModalOpen={ctrl.setIsConfirmModalOpen}
            isSubmitting={ctrl.isSubmitting}
            handleFinalizePayment={ctrl.handleFinalizePayment}
            tenderTabMode={ctrl.tenderTabMode}
            splitTenders={ctrl.splitTenders}
            selectedMethod={ctrl.selectedMethod}
            selectedQrChannel={ctrl.selectedQrChannel}
            referenceNumber={ctrl.referenceNumber}
            table={table}
            settlementMode={ctrl.settlementMode}
            activeTab={ctrl.resolvedActiveTab}
            isFullscreenQrOpen={ctrl.isFullscreenQrOpen}
            setIsFullscreenQrOpen={handleCloseFullscreenQr}
            fullscreenQrTarget={fullscreenQrTarget}
            handlePrintBillStatement={ctrl.handlePrintBillStatement}
            isPrintingBill={ctrl.isPrintingBill}
          />
        </View>
      </View>
    </Modal>
  );
};
export default BillSettlementModal;
