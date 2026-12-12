// Generated from the Spark RepairDesk Supabase project.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; display_name: string | null; phone: string | null; created_at: string; updated_at: string };
        Insert: { id: string; display_name?: string | null; phone?: string | null; created_at?: string; updated_at?: string };
        Update: { id?: string; display_name?: string | null; phone?: string | null; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      tenants: {
        Row: { id: string; name: string; slug: string; status: string; plan_code: string; trial_started_at: string; trial_ends_at: string; created_by: string; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; slug: string; status?: string; plan_code?: string; trial_started_at?: string; trial_ends_at?: string; created_by: string; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; slug?: string; status?: string; plan_code?: string; trial_started_at?: string; trial_ends_at?: string; created_by?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      tenant_members: {
        Row: { tenant_id: string; user_id: string; role: string; status: string; invited_by: string | null; joined_at: string | null; created_at: string };
        Insert: { tenant_id: string; user_id: string; role: string; status?: string; invited_by?: string | null; joined_at?: string | null; created_at?: string };
        Update: { tenant_id?: string; user_id?: string; role?: string; status?: string; invited_by?: string | null; joined_at?: string | null; created_at?: string };
        Relationships: [];
      };
      branches: {
        Row: { id: string; tenant_id: string; name: string; code: string; phone: string | null; email: string | null; address: string | null; is_main: boolean; is_active: boolean; created_at: string; updated_at: string };
        Insert: { id?: string; tenant_id: string; name: string; code: string; phone?: string | null; email?: string | null; address?: string | null; is_main?: boolean; is_active?: boolean; created_at?: string; updated_at?: string };
        Update: { id?: string; tenant_id?: string; name?: string; code?: string; phone?: string | null; email?: string | null; address?: string | null; is_main?: boolean; is_active?: boolean; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      branch_memberships: {
        Row: { tenant_id: string; branch_id: string; user_id: string; created_at: string };
        Insert: { tenant_id: string; branch_id: string; user_id: string; created_at?: string };
        Update: { tenant_id?: string; branch_id?: string; user_id?: string; created_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      create_repairdesk_tenant: { Args: { p_name: string; p_slug: string; p_main_branch_name?: string }; Returns: string };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
