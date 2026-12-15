export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      attendance_punches: {
        Row: {
          actor_user_id: string | null
          attendance_record_id: string
          business_date: string
          created_at: string
          id: string
          notes: string | null
          punch_type: string
          punched_at: string
          source: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          attendance_record_id: string
          business_date: string
          created_at?: string
          id?: string
          notes?: string | null
          punch_type: string
          punched_at?: string
          source?: string
          user_id: string
        }
        Update: {
          actor_user_id?: string | null
          attendance_record_id?: string
          business_date?: string
          created_at?: string
          id?: string
          notes?: string | null
          punch_type?: string
          punched_at?: string
          source?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_punches_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_attendance_record_id_fkey"
            columns: ["attendance_record_id"]
            isOneToOne: false
            referencedRelation: "attendance_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_punches_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance_records: {
        Row: {
          addon_pay: number
          base_daily_pay: number
          break_minutes: number
          break_started_at: string | null
          clock_in_at: string | null
          clock_out_at: string | null
          created_at: string
          date: string
          edit_reason: string | null
          edited_at: string | null
          edited_by_user_id: string | null
          first_clock_in_at: string | null
          hours_worked: number
          id: string
          is_present: boolean
          needs_review: boolean
          notes: string | null
          overtime_hours: number
          overtime_override: boolean
          overtime_pay: number
          overtime_rate_applied: number
          regular_hours: number
          review_reason: string | null
          shift_status: string
          total_day_pay: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          addon_pay?: number
          base_daily_pay?: number
          break_minutes?: number
          break_started_at?: string | null
          clock_in_at?: string | null
          clock_out_at?: string | null
          created_at?: string
          date: string
          edit_reason?: string | null
          edited_at?: string | null
          edited_by_user_id?: string | null
          first_clock_in_at?: string | null
          hours_worked?: number
          id?: string
          is_present?: boolean
          needs_review?: boolean
          notes?: string | null
          overtime_hours?: number
          overtime_override?: boolean
          overtime_pay?: number
          overtime_rate_applied?: number
          regular_hours?: number
          review_reason?: string | null
          shift_status?: string
          total_day_pay?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          addon_pay?: number
          base_daily_pay?: number
          break_minutes?: number
          break_started_at?: string | null
          clock_in_at?: string | null
          clock_out_at?: string | null
          created_at?: string
          date?: string
          edit_reason?: string | null
          edited_at?: string | null
          edited_by_user_id?: string | null
          first_clock_in_at?: string | null
          hours_worked?: number
          id?: string
          is_present?: boolean
          needs_review?: boolean
          notes?: string | null
          overtime_hours?: number
          overtime_override?: boolean
          overtime_pay?: number
          overtime_rate_applied?: number
          regular_hours?: number
          review_reason?: string | null
          shift_status?: string
          total_day_pay?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_records_edited_by_user_id_fkey"
            columns: ["edited_by_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_records_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      auth_rate_limits: {
        Row: {
          action: string
          attempt_count: number
          id: string
          last_attempt_at: string
          locked_until: string | null
          scope_key: string
          updated_at: string
          window_started_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          attempt_count?: number
          id?: string
          last_attempt_at?: string
          locked_until?: string | null
          scope_key: string
          updated_at?: string
          window_started_at?: string
        }
        Update: {
          action?: string
          attempt_count?: number
          id?: string
          last_attempt_at?: string
          locked_until?: string | null
          scope_key?: string
          updated_at?: string
          window_started_at?: string
        }
        Relationships: []
      }
      cash_drawer_transactions: {
        Row: {
          action_type: Database["public"]["Enums"]["cash_drawer_action_type"]
          amount: number
          created_at: string
          drawer_target: string
          id: string
          payment_id: string | null
          performed_by_id: string | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          action_type: Database["public"]["Enums"]["cash_drawer_action_type"]
          amount: number
          created_at?: string
          drawer_target?: string
          id?: string
          payment_id?: string | null
          performed_by_id?: string | null
          reason: string
        }
        Update: {
          action_type?: Database["public"]["Enums"]["cash_drawer_action_type"]
          amount?: number
          created_at?: string
          drawer_target?: string
          id?: string
          payment_id?: string | null
          performed_by_id?: string | null
          reason?: string
        }
        Relationships: [
          {
            foreignKeyName: "cash_drawer_transactions_payment_id_fkey"
            columns: ["payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_drawer_transactions_performed_by_id_fkey"
            columns: ["performed_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      chat_conversations: {
        Row: {
          avatar_text: string
          created_at: string
          id: string
          pinned_at: string | null
          pinned_author: string | null
          pinned_text: string | null
          slug: string | null
          subtitle: string | null
          title: string
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_text: string
          created_at?: string
          id?: string
          pinned_at?: string | null
          pinned_author?: string | null
          pinned_text?: string | null
          slug?: string | null
          subtitle?: string | null
          title: string
          type: string
          updated_at?: string
        }
        Update: {
          avatar_text?: string
          created_at?: string
          id?: string
          pinned_at?: string | null
          pinned_author?: string | null
          pinned_text?: string | null
          slug?: string | null
          subtitle?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          is_read: boolean
          is_system: boolean
          message: string
          read_at: string | null
          sender_id: string | null
          sender_name: string
          sender_role: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          is_read?: boolean
          is_system?: boolean
          message: string
          read_at?: string | null
          sender_id?: string | null
          sender_name: string
          sender_role: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          is_read?: boolean
          is_system?: boolean
          message?: string
          read_at?: string | null
          sender_id?: string | null
          sender_name?: string
          sender_role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_participants: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          last_read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          last_read_at?: string
          user_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          last_read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_participants_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_participants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_categories: {
        Row: {
          created_at: string
          department: Database["public"]["Enums"]["inventory_department"]
          id: string
          is_active: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department?: Database["public"]["Enums"]["inventory_department"]
          id?: string
          is_active?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: Database["public"]["Enums"]["inventory_department"]
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          brand: string | null
          category: Database["public"]["Enums"]["inventory_category"]
          category_id: string | null
          created_at: string
          current_stock: number
          department: Database["public"]["Enums"]["inventory_department"]
          description: string | null
          grocery_note: string | null
          id: string
          is_vat_exempt: boolean
          item_name: string | null
          last_purchase_cost: number
          min_alert_level: number
          name: string
          pack_size: number
          purchase_price_gross: number
          purchase_price_net_vat: number
          purchase_unit: string
          reference_image_storage_path: string | null
          reference_image_url: string | null
          sku: string
          supplier_id: string | null
          supplier_name: string | null
          target_stock_level: number | null
          unit: string
          unit_cost: number
          updated_at: string
          yield_percent: number
        }
        ComputedFields: never
        Insert: {
          brand?: string | null
          category: Database["public"]["Enums"]["inventory_category"]
          category_id?: string | null
          created_at?: string
          current_stock?: number
          department?: Database["public"]["Enums"]["inventory_department"]
          description?: string | null
          grocery_note?: string | null
          id?: string
          is_vat_exempt?: boolean
          item_name?: string | null
          last_purchase_cost?: number
          min_alert_level?: number
          name: string
          pack_size?: number
          purchase_price_gross?: number
          purchase_price_net_vat?: number
          purchase_unit?: string
          reference_image_storage_path?: string | null
          reference_image_url?: string | null
          sku: string
          supplier_id?: string | null
          supplier_name?: string | null
          target_stock_level?: number | null
          unit: string
          unit_cost?: number
          updated_at?: string
          yield_percent?: number
        }
        Update: {
          brand?: string | null
          category?: Database["public"]["Enums"]["inventory_category"]
          category_id?: string | null
          created_at?: string
          current_stock?: number
          department?: Database["public"]["Enums"]["inventory_department"]
          description?: string | null
          grocery_note?: string | null
          id?: string
          is_vat_exempt?: boolean
          item_name?: string | null
          last_purchase_cost?: number
          min_alert_level?: number
          name?: string
          pack_size?: number
          purchase_price_gross?: number
          purchase_price_net_vat?: number
          purchase_unit?: string
          reference_image_storage_path?: string | null
          reference_image_url?: string | null
          sku?: string
          supplier_id?: string | null
          supplier_name?: string | null
          target_stock_level?: number | null
          unit?: string
          unit_cost?: number
          updated_at?: string
          yield_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "inventory_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_items_supplier_id_fkey"
            columns: ["supplier_id"]
            isOneToOne: false
            referencedRelation: "suppliers"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier_groups: {
        Row: {
          applicable_category: string
          created_at: string
          id: string
          is_required: boolean
          max_selections: number
          min_selections: number
          name: string
          product_id: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          applicable_category?: string
          created_at?: string
          id?: string
          is_required?: boolean
          max_selections?: number
          min_selections?: number
          name: string
          product_id?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          applicable_category?: string
          created_at?: string
          id?: string
          is_required?: boolean
          max_selections?: number
          min_selections?: number
          name?: string
          product_id?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "modifier_groups_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      modifier_ingredient_deltas: {
        Row: {
          amount_delta: number
          created_at: string
          id: string
          inventory_item_id: string
          modifier_id: string
          unit: string
        }
        ComputedFields: never
        Insert: {
          amount_delta: number
          created_at?: string
          id?: string
          inventory_item_id: string
          modifier_id: string
          unit: string
        }
        Update: {
          amount_delta?: number
          created_at?: string
          id?: string
          inventory_item_id?: string
          modifier_id?: string
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "modifier_ingredient_deltas_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "modifier_ingredient_deltas_modifier_id_fkey"
            columns: ["modifier_id"]
            isOneToOne: false
            referencedRelation: "product_modifiers"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item_variant_selections: {
        Row: {
          created_at: string
          group_id: string
          group_name_snapshot: string
          id: string
          option_id: string
          option_name_snapshot: string
          order_item_id: string
          price_delta_snapshot: number
          product_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          group_name_snapshot: string
          id?: string
          option_id: string
          option_name_snapshot: string
          order_item_id: string
          price_delta_snapshot?: number
          product_id?: string | null
        }
        Update: {
          created_at?: string
          group_id?: string
          group_name_snapshot?: string
          id?: string
          option_id?: string
          option_name_snapshot?: string
          order_item_id?: string
          price_delta_snapshot?: number
          product_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_item_variant_selections_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "product_variant_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_variant_selections_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "product_variant_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_variant_selections_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_variant_selections_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          delivered_at: string | null
          event_id: string | null
          id: string
          is_depleted: boolean
          modifiers: Json | null
          notes: string | null
          order_id: string
          preparing_at: string | null
          product_id: string | null
          quantity: number
          ready_at: string | null
          size_label: string | null
          state_changed_at: string | null
          station_target: Database["public"]["Enums"]["station_target"]
          status: Database["public"]["Enums"]["item_status"]
          temperature: string | null
          unit_price: number
          updated_at: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered_at?: string | null
          event_id?: string | null
          id?: string
          is_depleted?: boolean
          modifiers?: Json | null
          notes?: string | null
          order_id: string
          preparing_at?: string | null
          product_id?: string | null
          quantity?: number
          ready_at?: string | null
          size_label?: string | null
          state_changed_at?: string | null
          station_target?: Database["public"]["Enums"]["station_target"]
          status?: Database["public"]["Enums"]["item_status"]
          temperature?: string | null
          unit_price: number
          updated_at?: string
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          event_id?: string | null
          id?: string
          is_depleted?: boolean
          modifiers?: Json | null
          notes?: string | null
          order_id?: string
          preparing_at?: string | null
          product_id?: string | null
          quantity?: number
          ready_at?: string | null
          size_label?: string | null
          state_changed_at?: string | null
          station_target?: Database["public"]["Enums"]["station_target"]
          status?: Database["public"]["Enums"]["item_status"]
          temperature?: string | null
          unit_price?: number
          updated_at?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "venue_events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          external_order_ref: string | null
          id: string
          order_channel: Database["public"]["Enums"]["order_channel"]
          order_number: string
          order_type: Database["public"]["Enums"]["order_type"]
          round_number: number
          status: Database["public"]["Enums"]["order_status"]
          tab_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          external_order_ref?: string | null
          id?: string
          order_channel?: Database["public"]["Enums"]["order_channel"]
          order_number: string
          order_type?: Database["public"]["Enums"]["order_type"]
          round_number?: number
          status?: Database["public"]["Enums"]["order_status"]
          tab_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          external_order_ref?: string | null
          id?: string
          order_channel?: Database["public"]["Enums"]["order_channel"]
          order_number?: string
          order_type?: Database["public"]["Enums"]["order_type"]
          round_number?: number
          status?: Database["public"]["Enums"]["order_status"]
          tab_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_tab_id_fkey"
            columns: ["tab_id"]
            isOneToOne: false
            referencedRelation: "tabs"
            referencedColumns: ["id"]
          },
        ]
      }
      override_approval_tokens: {
        Row: {
          action: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          manager_id: string
          staff_user_id: string
          target_id: string | null
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          action: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          manager_id: string
          staff_user_id: string
          target_id?: string | null
          token_hash: string
        }
        Update: {
          action?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          manager_id?: string
          staff_user_id?: string
          target_id?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "override_approval_tokens_manager_id_fkey"
            columns: ["manager_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "override_approval_tokens_staff_user_id_fkey"
            columns: ["staff_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          corkage_amount: number
          created_at: string
          discount_amount: number
          discount_type: string | null
          drawer_target: string
          group_tab_ids: string[] | null
          id: string
          notes: string | null
          operating_mode: Database["public"]["Enums"]["operating_mode"]
          payment_channel: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          receipt_number: string | null
          reference_number: string | null
          senior_pwd_id: string | null
          senior_pwd_name: string | null
          service_charge: number
          staff_id: string | null
          tab_id: string
          tip_amount: number
          vat_amount: number
          vat_exempt_sales: number
          vatable_sales: number
        }
        ComputedFields: never
        Insert: {
          amount: number
          corkage_amount?: number
          created_at?: string
          discount_amount?: number
          discount_type?: string | null
          drawer_target?: string
          group_tab_ids?: string[] | null
          id?: string
          notes?: string | null
          operating_mode?: Database["public"]["Enums"]["operating_mode"]
          payment_channel?: string | null
          payment_method: Database["public"]["Enums"]["payment_method"]
          receipt_number?: string | null
          reference_number?: string | null
          senior_pwd_id?: string | null
          senior_pwd_name?: string | null
          service_charge?: number
          staff_id?: string | null
          tab_id: string
          tip_amount?: number
          vat_amount?: number
          vat_exempt_sales?: number
          vatable_sales?: number
        }
        Update: {
          amount?: number
          corkage_amount?: number
          created_at?: string
          discount_amount?: number
          discount_type?: string | null
          drawer_target?: string
          group_tab_ids?: string[] | null
          id?: string
          notes?: string | null
          operating_mode?: Database["public"]["Enums"]["operating_mode"]
          payment_channel?: string | null
          payment_method?: Database["public"]["Enums"]["payment_method"]
          receipt_number?: string | null
          reference_number?: string | null
          senior_pwd_id?: string | null
          senior_pwd_name?: string | null
          service_charge?: number
          staff_id?: string | null
          tab_id?: string
          tip_amount?: number
          vat_amount?: number
          vat_exempt_sales?: number
          vatable_sales?: number
        }
        Relationships: [
          {
            foreignKeyName: "payments_staff_id_fkey"
            columns: ["staff_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_tab_id_fkey"
            columns: ["tab_id"]
            isOneToOne: false
            referencedRelation: "tabs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_audit_logs: {
        Row: {
          action: string
          actor_user_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          payroll_run_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          payroll_run_id: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          payroll_run_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_audit_logs_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_run_items: {
        Row: {
          additions_notes: string | null
          base_pay_total: number
          cash_advance_deduction: number
          cash_drawer_tx_id: string | null
          created_at: string
          cutoff_bonus: number
          deductions_notes: string | null
          employee_name: string
          employee_role: string
          employee_username: string
          gross_pay: number
          hours_worked: number
          id: string
          is_payroll_exempt: boolean
          is_workflow_staff: boolean
          job_title: string | null
          net_pay: number
          other_additions: number
          other_deductions: number
          overtime_hours: number
          overtime_pay_total: number
          pagibig_deduction: number
          paid_amount: number
          paid_at: string | null
          paid_by_id: string | null
          payment_method: string | null
          payment_notes: string | null
          payment_reference: string | null
          payout_status: string
          payroll_run_id: string
          philhealth_deduction: number
          regular_hours: number
          service_charge_share: number
          shift_bonus_total: number
          shifts_worked: number
          sss_deduction: number
          tax_deduction: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          additions_notes?: string | null
          base_pay_total?: number
          cash_advance_deduction?: number
          cash_drawer_tx_id?: string | null
          created_at?: string
          cutoff_bonus?: number
          deductions_notes?: string | null
          employee_name: string
          employee_role: string
          employee_username: string
          gross_pay?: number
          hours_worked?: number
          id?: string
          is_payroll_exempt?: boolean
          is_workflow_staff?: boolean
          job_title?: string | null
          net_pay?: number
          other_additions?: number
          other_deductions?: number
          overtime_hours?: number
          overtime_pay_total?: number
          pagibig_deduction?: number
          paid_amount?: number
          paid_at?: string | null
          paid_by_id?: string | null
          payment_method?: string | null
          payment_notes?: string | null
          payment_reference?: string | null
          payout_status?: string
          payroll_run_id: string
          philhealth_deduction?: number
          regular_hours?: number
          service_charge_share?: number
          shift_bonus_total?: number
          shifts_worked?: number
          sss_deduction?: number
          tax_deduction?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          additions_notes?: string | null
          base_pay_total?: number
          cash_advance_deduction?: number
          cash_drawer_tx_id?: string | null
          created_at?: string
          cutoff_bonus?: number
          deductions_notes?: string | null
          employee_name?: string
          employee_role?: string
          employee_username?: string
          gross_pay?: number
          hours_worked?: number
          id?: string
          is_payroll_exempt?: boolean
          is_workflow_staff?: boolean
          job_title?: string | null
          net_pay?: number
          other_additions?: number
          other_deductions?: number
          overtime_hours?: number
          overtime_pay_total?: number
          pagibig_deduction?: number
          paid_amount?: number
          paid_at?: string | null
          paid_by_id?: string | null
          payment_method?: string | null
          payment_notes?: string | null
          payment_reference?: string | null
          payout_status?: string
          payroll_run_id?: string
          philhealth_deduction?: number
          regular_hours?: number
          service_charge_share?: number
          shift_bonus_total?: number
          shifts_worked?: number
          sss_deduction?: number
          tax_deduction?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payroll_run_items_cash_drawer_tx_id_fkey"
            columns: ["cash_drawer_tx_id"]
            isOneToOne: false
            referencedRelation: "cash_drawer_transactions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_run_items_paid_by_id_fkey"
            columns: ["paid_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_run_items_payroll_run_id_fkey"
            columns: ["payroll_run_id"]
            isOneToOne: false
            referencedRelation: "payroll_runs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_run_items_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      payroll_runs: {
        Row: {
          additions_total: number
          cadence: string
          created_at: string
          created_by_id: string | null
          deductions_total: number
          finalized_at: string | null
          finalized_by_id: string | null
          gross_pay_total: number
          id: string
          net_pay_total: number
          notes: string | null
          paid_amount_total: number
          payday_date: string
          period_end: string
          period_start: string
          run_code: string
          staff_count: number
          status: string
          title: string
          total_hours: number
          total_shifts: number
          updated_at: string
          void_reason: string | null
          voided_at: string | null
          voided_by_id: string | null
        }
        ComputedFields: never
        Insert: {
          additions_total?: number
          cadence?: string
          created_at?: string
          created_by_id?: string | null
          deductions_total?: number
          finalized_at?: string | null
          finalized_by_id?: string | null
          gross_pay_total?: number
          id?: string
          net_pay_total?: number
          notes?: string | null
          paid_amount_total?: number
          payday_date: string
          period_end: string
          period_start: string
          run_code: string
          staff_count?: number
          status?: string
          title: string
          total_hours?: number
          total_shifts?: number
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by_id?: string | null
        }
        Update: {
          additions_total?: number
          cadence?: string
          created_at?: string
          created_by_id?: string | null
          deductions_total?: number
          finalized_at?: string | null
          finalized_by_id?: string | null
          gross_pay_total?: number
          id?: string
          net_pay_total?: number
          notes?: string | null
          paid_amount_total?: number
          payday_date?: string
          period_end?: string
          period_start?: string
          run_code?: string
          staff_count?: number
          status?: string
          title?: string
          total_hours?: number
          total_shifts?: number
          updated_at?: string
          void_reason?: string | null
          voided_at?: string | null
          voided_by_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payroll_runs_created_by_id_fkey"
            columns: ["created_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_finalized_by_id_fkey"
            columns: ["finalized_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payroll_runs_voided_by_id_fkey"
            columns: ["voided_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_y_readings: {
        Row: {
          cafe_net_sales: number
          cafe_tx_count: number
          cash_in: number
          cash_out: number
          closed_at: string
          counted_cash: number
          created_at: string
          discount_total: number
          drawer_target: string
          event_net_sales: number
          event_tx_count: number
          expected_cash: number
          first_payment_id: string | null
          first_receipt_no: string | null
          gross_sales: number
          id: string
          incoming_staff_name: string
          last_payment_id: string | null
          last_receipt_no: string | null
          metadata: NonNullable<Json>
          net_sales: number
          notes: string | null
          opened_at: string
          opening_float: number
          outgoing_staff_id: string | null
          outgoing_staff_name: string
          safe_drops: number
          service_charge: number
          tender_card: number
          tender_cash: number
          tender_delivery: number
          tender_digital: number
          total_tender: number
          transaction_count: number
          variance: number
          vat_amount: number
          vat_exempt_sales: number
          vatable_sales: number
          y_number: number
        }
        ComputedFields: never
        Insert: {
          cafe_net_sales?: number
          cafe_tx_count?: number
          cash_in?: number
          cash_out?: number
          closed_at?: string
          counted_cash?: number
          created_at?: string
          discount_total?: number
          drawer_target?: string
          event_net_sales?: number
          event_tx_count?: number
          expected_cash?: number
          first_payment_id?: string | null
          first_receipt_no?: string | null
          gross_sales?: number
          id?: string
          incoming_staff_name?: string
          last_payment_id?: string | null
          last_receipt_no?: string | null
          metadata?: NonNullable<Json>
          net_sales?: number
          notes?: string | null
          opened_at: string
          opening_float?: number
          outgoing_staff_id?: string | null
          outgoing_staff_name: string
          safe_drops?: number
          service_charge?: number
          tender_card?: number
          tender_cash?: number
          tender_delivery?: number
          tender_digital?: number
          total_tender?: number
          transaction_count?: number
          variance?: number
          vat_amount?: number
          vat_exempt_sales?: number
          vatable_sales?: number
          y_number?: never
        }
        Update: {
          cafe_net_sales?: number
          cafe_tx_count?: number
          cash_in?: number
          cash_out?: number
          closed_at?: string
          counted_cash?: number
          created_at?: string
          discount_total?: number
          drawer_target?: string
          event_net_sales?: number
          event_tx_count?: number
          expected_cash?: number
          first_payment_id?: string | null
          first_receipt_no?: string | null
          gross_sales?: number
          id?: string
          incoming_staff_name?: string
          last_payment_id?: string | null
          last_receipt_no?: string | null
          metadata?: NonNullable<Json>
          net_sales?: number
          notes?: string | null
          opened_at?: string
          opening_float?: number
          outgoing_staff_id?: string | null
          outgoing_staff_name?: string
          safe_drops?: number
          service_charge?: number
          tender_card?: number
          tender_cash?: number
          tender_delivery?: number
          tender_digital?: number
          total_tender?: number
          transaction_count?: number
          variance?: number
          vat_amount?: number
          vat_exempt_sales?: number
          vatable_sales?: number
          y_number?: never
        }
        Relationships: [
          {
            foreignKeyName: "pos_y_readings_first_payment_id_fkey"
            columns: ["first_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_y_readings_last_payment_id_fkey"
            columns: ["last_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_y_readings_outgoing_staff_id_fkey"
            columns: ["outgoing_staff_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      pos_z_readings: {
        Row: {
          cafe_net_sales: number
          cafe_tx_count: number
          cash_in: number
          cash_out: number
          closed_at: string
          counted_cash: number
          created_at: string
          discount_total: number
          drawer_target: string
          event_net_sales: number
          event_tx_count: number
          expected_cash: number
          first_payment_id: string | null
          first_receipt_no: string | null
          gross_sales: number
          guest_count: number
          id: string
          last_payment_id: string | null
          last_receipt_no: string | null
          metadata: NonNullable<Json>
          net_sales: number
          notes: string | null
          opened_at: string
          opening_float: number
          performed_by: string | null
          performed_by_name: string
          safe_drops: number
          service_charge: number
          tender_card: number
          tender_cash: number
          tender_delivery: number
          tender_digital: number
          total_tender: number
          transaction_count: number
          variance: number
          vat_amount: number
          vat_exempt_sales: number
          vatable_sales: number
          z_number: number
        }
        ComputedFields: never
        Insert: {
          cafe_net_sales?: number
          cafe_tx_count?: number
          cash_in?: number
          cash_out?: number
          closed_at?: string
          counted_cash?: number
          created_at?: string
          discount_total?: number
          drawer_target?: string
          event_net_sales?: number
          event_tx_count?: number
          expected_cash?: number
          first_payment_id?: string | null
          first_receipt_no?: string | null
          gross_sales?: number
          guest_count?: number
          id?: string
          last_payment_id?: string | null
          last_receipt_no?: string | null
          metadata?: NonNullable<Json>
          net_sales?: number
          notes?: string | null
          opened_at: string
          opening_float?: number
          performed_by?: string | null
          performed_by_name?: string
          safe_drops?: number
          service_charge?: number
          tender_card?: number
          tender_cash?: number
          tender_delivery?: number
          tender_digital?: number
          total_tender?: number
          transaction_count?: number
          variance?: number
          vat_amount?: number
          vat_exempt_sales?: number
          vatable_sales?: number
          z_number?: never
        }
        Update: {
          cafe_net_sales?: number
          cafe_tx_count?: number
          cash_in?: number
          cash_out?: number
          closed_at?: string
          counted_cash?: number
          created_at?: string
          discount_total?: number
          drawer_target?: string
          event_net_sales?: number
          event_tx_count?: number
          expected_cash?: number
          first_payment_id?: string | null
          first_receipt_no?: string | null
          gross_sales?: number
          guest_count?: number
          id?: string
          last_payment_id?: string | null
          last_receipt_no?: string | null
          metadata?: NonNullable<Json>
          net_sales?: number
          notes?: string | null
          opened_at?: string
          opening_float?: number
          performed_by?: string | null
          performed_by_name?: string
          safe_drops?: number
          service_charge?: number
          tender_card?: number
          tender_cash?: number
          tender_delivery?: number
          tender_digital?: number
          total_tender?: number
          transaction_count?: number
          variance?: number
          vat_amount?: number
          vat_exempt_sales?: number
          vatable_sales?: number
          z_number?: never
        }
        Relationships: [
          {
            foreignKeyName: "pos_z_readings_first_payment_id_fkey"
            columns: ["first_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_z_readings_last_payment_id_fkey"
            columns: ["last_payment_id"]
            isOneToOne: false
            referencedRelation: "payments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pos_z_readings_performed_by_fkey"
            columns: ["performed_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      print_jobs: {
        Row: {
          created_at: string
          id: string
          job_type: string
          printed_at: string | null
          receipt_data: NonNullable<Json>
          status: Database["public"]["Enums"]["print_job_status"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          job_type: string
          printed_at?: string | null
          receipt_data: NonNullable<Json>
          status?: Database["public"]["Enums"]["print_job_status"]
        }
        Update: {
          created_at?: string
          id?: string
          job_type?: string
          printed_at?: string | null
          receipt_data?: NonNullable<Json>
          status?: Database["public"]["Enums"]["print_job_status"]
        }
        Relationships: []
      }
      product_ingredients: {
        Row: {
          amount: number
          conversion_factor: number
          created_at: string
          id: string
          inventory_item_id: string
          product_id: string
          unit: string
          variant_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          conversion_factor?: number
          created_at?: string
          id?: string
          inventory_item_id: string
          product_id: string
          unit: string
          variant_id?: string | null
        }
        Update: {
          amount?: number
          conversion_factor?: number
          created_at?: string
          id?: string
          inventory_item_id?: string
          product_id?: string
          unit?: string
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_ingredients_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_ingredients_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_ingredients_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      product_media_uploads: {
        Row: {
          bucket_id: string
          created_at: string
          height: number | null
          id: string
          mime_type: string
          original_filename: string | null
          product_id: string
          public_url: string
          size_bytes: number
          storage_path: string
          uploaded_by: string | null
          width: number | null
        }
        ComputedFields: never
        Insert: {
          bucket_id?: string
          created_at?: string
          height?: number | null
          id?: string
          mime_type: string
          original_filename?: string | null
          product_id: string
          public_url: string
          size_bytes: number
          storage_path: string
          uploaded_by?: string | null
          width?: number | null
        }
        Update: {
          bucket_id?: string
          created_at?: string
          height?: number | null
          id?: string
          mime_type?: string
          original_filename?: string | null
          product_id?: string
          public_url?: string
          size_bytes?: number
          storage_path?: string
          uploaded_by?: string | null
          width?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "product_media_uploads_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_media_uploads_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      product_modifiers: {
        Row: {
          amount_delta: number
          applicable_category: string
          created_at: string
          group_id: string | null
          id: string
          inventory_item_id: string | null
          name: string
          price_delta: number
          product_id: string | null
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          amount_delta?: number
          applicable_category?: string
          created_at?: string
          group_id?: string | null
          id?: string
          inventory_item_id?: string | null
          name: string
          price_delta?: number
          product_id?: string | null
          unit?: string | null
        }
        Update: {
          amount_delta?: number
          applicable_category?: string
          created_at?: string
          group_id?: string | null
          id?: string
          inventory_item_id?: string | null
          name?: string
          price_delta?: number
          product_id?: string | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_modifiers_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "modifier_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_modifiers_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_modifiers_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_group_assignments: {
        Row: {
          created_at: string
          group_id: string
          is_active: boolean
          is_required: boolean | null
          max_selections: number | null
          min_selections: number | null
          product_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          is_active?: boolean
          is_required?: boolean | null
          max_selections?: number | null
          min_selections?: number | null
          product_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          is_active?: boolean
          is_required?: boolean | null
          max_selections?: number | null
          min_selections?: number | null
          product_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_group_assignments_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "product_variant_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_group_assignments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_groups: {
        Row: {
          allows_duplicates: boolean
          code: string
          created_at: string
          id: string
          is_active: boolean
          is_required: boolean
          max_selections: number
          min_selections: number
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allows_duplicates?: boolean
          code: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_required?: boolean
          max_selections?: number
          min_selections?: number
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          allows_duplicates?: boolean
          code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          is_required?: boolean
          max_selections?: number
          min_selections?: number
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      product_variant_option_assignments: {
        Row: {
          created_at: string
          is_available: boolean
          is_default: boolean
          option_id: string
          price_delta: number
          product_id: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_available?: boolean
          is_default?: boolean
          option_id: string
          price_delta?: number
          product_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          is_available?: boolean
          is_default?: boolean
          option_id?: string
          price_delta?: number
          product_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_option_assignments_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "product_variant_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_option_assignments_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_option_ingredients: {
        Row: {
          amount: number
          conversion_factor: number
          created_at: string
          id: string
          inventory_item_id: string
          option_id: string
          product_id: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          conversion_factor?: number
          created_at?: string
          id?: string
          inventory_item_id: string
          option_id: string
          product_id: string
          unit: string
          updated_at?: string
        }
        Update: {
          amount?: number
          conversion_factor?: number
          created_at?: string
          id?: string
          inventory_item_id?: string
          option_id?: string
          product_id?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_option_ingredients_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_option_ingredients_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "product_variant_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variant_option_ingredients_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variant_options: {
        Row: {
          code: string
          created_at: string
          default_price_delta: number
          group_id: string
          id: string
          is_active: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          default_price_delta?: number
          group_id: string
          id?: string
          is_active?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          default_price_delta?: number
          group_id?: string
          id?: string
          is_active?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variant_options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "product_variant_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          created_at: string
          id: string
          is_available: boolean
          price: number
          product_id: string
          size_label: string
          sku: string | null
          sort_order: number
          temperature: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_available?: boolean
          price: number
          product_id: string
          size_label?: string
          sku?: string | null
          sort_order?: number
          temperature?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_available?: boolean
          price?: number
          product_id?: string
          size_label?: string
          sku?: string | null
          sort_order?: number
          temperature?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          allergens: string[] | null
          auto_86: boolean
          base_price: number
          category_id: string
          created_at: string
          description: string | null
          dietary: string[] | null
          id: string
          image_mime_type: string | null
          image_size_bytes: number | null
          image_storage_path: string | null
          image_updated_at: string | null
          image_url: string | null
          is_available: boolean
          is_open_price: boolean
          is_resold_outside_food: boolean
          name: string
          original_cost: number | null
          out_of_stock_reason: string | null
          station_target: Database["public"]["Enums"]["station_target"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allergens?: string[] | null
          auto_86?: boolean
          base_price: number
          category_id: string
          created_at?: string
          description?: string | null
          dietary?: string[] | null
          id?: string
          image_mime_type?: string | null
          image_size_bytes?: number | null
          image_storage_path?: string | null
          image_updated_at?: string | null
          image_url?: string | null
          is_available?: boolean
          is_open_price?: boolean
          is_resold_outside_food?: boolean
          name: string
          original_cost?: number | null
          out_of_stock_reason?: string | null
          station_target?: Database["public"]["Enums"]["station_target"]
          updated_at?: string
        }
        Update: {
          allergens?: string[] | null
          auto_86?: boolean
          base_price?: number
          category_id?: string
          created_at?: string
          description?: string | null
          dietary?: string[] | null
          id?: string
          image_mime_type?: string | null
          image_size_bytes?: number | null
          image_storage_path?: string | null
          image_updated_at?: string | null
          image_url?: string | null
          is_available?: boolean
          is_open_price?: boolean
          is_resold_outside_food?: boolean
          name?: string
          original_cost?: number | null
          out_of_stock_reason?: string | null
          station_target?: Database["public"]["Enums"]["station_target"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      security_audit_logs: {
        Row: {
          actor_user_id: string | null
          actor_username: string | null
          created_at: string
          event_type: string
          id: string
          ip_hash: string | null
          metadata: NonNullable<Json>
          reason: string | null
          station_id: string | null
          success: boolean
          target_user_id: string | null
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          actor_user_id?: string | null
          actor_username?: string | null
          created_at?: string
          event_type: string
          id?: string
          ip_hash?: string | null
          metadata?: NonNullable<Json>
          reason?: string | null
          station_id?: string | null
          success: boolean
          target_user_id?: string | null
          user_agent?: string | null
        }
        Update: {
          actor_user_id?: string | null
          actor_username?: string | null
          created_at?: string
          event_type?: string
          id?: string
          ip_hash?: string | null
          metadata?: NonNullable<Json>
          reason?: string | null
          station_id?: string | null
          success?: boolean
          target_user_id?: string | null
          user_agent?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "security_audit_logs_actor_user_id_fkey"
            columns: ["actor_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "security_audit_logs_station_id_fkey"
            columns: ["station_id"]
            isOneToOne: false
            referencedRelation: "station_credentials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "security_audit_logs_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      serial_counters: {
        Row: {
          counter_key: string
          last_value: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          counter_key: string
          last_value?: number
          updated_at?: string
        }
        Update: {
          counter_key?: string
          last_value?: number
          updated_at?: string
        }
        Relationships: []
      }
      station_credentials: {
        Row: {
          auth_user_id: string | null
          created_at: string
          device_name: string
          id: string
          is_active: boolean
          last_used_at: string | null
          paired_at: string
          paired_by: string | null
          revoked_at: string | null
          revoked_by: string | null
          station_type: string
          token_hash: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          created_at?: string
          device_name: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          paired_at?: string
          paired_by?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          station_type: string
          token_hash: string
          updated_at?: string
        }
        Update: {
          auth_user_id?: string | null
          created_at?: string
          device_name?: string
          id?: string
          is_active?: boolean
          last_used_at?: string | null
          paired_at?: string
          paired_by?: string | null
          revoked_at?: string | null
          revoked_by?: string | null
          station_type?: string
          token_hash?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "station_credentials_paired_by_fkey"
            columns: ["paired_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "station_credentials_revoked_by_fkey"
            columns: ["revoked_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      station_pairing_codes: {
        Row: {
          code_hash: string
          consumed_at: string | null
          consumed_by_station_id: string | null
          created_at: string
          created_by: string | null
          device_name: string
          expires_at: string
          id: string
          station_type: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          consumed_at?: string | null
          consumed_by_station_id?: string | null
          created_at?: string
          created_by?: string | null
          device_name: string
          expires_at: string
          id?: string
          station_type: string
        }
        Update: {
          code_hash?: string
          consumed_at?: string | null
          consumed_by_station_id?: string | null
          created_at?: string
          created_by?: string | null
          device_name?: string
          expires_at?: string
          id?: string
          station_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "station_pairing_codes_consumed_by_station_id_fkey"
            columns: ["consumed_by_station_id"]
            isOneToOne: false
            referencedRelation: "station_credentials"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "station_pairing_codes_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      station_status: {
        Row: {
          active_user_id: string | null
          created_at: string
          is_online: boolean
          last_heartbeat: string | null
          name: string
          station_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active_user_id?: string | null
          created_at?: string
          is_online?: boolean
          last_heartbeat?: string | null
          name: string
          station_key: string
          updated_at?: string
        }
        Update: {
          active_user_id?: string | null
          created_at?: string
          is_online?: boolean
          last_heartbeat?: string | null
          name?: string
          station_key?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "station_status_active_user_id_fkey"
            columns: ["active_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          balance_after: number
          balance_before: number
          change_amount: number
          created_at: string
          id: string
          inventory_item_id: string
          movement_type: Database["public"]["Enums"]["stock_movement_type"]
          reference_id: string | null
        }
        ComputedFields: never
        Insert: {
          balance_after: number
          balance_before?: number
          change_amount: number
          created_at?: string
          id?: string
          inventory_item_id: string
          movement_type: Database["public"]["Enums"]["stock_movement_type"]
          reference_id?: string | null
        }
        Update: {
          balance_after?: number
          balance_before?: number
          change_amount?: number
          created_at?: string
          id?: string
          inventory_item_id?: string
          movement_type?: Database["public"]["Enums"]["stock_movement_type"]
          reference_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
        ]
      }
      stocktake_items: {
        Row: {
          actual_quantity: number
          created_at: string
          expected_quantity: number
          id: string
          inventory_item_id: string
          notes: string | null
          opening_quantity: number
          pack_count: number
          remainder_quantity: number
          restock_quantity: number
          session_id: string
          theoretical_usage_quantity: number
          unit_cost: number
          variance_cost: number
          variance_percent: number
          variance_quantity: number
          variance_reason: string | null
          waste_quantity: number
        }
        ComputedFields: never
        Insert: {
          actual_quantity: number
          created_at?: string
          expected_quantity: number
          id?: string
          inventory_item_id: string
          notes?: string | null
          opening_quantity?: number
          pack_count?: number
          remainder_quantity?: number
          restock_quantity?: number
          session_id: string
          theoretical_usage_quantity?: number
          unit_cost: number
          variance_cost: number
          variance_percent?: number
          variance_quantity: number
          variance_reason?: string | null
          waste_quantity?: number
        }
        Update: {
          actual_quantity?: number
          created_at?: string
          expected_quantity?: number
          id?: string
          inventory_item_id?: string
          notes?: string | null
          opening_quantity?: number
          pack_count?: number
          remainder_quantity?: number
          restock_quantity?: number
          session_id?: string
          theoretical_usage_quantity?: number
          unit_cost?: number
          variance_cost?: number
          variance_percent?: number
          variance_quantity?: number
          variance_reason?: string | null
          waste_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "stocktake_items_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stocktake_items_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "stocktake_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      stocktake_sessions: {
        Row: {
          conducted_by_id: string | null
          created_at: string
          department: Database["public"]["Enums"]["inventory_department"] | null
          id: string
          notes: string | null
          period_end_at: string | null
          period_start_at: string | null
          status: string
          total_variance_cost: number
          updated_at: string
          variance_tolerance_percent: number
        }
        ComputedFields: never
        Insert: {
          conducted_by_id?: string | null
          created_at?: string
          department?:
            | Database["public"]["Enums"]["inventory_department"]
            | null
          id?: string
          notes?: string | null
          period_end_at?: string | null
          period_start_at?: string | null
          status?: string
          total_variance_cost?: number
          updated_at?: string
          variance_tolerance_percent?: number
        }
        Update: {
          conducted_by_id?: string | null
          created_at?: string
          department?:
            | Database["public"]["Enums"]["inventory_department"]
            | null
          id?: string
          notes?: string | null
          period_end_at?: string | null
          period_start_at?: string | null
          status?: string
          total_variance_cost?: number
          updated_at?: string
          variance_tolerance_percent?: number
        }
        Relationships: [
          {
            foreignKeyName: "stocktake_sessions_conducted_by_id_fkey"
            columns: ["conducted_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      suppliers: {
        Row: {
          address: string | null
          contact_person: string | null
          created_at: string
          email: string | null
          id: string
          lead_time_days: number
          name: string
          notes: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lead_time_days?: number
          name: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          address?: string | null
          contact_person?: string | null
          created_at?: string
          email?: string | null
          id?: string
          lead_time_days?: number
          name?: string
          notes?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      table_transfer_logs: {
        Row: {
          created_at: string
          id: string
          origin_table_id: string | null
          reason: string | null
          tab_id: string
          target_table_id: string | null
          transferred_by_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          origin_table_id?: string | null
          reason?: string | null
          tab_id: string
          target_table_id?: string | null
          transferred_by_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          origin_table_id?: string | null
          reason?: string | null
          tab_id?: string
          target_table_id?: string | null
          transferred_by_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "table_transfer_logs_origin_table_id_fkey"
            columns: ["origin_table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_transfer_logs_tab_id_fkey"
            columns: ["tab_id"]
            isOneToOne: false
            referencedRelation: "tabs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_transfer_logs_target_table_id_fkey"
            columns: ["target_table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_transfer_logs_transferred_by_id_fkey"
            columns: ["transferred_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      tables: {
        Row: {
          capacity: number
          created_at: string
          id: string
          is_occupied: boolean
          table_number: string
          updated_at: string
          zone: Database["public"]["Enums"]["table_zone"]
        }
        ComputedFields: never
        Insert: {
          capacity?: number
          created_at?: string
          id?: string
          is_occupied?: boolean
          table_number: string
          updated_at?: string
          zone?: Database["public"]["Enums"]["table_zone"]
        }
        Update: {
          capacity?: number
          created_at?: string
          id?: string
          is_occupied?: boolean
          table_number?: string
          updated_at?: string
          zone?: Database["public"]["Enums"]["table_zone"]
        }
        Relationships: []
      }
      tabs: {
        Row: {
          bill_number: string | null
          corkage_amount: number
          created_at: string
          customer_name: string
          external_order_ref: string | null
          has_corkage_fee: boolean
          id: string
          is_prepaid: boolean
          notes: string | null
          opened_by_id: string | null
          operating_mode: Database["public"]["Enums"]["operating_mode"]
          order_channel: Database["public"]["Enums"]["order_channel"]
          order_type: Database["public"]["Enums"]["order_type"]
          rider_name: string | null
          status: Database["public"]["Enums"]["tab_status"]
          table_id: string | null
          ticket_number: string | null
          transferred_at: string | null
          transferred_from_table_code: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          bill_number?: string | null
          corkage_amount?: number
          created_at?: string
          customer_name: string
          external_order_ref?: string | null
          has_corkage_fee?: boolean
          id?: string
          is_prepaid?: boolean
          notes?: string | null
          opened_by_id?: string | null
          operating_mode?: Database["public"]["Enums"]["operating_mode"]
          order_channel?: Database["public"]["Enums"]["order_channel"]
          order_type?: Database["public"]["Enums"]["order_type"]
          rider_name?: string | null
          status?: Database["public"]["Enums"]["tab_status"]
          table_id?: string | null
          ticket_number?: string | null
          transferred_at?: string | null
          transferred_from_table_code?: string | null
          updated_at?: string
        }
        Update: {
          bill_number?: string | null
          corkage_amount?: number
          created_at?: string
          customer_name?: string
          external_order_ref?: string | null
          has_corkage_fee?: boolean
          id?: string
          is_prepaid?: boolean
          notes?: string | null
          opened_by_id?: string | null
          operating_mode?: Database["public"]["Enums"]["operating_mode"]
          order_channel?: Database["public"]["Enums"]["order_channel"]
          order_type?: Database["public"]["Enums"]["order_type"]
          rider_name?: string | null
          status?: Database["public"]["Enums"]["tab_status"]
          table_id?: string | null
          ticket_number?: string | null
          transferred_at?: string | null
          transferred_from_table_code?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tabs_opened_by_id_fkey"
            columns: ["opened_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tabs_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "tables"
            referencedColumns: ["id"]
          },
        ]
      }
      users: {
        Row: {
          auth_user_id: string | null
          avatar_url: string | null
          base_daily_rate: number
          created_at: string
          display_name: string
          email: string | null
          id: string
          is_active: boolean
          is_workflow_staff: boolean
          job_title: string | null
          last_activity_at: string | null
          last_login_at: string | null
          must_rotate_credentials: boolean
          overtime_hourly_rate_override: number | null
          password_hash: string | null
          password_updated_at: string | null
          phone: string | null
          pin: string | null
          pin_hash: string | null
          pin_updated_at: string | null
          rest_days: string[]
          role: Database["public"]["Enums"]["role"]
          track_shift_tardiness: boolean
          updated_at: string
          username: string
        }
        ComputedFields: never
        Insert: {
          auth_user_id?: string | null
          avatar_url?: string | null
          base_daily_rate?: number
          created_at?: string
          display_name: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_workflow_staff?: boolean
          job_title?: string | null
          last_activity_at?: string | null
          last_login_at?: string | null
          must_rotate_credentials?: boolean
          overtime_hourly_rate_override?: number | null
          password_hash?: string | null
          password_updated_at?: string | null
          phone?: string | null
          pin?: string | null
          pin_hash?: string | null
          pin_updated_at?: string | null
          rest_days?: string[]
          role?: Database["public"]["Enums"]["role"]
          track_shift_tardiness?: boolean
          updated_at?: string
          username: string
        }
        Update: {
          auth_user_id?: string | null
          avatar_url?: string | null
          base_daily_rate?: number
          created_at?: string
          display_name?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_workflow_staff?: boolean
          job_title?: string | null
          last_activity_at?: string | null
          last_login_at?: string | null
          must_rotate_credentials?: boolean
          overtime_hourly_rate_override?: number | null
          password_hash?: string | null
          password_updated_at?: string | null
          phone?: string | null
          pin?: string | null
          pin_hash?: string | null
          pin_updated_at?: string | null
          rest_days?: string[]
          role?: Database["public"]["Enums"]["role"]
          track_shift_tardiness?: boolean
          updated_at?: string
          username?: string
        }
        Relationships: []
      }
      venue_events: {
        Row: {
          artist_paid_by_id: string | null
          artist_payout_amount: number | null
          artist_payout_at: string | null
          artist_payout_drawer_tx_id: string | null
          artist_payout_method: string | null
          artist_payout_notes: string | null
          artist_payout_status: string
          artist_split_value: number
          created_at: string
          description: string | null
          door_charge_amount: number
          end_time: string | null
          event_date: string
          gear_requirements: string | null
          genre: string | null
          has_door_charge: boolean
          id: string
          performer_name: string | null
          poster_storage_path: string | null
          poster_url: string | null
          reserved_tables: string | null
          sound_check_time: string | null
          special_requests: string | null
          split_type: string
          start_time: string
          status: string
          title: string
          updated_at: string
          venue_split_value: number
        }
        ComputedFields: never
        Insert: {
          artist_paid_by_id?: string | null
          artist_payout_amount?: number | null
          artist_payout_at?: string | null
          artist_payout_drawer_tx_id?: string | null
          artist_payout_method?: string | null
          artist_payout_notes?: string | null
          artist_payout_status?: string
          artist_split_value?: number
          created_at?: string
          description?: string | null
          door_charge_amount?: number
          end_time?: string | null
          event_date: string
          gear_requirements?: string | null
          genre?: string | null
          has_door_charge?: boolean
          id?: string
          performer_name?: string | null
          poster_storage_path?: string | null
          poster_url?: string | null
          reserved_tables?: string | null
          sound_check_time?: string | null
          special_requests?: string | null
          split_type?: string
          start_time: string
          status?: string
          title: string
          updated_at?: string
          venue_split_value?: number
        }
        Update: {
          artist_paid_by_id?: string | null
          artist_payout_amount?: number | null
          artist_payout_at?: string | null
          artist_payout_drawer_tx_id?: string | null
          artist_payout_method?: string | null
          artist_payout_notes?: string | null
          artist_payout_status?: string
          artist_split_value?: number
          created_at?: string
          description?: string | null
          door_charge_amount?: number
          end_time?: string | null
          event_date?: string
          gear_requirements?: string | null
          genre?: string | null
          has_door_charge?: boolean
          id?: string
          performer_name?: string | null
          poster_storage_path?: string | null
          poster_url?: string | null
          reserved_tables?: string | null
          sound_check_time?: string | null
          special_requests?: string | null
          split_type?: string
          start_time?: string
          status?: string
          title?: string
          updated_at?: string
          venue_split_value?: number
        }
        Relationships: [
          {
            foreignKeyName: "venue_events_artist_paid_by_id_fkey"
            columns: ["artist_paid_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "venue_events_artist_payout_drawer_tx_id_fkey"
            columns: ["artist_payout_drawer_tx_id"]
            isOneToOne: false
            referencedRelation: "cash_drawer_transactions"
            referencedColumns: ["id"]
          },
        ]
      }
      venue_qr_payment_channels: {
        Row: {
          account_name: string
          account_number: string
          channel_code: string
          created_at: string
          id: string
          is_active: boolean
          name: string
          qr_image_url: string
          qr_storage_path: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          account_name: string
          account_number: string
          channel_code: string
          created_at?: string
          id?: string
          is_active?: boolean
          name: string
          qr_image_url: string
          qr_storage_path?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          account_name?: string
          account_number?: string
          channel_code?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name?: string
          qr_image_url?: string
          qr_storage_path?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      venue_settings: {
        Row: {
          cafe_food_service_charge_rate: number
          daily_overhead_cost: number
          discounts_config: NonNullable<Json>
          event_service_charge_rate: number
          id: string
          late_grace_minutes: number
          mode_switched_at: string
          non_vat_costing_enabled: boolean
          opening_cash_float: number
          operating_mode: Database["public"]["Enums"]["operating_mode"]
          overtime_flat_hourly_rate: number
          overtime_grace_minutes: number
          overtime_multiplier: number
          overtime_rate_mode: string
          payroll_cadence: string
          payroll_cutoff_day_1: number
          payroll_cutoff_day_2: number
          payroll_payday_lag_days: number
          printer_routing_config: NonNullable<Json>
          service_charge_enabled: boolean
          service_charge_rate: number
          shift_start_time: string
          show_vat_on_receipt: boolean
          standard_shift_hours: number
          station_metrics_reset_at: string | null
          updated_at: string
          vat_inclusive: boolean
          vat_rate: number
          venue_name: string
        }
        ComputedFields: never
        Insert: {
          cafe_food_service_charge_rate?: number
          daily_overhead_cost?: number
          discounts_config?: NonNullable<Json>
          event_service_charge_rate?: number
          id?: string
          late_grace_minutes?: number
          mode_switched_at?: string
          non_vat_costing_enabled?: boolean
          opening_cash_float?: number
          operating_mode?: Database["public"]["Enums"]["operating_mode"]
          overtime_flat_hourly_rate?: number
          overtime_grace_minutes?: number
          overtime_multiplier?: number
          overtime_rate_mode?: string
          payroll_cadence?: string
          payroll_cutoff_day_1?: number
          payroll_cutoff_day_2?: number
          payroll_payday_lag_days?: number
          printer_routing_config?: NonNullable<Json>
          service_charge_enabled?: boolean
          service_charge_rate?: number
          shift_start_time?: string
          show_vat_on_receipt?: boolean
          standard_shift_hours?: number
          station_metrics_reset_at?: string | null
          updated_at?: string
          vat_inclusive?: boolean
          vat_rate?: number
          venue_name?: string
        }
        Update: {
          cafe_food_service_charge_rate?: number
          daily_overhead_cost?: number
          discounts_config?: NonNullable<Json>
          event_service_charge_rate?: number
          id?: string
          late_grace_minutes?: number
          mode_switched_at?: string
          non_vat_costing_enabled?: boolean
          opening_cash_float?: number
          operating_mode?: Database["public"]["Enums"]["operating_mode"]
          overtime_flat_hourly_rate?: number
          overtime_grace_minutes?: number
          overtime_multiplier?: number
          overtime_rate_mode?: string
          payroll_cadence?: string
          payroll_cutoff_day_1?: number
          payroll_cutoff_day_2?: number
          payroll_payday_lag_days?: number
          printer_routing_config?: NonNullable<Json>
          service_charge_enabled?: boolean
          service_charge_rate?: number
          shift_start_time?: string
          show_vat_on_receipt?: boolean
          standard_shift_hours?: number
          station_metrics_reset_at?: string | null
          updated_at?: string
          vat_inclusive?: boolean
          vat_rate?: number
          venue_name?: string
        }
        Relationships: []
      }
      waste_logs: {
        Row: {
          cost_lost: number
          created_at: string
          entry_quantity: number | null
          entry_unit: string | null
          id: string
          inventory_item_id: string
          notes: string | null
          quantity: number
          reason: Database["public"]["Enums"]["waste_reason"]
          reported_by_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost_lost: number
          created_at?: string
          entry_quantity?: number | null
          entry_unit?: string | null
          id?: string
          inventory_item_id: string
          notes?: string | null
          quantity: number
          reason: Database["public"]["Enums"]["waste_reason"]
          reported_by_id?: string | null
        }
        Update: {
          cost_lost?: number
          created_at?: string
          entry_quantity?: number | null
          entry_unit?: string | null
          id?: string
          inventory_item_id?: string
          notes?: string | null
          quantity?: number
          reason?: Database["public"]["Enums"]["waste_reason"]
          reported_by_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "waste_logs_inventory_item_id_fkey"
            columns: ["inventory_item_id"]
            isOneToOne: false
            referencedRelation: "inventory_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "waste_logs_reported_by_id_fkey"
            columns: ["reported_by_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_force_release_table: { Args: { p_table_id: string }; Returns: Json }
      admin_quick_adjust_inventory_stock: {
        Args: {
          p_adjusted_by_id?: string
          p_inventory_item_id: string
          p_new_stock: number
          p_reason?: string
        }
        Returns: Json
      }
      admin_reset_user_password: {
        Args: { p_new_password: string; p_target_user_id: string }
        Returns: Json
      }
      admin_update_inventory_par_level: {
        Args: { p_inventory_item_id: string; p_new_par: number }
        Returns: Json
      }
      admin_upsert_attendance_record:
        | {
            Args: {
              p_addon_pay?: number
              p_base_daily_pay?: number
              p_clear_review?: boolean
              p_clock_in_at?: string
              p_clock_out_at?: string
              p_date: string
              p_edit_reason?: string
              p_edited_by?: string
              p_hours_worked?: number
              p_is_present: boolean
              p_notes?: string
              p_overtime_override?: boolean
              p_overtime_pay?: number
              p_shift_status: string
              p_user_id: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_addon_pay: number
              p_base_daily_pay: number
              p_date: string
              p_is_present: boolean
              p_notes?: string
              p_shift_status: string
              p_user_id: string
            }
            Returns: Json
          }
      authenticate_admin_credentials: {
        Args: { p_identifier: string; p_password: string }
        Returns: Json
      }
      authenticate_staff_credentials: {
        Args: { p_pin: string; p_username: string }
        Returns: Json
      }
      authenticate_staff_pin: { Args: { p_pin: string }; Returns: Json }
      auto_clock_out_inactive_user: {
        Args: { p_last_activity_at?: string; p_user_id: string }
        Returns: Json
      }
      cancel_order_item_with_restoral: {
        Args: {
          p_order_item_id: string
          p_override_token?: string
          p_reason?: string
          p_staff_id?: string
        }
        Returns: Json
      }
      cancel_order_items_batch_with_restoral: {
        Args: {
          p_order_item_ids: string[]
          p_override_token?: string
          p_reason?: string
          p_staff_id?: string
        }
        Returns: Json
      }
      cancel_station_ticket_with_restoral: {
        Args: {
          p_order_id: string
          p_override_token?: string
          p_reason?: string
          p_staff_id?: string
          p_station_target: string
        }
        Returns: Json
      }
      change_admin_override_pin: {
        Args: {
          p_current_password: string
          p_new_pin: string
          p_user_id: string
        }
        Returns: Json
      }
      change_admin_password: {
        Args: {
          p_current_password: string
          p_new_password: string
          p_user_id: string
        }
        Returns: Json
      }
      check_date_payroll_lock: { Args: { p_date: string }; Returns: Json }
      check_unsettled_tabs: { Args: { p_drawer?: string }; Returns: Json }
      classify_digital_channel: { Args: { p_channel: string }; Returns: string }
      clear_station_turnaround_reset: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      close_shift_and_generate_y_reading:
        | {
            Args: {
              p_counted_cash?: number
              p_drawer?: string
              p_enqueue_thermal?: boolean
              p_incoming_staff_name?: string
              p_notes?: string
              p_outgoing_staff_id?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_counted_cash?: number
              p_drawer?: string
              p_enqueue_thermal?: boolean
              p_incoming_staff_name?: string
              p_notes?: string
              p_outgoing_staff_id?: string
              p_override_token?: string
            }
            Returns: Json
          }
      close_shift_and_generate_z_reading:
        | {
            Args: {
              p_counted_cash?: number
              p_drawer?: string
              p_enqueue_thermal?: boolean
              p_notes?: string
              p_performed_by?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_counted_cash?: number
              p_drawer?: string
              p_enqueue_thermal?: boolean
              p_notes?: string
              p_override_token?: string
              p_performed_by?: string
            }
            Returns: Json
          }
      commit_stocktake_session: {
        Args: {
          p_conducted_by_id?: string
          p_notes?: string
          p_session_id: string
        }
        Returns: Json
      }
      complete_off_premise_tab: {
        Args: { p_staff_id?: string; p_tab_id: string }
        Returns: Json
      }
      compute_shift_overtime: {
        Args: {
          p_base_daily_pay?: number
          p_hours_worked: number
          p_is_admin?: boolean
          p_user_ot_override?: number
        }
        Returns: {
          overtime_hours: number
          overtime_pay: number
          overtime_rate_applied: number
          regular_hours: number
        }[]
      }
      create_staff_account_with_secrets: {
        Args: {
          p_base_daily_rate?: number
          p_display_name: string
          p_email?: string
          p_job_title?: string
          p_password?: string
          p_phone?: string
          p_pin: string
          p_role: string
          p_username: string
        }
        Returns: Json
      }
      create_station_pairing_code: {
        Args: { p_station_name?: string; p_station_type: string }
        Returns: Json
      }
      current_pos_role: { Args: Record<PropertyKey, never>; Returns: string }
      current_station_type: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      dispatch_order_round_atomic: {
        Args: { p_order_id: string }
        Returns: Json
      }
      dispatch_order_with_depletion: {
        Args: { p_order_id: string }
        Returns: Json
      }
      dispatch_order_with_selections: {
        Args: { p_items: Json; p_order_id: string }
        Returns: Json
      }
      finalize_payroll_run: {
        Args: {
          p_actor_id?: string
          p_allow_unresolved?: boolean
          p_run_id: string
        }
        Returns: Json
      }
      fn_normalize_modifiers_jsonb: { Args: { p_value: Json }; Returns: Json }
      get_actual_cogs:
        | {
            Args: { p_end?: string; p_start?: string; p_station?: string }
            Returns: Json
          }
        | {
            Args: {
              p_end?: string
              p_mode?: string
              p_start?: string
              p_station?: string
            }
            Returns: Json
          }
      get_current_x_reading: {
        Args: { p_drawer?: string; p_scope?: string }
        Returns: Json
      }
      get_door_charge_ledger: {
        Args: {
          p_end?: string
          p_mode?: string
          p_start?: string
          p_station?: string
        }
        Returns: Json
      }
      get_event_door_charge_summary: {
        Args: { p_event_id: string }
        Returns: Json
      }
      get_financial_summary: {
        Args: {
          p_end?: string
          p_mode?: string
          p_start?: string
          p_station?: string
        }
        Returns: Json
      }
      get_latest_z_reading_cutoff: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_or_assign_tab_bill_number: {
        Args: { p_tab_id: string }
        Returns: string
      }
      get_public_events_calendar: {
        Args: { p_end_date?: string; p_start_date?: string }
        Returns: {
          description: string
          end_time: string
          event_date: string
          genre: string
          id: string
          performer: string
          poster_url: string
          start_time: string
          status: string
          title: string
        }[]
      }
      get_server_time: { Args: Record<PropertyKey, never>; Returns: string }
      get_staff_today_clock_status: {
        Args: { p_user_id: string }
        Returns: Json
      }
      get_stocktake_period_snapshot: {
        Args: {
          p_department?: Database["public"]["Enums"]["inventory_department"]
          p_period_start?: string
        }
        Returns: Json
      }
      intake_inventory_restock:
        | {
            Args: {
              p_inventory_item_id: string
              p_invoice_number?: string
              p_invoice_unit_cost: number
              p_quantity: number
              p_supplier_name?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_inventory_item_id: string
              p_invoice_number?: string
              p_invoice_unit_cost: number
              p_quantity: number
              p_supplier_id?: string
              p_supplier_name?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_entry_unit?: string
              p_inventory_item_id: string
              p_invoice_number?: string
              p_invoice_unit_cost: number
              p_quantity: number
              p_supplier_id?: string
              p_supplier_name?: string
            }
            Returns: Json
          }
      is_pos_accountant: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_pos_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_pos_bar: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_pos_floor: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_pos_kitchen: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_pos_staff: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_printer_station: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_timeclock_kiosk: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_station_credentials: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          id: string
          is_paired: boolean
          is_revoked: boolean
          last_seen_at: string
          paired_at: string
          pairing_expires_at: string
          revoked_at: string
          station_name: string
          station_type: string
        }[]
      }
      log_inventory_waste:
        | {
            Args: {
              p_inventory_item_id: string
              p_quantity: number
              p_reason: Database["public"]["Enums"]["waste_reason"]
              p_reported_by_id?: string
            }
            Returns: Json
          }
        | {
            Args: {
              p_entry_unit?: string
              p_inventory_item_id: string
              p_notes?: string
              p_quantity: number
              p_reason: Database["public"]["Enums"]["waste_reason"]
              p_reported_by_id?: string
            }
            Returns: Json
          }
      mark_order_items_ready: { Args: { p_item_ids: string[] }; Returns: Json }
      next_bill_serial: { Args: Record<PropertyKey, never>; Returns: string }
      next_receipt_serial: { Args: Record<PropertyKey, never>; Returns: string }
      preview_or_create_payroll_run: {
        Args: {
          p_actor_id?: string
          p_cadence?: string
          p_payday_date?: string
          p_period_end: string
          p_period_start: string
          p_preview_only?: boolean
          p_title?: string
        }
        Returns: Json
      }
      punch_staff_timeclock: {
        Args: { p_action?: string; p_pin: string; p_username: string }
        Returns: Json
      }
      recalculate_inventory_costing: {
        Args: { p_use_non_vat?: boolean }
        Returns: Json
      }
      recompute_payroll_run_totals: {
        Args: { p_run_id: string }
        Returns: undefined
      }
      reconcile_inactive_attendance_shifts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconcile_operating_mode_6am: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      reconcile_stale_open_orders: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      record_payroll_payout: {
        Args: {
          p_actor_id?: string
          p_deduct_cash_drawer?: boolean
          p_drawer_target?: string
          p_item_ids: string[]
          p_notes?: string
          p_payment_method?: string
          p_reference?: string
          p_run_id: string
        }
        Returns: Json
      }
      record_pos_staff_logout_punch: {
        Args: { p_user_id: string }
        Returns: Json
      }
      record_product_image_upload: {
        Args: {
          p_height?: number
          p_mime_type?: string
          p_original_filename?: string
          p_product_id: string
          p_public_url: string
          p_size_bytes?: number
          p_storage_path: string
          p_uploaded_by?: string
          p_width?: number
        }
        Returns: Json
      }
      record_timeclock_break: {
        Args: { p_action: string; p_pin: string; p_user_id: string }
        Returns: Json
      }
      redeem_station_pairing_code: {
        Args: { p_pairing_code: string; p_station_type?: string }
        Returns: Json
      }
      refresh_draft_payroll_run: {
        Args: { p_actor_id?: string; p_run_id: string }
        Returns: Json
      }
      reopen_artist_door_charge_payout: {
        Args: { p_event_id: string }
        Returns: Json
      }
      reopen_payroll_run_to_draft: {
        Args: { p_actor_id?: string; p_reason?: string; p_run_id: string }
        Returns: Json
      }
      report_station_heartbeat: {
        Args: {
          p_is_online?: boolean
          p_station_key: string
          p_user_id?: string
        }
        Returns: Json
      }
      reset_station_turnaround_metrics: {
        Args: { p_manager_pin: string }
        Returns: Json
      }
      resolve_door_charge_split: {
        Args: {
          p_artist_split: number
          p_gross: number
          p_qty: number
          p_split_type: string
        }
        Returns: {
          artist_share: number
          venue_share: number
        }[]
      }
      revoke_station_credential: {
        Args: { p_station_id: string }
        Returns: boolean
      }
      save_stocktake_draft: {
        Args: {
          p_conducted_by_id?: string
          p_department?: Database["public"]["Enums"]["inventory_department"]
          p_items?: Json
          p_notes?: string
          p_session_id?: string
          p_status?: string
          p_tolerance_percent?: number
        }
        Returns: Json
      }
      set_operating_mode: {
        Args: {
          p_mode: Database["public"]["Enums"]["operating_mode"]
          p_override_token?: string
          p_staff_id?: string
        }
        Returns: Json
      }
      settle_artist_door_charge_payout:
        | {
            Args: { p_event_id: string; p_notes?: string; p_staff_id: string }
            Returns: Json
          }
        | {
            Args: {
              p_event_id: string
              p_notes?: string
              p_payout_source?: string
              p_staff_id: string
            }
            Returns: Json
          }
      settle_tab_and_record_payment: {
        Args: {
          p_amount: number
          p_corkage_amount?: number
          p_discount_amount?: number
          p_discount_type?: string
          p_drawer_target?: string
          p_group_tab_ids?: string[]
          p_keep_open_for_prep?: boolean
          p_notes?: string
          p_payment_channel?: string
          p_payment_method: Database["public"]["Enums"]["payment_method"]
          p_reference_number?: string
          p_senior_pwd_id?: string
          p_senior_pwd_name?: string
          p_service_charge?: number
          p_should_print_receipt?: boolean
          p_staff_id: string
          p_tab_id: string
          p_tendered_amount?: number
          p_tenders?: Json
          p_tip_amount?: number
          p_vat_amount?: number
          p_vat_exempt_sales?: number
          p_vatable_sales?: number
        }
        Returns: Json
      }
      submit_stocktake_session: {
        Args: { p_conducted_by_id: string; p_items: Json; p_notes: string }
        Returns: Json
      }
      sync_products_auto_86_for_inventory_item: {
        Args: { p_inventory_item_id: string }
        Returns: undefined
      }
      touch_user_activity: { Args: { p_user_id: string }; Returns: Json }
      transfer_order_items_to_tab: {
        Args: {
          p_item_transfers?: Json
          p_new_tab_name?: string
          p_source_tab_id: string
          p_staff_id?: string
          p_table_id?: string
          p_target_tab_id?: string
        }
        Returns: Json
      }
      transfer_table_tab: {
        Args: {
          p_origin_table_id: string
          p_reason?: string
          p_staff_id?: string
          p_tab_id?: string
          p_target_table_id: string
        }
        Returns: Json
      }
      update_admin_profile: {
        Args: {
          p_display_name: string
          p_email?: string
          p_job_title?: string
          p_phone?: string
          p_user_id: string
          p_username: string
        }
        Returns: Json
      }
      update_payroll_run_item_adjustments: {
        Args: {
          p_actor_id?: string
          p_additions_notes?: string
          p_cash_advance_deduction?: number
          p_cutoff_bonus?: number
          p_deductions_notes?: string
          p_item_id: string
          p_other_additions?: number
          p_other_deductions?: number
          p_pagibig_deduction?: number
          p_philhealth_deduction?: number
          p_service_charge_share?: number
          p_sss_deduction?: number
          p_tax_deduction?: number
        }
        Returns: Json
      }
      update_product_image: {
        Args: { p_image_url: string; p_product_id: string }
        Returns: Json
      }
      upsert_inventory_master_batch: { Args: { p_items: Json }; Returns: Json }
      upsert_tab_door_charge: {
        Args: {
          p_event_id?: string
          p_notes?: string
          p_quantity: number
          p_tab_id: string
          p_unit_price: number
        }
        Returns: Json
      }
      validate_station_credential: {
        Args: {
          p_station_id: string
          p_station_token: string
          p_station_type: string
        }
        Returns: Json
      }
      verify_manager_override_pin: {
        Args: { p_manager_id?: string; p_pin: string }
        Returns: Json
      }
      verify_timeclock_staff_status: {
        Args: { p_pin: string; p_username: string }
        Returns: Json
      }
      void_payroll_run: {
        Args: {
          p_actor_id?: string
          p_manager_pin?: string
          p_reason?: string
          p_run_id: string
        }
        Returns: Json
      }
    }
    Enums: {
      allergen:
        | "DAIRY"
        | "GLUTEN"
        | "PEANUTS"
        | "TREE_NUTS"
        | "SHELLFISH"
        | "EGGS"
        | "SOY"
        | "FISH"
        | "SESAME"
      cash_drawer_action_type:
        | "FLOAT"
        | "CASH_IN"
        | "CASH_OUT"
        | "DROP"
        | "SALE"
      inventory_category:
        | "COFFEE_TEA"
        | "DAIRY_PLANT"
        | "SPIRITS_LIQUOR"
        | "WINE_BEER"
        | "SYRUPS_MIXERS"
        | "KITCHEN_MEAT"
        | "PRODUCE"
        | "DRY_GOODS"
        | "PACKAGING"
      inventory_department: "BAR" | "CAFE" | "KITCHEN" | "SHARED"
      item_status: "PENDING" | "PREPARING" | "READY" | "SERVED" | "CANCELLED"
      operating_mode: "CAFE" | "EVENT"
      order_channel:
        | "CAFE_AREA"
        | "BAR_AREA"
        | "TAKEOUT_COUNTER"
        | "GRAB_FOOD"
        | "FOODPANDA"
        | "OTHER_ONLINE"
      order_status:
        | "OPEN"
        | "IN_PREPARATION"
        | "READY_TO_SERVE"
        | "SERVED"
        | "COMPLETED"
        | "CANCELLED"
      order_type: "DINE_IN" | "TAKEOUT" | "ONLINE_DELIVERY"
      payment_method:
        | "CASH"
        | "CARD"
        | "DIGITAL_WALLET"
        | "GRAB_PAY_IN_APP"
        | "FOODPANDA_IN_APP"
        | "COMP"
      print_job_status: "PENDING" | "PRINTING" | "COMPLETED" | "FAILED"
      role:
        | "admin"
        | "cashier"
        | "waiter"
        | "station_bar"
        | "station_cafe"
        | "station_food"
        | "foh_runner"
        | "printer_station"
        | "accountant"
      station_target: "bar" | "kitchen"
      stock_movement_type:
        | "SALE_DEPLETION"
        | "RESTOCK_DELIVERY"
        | "SPOILAGE_WASTE"
        | "STOCKTAKE_ADJUST"
        | "CANCEL_RESTORE"
        | "MANUAL_ADJUST"
      tab_status: "OPEN" | "BILLED" | "CLOSED" | "CANCELLED"
      table_zone: "CAFE_AREA" | "BAR_AREA"
      waste_reason:
        | "DROPPED_SPILL"
        | "EXPIRED"
        | "PREPARATION_ERROR"
        | "CUSTOMER_RETURN"
        | "STAFF_TASTING"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      allergen: [
        "DAIRY",
        "GLUTEN",
        "PEANUTS",
        "TREE_NUTS",
        "SHELLFISH",
        "EGGS",
        "SOY",
        "FISH",
        "SESAME",
      ],
      cash_drawer_action_type: ["FLOAT", "CASH_IN", "CASH_OUT", "DROP", "SALE"],
      inventory_category: [
        "COFFEE_TEA",
        "DAIRY_PLANT",
        "SPIRITS_LIQUOR",
        "WINE_BEER",
        "SYRUPS_MIXERS",
        "KITCHEN_MEAT",
        "PRODUCE",
        "DRY_GOODS",
        "PACKAGING",
      ],
      inventory_department: ["BAR", "CAFE", "KITCHEN", "SHARED"],
      item_status: ["PENDING", "PREPARING", "READY", "SERVED", "CANCELLED"],
      operating_mode: ["CAFE", "EVENT"],
      order_channel: [
        "CAFE_AREA",
        "BAR_AREA",
        "TAKEOUT_COUNTER",
        "GRAB_FOOD",
        "FOODPANDA",
        "OTHER_ONLINE",
      ],
      order_status: [
        "OPEN",
        "IN_PREPARATION",
        "READY_TO_SERVE",
        "SERVED",
        "COMPLETED",
        "CANCELLED",
      ],
      order_type: ["DINE_IN", "TAKEOUT", "ONLINE_DELIVERY"],
      payment_method: [
        "CASH",
        "CARD",
        "DIGITAL_WALLET",
        "GRAB_PAY_IN_APP",
        "FOODPANDA_IN_APP",
        "COMP",
      ],
      print_job_status: ["PENDING", "PRINTING", "COMPLETED", "FAILED"],
      role: [
        "admin",
        "cashier",
        "waiter",
        "station_bar",
        "station_cafe",
        "station_food",
        "foh_runner",
        "printer_station",
        "accountant",
      ],
      station_target: ["bar", "kitchen"],
      stock_movement_type: [
        "SALE_DEPLETION",
        "RESTOCK_DELIVERY",
        "SPOILAGE_WASTE",
        "STOCKTAKE_ADJUST",
        "CANCEL_RESTORE",
        "MANUAL_ADJUST",
      ],
      tab_status: ["OPEN", "BILLED", "CLOSED", "CANCELLED"],
      table_zone: ["CAFE_AREA", "BAR_AREA"],
      waste_reason: [
        "DROPPED_SPILL",
        "EXPIRED",
        "PREPARATION_ERROR",
        "CUSTOMER_RETURN",
        "STAFF_TASTING",
      ],
    },
  },
} as const
