import { supabase } from '../../shared/infrastructure/supabase';

export interface LowStockAlertPayload {
  inventoryItemId: string;
  ingredientName: string;
  productName: string;
  currentStock: number;
  minAlertLevel: number;
  unit: string;
  isDepleted: boolean;
}

export interface DispatchOrderResult {
  success: boolean;
  orderId?: string;
  depletedItems?: number;
  depletions?: Array<{
    inventoryItemId: string;
    quantityDeducted: number;
    unit: string;
    newStock: number;
  }>;
  lowStockAlerts?: LowStockAlertPayload[];
  auto86Triggered?: string[];
  error?: string;
}

export interface CancelOrderItemResult {
  success: boolean;
  orderItemId?: string;
  restoredStock?: boolean;
  wasteLogged?: boolean;
  error?: string;
}

/**
 * Dispatches an order, executing atomic inventory depletion and Auto-86 updates
 * via PostgreSQL stored procedure `dispatch_order_with_depletion`.
 */
export async function dispatchOrderWithDepletion(orderId: string): Promise<DispatchOrderResult> {
  try {
    const { data, error } = await supabase.rpc('dispatch_order_with_depletion', {
      p_order_id: orderId,
    });

    if (error) {
      throw new Error(error.message || 'Failed to dispatch order with inventory depletion.');
    }

    return (data as any) || { success: true, orderId };
  } catch (err: any) {
    console.error('dispatchOrderWithDepletion error:', err);
    throw err;
  }
}

/**
 * Cancel an order item with stock restoral or waste logging (Phase 2).
 */
export async function cancelOrderItem(
  orderItemId: string,
  staffId: string,
  reason: string,
  overrideToken?: string
): Promise<CancelOrderItemResult> {
  try {
    // Call canonical RPC signature (p_order_item_id, p_reason, p_staff_id, p_override_token)
    const { data, error } = await (supabase.rpc as any)('cancel_order_item_with_restoral', {
      p_order_item_id: orderItemId,
      p_reason: reason,
      p_staff_id: staffId,
      p_override_token: overrideToken ?? null,
    });

    if (error) {
      throw new Error(error.message || 'Failed to void order item');
    }

    return (data as any) || { success: true, orderItemId };
  } catch (err: any) {
    console.error('cancelOrderItem error:', err);
    throw err;
  }
}

/**
 * Cancel multiple order items atomically (e.g. full KDS ticket void) using a single override token.
 */
export async function cancelOrderItemsBatch(
  orderItemIds: string[],
  staffId: string,
  reason: string,
  overrideToken?: string
): Promise<{ success: boolean; cancelled_items_count?: number }> {
  try {
    const { data, error } = await (supabase.rpc as any)('cancel_order_items_batch_with_restoral', {
      p_order_item_ids: orderItemIds,
      p_reason: reason,
      p_staff_id: staffId,
      p_override_token: overrideToken ?? null,
    });

    if (error) {
      throw new Error(error.message || 'Failed to void order items');
    }

    return (data as any) || { success: true, cancelled_items_count: orderItemIds.length };
  } catch (err: any) {
    console.error('cancelOrderItemsBatch error:', err);
    throw err;
  }
}
