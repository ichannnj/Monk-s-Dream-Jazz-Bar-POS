import { supabase } from '@/features/shared/infrastructure/supabase';
import type {
  InventoryCategoryAdmin,
  InventoryDepartment,
  StocktakeItemAdmin,
  StocktakeSessionAdmin,
} from '../admin.types';

export interface StocktakePeriodSnapshotItem {
  inventory_item_id: string;
  current_stock: number;
  restock_quantity: number;
  theoretical_usage_quantity: number;
  waste_quantity: number;
}

export interface StocktakePeriodSnapshot {
  periodStart: string;
  periodEnd: string;
  items: StocktakePeriodSnapshotItem[];
}

export interface StocktakeDraftItemPayload {
  inventory_item_id: string;
  expected_quantity: number;
  actual_quantity: number;
  unit_cost: number;
  opening_quantity?: number;
  restock_quantity?: number;
  theoretical_usage_quantity?: number;
  waste_quantity?: number;
  pack_count?: number;
  remainder_quantity?: number;
  variance_percent?: number;
  variance_reason?: string | null;
  notes?: string | null;
}

export const inventoryAuditApi = {
  async getInventoryCategories(): Promise<InventoryCategoryAdmin[]> {
    const { data, error } = await (supabase.from as any)('inventory_categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []) as InventoryCategoryAdmin[];
  },

  async getStocktakePeriodSnapshot(params?: {
    department?: InventoryDepartment | null;
    periodStart?: string | null;
  }): Promise<StocktakePeriodSnapshot> {
    const { data, error } = await (supabase.rpc as any)('get_stocktake_period_snapshot', {
      p_department: params?.department || null,
      p_period_start: params?.periodStart || null,
    });
    if (error) throw error;
    return data as StocktakePeriodSnapshot;
  },

  async saveStocktakeDraft(params: {
    sessionId?: string | null;
    conductedById?: string | null;
    department?: InventoryDepartment | null;
    status?: 'DRAFT' | 'IN_REVIEW';
    notes?: string;
    tolerancePercent?: number;
    items: StocktakeDraftItemPayload[];
  }): Promise<{ sessionId: string; status: string; totalVarianceCost: number }> {
    const { data, error } = await (supabase.rpc as any)('save_stocktake_draft', {
      p_session_id: params.sessionId || null,
      p_conducted_by_id: params.conductedById || null,
      p_department: params.department || null,
      p_status: params.status || 'DRAFT',
      p_notes: params.notes || null,
      p_tolerance_percent: params.tolerancePercent ?? 2,
      p_items: params.items,
    });
    if (error) throw error;
    return data;
  },

  async commitStocktakeSession(params: {
    sessionId: string;
    conductedById?: string | null;
    notes?: string;
  }): Promise<{ sessionId: string; status: string; totalVarianceCost: number }> {
    const { data, error } = await (supabase.rpc as any)('commit_stocktake_session', {
      p_session_id: params.sessionId,
      p_conducted_by_id: params.conductedById || null,
      p_notes: params.notes || null,
    });
    if (error) throw error;
    return data;
  },

  async getStocktakeSessionDetail(sessionId: string): Promise<{
    session: StocktakeSessionAdmin;
    items: StocktakeItemAdmin[];
  }> {
    const [sessionRes, itemsRes] = await Promise.all([
      (supabase.from as any)('stocktake_sessions').select('*').eq('id', sessionId).single(),
      (supabase.from as any)('stocktake_items')
        .select('*, inventory_items(name, sku, unit, purchase_unit, pack_size)')
        .eq('session_id', sessionId)
        .order('created_at', { ascending: true }),
    ]);

    if (sessionRes.error) throw sessionRes.error;
    if (itemsRes.error) throw itemsRes.error;

    return {
      session: sessionRes.data as StocktakeSessionAdmin,
      items: ((itemsRes.data || []) as any[]).map((row) => ({
        ...row,
        inventory_item: row.inventory_items,
      })) as StocktakeItemAdmin[],
    };
  },

  async upsertInventoryMasterBatch(items: Array<Record<string, unknown>>) {
    const { data, error } = await (supabase.rpc as any)('upsert_inventory_master_batch', {
      p_items: items,
    });
    if (error) throw error;
    return data as { success: boolean; upsertedCount: number };
  },
};
