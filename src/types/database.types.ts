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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      branch_memberships: {
        Row: {
          branch_id: string
          created_at: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_memberships_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "branch_memberships_tenant_id_user_id_fkey"
            columns: ["tenant_id", "user_id"]
            isOneToOne: false
            referencedRelation: "tenant_members"
            referencedColumns: ["tenant_id", "user_id"]
          },
        ]
      }
      branch_stock: {
        Row: {
          branch_id: string
          product_id: string
          quantity: number
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          product_id: string
          quantity?: number
          tenant_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string
          product_id?: string
          quantity?: number
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branch_stock_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "branch_stock_tenant_id_product_id_fkey"
            columns: ["tenant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "inventory_products"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      branches: {
        Row: {
          address: string | null
          code: string
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          is_main: boolean
          name: string
          phone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          code: string
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_main?: boolean
          name: string
          phone?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          address?: string | null
          code?: string
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          is_main?: boolean
          name?: string
          phone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "branches_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      cash_sessions: {
        Row: {
          branch_id: string
          cash_expenses: number | null
          cash_refunds: number | null
          cash_sales: number | null
          closed_at: string | null
          closed_by: string | null
          closing_notes: string | null
          counted_cash: number | null
          created_at: string
          expected_cash: number | null
          id: string
          opened_at: string
          opened_by: string
          opening_float: number
          tenant_id: string
          variance: number | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          cash_expenses?: number | null
          cash_refunds?: number | null
          cash_sales?: number | null
          closed_at?: string | null
          closed_by?: string | null
          closing_notes?: string | null
          counted_cash?: number | null
          created_at?: string
          expected_cash?: number | null
          id?: string
          opened_at?: string
          opened_by: string
          opening_float?: number
          tenant_id: string
          variance?: number | null
        }
        Update: {
          branch_id?: string
          cash_expenses?: number | null
          cash_refunds?: number | null
          cash_sales?: number | null
          closed_at?: string | null
          closed_by?: string | null
          closing_notes?: string | null
          counted_cash?: number | null
          created_at?: string
          expected_cash?: number | null
          id?: string
          opened_at?: string
          opened_by?: string
          opening_float?: number
          tenant_id?: string
          variance?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "cash_sessions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cash_sessions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          notes: string | null
          phone: string
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          notes?: string | null
          phone: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          notes?: string | null
          phone?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          branch_id: string
          category: string
          created_at: string
          description: string
          expense_date: string
          id: string
          notes: string | null
          payment_method: string
          recorded_by: string
          reference: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          branch_id: string
          category: string
          created_at?: string
          description: string
          expense_date?: string
          id?: string
          notes?: string | null
          payment_method: string
          recorded_by: string
          reference?: string | null
          tenant_id: string
        }
        Update: {
          amount?: number
          branch_id?: string
          category?: string
          created_at?: string
          description?: string
          expense_date?: string
          id?: string
          notes?: string | null
          payment_method?: string
          recorded_by?: string
          reference?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      goods_receipt_items: {
        Row: {
          created_at: string
          discrepancy_note: string | null
          goods_receipt_id: string
          id: string
          product_id: string
          purchase_order_item_id: string
          quantity_received: number
          stock_movement_id: string
          tenant_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discrepancy_note?: string | null
          goods_receipt_id: string
          id?: string
          product_id: string
          purchase_order_item_id: string
          quantity_received: number
          stock_movement_id: string
          tenant_id: string
          unit_cost: number
        }
        Update: {
          created_at?: string
          discrepancy_note?: string | null
          goods_receipt_id?: string
          id?: string
          product_id?: string
          purchase_order_item_id?: string
          quantity_received?: number
          stock_movement_id?: string
          tenant_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "goods_receipt_items_stock_movement_id_fkey"
            columns: ["stock_movement_id"]
            isOneToOne: true
            referencedRelation: "stock_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "goods_receipt_items_tenant_id_goods_receipt_id_fkey"
            columns: ["tenant_id", "goods_receipt_id"]
            isOneToOne: false
            referencedRelation: "goods_receipts"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "goods_receipt_items_tenant_id_product_id_fkey"
            columns: ["tenant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "inventory_products"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "goods_receipt_items_tenant_id_purchase_order_item_id_fkey"
            columns: ["tenant_id", "purchase_order_item_id"]
            isOneToOne: false
            referencedRelation: "purchase_order_items"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      goods_receipts: {
        Row: {
          branch_id: string
          id: string
          notes: string | null
          purchase_order_id: string
          receipt_number: string
          received_at: string
          received_by: string
          supplier_invoice_reference: string | null
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          id?: string
          notes?: string | null
          purchase_order_id: string
          receipt_number: string
          received_at?: string
          received_by: string
          supplier_invoice_reference?: string | null
          tenant_id: string
        }
        Update: {
          branch_id?: string
          id?: string
          notes?: string | null
          purchase_order_id?: string
          receipt_number?: string
          received_at?: string
          received_by?: string
          supplier_invoice_reference?: string | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "goods_receipts_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "goods_receipts_tenant_id_purchase_order_id_fkey"
            columns: ["tenant_id", "purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      inventory_products: {
        Row: {
          barcode: string | null
          category: string | null
          cost_price: number
          created_at: string
          created_by: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          reorder_level: number
          selling_price: number
          sku: string
          tenant_id: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          barcode?: string | null
          category?: string | null
          cost_price?: number
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          reorder_level?: number
          selling_price?: number
          sku: string
          tenant_id: string
          unit?: string
          updated_at?: string
        }
        Update: {
          barcode?: string | null
          category?: string | null
          cost_price?: number
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          reorder_level?: number
          selling_price?: number
          sku?: string
          tenant_id?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_products_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_suppliers: {
        Row: {
          created_at: string
          email: string | null
          id: string
          is_active: boolean
          name: string
          notes: string | null
          payment_terms: string | null
          phone: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          id?: string
          is_active?: boolean
          name?: string
          notes?: string | null
          payment_terms?: string | null
          phone?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "inventory_suppliers_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      purchase_order_items: {
        Row: {
          created_at: string
          id: string
          line_total: number | null
          product_id: string
          purchase_order_id: string
          quantity_ordered: number
          quantity_received: number
          tenant_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total?: never
          product_id: string
          purchase_order_id: string
          quantity_ordered: number
          quantity_received?: number
          tenant_id: string
          unit_cost: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: never
          product_id?: string
          purchase_order_id?: string
          quantity_ordered?: number
          quantity_received?: number
          tenant_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "purchase_order_items_tenant_id_product_id_fkey"
            columns: ["tenant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "inventory_products"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "purchase_order_items_tenant_id_purchase_order_id_fkey"
            columns: ["tenant_id", "purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      purchase_orders: {
        Row: {
          branch_id: string
          created_at: string
          created_by: string
          id: string
          notes: string | null
          order_number: string
          status: string
          subtotal: number
          supplier_id: string
          supplier_reference: string | null
          tenant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          created_by: string
          id?: string
          notes?: string | null
          order_number: string
          status?: string
          subtotal?: number
          supplier_id: string
          supplier_reference?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          created_by?: string
          id?: string
          notes?: string | null
          order_number?: string
          status?: string
          subtotal?: number
          supplier_id?: string
          supplier_reference?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "purchase_orders_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "purchase_orders_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "purchase_orders_tenant_id_supplier_id_fkey"
            columns: ["tenant_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "inventory_suppliers"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      repair_ticket_events: {
        Row: {
          branch_id: string
          changed_by: string
          created_at: string
          from_status: string | null
          id: string
          note: string | null
          tenant_id: string
          ticket_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          changed_by: string
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          tenant_id: string
          ticket_id: string
          to_status: string
        }
        Update: {
          branch_id?: string
          changed_by?: string
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          tenant_id?: string
          ticket_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "repair_ticket_events_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "repair_ticket_events_tenant_id_ticket_id_fkey"
            columns: ["tenant_id", "ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      repair_ticket_parts: {
        Row: {
          added_by: string
          branch_id: string
          created_at: string
          id: string
          movement_id: string
          product_id: string
          quantity: number
          repair_ticket_id: string
          tenant_id: string
          unit_cost: number
        }
        ComputedFields: never
        Insert: {
          added_by: string
          branch_id: string
          created_at?: string
          id?: string
          movement_id: string
          product_id: string
          quantity: number
          repair_ticket_id: string
          tenant_id: string
          unit_cost: number
        }
        Update: {
          added_by?: string
          branch_id?: string
          created_at?: string
          id?: string
          movement_id?: string
          product_id?: string
          quantity?: number
          repair_ticket_id?: string
          tenant_id?: string
          unit_cost?: number
        }
        Relationships: [
          {
            foreignKeyName: "repair_ticket_parts_movement_id_fkey"
            columns: ["movement_id"]
            isOneToOne: true
            referencedRelation: "stock_movements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repair_ticket_parts_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "repair_ticket_parts_tenant_id_product_id_fkey"
            columns: ["tenant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "inventory_products"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "repair_ticket_parts_tenant_id_repair_ticket_id_fkey"
            columns: ["tenant_id", "repair_ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      repair_tickets: {
        Row: {
          accessories: string | null
          approval_method: string | null
          approval_note: string | null
          approved_at: string | null
          approved_by: string | null
          assigned_to: string | null
          branch_id: string
          brand: string | null
          collected_at: string | null
          created_at: string
          customer_id: string
          device_condition: string | null
          device_type: string
          diagnosis: string | null
          estimate_amount: number | null
          id: string
          model: string | null
          quality_check_notes: string | null
          quality_check_passed: boolean
          received_by: string
          reported_fault: string
          serial_or_imei: string | null
          status: string
          tenant_id: string
          ticket_number: string
          updated_at: string
          warranty_days: number
        }
        ComputedFields: never
        Insert: {
          accessories?: string | null
          approval_method?: string | null
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_to?: string | null
          branch_id: string
          brand?: string | null
          collected_at?: string | null
          created_at?: string
          customer_id: string
          device_condition?: string | null
          device_type: string
          diagnosis?: string | null
          estimate_amount?: number | null
          id?: string
          model?: string | null
          quality_check_notes?: string | null
          quality_check_passed?: boolean
          received_by: string
          reported_fault: string
          serial_or_imei?: string | null
          status?: string
          tenant_id: string
          ticket_number: string
          updated_at?: string
          warranty_days?: number
        }
        Update: {
          accessories?: string | null
          approval_method?: string | null
          approval_note?: string | null
          approved_at?: string | null
          approved_by?: string | null
          assigned_to?: string | null
          branch_id?: string
          brand?: string | null
          collected_at?: string | null
          created_at?: string
          customer_id?: string
          device_condition?: string | null
          device_type?: string
          diagnosis?: string | null
          estimate_amount?: number | null
          id?: string
          model?: string | null
          quality_check_notes?: string | null
          quality_check_passed?: boolean
          received_by?: string
          reported_fault?: string
          serial_or_imei?: string | null
          status?: string
          tenant_id?: string
          ticket_number?: string
          updated_at?: string
          warranty_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "repair_tickets_tenant_id_assigned_to_fkey"
            columns: ["tenant_id", "assigned_to"]
            isOneToOne: false
            referencedRelation: "tenant_members"
            referencedColumns: ["tenant_id", "user_id"]
          },
          {
            foreignKeyName: "repair_tickets_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "repair_tickets_tenant_id_customer_id_fkey"
            columns: ["tenant_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "repair_tickets_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          name_snapshot: string
          product_id: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          tenant_id: string
          unit_cost: number
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          name_snapshot: string
          product_id: string
          quantity: number
          sale_id: string
          sku_snapshot: string
          tenant_id: string
          unit_cost: number
          unit_price: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          name_snapshot?: string
          product_id?: string
          quantity?: number
          sale_id?: string
          sku_snapshot?: string
          tenant_id?: string
          unit_cost?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_items_tenant_id_product_id_fkey"
            columns: ["tenant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "inventory_products"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "sale_items_tenant_id_sale_id_fkey"
            columns: ["tenant_id", "sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      sale_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          method: string
          received_by: string
          reference: string | null
          sale_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          method: string
          received_by: string
          reference?: string | null
          sale_id: string
          tenant_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          method?: string
          received_by?: string
          reference?: string | null
          sale_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_payments_tenant_id_sale_id_fkey"
            columns: ["tenant_id", "sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      sale_return_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          quantity: number
          return_id: string
          sale_item_id: string
          tenant_id: string
          unit_refund_price: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          quantity: number
          return_id: string
          sale_item_id: string
          tenant_id: string
          unit_refund_price: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          quantity?: number
          return_id?: string
          sale_item_id?: string
          tenant_id?: string
          unit_refund_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "sale_return_items_sale_item_id_fkey"
            columns: ["sale_item_id"]
            isOneToOne: false
            referencedRelation: "sale_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_return_items_tenant_id_return_id_fkey"
            columns: ["tenant_id", "return_id"]
            isOneToOne: false
            referencedRelation: "sale_returns"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      sale_returns: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          processed_by: string
          reason: string
          refund_amount: number
          refund_method: string | null
          refund_reference: string | null
          restock: boolean
          return_number: string
          sale_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          processed_by: string
          reason: string
          refund_amount?: number
          refund_method?: string | null
          refund_reference?: string | null
          restock?: boolean
          return_number: string
          sale_id: string
          tenant_id: string
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          processed_by?: string
          reason?: string
          refund_amount?: number
          refund_method?: string | null
          refund_reference?: string | null
          restock?: boolean
          return_number?: string
          sale_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "sale_returns_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "sale_returns_tenant_id_sale_id_fkey"
            columns: ["tenant_id", "sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      sales: {
        Row: {
          amount_paid: number
          branch_id: string
          created_at: string
          customer_id: string | null
          discount_amount: number
          id: string
          payment_status: string
          receipt_number: string
          sold_by: string
          status: string
          subtotal: number
          tenant_id: string
          total_amount: number
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number
          branch_id: string
          created_at?: string
          customer_id?: string | null
          discount_amount?: number
          id?: string
          payment_status: string
          receipt_number: string
          sold_by: string
          status?: string
          subtotal: number
          tenant_id: string
          total_amount: number
        }
        Update: {
          amount_paid?: number
          branch_id?: string
          created_at?: string
          customer_id?: string | null
          discount_amount?: number
          id?: string
          payment_status?: string
          receipt_number?: string
          sold_by?: string
          status?: string
          subtotal?: number
          tenant_id?: string
          total_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "sales_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "sales_tenant_id_customer_id_fkey"
            columns: ["tenant_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "sales_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      stock_movements: {
        Row: {
          branch_id: string
          created_at: string
          id: string
          movement_type: string
          notes: string | null
          performed_by: string
          product_id: string
          quantity_delta: number
          reference: string | null
          repair_ticket_id: string | null
          sale_id: string | null
          sale_return_id: string | null
          tenant_id: string
          transfer_id: string | null
          unit_cost: number | null
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          created_at?: string
          id?: string
          movement_type: string
          notes?: string | null
          performed_by: string
          product_id: string
          quantity_delta: number
          reference?: string | null
          repair_ticket_id?: string | null
          sale_id?: string | null
          sale_return_id?: string | null
          tenant_id: string
          transfer_id?: string | null
          unit_cost?: number | null
        }
        Update: {
          branch_id?: string
          created_at?: string
          id?: string
          movement_type?: string
          notes?: string | null
          performed_by?: string
          product_id?: string
          quantity_delta?: number
          reference?: string | null
          repair_ticket_id?: string | null
          sale_id?: string | null
          sale_return_id?: string | null
          tenant_id?: string
          transfer_id?: string | null
          unit_cost?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_sale_id_fkey"
            columns: ["tenant_id", "sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "stock_movements_sale_return_id_fkey"
            columns: ["sale_return_id"]
            isOneToOne: false
            referencedRelation: "sale_returns"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_product_id_fkey"
            columns: ["tenant_id", "product_id"]
            isOneToOne: false
            referencedRelation: "inventory_products"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "stock_movements_tenant_id_repair_ticket_id_fkey"
            columns: ["tenant_id", "repair_ticket_id"]
            isOneToOne: false
            referencedRelation: "repair_tickets"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      supplier_ledger_entries: {
        Row: {
          branch_id: string | null
          created_at: string
          created_by: string
          credit: number
          debit: number
          entry_type: string
          goods_receipt_id: string | null
          id: string
          notes: string | null
          payment_method: string | null
          purchase_order_id: string | null
          reference: string | null
          supplier_id: string
          tenant_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          created_by: string
          credit?: number
          debit?: number
          entry_type: string
          goods_receipt_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          purchase_order_id?: string | null
          reference?: string | null
          supplier_id: string
          tenant_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          created_by?: string
          credit?: number
          debit?: number
          entry_type?: string
          goods_receipt_id?: string | null
          id?: string
          notes?: string | null
          payment_method?: string | null
          purchase_order_id?: string | null
          reference?: string | null
          supplier_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "supplier_ledger_entries_tenant_id_branch_id_fkey"
            columns: ["tenant_id", "branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "supplier_ledger_entries_tenant_id_goods_receipt_id_fkey"
            columns: ["tenant_id", "goods_receipt_id"]
            isOneToOne: false
            referencedRelation: "goods_receipts"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "supplier_ledger_entries_tenant_id_purchase_order_id_fkey"
            columns: ["tenant_id", "purchase_order_id"]
            isOneToOne: false
            referencedRelation: "purchase_orders"
            referencedColumns: ["tenant_id", "id"]
          },
          {
            foreignKeyName: "supplier_ledger_entries_tenant_id_supplier_id_fkey"
            columns: ["tenant_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "inventory_suppliers"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
      tenant_members: {
        Row: {
          created_at: string
          invited_by: string | null
          joined_at: string | null
          role: string
          status: string
          tenant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          invited_by?: string | null
          joined_at?: string | null
          role: string
          status?: string
          tenant_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          invited_by?: string | null
          joined_at?: string | null
          role?: string
          status?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          plan_code: string
          slug: string
          status: string
          trial_ends_at: string
          trial_started_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          plan_code?: string
          slug: string
          status?: string
          trial_ends_at?: string
          trial_started_at?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          plan_code?: string
          slug?: string
          status?: string
          trial_ends_at?: string
          trial_started_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      supplier_balances: {
        Row: {
          outstanding_balance: number | null
          supplier_id: string | null
          tenant_id: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "supplier_ledger_entries_tenant_id_supplier_id_fkey"
            columns: ["tenant_id", "supplier_id"]
            isOneToOne: false
            referencedRelation: "inventory_suppliers"
            referencedColumns: ["tenant_id", "id"]
          },
        ]
      }
    }
    Functions: {
      allocate_repair_part: {
        Args: {
          p_branch_id: string
          p_product_id: string
          p_quantity: number
          p_tenant_id: string
          p_ticket_id: string
        }
        Returns: string
      }
      close_repairdesk_cash_session: {
        Args: {
          p_counted_cash: number
          p_notes?: string
          p_session_id: string
          p_tenant_id: string
        }
        Returns: {
          cash_expenses: number
          cash_refunds: number
          cash_sales: number
          counted_cash: number
          expected_cash: number
          session_id: string
          variance: number
        }[]
      }
      create_repair_ticket: {
        Args: {
          p_accessories?: string
          p_branch_id: string
          p_brand: string
          p_customer_name: string
          p_customer_phone: string
          p_device_condition?: string
          p_device_type: string
          p_model: string
          p_reported_fault: string
          p_serial_or_imei: string
          p_tenant_id: string
        }
        Returns: string
      }
      create_repairdesk_purchase_order: {
        Args: {
          p_branch_id: string
          p_items: Json
          p_notes?: string
          p_supplier_id: string
          p_supplier_reference?: string
          p_tenant_id: string
        }
        Returns: string
      }
      create_repairdesk_sale: {
        Args: {
          p_branch_id: string
          p_customer_id: string
          p_discount?: number
          p_items: Json
          p_payments: Json
          p_tenant_id: string
        }
        Returns: string
      }
      create_repairdesk_tenant: {
        Args: { p_main_branch_name?: string; p_name: string; p_slug: string }
        Returns: string
      }
      open_repairdesk_cash_session: {
        Args: {
          p_branch_id: string
          p_opening_float?: number
          p_tenant_id: string
        }
        Returns: string
      }
      receive_repairdesk_purchase: {
        Args: {
          p_items: Json
          p_notes?: string
          p_purchase_order_id: string
          p_supplier_invoice_reference?: string
          p_tenant_id: string
        }
        Returns: string
      }
      record_repairdesk_expense: {
        Args: {
          p_amount: number
          p_branch_id: string
          p_category: string
          p_description: string
          p_expense_date?: string
          p_method: string
          p_notes?: string
          p_reference?: string
          p_tenant_id: string
        }
        Returns: string
      }
      record_repairdesk_sale_payment: {
        Args: {
          p_amount: number
          p_method: string
          p_reference?: string
          p_sale_id: string
          p_tenant_id: string
        }
        Returns: string
      }
      record_repairdesk_sale_return: {
        Args: {
          p_items: Json
          p_reason: string
          p_refund_amount?: number
          p_refund_method?: string
          p_refund_reference?: string
          p_restock?: boolean
          p_sale_id: string
          p_tenant_id: string
        }
        Returns: string
      }
      record_repairdesk_supplier_payment: {
        Args: {
          p_amount: number
          p_branch_id: string
          p_method: string
          p_notes?: string
          p_reference?: string
          p_supplier_id: string
          p_tenant_id: string
        }
        Returns: string
      }
      record_stock_movement: {
        Args: {
          p_branch_id: string
          p_movement_type: string
          p_notes?: string
          p_product_id: string
          p_quantity: number
          p_reference?: string
          p_tenant_id: string
          p_unit_cost?: number
        }
        Returns: string
      }
      transfer_branch_stock: {
        Args: {
          p_from_branch_id: string
          p_notes?: string
          p_product_id: string
          p_quantity: number
          p_tenant_id: string
          p_to_branch_id: string
        }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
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
  public: {
    Enums: {},
  },
} as const
