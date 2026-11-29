import { supabase } from '@/features/shared/infrastructure/supabase';
import type {
  InventoryItemAdmin,
  LinkedRecipeSummary,
  StockMovementAdmin,
  StocktakeSessionAdmin,
  SupplierAdmin,
  WasteLogAdmin,
} from '../admin.types';

export const inventoryStockApi = {
  async getSuppliers(): Promise<SupplierAdmin[]> {
    const { data, error } = await (supabase.from as any)('suppliers')
      .select('*')
      .order('name', { ascending: true });

    if (error) throw error;
    return (data || []) as SupplierAdmin[];
  },

  async createSupplier(supplier: {
    name: string;
    contact_person?: string | null;
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    lead_time_days?: number;
    notes?: string | null;
  }): Promise<SupplierAdmin> {
    const { data, error } = await (supabase.from as any)('suppliers')
      .insert(supplier)
      .select()
      .single();

    if (error) throw error;
    return data as SupplierAdmin;
  },

  async updateSupplier(id: string, updates: Partial<SupplierAdmin>): Promise<void> {
    const { error } = await (supabase.from as any)('suppliers')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  },

  async deleteSupplier(id: string): Promise<void> {
    const { error } = await (supabase.from as any)('suppliers').delete().eq('id', id);
    if (error) throw error;
  },

  async getInventoryItems(): Promise<InventoryItemAdmin[]> {
    const [itemsRes, recipesRes] = await Promise.all([
      supabase
        .from('inventory_items')
        .select(
          '*, suppliers(id, name, contact_person, phone), inventory_categories(id, slug, name, department, sort_order, is_active)'
        )
        .order('name', { ascending: true }),
      supabase.from('product_ingredients').select('inventory_item_id, products(id, name, auto_86)'),
    ]);

    if (itemsRes.error) throw itemsRes.error;

    const recipeMap = new Map<string, LinkedRecipeSummary[]>();
    if (!recipesRes.error && Array.isArray(recipesRes.data)) {
      for (const row of recipesRes.data as any[]) {
        const prod = row.products;
        if (!row.inventory_item_id || !prod) continue;
        const list = recipeMap.get(row.inventory_item_id) || [];
        if (!list.some((p) => p.id === prod.id)) {
          list.push({
            id: prod.id,
            name: prod.name,
            auto_86: Boolean(prod.auto_86),
          });
        }
        recipeMap.set(row.inventory_item_id, list);
      }
    }

    return (itemsRes.data || []).map((row: any) => ({
      ...row,
      supplier: row.suppliers,
      inventory_category: row.inventory_categories || null,
      linked_recipes: recipeMap.get(row.id) || [],
    })) as InventoryItemAdmin[];
  },

  async createInventoryItem(item: {
    sku: string;
    name: string;
    item_name?: string | null;
    description?: string | null;
    brand?: string | null;
    department?: string;
    category: any;
    category_id?: string | null;
    current_stock: number;
    unit: string;
    purchase_unit?: string;
    pack_size?: number;
    yield_percent?: number;
    is_vat_exempt?: boolean;
    purchase_price_gross?: number;
    purchase_price_net_vat?: number;
    last_purchase_cost?: number;
    min_alert_level: number;
    target_stock_level?: number | null;
    unit_cost: number;
    supplier_id?: string | null;
    supplier_name?: string | null;
    reference_image_url?: string | null;
    reference_image_storage_path?: string | null;
    grocery_note?: string | null;
  }): Promise<InventoryItemAdmin> {
    const { data, error } = await (supabase.from as any)('inventory_items')
      .insert({
        sku: item.sku,
        name: item.name,
        item_name: item.item_name ?? item.name,
        description: item.description ?? null,
        brand: item.brand ?? null,
        department: item.department ?? 'SHARED',
        category: item.category,
        category_id: item.category_id ?? null,
        current_stock: item.current_stock,
        unit: item.unit,
        purchase_unit: item.purchase_unit ?? 'pack',
        pack_size: item.pack_size ?? 1,
        yield_percent: item.yield_percent ?? 1,
        is_vat_exempt: item.is_vat_exempt ?? false,
        purchase_price_gross: item.purchase_price_gross ?? 0,
        purchase_price_net_vat: item.purchase_price_net_vat ?? 0,
        last_purchase_cost: item.last_purchase_cost ?? item.purchase_price_gross ?? 0,
        min_alert_level: item.min_alert_level,
        target_stock_level: item.target_stock_level ?? null,
        unit_cost: item.unit_cost,
        supplier_id: item.supplier_id ?? null,
        supplier_name: item.supplier_name ?? null,
        reference_image_url: item.reference_image_url ?? null,
        reference_image_storage_path: item.reference_image_storage_path ?? null,
        grocery_note: item.grocery_note ?? null,
      })
      .select(
        '*, suppliers(id, name, contact_person, phone), inventory_categories(id, slug, name, department, sort_order, is_active)'
      )
      .single();

    if (error) throw error;
    return {
      ...(data as any),
      supplier: (data as any).suppliers,
      inventory_category: (data as any).inventory_categories || null,
      linked_recipes: [],
    } as InventoryItemAdmin;
  },

  async updateInventoryItem(
    id: string,
    updates: Partial<{
      sku: string;
      name: string;
      item_name: string | null;
      description: string | null;
      brand: string | null;
      department: string;
      category: any;
      category_id: string | null;
      unit: string;
      purchase_unit: string;
      pack_size: number;
      yield_percent: number;
      is_vat_exempt: boolean;
      purchase_price_gross: number;
      purchase_price_net_vat: number;
      last_purchase_cost: number;
      min_alert_level: number;
      target_stock_level: number | null;
      unit_cost: number;
      supplier_id: string | null;
      supplier_name: string | null;
      reference_image_url: string | null;
      reference_image_storage_path: string | null;
      grocery_note: string | null;
    }>
  ): Promise<void> {
    const { error } = await (supabase.from as any)('inventory_items')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id);

    if (error) throw error;
  },

  async deleteInventoryItem(id: string): Promise<void> {
    const { error } = await supabase.from('inventory_items').delete().eq('id', id);
    if (error) throw error;
  },

  async restockDelivery(params: {
    inventoryItemId: string;
    quantity: number;
    invoiceUnitCost: number;
    supplierId?: string | null;
    supplierName?: string;
    invoiceNumber?: string;
    entryUnit?: string;
  }) {
    const { data, error } = await (supabase.rpc as any)('intake_inventory_restock', {
      p_inventory_item_id: params.inventoryItemId,
      p_quantity: params.quantity,
      p_invoice_unit_cost: params.invoiceUnitCost,
      p_supplier_name: params.supplierName || null,
      p_invoice_number: params.invoiceNumber || null,
      p_supplier_id: params.supplierId || null,
      p_entry_unit: params.entryUnit || null,
    });

    if (error) throw error;
    return data;
  },

  async quickAdjustStock(params: {
    inventoryItemId: string;
    newStock: number;
    reason?: string;
    adjustedById?: string;
  }) {
    const { data, error } = await (supabase.rpc as any)('admin_quick_adjust_inventory_stock', {
      p_inventory_item_id: params.inventoryItemId,
      p_new_stock: params.newStock,
      p_reason: params.reason || 'Manual physical count adjustment',
      p_adjusted_by_id: params.adjustedById || null,
    });
    if (error) throw error;
    return data;
  },

  async updateParLevel(params: { inventoryItemId: string; newPar: number }) {
    const { data, error } = await (supabase.rpc as any)('admin_update_inventory_par_level', {
      p_inventory_item_id: params.inventoryItemId,
      p_new_par: params.newPar,
    });
    if (error) throw error;
    return data;
  },

  async logWaste(params: {
    inventoryItemId: string;
    quantity: number;
    reason: any;
    reportedById?: string;
    entryUnit?: string;
    notes?: string;
  }) {
    const { data, error } = await (supabase.rpc as any)('log_inventory_waste', {
      p_inventory_item_id: params.inventoryItemId,
      p_quantity: params.quantity,
      p_reason: params.reason,
      p_reported_by_id: params.reportedById || null,
      p_entry_unit: params.entryUnit || null,
      p_notes: params.notes || null,
    });

    if (error) throw error;
    return data;
  },

  async getStockMovements(limit = 100): Promise<StockMovementAdmin[]> {
    const { data, error } = await supabase
      .from('stock_movements')
      .select('*, inventory_items(name, sku, unit)')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map((row: any) => ({
      ...row,
      inventory_item: row.inventory_items,
    })) as StockMovementAdmin[];
  },

  async getStocktakeSessions(limit = 25): Promise<StocktakeSessionAdmin[]> {
    const { data, error } = await (supabase.from as any)('stocktake_sessions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []) as StocktakeSessionAdmin[];
  },

  async getWasteLogs(limit = 50): Promise<WasteLogAdmin[]> {
    const { data, error } = await (supabase.from as any)('waste_logs')
      .select('*, inventory_items(name, sku, unit)')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map((row: any) => ({
      ...row,
      inventory_item: row.inventory_items,
    })) as WasteLogAdmin[];
  },

  async submitStocktakeAudit(params: {
    conductedById?: string;
    notes?: string;
    items: Array<{
      inventory_item_id: string;
      expected_quantity: number;
      actual_quantity: number;
      unit_cost: number;
    }>;
  }) {
    const { data, error } = await (supabase.rpc as any)('submit_stocktake_session', {
      p_conducted_by_id: params.conductedById || null,
      p_notes: params.notes || 'Routine physical inventory count audit',
      p_items: params.items,
    });

    if (error) throw error;
    return data;
  },
};
