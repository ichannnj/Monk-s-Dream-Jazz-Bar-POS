import { supabase } from '@/features/shared/infrastructure/supabase';
import type { SettledCheckItem, CheckFilterParams, CheckLineItem } from '../domain/check.types';
import { mapRawPaymentToCheck, filterSettledChecks } from './checkMapper';

export * from './checkMapper';

export const checksApi = {
  /**
   * Fetches settled checks directly from live PostgreSQL database
   * joining payments, tabs, tables, staff, and line items.
   */
  async fetchSettledChecks(filter: CheckFilterParams = {}): Promise<SettledCheckItem[]> {
    try {
      let paymentsQuery = (supabase.from as any)('payments')
        .select(
          `
          id,
          receipt_number,
          tab_id,
          staff_id,
          payment_method,
          payment_channel,
          reference_number,
          amount,
          corkage_amount,
          discount_amount,
          tip_amount,
          service_charge,
          vatable_sales,
          vat_amount,
          vat_exempt_sales,
          discount_type,
          senior_pwd_id,
          senior_pwd_name,
          notes,
          drawer_target,
          group_tab_ids,
          created_at,
          tabs:tab_id (
            id,
            bill_number,
            customer_name,
            table_id,
            order_channel,
            operating_mode,
            corkage_amount,
            tables:table_id (table_number),
            opened_by:opened_by_id (display_name)
          ),
          users:staff_id (display_name)
        `
        )
        .order('created_at', { ascending: false });

      if (filter.startDate) {
        paymentsQuery = paymentsQuery.gte('created_at', filter.startDate);
      }
      if (filter.endDate) {
        paymentsQuery = paymentsQuery.lt('created_at', filter.endDate);
      }

      const { data: paymentsData, error: paymentsError } = await paymentsQuery;

      if (paymentsError) {
        console.error('[checksApi] Error fetching payments:', paymentsError);
        throw paymentsError;
      }

      if (!paymentsData || paymentsData.length === 0) {
        return [];
      }

      const allTabIdsSet = new Set<string>();
      paymentsData.forEach((p: any) => {
        if (p.tab_id) allTabIdsSet.add(p.tab_id);
        if (Array.isArray(p.group_tab_ids)) {
          p.group_tab_ids.forEach((gid: string) => {
            if (gid) allTabIdsSet.add(gid);
          });
        }
      });
      const tabIds = Array.from(allTabIdsSet);
      const itemsByTab = new Map<string, CheckLineItem[]>();
      const paymentsByTab = new Map<string, any[]>();
      for (const p of paymentsData) {
        if (p.tab_id) {
          const list = paymentsByTab.get(p.tab_id) || [];
          list.push(p);
          paymentsByTab.set(p.tab_id, list);
        }
      }

      if (tabIds.length > 0) {
        try {
          const { data: ordersData, error: ordersError } = await (supabase.from as any)('orders')
            .select(
              `
              id,
              tab_id,
              order_items (
                id,
                product_id,
                temperature,
                size_label,
                quantity,
                unit_price,
                modifiers,
                notes,
                status,
                order_item_variant_selections (
                  option_name_snapshot
                ),
                products:product_id (name)
              )
            `
            )
            .in('tab_id', tabIds);

          if (!ordersError && ordersData) {
            for (const order of ordersData) {
              const currentList = itemsByTab.get(order.tab_id) || [];
              const rawItems = order.order_items || [];
              for (const it of rawItems) {
                if (it.status === 'CANCELLED') continue;
                let prodName = it.products?.name || 'Item';

                const descParts: string[] = [];
                (it.order_item_variant_selections || []).forEach((s: any) => {
                  if (s.option_name_snapshot) descParts.push(s.option_name_snapshot);
                });
                if (it.temperature && it.temperature !== 'NONE') {
                  descParts.push(it.temperature === 'HOT' ? 'Hot' : 'Iced');
                }
                if (it.size_label && it.size_label !== 'Standard') {
                  descParts.push(it.size_label);
                }
                if (descParts.length > 0) {
                  prodName = `${prodName} (${descParts.join(' · ')})`;
                }

                const qty = Number(it.quantity) || 1;
                const price = Number(it.unit_price) || 0;
                let parsedMods: string[] | undefined = undefined;
                if (Array.isArray(it.modifiers)) {
                  parsedMods = it.modifiers;
                } else if (typeof it.modifiers === 'string') {
                  try {
                    const parsed = JSON.parse(it.modifiers);
                    if (Array.isArray(parsed)) parsedMods = parsed;
                  } catch (_e) {
                    // ignore malformed JSON
                  }
                }
                currentList.push({
                  id: it.id,
                  name: prodName,
                  quantity: qty,
                  unitPrice: price,
                  subtotal: qty * price,
                  modifiers: parsedMods,
                  notes: it.notes || undefined,
                });
              }
              itemsByTab.set(order.tab_id, currentList);
            }
          }
        } catch (itemErr) {
          console.warn('[checksApi] Could not fetch detailed line items, using summary:', itemErr);
        }
      }

      const processedTabIds = new Set<string>();
      const deduplicatedPayments: any[] = [];

      for (const p of paymentsData) {
        if (!p.tab_id) {
          deduplicatedPayments.push(p);
          continue;
        }
        if (processedTabIds.has(p.tab_id)) {
          continue; // Already processed this tab group
        }
        processedTabIds.add(p.tab_id);

        const tabPayments = paymentsByTab.get(p.tab_id) || [p];
        if (tabPayments.length > 1) {
          // Multi-tender checkout: pick the primary tender holding tax/discount/SC metadata
          const primary =
            tabPayments.find(
              (pay) =>
                Number(pay.discount_amount || 0) > 0 ||
                Number(pay.service_charge || 0) > 0 ||
                Number(pay.corkage_amount || 0) > 0 ||
                pay.discount_type !== null ||
                Number(pay.vatable_sales || 0) > 0 ||
                Number(pay.vat_exempt_sales || 0) > 0
            ) || tabPayments[tabPayments.length - 1];
          const grandTotal = tabPayments.reduce((sum, pay) => sum + (Number(pay.amount) || 0), 0);
          const tenders = tabPayments.map((pay) => ({
            id: pay.id,
            method: (pay.payment_method || 'CASH').toLowerCase(),
            amount: Number(pay.amount) || 0,
            channel: pay.payment_channel || undefined,
            referenceNumber: pay.reference_number || undefined,
            notes: pay.notes || undefined,
          }));

          const combined = {
            ...primary,
            amount: grandTotal,
            payment_method: 'SPLIT',
            tenders,
          };
          deduplicatedPayments.push(combined);
        } else {
          deduplicatedPayments.push(p);
        }
      }

      // If any check is a table-group settlement (group_tab_ids populated), merge secondary tabs' items for inspector & reprint
      const expandedItemsByTab = new Map(itemsByTab);
      for (const p of deduplicatedPayments) {
        if (p.tab_id && Array.isArray(p.group_tab_ids) && p.group_tab_ids.length > 0) {
          const merged = [...(itemsByTab.get(p.tab_id) || [])];
          for (const gid of p.group_tab_ids) {
            const gItems = itemsByTab.get(gid);
            if (gItems && gItems.length > 0) {
              merged.push(...gItems);
            }
          }
          expandedItemsByTab.set(p.tab_id, merged);
        }
      }

      const checks = deduplicatedPayments.map((p: any) =>
        mapRawPaymentToCheck(p, expandedItemsByTab)
      );
      return filterSettledChecks(checks, filter);
    } catch (err: any) {
      console.error('[checksApi] Error in fetchSettledChecks:', err);
      throw err;
    }
  },

  /**
   * Records a BIR-audited reprint (Thermal or Browser/PDF) via record_invoice_reprint RPC.
   */
  async reprintReceipt(
    check: SettledCheckItem,
    channel: 'THERMAL' | 'BROWSER' = 'THERMAL'
  ): Promise<{ reprintNumber: number; validationSeal?: string }> {
    try {
      const receiptPayload = {
        receiptNumber: check.checkNumber,
        checkNumber: check.checkNumber,
        billNumber: check.billNumber,
        guestName: check.guestName,
        customerName: check.guestName,
        tabName: check.guestName,
        tableLabel: check.tableOrRef,
        cashierName: check.cashierName,
        waiterName: check.cashierName,
        settledAt: check.settledAt,
        timestamp: check.timestamp || check.settledAt,
        items: check.items,
        subtotal: check.subtotal,
        corkageFee: check.corkageFee || 0,
        corkageAmount: check.corkageFee || 0,
        discount: check.discountAmount,
        discountAmount: check.discountAmount,
        serviceCharge: check.serviceCharge,
        vatableSales: check.vatableSales,
        vatAmount: check.vatAmount,
        vatExemptSales: check.vatExemptSales || 0,
        discountType: check.discountType,
        seniorPwdId: check.seniorPwdId,
        seniorPwdName: check.seniorPwdName,
        total: check.total,
        amount: check.total,
        tendered: check.total,
        change: 0,
        paymentMethod: check.paymentMethod,
        paymentChannel: check.paymentChannel,
        referenceNumber: check.referenceNumber,
        tenders: check.tenders,
        tenderBreakdown: check.tenders,
        operatingMode: check.operatingMode || 'CAFE',
        rawItems: (check.items || []).map((it) => ({
          name: it.name,
          quantity: it.quantity,
          price: it.unitPrice,
          lineTotal: it.subtotal,
          notes: it.notes,
        })),
        isReprint: true,
      };

      const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        check.id
      );
      if (isUuid) {
        const { data, error } = await supabase.rpc(
          'record_invoice_reprint' as never,
          {
            p_payment_id: check.id,
            p_staff_name: check.cashierName || 'Staff',
            p_channel: channel,
            p_receipt_payload: receiptPayload,
          } as never
        );
        if (error) throw error;
        const res = data as { reprint_number?: number; validation_seal?: string } | null;
        return {
          reprintNumber: res?.reprint_number ?? 1,
          validationSeal: res?.validation_seal,
        };
      }

      if (channel === 'THERMAL') {
        const { error } = await supabase.from('print_jobs').insert({
          job_type: 'CUSTOMER_RECEIPT',
          receipt_data: receiptPayload as any,
          status: 'PENDING',
        });
        if (error) throw error;
      }
      return { reprintNumber: 1 };
    } catch (err) {
      console.error('[checksApi] reprintReceipt exception:', err);
      throw err;
    }
  },

  /**
   * Records an immutable post-settlement Void, Refund, or Manual ATP Replacement (ADJ-xxxxxx).
   */
  async recordInvoiceAdjustment(params: {
    paymentId: string;
    adjustmentType: 'VOID' | 'REFUND' | 'MANUAL_ATP_REPLACEMENT';
    amount: number;
    reason: string;
    managerPin: string;
    manualAtpInvoiceNo?: string;
    cashRefundDrawer?: 'main' | 'bar' | null;
    staffId?: string;
  }): Promise<{ adjustmentNumber: string; validationSeal: string }> {
    const { data, error } = await supabase.rpc(
      'record_invoice_adjustment' as never,
      {
        p_payment_id: params.paymentId,
        p_adjustment_type: params.adjustmentType,
        p_amount: params.amount,
        p_reason: params.reason,
        p_manager_pin: params.managerPin,
        p_manual_atp_invoice_no: params.manualAtpInvoiceNo || null,
        p_cash_refund_drawer: params.cashRefundDrawer || null,
        p_staff_id: params.staffId || null,
      } as never
    );

    if (error) {
      throw new Error(error.message || 'Failed to record invoice adjustment.');
    }

    const res = data as { adjustment_number: string; validation_seal: string };
    return {
      adjustmentNumber: res.adjustment_number,
      validationSeal: res.validation_seal,
    };
  },
};
