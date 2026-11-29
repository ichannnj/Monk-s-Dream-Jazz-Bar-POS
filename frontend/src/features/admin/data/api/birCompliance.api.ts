import { supabase } from '@/features/shared/infrastructure/supabase';
import type {
  BirComplianceSettings,
  BirTerminalCounters,
  HashChainVerificationResult,
} from '@monks/shared';

export interface EJournalRow {
  id: string;
  seq_no: number;
  entry_type: string;
  document_number: string;
  terminal_id: string;
  actor_name: string;
  reprint_number: number;
  amount: number;
  rendered_text: string;
  payload_json: Record<string, unknown>;
  validation_seal: string;
  record_hash: string;
  created_at: string;
}

export interface ActivityLogRow {
  id: string;
  seq_no: number;
  category: string;
  action: string;
  actor_name: string;
  actor_role: string | null;
  terminal_id: string;
  entity_type: string | null;
  entity_id: string | null;
  document_number: string | null;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  record_hash: string;
  created_at: string;
}

export interface BirSalesBookRow {
  id: string;
  z_number: number;
  closed_at: string;
  reset_counter: number;
  first_receipt_no: string | null;
  last_receipt_no: string | null;
  gross_sales: number;
  void_refund_total: number;
  manual_atp_deduction: number;
  discount_total: number;
  net_sales: number;
  vatable_sales: number;
  vat_amount: number;
  vat_exempt_sales: number;
  service_charge: number;
  old_grand_total: number;
  new_grand_total: number;
  validation_seal: string | null;
}

export const birComplianceApi = {
  async getBirSettings(): Promise<BirComplianceSettings | null> {
    const { data, error } = await supabase
      .from('bir_compliance_settings')
      .select('*')
      .limit(1)
      .maybeSingle();
    if (error) throw error;
    return data as BirComplianceSettings | null;
  },

  async updateBirSettings(
    patch: Partial<BirComplianceSettings>,
    staffId?: string,
    staffName?: string
  ): Promise<BirComplianceSettings> {
    const { data, error } = await supabase.rpc(
      'update_bir_compliance_settings' as never,
      {
        p_patch: patch,
        p_staff_id: staffId || null,
        p_staff_name: staffName || 'Admin',
      } as never
    );
    if (error) throw new Error(error.message || 'Failed to update BIR settings.');
    return data as BirComplianceSettings;
  },

  async getTerminalCounters(terminalId = 'TILL-1'): Promise<BirTerminalCounters | null> {
    const { data, error } = await supabase
      .from('bir_terminal_counters')
      .select('*')
      .eq('terminal_id', terminalId)
      .maybeSingle();
    if (error) throw error;
    return data as BirTerminalCounters | null;
  },

  async fetchEJournalEntries(params?: {
    search?: string;
    entryType?: string;
    limit?: number;
  }): Promise<EJournalRow[]> {
    let query = supabase
      .from('e_journal_entries')
      .select('*')
      .order('seq_no', { ascending: false })
      .limit(params?.limit ?? 100);

    if (params?.entryType && params.entryType !== 'ALL') {
      query = query.eq('entry_type', params.entryType);
    }
    if (params?.search?.trim()) {
      const q = params.search.trim();
      query = query.or(
        `document_number.ilike.%${q}%,actor_name.ilike.%${q}%,validation_seal.ilike.%${q}%`
      );
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as EJournalRow[];
  },

  async fetchActivityLogs(params?: {
    search?: string;
    category?: string;
    limit?: number;
  }): Promise<ActivityLogRow[]> {
    let query = supabase
      .from('activity_logs')
      .select('*')
      .order('seq_no', { ascending: false })
      .limit(params?.limit ?? 120);

    if (params?.category && params.category !== 'ALL') {
      query = query.eq('category', params.category);
    }
    if (params?.search?.trim()) {
      const q = params.search.trim();
      query = query.or(`action.ilike.%${q}%,actor_name.ilike.%${q}%,document_number.ilike.%${q}%`);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data ?? []) as ActivityLogRow[];
  },

  async verifyHashChain(): Promise<HashChainVerificationResult> {
    const { data, error } = await supabase.rpc('verify_bir_hash_chain' as never);
    if (error) throw new Error(error.message || 'Hash-chain verification failed.');
    return data as HashChainVerificationResult;
  },

  async fetchBirSalesBook(limit = 60): Promise<BirSalesBookRow[]> {
    const { data, error } = await supabase
      .from('pos_z_readings')
      .select(
        'id, z_number, closed_at, reset_counter, first_receipt_no, last_receipt_no, gross_sales, void_refund_total, manual_atp_deduction, discount_total, net_sales, vatable_sales, vat_amount, vat_exempt_sales, service_charge, old_grand_total, new_grand_total, validation_seal'
      )
      .order('z_number', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []) as BirSalesBookRow[];
  },
};
