import { useState, useEffect, useMemo, useRef } from 'react';
import { TableItem, CustomerTab, TakeoutOrder } from '@/types/floor';
import {
  formatCurrency,
  buildDigitalPaymentChannel,
  filterQrChannelsForTender,
} from '@monks/shared';
import { useAuthStore } from '@/features/auth';
import { toast } from '@/features/shared/toast/useToastStore';
import { useVenueStore } from '@/features/shared';
import { useOrderStore } from '@/features/orders';
import {
  calculateTabBilling,
  roundPhp,
  type PricingLineItem,
  type DiscountType,
} from '../../../utils/taxAndDiscountCalculator';
import type { ServiceChargeChoice } from './billSettlement.types';
import { qrPaymentChannelsApi, type QrPaymentChannel } from '../../../data/qrPaymentChannels.api';
import {
  extractRawOrderItems,
  extractItemsForSelectedTabs,
  computePricingLineItems,
} from './settlementItemExtractors';
import { printerApi, usePrinterStationStore } from '@/features/printer';
import type { PaymentTender } from '../../../domain/splitTender.types';
import {
  calculateTenderBalance,
  validateSplitTenders,
} from '../../../domain/splitTenderCalculator';

interface UseBillSettlementParams {
  visible: boolean;
  table?: TableItem | null;
  activeTab?: CustomerTab | null;
  takeoutOrder?: TakeoutOrder | null;
  initialSelectAllOnTable?: boolean;
  openCrossTablePickerInitially?: boolean;
  onClose: () => void;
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

export function useBillSettlementController({
  visible,
  table,
  activeTab,
  takeoutOrder,
  initialSelectAllOnTable = false,
  openCrossTablePickerInitially = false,
  onClose,
  onConfirmPayment,
}: UseBillSettlementParams) {
  const { currentUser } = useAuthStore();
  const { operatingMode, serviceChargeRate, showVatOnReceipt } = useVenueStore();
  const allFloorTables = useOrderStore((s) => s.tables);
  const [selectedTabKeys, setSelectedTabKeys] = useState<string[]>([]);
  const [isCrossTablePickerOpen, setIsCrossTablePickerOpen] = useState(false);
  const [serviceChargeChoice, setServiceChargeChoice] = useState<ServiceChargeChoice>(null);
  const [tenderTabMode, setTenderTabMode] = useState<'single' | 'split'>('single');
  const [selectedMethod, setSelectedMethod] = useState<
    'cash' | 'card' | 'gcash' | 'bank_transfer' | 'comp'
  >('cash');
  const [splitTenders, setSplitTenders] = useState<PaymentTender[]>([]);
  const [tenderedCash, setTenderedCash] = useState<string>('');
  const [shouldPrintReceipt, setShouldPrintReceipt] = useState(true);
  const [isConfirmModalOpen, setIsConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPrintingBill, setIsPrintingBill] = useState(false);

  // Discount & Privilege State
  const [discountType, setDiscountType] = useState<DiscountType>('NONE');
  const [seniorPwdId, setSeniorPwdId] = useState<string>('');
  const [seniorPwdName, setSeniorPwdName] = useState<string>('');
  const [seniorItemSelectionMode, setSeniorItemSelectionMode] = useState<'all' | 'select'>('all');
  const [selectedSeniorItemIds, setSelectedSeniorItemIds] = useState<Set<string>>(new Set());
  const [customDiscountValue, setCustomDiscountValue] = useState<string>('');
  const [customDiscountMode, setCustomDiscountMode] = useState<'percent' | 'fixed'>('percent');

  // Digital Wallet QR & Reference Number Tracking State
  const [qrChannels, setQrChannels] = useState<QrPaymentChannel[]>([]);
  const [selectedQrChannel, setSelectedQrChannel] = useState<QrPaymentChannel | null>(null);
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [isFullscreenQrOpen, setIsFullscreenQrOpen] = useState(false);
  const [isLoadingQrChannels, setIsLoadingQrChannels] = useState(false);

  const wasVisibleRef = useRef(false);

  useEffect(() => {
    const justOpened = visible && !wasVisibleRef.current;
    wasVisibleRef.current = visible;
    if (!visible || !justOpened) return;

    setDiscountType('NONE');
    setSeniorPwdId('');
    setSeniorPwdName('');
    setSeniorItemSelectionMode('all');
    setSelectedSeniorItemIds(new Set());
    setCustomDiscountValue('');
    setCustomDiscountMode('percent');
    setTenderedCash('');
    setReferenceNumber('');
    const openOnTable = (table?.tabs || []).filter((t) => t.status === 'open');
    if (table && initialSelectAllOnTable && openOnTable.length > 0) {
      setSelectedTabKeys(openOnTable.map((t) => `${table.id}:${t.tabIndex}`));
    } else if (table) {
      const initialIdx = activeTab?.tabIndex || openOnTable[0]?.tabIndex || 1;
      setSelectedTabKeys([`${table.id}:${initialIdx}`]);
    } else {
      setSelectedTabKeys([]);
    }
    setIsCrossTablePickerOpen(Boolean(openCrossTablePickerInitially));
    setServiceChargeChoice(null);
    setTenderTabMode('single');
    setSelectedMethod('cash');
    setSplitTenders([]);
    setShouldPrintReceipt(true);
    setIsSubmitting(false);

    let isMounted = true;
    setIsLoadingQrChannels(true);
    qrPaymentChannelsApi
      .fetchActiveQrPaymentChannels()
      .then((channels: QrPaymentChannel[]) => {
        if (!isMounted) return;
        setQrChannels(channels);
        if (channels.length > 0 && !selectedQrChannel) {
          setSelectedQrChannel(channels[0]);
        }
        setIsLoadingQrChannels(false);
      })
      .catch((err: unknown) => {
        console.warn('[BillSettlementModal] Failed to load QR channels:', err);
        if (isMounted) setIsLoadingQrChannels(false);
      });

    return () => {
      isMounted = false;
    };
  }, [visible]);

  const isTakeout = Boolean(takeoutOrder);

  const selectedTabRefs = useMemo(() => {
    return selectedTabKeys
      .map((key) => {
        const idx = key.lastIndexOf(':');
        if (idx === -1) return null;
        return {
          tableId: key.slice(0, idx),
          tabIndex: Number(key.slice(idx + 1)),
        };
      })
      .filter((r): r is { tableId: string; tabIndex: number } =>
        Boolean(r && !Number.isNaN(r.tabIndex))
      );
  }, [selectedTabKeys]);

  const selectedTabEntries = useMemo(() => {
    const entries: Array<{ table: TableItem; tab: CustomerTab }> = [];
    for (const ref of selectedTabRefs) {
      const tbl =
        allFloorTables.find((t) => t.id === ref.tableId) ||
        (table && table.id === ref.tableId ? table : undefined);
      const tab = tbl?.tabs?.find((tb) => tb.tabIndex === ref.tabIndex && tb.status === 'open');
      if (tbl && tab) {
        entries.push({ table: tbl, tab });
      }
    }
    return entries;
  }, [selectedTabRefs, allFloorTables, table]);

  const resolvedActiveTab = useMemo(() => {
    if (isTakeout) return activeTab;
    return selectedTabEntries[0]?.tab || activeTab || table?.tabs?.find((t) => t.status === 'open');
  }, [isTakeout, selectedTabEntries, activeTab, table?.tabs]);

  const settlementMode: 'single_tab' | 'selected_tabs' =
    selectedTabEntries.length > 1 ? 'selected_tabs' : 'single_tab';

  const resetOnSelectionChange = () => {
    setSeniorItemSelectionMode('all');
    setSelectedSeniorItemIds(new Set());
    setServiceChargeChoice(null);
    setTenderedCash('');
    setSplitTenders([]);
  };

  const handleToggleTabSelection = (targetTableId: string, tabIndex: number) => {
    const key = `${targetTableId}:${tabIndex}`;
    setSelectedTabKeys((prev) => {
      if (prev.includes(key)) {
        if (prev.length <= 1) return prev; // Keep at least 1 tab selected
        return prev.filter((k) => k !== key);
      }
      return [...prev, key];
    });
    resetOnSelectionChange();
  };

  const handleToggleAllOnTable = (targetTableId: string) => {
    const tbl =
      allFloorTables.find((t) => t.id === targetTableId) ||
      (table && table.id === targetTableId ? table : undefined);
    const openOnTable = (tbl?.tabs || []).filter((t) => t.status === 'open');
    if (openOnTable.length === 0) return;
    const tableKeys = openOnTable.map((t) => `${targetTableId}:${t.tabIndex}`);
    setSelectedTabKeys((prev) => {
      const allSelected = tableKeys.every((k) => prev.includes(k));
      if (allSelected) {
        // Keep first tab on table if nothing else is selected
        const otherKeys = prev.filter((k) => !tableKeys.includes(k));
        return otherKeys.length > 0 ? otherKeys : [tableKeys[0]];
      }
      return Array.from(new Set([...prev, ...tableKeys]));
    });
    resetOnSelectionChange();
  };

  const effectiveOperatingMode = isTakeout
    ? takeoutOrder?.operatingMode || operatingMode || 'CAFE'
    : selectedTabEntries.some((e) => e.tab.operatingMode === 'EVENT') || operatingMode === 'EVENT'
      ? 'EVENT'
      : resolvedActiveTab?.operatingMode || operatingMode || 'CAFE';

  const rawItems = useMemo(() => {
    if (isTakeout) {
      return extractRawOrderItems(true, takeoutOrder);
    }
    if (selectedTabRefs.length > 0) {
      const sourceTables = allFloorTables.length > 0 ? allFloorTables : table ? [table] : [];
      return extractItemsForSelectedTabs(sourceTables, selectedTabRefs);
    }
    return extractRawOrderItems(false, null, 'single_tab', resolvedActiveTab, table);
  }, [isTakeout, takeoutOrder, selectedTabRefs, allFloorTables, resolvedActiveTab, table]);

  const isSeniorOrPwd = discountType === 'SENIOR_CITIZEN' || discountType === 'PWD';
  const pricingItems: PricingLineItem[] = useMemo(() => {
    return computePricingLineItems(
      rawItems,
      isSeniorOrPwd,
      seniorItemSelectionMode,
      selectedSeniorItemIds
    );
  }, [rawItems, isSeniorOrPwd, seniorItemSelectionMode, selectedSeniorItemIds]);

  const parsedCustomDiscount = Math.max(0, parseFloat(customDiscountValue) || 0);
  const isComp = tenderTabMode !== 'split' && selectedMethod === 'comp';
  const effectiveServiceChargeRate = serviceChargeRate ?? 10;

  const tableGroupCorkage = useMemo(() => {
    if (!isTakeout && selectedTabEntries.length > 0) {
      return roundPhp(
        selectedTabEntries
          .filter((e) => e.tab.hasCorkageFee)
          .reduce((sum, e) => sum + (e.tab.corkageAmount || 0), 0)
      );
    }
    return resolvedActiveTab?.hasCorkageFee ? roundPhp(resolvedActiveTab.corkageAmount || 0) : 0;
  }, [
    isTakeout,
    selectedTabEntries,
    resolvedActiveTab?.hasCorkageFee,
    resolvedActiveTab?.corkageAmount,
  ]);

  const previewServiceChargeAmount = useMemo(() => {
    const preview = calculateTabBilling(pricingItems, {
      operatingMode: effectiveOperatingMode,
      orderType: isTakeout ? 'TAKEOUT' : 'DINE_IN',
      serviceChargeEnabled: true,
      serviceChargeRate: effectiveServiceChargeRate,
    });
    return preview.serviceCharge;
  }, [pricingItems, effectiveOperatingMode, isTakeout, effectiveServiceChargeRate]);

  const billing = useMemo(() => {
    const calculated = calculateTabBilling(pricingItems, {
      operatingMode: effectiveOperatingMode,
      orderType: isTakeout ? 'TAKEOUT' : 'DINE_IN',
      serviceChargeEnabled: !isComp && serviceChargeChoice === 'with',
      serviceChargeRate: effectiveServiceChargeRate,
      discountType: isComp ? 'NONE' : discountType,
      customDiscountAmount: isComp ? 0 : customDiscountMode === 'fixed' ? parsedCustomDiscount : 0,
      customDiscountPercent: isComp
        ? 0
        : customDiscountMode === 'percent'
          ? parsedCustomDiscount
          : 0,
      corkageAmount: isComp ? 0 : tableGroupCorkage,
      seniorPwdId,
      seniorPwdName,
    });

    if (isComp) {
      return {
        ...calculated,
        totalAmountDue: 0,
        totalDiscountAmount: calculated.grossSubtotal,
        customDiscountAmount: calculated.grossSubtotal,
        seniorDiscountAmount: 0,
        netAfterDiscount: 0,
        vatableSales: 0,
        vatAmount: 0,
        vatExemptSales: 0,
        zeroRatedSales: 0,
        serviceCharge: 0,
        serviceChargeRate: 0,
      };
    }
    return calculated;
  }, [
    pricingItems,
    effectiveOperatingMode,
    isTakeout,
    isComp,
    serviceChargeChoice,
    effectiveServiceChargeRate,
    discountType,
    customDiscountMode,
    parsedCustomDiscount,
    tableGroupCorkage,
    seniorPwdId,
    seniorPwdName,
  ]);

  const discountLabel = useMemo(() => {
    if (isComp) return 'House Comp (100%)';
    if (discountType === 'SENIOR_CITIZEN') return 'Senior Citizen (20%)';
    if (discountType === 'PWD') return 'PWD (20%)';
    if (discountType === 'PROMO' || discountType === 'CUSTOM') {
      if (customDiscountMode === 'percent' && parsedCustomDiscount > 0) {
        const clamped = Math.min(100, parsedCustomDiscount);
        return `Promo Discount (${clamped}%)`;
      }
      return 'Custom Discount';
    }
    return undefined;
  }, [isComp, discountType, customDiscountMode, parsedCustomDiscount]);

  const grandTotal = billing.totalAmountDue;
  const subtotal = billing.grossSubtotal;
  const vatableSales = billing.vatableSales;
  const vatAmount = billing.vatAmount;
  const vatExemptSales = billing.vatExemptSales;
  const serviceCharge = billing.serviceCharge;

  const splitBalance = useMemo(() => {
    return calculateTenderBalance(splitTenders, grandTotal);
  }, [splitTenders, grandTotal]);

  const splitValidation = useMemo(() => {
    return validateSplitTenders(splitTenders, grandTotal);
  }, [splitTenders, grandTotal]);

  // Keep single-row split tender automatically synced if Grand Total changes before adding extra tenders
  useEffect(() => {
    if (tenderTabMode === 'split' && splitTenders.length === 1) {
      const only = splitTenders[0];
      if (Math.abs((only.amount || 0) - grandTotal) > 0.005) {
        setSplitTenders([
          only.method === 'cash'
            ? { ...only, amount: grandTotal, tendered: Math.max(only.tendered || 0, grandTotal) }
            : { ...only, amount: grandTotal },
        ]);
      }
    }
  }, [grandTotal, tenderTabMode]);

  const numericTendered = Math.max(0, parseFloat(tenderedCash) || 0);
  const isServiceChargeChosen = isComp || serviceChargeChoice !== null;
  const changeDue =
    tenderTabMode === 'split'
      ? roundPhp(splitBalance.totalCashChange)
      : roundPhp(Math.max(0, numericTendered - grandTotal));

  const isRefNumberValid = /^\d{4}$/.test(referenceNumber.trim());
  const isDigitalMethod = selectedMethod === 'gcash' || selectedMethod === 'bank_transfer';

  const filteredQrChannels = useMemo(() => {
    if (!isDigitalMethod) return qrChannels;
    return filterQrChannelsForTender(qrChannels, selectedMethod);
  }, [qrChannels, isDigitalMethod, selectedMethod]);

  useEffect(() => {
    if (!isDigitalMethod) return;
    if (filteredQrChannels.length === 0) {
      setSelectedQrChannel(null);
    } else if (
      !selectedQrChannel ||
      !filteredQrChannels.some((ch) => ch.id === selectedQrChannel.id)
    ) {
      setSelectedQrChannel(filteredQrChannels[0]);
    }
  }, [isDigitalMethod, filteredQrChannels]);

  const isPaymentValid =
    tenderTabMode === 'split'
      ? splitValidation.isValid
      : selectedMethod === 'cash'
        ? grandTotal === 0 || numericTendered >= grandTotal
        : isDigitalMethod
          ? isRefNumberValid
          : true;

  const handleAddTender = (tender: PaymentTender) => {
    setSplitTenders((prev) => [...prev, tender]);
  };

  const handleUpdateTender = (id: string, updated: Partial<PaymentTender>) => {
    setSplitTenders((prev) =>
      prev.map((t) => (t.id === id ? ({ ...t, ...updated } as PaymentTender) : t))
    );
  };

  const handleRemoveTender = (id: string) => {
    setSplitTenders((prev) => prev.filter((t) => t.id !== id));
  };

  const handleFillRemaining = (id: string) => {
    setSplitTenders((prev) => {
      const current = prev.find((t) => t.id === id);
      if (!current) return prev;
      const otherAllocated = prev
        .filter((t) => t.id !== id)
        .reduce((sum, t) => sum + (t.amount || 0), 0);
      const remainingForThis = roundPhp(Math.max(0, grandTotal - otherAllocated));
      return prev.map((t) => {
        if (t.id !== id) return t;
        if (t.method === 'cash') {
          return {
            ...t,
            amount: remainingForThis,
            tendered: Math.max(t.tendered || 0, remainingForThis),
          };
        }
        return { ...t, amount: remainingForThis };
      });
    });
  };

  const handleOpenConfirm = () => {
    if (!isTakeout && rawItems.length === 0 && tableGroupCorkage === 0) {
      toast.warning(
        'This tab has no active items to settle. Use "Close Empty Tab" on the table menu instead.',
        { title: 'Empty Tab' }
      );
      return;
    }

    if (!isServiceChargeChosen) {
      toast.warning(
        'Please choose With Service Charge or No Service Charge before confirming payment.',
        { title: 'Service Charge Choice Required' }
      );
      return;
    }

    if (!isComp && isSeniorOrPwd) {
      if (!seniorPwdId.trim()) {
        toast.warning(
          `Please enter the ${discountType === 'SENIOR_CITIZEN' ? 'OSCA' : 'PWD'} ID Number (Mandatory under BIR RR 7-2010).`,
          { title: 'Beneficiary ID Required' }
        );
        return;
      }
      if (!seniorPwdName.trim()) {
        toast.warning('Please enter the Cardholder Full Name.', {
          title: 'Cardholder Name Required',
        });
        return;
      }
      if (seniorItemSelectionMode === 'select' && selectedSeniorItemIds.size === 0) {
        toast.warning('Please check off at least one item belonging to the Senior / PWD.', {
          title: 'No Items Selected',
        });
        return;
      }
    }

    if (!isPaymentValid) {
      if (tenderTabMode === 'split') {
        const errorMsg =
          splitValidation.errors[0] ||
          `Split tenders must allocate exactly ${formatCurrency(grandTotal)}`;
        toast.warning(errorMsg, { title: 'Split Tender Incomplete' });
      } else if (selectedMethod === 'cash') {
        toast.warning(
          numericTendered === 0
            ? `Please enter cash tendered (min. ${formatCurrency(grandTotal)})`
            : `Tendered amount (${formatCurrency(numericTendered)}) is less than total due (${formatCurrency(grandTotal)})`,
          { title: 'Invalid Cash Input' }
        );
      } else if (isDigitalMethod) {
        toast.warning(
          referenceNumber.trim().length === 0
            ? 'Please enter the last 4 digits of the payment reference number.'
            : `Reference number must be exactly 4 numeric digits (currently ${referenceNumber.trim().length}/4).`,
          { title: 'Reference Number Required' }
        );
      }
      return;
    }
    setIsConfirmModalOpen(true);
  };

  const handleFinalizePayment = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const isSplit = tenderTabMode === 'split';
      const cashPortion = isSplit
        ? roundPhp(
            splitTenders
              .filter((t): t is PaymentTender & { method: 'cash' } => t.method === 'cash')
              .reduce((sum, t) => sum + (t.amount || 0), 0)
          )
        : numericTendered;
      const effectiveTenderedAmount = isSplit
        ? roundPhp(splitBalance.totalCashTendered)
        : selectedMethod === 'cash'
          ? numericTendered
          : grandTotal;

      await onConfirmPayment(
        isTakeout ? 'takeout' : settlementMode,
        resolvedActiveTab?.tabIndex || 1,
        isSplit ? 'split' : selectedMethod,
        isSplit ? cashPortion : selectedMethod === 'cash' ? numericTendered : undefined,
        !isSplit && isDigitalMethod
          ? buildDigitalPaymentChannel(selectedMethod, selectedQrChannel?.name)
          : undefined,
        !isSplit && isDigitalMethod ? referenceNumber.trim() : undefined,
        {
          ...billing,
          discountType: isComp ? 'COMP' : discountType,
          discountLabel,
          seniorPwdId: seniorPwdId.trim(),
          seniorPwdName: seniorPwdName.trim(),
          shouldPrintReceipt,
          tenderedAmount: effectiveTenderedAmount,
          corkageAmount: isComp ? 0 : tableGroupCorkage,
          tenders: isSplit ? splitTenders : undefined,
          selectedTabs:
            !isTakeout && selectedTabEntries.length > 0
              ? selectedTabEntries.map((e) => ({
                  tableId: e.table.id,
                  tabId: e.tab.id,
                  tabIndex: e.tab.tabIndex,
                }))
              : undefined,
        }
      );
      usePrinterStationStore.getState().drainPendingJobsQueue();
      setTenderedCash('');
      setReferenceNumber('');
      setSplitTenders([]);
      setIsConfirmModalOpen(false);
      onClose();
    } catch (err: any) {
      toast.error(
        err?.message || 'Payment processing failed. Please check cash drawer or printer.',
        {
          title: 'Payment Error',
        }
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePrintBillStatement = async () => {
    if (isPrintingBill) return;
    if (!isServiceChargeChosen) {
      toast.warning(
        'Please choose With Service Charge or No Service Charge before printing the bill.',
        { title: 'Service Charge Choice Required' }
      );
      return;
    }
    try {
      setIsPrintingBill(true);
      const targetTabId = resolvedActiveTab?.id || takeoutOrder?.tabId || takeoutOrder?.id;
      const resolvedBillNumber =
        resolvedActiveTab?.billNumber ||
        takeoutOrder?.billNumber ||
        (targetTabId
          ? await (
              await import('@/features/table-service/data/tabs.api')
            ).getOrAssignTabBillNumber(targetTabId)
          : null) ||
        `BILL-${(targetTabId || '001').slice(0, 8).toUpperCase()}`;
      const uniqueTableCodes = Array.from(
        new Set(selectedTabEntries.map((e) => e.table.code).filter(Boolean))
      );
      const combinedTableLabel =
        uniqueTableCodes.length > 1
          ? `Tables ${uniqueTableCodes.join(', ')}`
          : uniqueTableCodes[0]
            ? uniqueTableCodes[0].toLowerCase().startsWith('table')
              ? uniqueTableCodes[0]
              : `Table ${uniqueTableCodes[0]}`
            : table?.code
              ? table.code.toLowerCase().startsWith('table')
                ? table.code
                : `Table ${table.code}`
              : undefined;
      const combinedGuestNames = selectedTabEntries
        .map((e) => e.tab.guestName)
        .filter(Boolean)
        .join(', ');

      const billData = {
        isBillStatement: true,
        receiptNumber: resolvedBillNumber,
        billNumber: resolvedBillNumber,
        tabId: targetTabId,
        operatingMode: effectiveOperatingMode,
        timestamp: new Date().toISOString(),
        tableNumber: uniqueTableCodes[0] || table?.code,
        tableLabel: combinedTableLabel,
        tabName: isTakeout
          ? takeoutOrder?.customerName || 'Takeout / Counter'
          : selectedTabEntries.length > 1
            ? `Selected (${selectedTabEntries.length}): ${combinedGuestNames}`
            : resolvedActiveTab?.guestName || 'Table Guest',
        customerName: isTakeout
          ? takeoutOrder?.customerName || 'Takeout / Counter'
          : selectedTabEntries.length > 1
            ? combinedGuestNames ||
              `${combinedTableLabel || 'Multi-Tab'} (${selectedTabEntries.length})`
            : resolvedActiveTab?.guestName || 'Table Guest',
        serverName: currentUser?.displayName || 'Cashier',
        waiterName: currentUser?.displayName || 'Cashier',
        items: rawItems,
        subtotal,
        corkageFee: isComp ? 0 : tableGroupCorkage,
        corkageAmount: isComp ? 0 : tableGroupCorkage,
        discountAmount: billing.totalDiscountAmount,
        discountType: isComp ? 'COMP' : discountType,
        discountLabel,
        netAfterDiscount: billing.netAfterDiscount,
        serviceCharge,
        serviceChargeRate: billing.serviceChargeRate,
        total: grandTotal,
        amount: grandTotal,
        vatableSales: billing.vatableSales,
        vatAmount: billing.vatAmount,
        vatExemptSales: billing.vatExemptSales,
        zeroRatedSales: billing.zeroRatedSales,
        showVatOnReceipt,
        seniorPwdId: seniorPwdId.trim(),
        seniorPwdName: seniorPwdName.trim(),
      };

      await printerApi.enqueueBillStatement(billData);
      usePrinterStationStore.getState().drainPendingJobsQueue();
      toast.success('Bill statement sent to printer', { title: 'Bill Printed' });
    } catch (err: any) {
      console.error('[useBillSettlementController] Failed to print bill statement:', err);
      toast.error(err?.message || 'Failed to print bill statement. Please check printer.', {
        title: 'Print Error',
      });
    } finally {
      setIsPrintingBill(false);
    }
  };

  const quickCashOptions = [
    grandTotal,
    Math.ceil(grandTotal / 100) * 100,
    Math.ceil(grandTotal / 500) * 500,
    Math.ceil(grandTotal / 1000) * 1000,
  ].filter((v, i, a) => a.indexOf(v) === i && v >= grandTotal);

  return {
    settlementMode,
    selectedTabKeys,
    selectedTabEntries,
    allFloorTables,
    isCrossTablePickerOpen,
    setIsCrossTablePickerOpen,
    resolvedActiveTab,
    handleToggleTabSelection,
    handleToggleAllOnTable,
    tenderTabMode,
    setTenderTabMode,
    selectedMethod,
    setSelectedMethod,
    splitTenders,
    splitBalance,
    splitValidation,
    handleAddTender,
    handleUpdateTender,
    handleRemoveTender,
    handleFillRemaining,
    tenderedCash,
    setTenderedCash,
    shouldPrintReceipt,
    setShouldPrintReceipt,
    isConfirmModalOpen,
    setIsConfirmModalOpen,
    discountType,
    setDiscountType,
    seniorPwdId,
    setSeniorPwdId,
    seniorPwdName,
    setSeniorPwdName,
    seniorItemSelectionMode,
    setSeniorItemSelectionMode,
    selectedSeniorItemIds,
    setSelectedSeniorItemIds,
    customDiscountValue,
    setCustomDiscountValue,
    customDiscountMode,
    setCustomDiscountMode,
    qrChannels: filteredQrChannels,
    allQrChannels: qrChannels,
    selectedQrChannel,
    setSelectedQrChannel,
    referenceNumber,
    setReferenceNumber,
    isFullscreenQrOpen,
    setIsFullscreenQrOpen,
    isLoadingQrChannels,
    isTakeout,
    rawItems,
    isSeniorOrPwd,
    pricingItems,
    billing,
    grandTotal,
    subtotal,
    vatableSales,
    vatAmount,
    vatExemptSales,
    serviceCharge,
    numericTendered,
    changeDue,
    isRefNumberValid,
    isPaymentValid,
    isServiceChargeChosen,
    serviceChargeChoice,
    setServiceChargeChoice,
    effectiveServiceChargeRate,
    previewServiceChargeAmount,
    isComp,
    discountLabel,
    isSubmitting,
    isPrintingBill,
    handleOpenConfirm,
    handleFinalizePayment,
    handlePrintBillStatement,
    quickCashOptions,
    currentUser,
    effectiveOperatingMode,
  };
}
