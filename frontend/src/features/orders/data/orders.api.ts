/**
 * Orders & Kitchen/Bar Dispatch API
 * Monk's Dream Jazz Bar POS (Supabase BaaS)
 */

import {
  dispatchOrderWithDepletion,
  cancelOrderItem,
  cancelOrderItemsBatch,
} from './depletion.api';
import type { DispatchOrderResult, CancelOrderItemResult } from './depletion.api';
import {
  resolveProductId,
  getActiveOrders,
  ensureTab,
  createOrderWithItems,
  updateOrderItemStatus,
  updateOrderItemsStatusBatch,
  upsertTabDoorCharge,
} from './dispatch.api';

export class OrdersApi {
  dispatchOrderWithDepletion = dispatchOrderWithDepletion;
  cancelOrderItem = cancelOrderItem;
  cancelOrderItemsBatch = cancelOrderItemsBatch;
  resolveProductId = resolveProductId;
  getActiveOrders = getActiveOrders;
  ensureTab = ensureTab;
  createOrderWithItems = createOrderWithItems;
  updateOrderItemStatus = updateOrderItemStatus;
  updateOrderItemsStatusBatch = updateOrderItemsStatusBatch;
  upsertTabDoorCharge = upsertTabDoorCharge;
}

export const ordersApi = new OrdersApi();

export {
  dispatchOrderWithDepletion,
  cancelOrderItem,
  cancelOrderItemsBatch,
  resolveProductId,
  getActiveOrders,
  ensureTab,
  createOrderWithItems,
  updateOrderItemStatus,
  updateOrderItemsStatusBatch,
  upsertTabDoorCharge,
};
export type { DispatchOrderResult, CancelOrderItemResult };
