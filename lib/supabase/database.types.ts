export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          entity_id: string | null
          entity_type: string
          id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type: string
          id?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          entity_id?: string | null
          entity_type?: string
          id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_workspace_id_actor_id_fkey"
            columns: ["workspace_id", "actor_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "audit_logs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string
          archived_at: string | null
          created_at: string
          created_by: string
          id: string
          mobile: string
          name: string
          notes: string
          updated_at: string
          visibility: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          archived_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          mobile: string
          name: string
          notes?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        Update: {
          address?: string
          archived_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          mobile?: string
          name?: string
          notes?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customers_workspace_id_created_by_fkey"
            columns: ["workspace_id", "created_by"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "customers_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          byte_size: number
          created_at: string
          created_by: string
          customer_id: string | null
          file_name: string
          id: string
          media_type: string
          object_path: string
          updated_at: string
          visibility: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          byte_size: number
          created_at?: string
          created_by: string
          customer_id?: string | null
          file_name: string
          id?: string
          media_type: string
          object_path: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        Update: {
          byte_size?: number
          created_at?: string
          created_by?: string
          customer_id?: string | null
          file_name?: string
          id?: string
          media_type?: string
          object_path?: string
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documents_workspace_id_created_by_fkey"
            columns: ["workspace_id", "created_by"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "documents_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "documents_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      fund_allocations: {
        Row: {
          amount: number
          created_at: string
          destination_loan_id: string
          id: string
          source_loan_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          destination_loan_id: string
          id?: string
          source_loan_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          destination_loan_id?: string
          id?: string
          source_loan_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fund_allocations_workspace_id_destination_loan_id_fkey"
            columns: ["workspace_id", "destination_loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "fund_allocations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fund_allocations_workspace_id_source_loan_id_fkey"
            columns: ["workspace_id", "source_loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      interest_accruals: {
        Row: {
          amount: number
          created_at: string
          id: string
          loan_id: string
          period_end: string
          period_start: string
          term_id: string
          transaction_id: string | null
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          loan_id: string
          period_end: string
          period_start: string
          term_id: string
          transaction_id?: string | null
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          loan_id?: string
          period_end?: string
          period_start?: string
          term_id?: string
          transaction_id?: string | null
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interest_accruals_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interest_accruals_workspace_id_loan_id_term_id_fkey"
            columns: ["workspace_id", "loan_id", "term_id"]
            isOneToOne: false
            referencedRelation: "loan_terms"
            referencedColumns: ["workspace_id", "loan_id", "id"]
          },
          {
            foreignKeyName: "interest_accruals_workspace_id_loan_id_transaction_id_fkey"
            columns: ["workspace_id", "loan_id", "transaction_id"]
            isOneToOne: true
            referencedRelation: "transactions"
            referencedColumns: ["workspace_id", "loan_id", "id"]
          },
        ]
      }
      loan_terms: {
        Row: {
          created_at: string
          effective_on: string
          id: string
          loan_id: string
          method: Database["public"]["Enums"]["interest_method"]
          period: Database["public"]["Enums"]["interest_period"]
          rate: number
          updated_at: string
          version: number
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          effective_on: string
          id?: string
          loan_id: string
          method: Database["public"]["Enums"]["interest_method"]
          period: Database["public"]["Enums"]["interest_period"]
          rate: number
          updated_at?: string
          version: number
          workspace_id: string
        }
        Update: {
          created_at?: string
          effective_on?: string
          id?: string
          loan_id?: string
          method?: Database["public"]["Enums"]["interest_method"]
          period?: Database["public"]["Enums"]["interest_period"]
          rate?: number
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loan_terms_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "loan_terms_workspace_id_loan_id_fkey"
            columns: ["workspace_id", "loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      loans: {
        Row: {
          created_at: string
          created_by: string
          customer_id: string
          direction: Database["public"]["Enums"]["loan_direction"]
          due_date: string
          id: string
          notes: string
          principal: number
          start_date: string
          status: Database["public"]["Enums"]["loan_status"]
          updated_at: string
          visibility: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          customer_id: string
          direction: Database["public"]["Enums"]["loan_direction"]
          due_date: string
          id?: string
          notes?: string
          principal: number
          start_date: string
          status?: Database["public"]["Enums"]["loan_status"]
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          customer_id?: string
          direction?: Database["public"]["Enums"]["loan_direction"]
          due_date?: string
          id?: string
          notes?: string
          principal?: number
          start_date?: string
          status?: Database["public"]["Enums"]["loan_status"]
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "loans_workspace_id_created_by_fkey"
            columns: ["workspace_id", "created_by"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "loans_workspace_id_customer_id_fkey"
            columns: ["workspace_id", "customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "loans_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          created_at: string
          id: string
          in_app_enabled: boolean
          push_enabled: boolean
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          in_app_enabled?: boolean
          push_enabled?: boolean
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          in_app_enabled?: boolean
          push_enabled?: boolean
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_workspace_id_user_id_fkey"
            columns: ["workspace_id", "user_id"]
            isOneToOne: true
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string
          created_at: string
          dedupe_key: string
          id: string
          read_at: string | null
          reminder_id: string | null
          title: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          created_at?: string
          dedupe_key: string
          id?: string
          read_at?: string | null
          reminder_id?: string | null
          title: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          body?: string
          created_at?: string
          dedupe_key?: string
          id?: string
          read_at?: string | null
          reminder_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_workspace_id_user_id_fkey"
            columns: ["workspace_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "notifications_workspace_id_user_id_reminder_id_fkey"
            columns: ["workspace_id", "user_id", "reminder_id"]
            isOneToOne: false
            referencedRelation: "reminders"
            referencedColumns: ["workspace_id", "user_id", "id"]
          },
        ]
      }
      payment_allocations: {
        Row: {
          amount: number
          component: string
          created_at: string
          id: string
          loan_id: string
          transaction_id: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          component: string
          created_at?: string
          id?: string
          loan_id: string
          transaction_id: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          amount?: number
          component?: string
          created_at?: string
          id?: string
          loan_id?: string
          transaction_id?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payment_allocations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payment_allocations_workspace_id_loan_id_transaction_id_fkey"
            columns: ["workspace_id", "loan_id", "transaction_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["workspace_id", "loan_id", "id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth_secret: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          revoked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth_secret: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          revoked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          auth_secret?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          revoked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      reminders: {
        Row: {
          created_at: string
          enabled: boolean
          id: string
          loan_id: string | null
          next_run_at: string
          recurrence_rule: string | null
          title: string
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          id?: string
          loan_id?: string | null
          next_run_at: string
          recurrence_rule?: string | null
          title: string
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          id?: string
          loan_id?: string | null
          next_run_at?: string
          recurrence_rule?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminders_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reminders_workspace_id_loan_id_fkey"
            columns: ["workspace_id", "loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "reminders_workspace_id_user_id_fkey"
            columns: ["workspace_id", "user_id"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      repayment_schedules: {
        Row: {
          created_at: string
          due_on: string
          id: string
          installment_no: number
          interest_due: number
          loan_id: string
          principal_due: number
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_on: string
          id?: string
          installment_no: number
          interest_due?: number
          loan_id: string
          principal_due?: number
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          due_on?: string
          id?: string
          installment_no?: number
          interest_due?: number
          loan_id?: string
          principal_due?: number
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "repayment_schedules_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "repayment_schedules_workspace_id_loan_id_fkey"
            columns: ["workspace_id", "loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["workspace_id", "id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          created_at: string
          created_by: string
          effective_on: string
          id: string
          idempotency_key: string
          kind: Database["public"]["Enums"]["transaction_kind"]
          loan_id: string
          method: Database["public"]["Enums"]["payment_method"] | null
          reference: string | null
          reverses_id: string | null
          voided_at: string | null
          updated_at: string
          visibility: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          created_by: string
          effective_on: string
          id?: string
          idempotency_key: string
          kind: Database["public"]["Enums"]["transaction_kind"]
          loan_id: string
          method?: Database["public"]["Enums"]["payment_method"] | null
          reference?: string | null
          reverses_id?: string | null
          voided_at?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          created_by?: string
          effective_on?: string
          id?: string
          idempotency_key?: string
          kind?: Database["public"]["Enums"]["transaction_kind"]
          loan_id?: string
          method?: Database["public"]["Enums"]["payment_method"] | null
          reference?: string | null
          reverses_id?: string | null
          voided_at?: string | null
          updated_at?: string
          visibility?: Database["public"]["Enums"]["record_visibility"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_workspace_id_created_by_fkey"
            columns: ["workspace_id", "created_by"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
          {
            foreignKeyName: "transactions_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_workspace_id_loan_id_fkey"
            columns: ["workspace_id", "loan_id"]
            isOneToOne: false
            referencedRelation: "loans"
            referencedColumns: ["workspace_id", "id"]
          },
          {
            foreignKeyName: "transactions_workspace_id_loan_id_reverses_id_fkey"
            columns: ["workspace_id", "loan_id", "reverses_id"]
            isOneToOne: false
            referencedRelation: "transactions"
            referencedColumns: ["workspace_id", "loan_id", "id"]
          },
        ]
      }
      workspace_invitations: {
        Row: {
          accepted_at: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          invited_by: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["workspace_role"]
          token_hash: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          invited_by: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["workspace_role"]
          token_hash: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          accepted_at?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          invited_by?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["workspace_role"]
          token_hash?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_invitations_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_invitations_workspace_id_invited_by_fkey"
            columns: ["workspace_id", "invited_by"]
            isOneToOne: false
            referencedRelation: "workspace_members"
            referencedColumns: ["workspace_id", "user_id"]
          },
        ]
      }
      workspace_members: {
        Row: {
          created_at: string
          id: string
          revoked_at: string | null
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at: string
          user_id: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          revoked_at?: string | null
          role: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          revoked_at?: string | null
          role?: Database["public"]["Enums"]["workspace_role"]
          updated_at?: string
          user_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workspace_members_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspace_settings: {
        Row: {
          contact_details: string | null
          created_at: string
          currency: string
          id: string
          timezone: string
          updated_at: string
          workspace_id: string
        }
        ComputedFields: never
        Insert: {
          contact_details?: string | null
          created_at?: string
          currency?: string
          id?: string
          timezone?: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          contact_details?: string | null
          created_at?: string
          currency?: string
          id?: string
          timezone?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspace_settings_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: true
            referencedRelation: "workspaces"
            referencedColumns: ["id"]
          },
        ]
      }
      workspaces: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "workspaces_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      remove_workspace_record: {
        Args: { p_workspace: string; p_table: string; p_id: string }
        Returns: string
      }
      get_my_login_username: { Args: Record<PropertyKey, never>; Returns: string | null }
      set_my_login_username: { Args: { p_username: string }; Returns: string }
      record_workspace_loan: {
        Args: {
          p_workspace: string
          p_id: string
          p_customer: string
          p_direction: Database["public"]["Enums"]["loan_direction"]
          p_amount: string
          p_rate: string
          p_period: Database["public"]["Enums"]["interest_period"]
          p_method: Database["public"]["Enums"]["interest_method"]
          p_start: string
          p_due: string
          p_notes: string
          p_visibility: Database["public"]["Enums"]["record_visibility"]
        }
        Returns: string
      }
      record_workspace_payment: {
        Args: {
          p_workspace: string
          p_id: string
          p_loan: string
          p_component: string
          p_amount: string
          p_paid_on: string
          p_method: Database["public"]["Enums"]["payment_method"]
          p_visibility: Database["public"]["Enums"]["record_visibility"]
        }
        Returns: string
      }
      accept_workspace_invitation: { Args: { invite_hash: string }; Returns: string }
      create_workspace: { Args: { workspace_name: string }; Returns: string }
      create_workspace_invitation: {
        Args: {
          invite_email: string
          invite_hash: string
          invite_role: Database["public"]["Enums"]["workspace_role"]
          target_workspace: string
        }
        Returns: string
      }
      save_profile: { Args: { profile_name: string }; Returns: string }
    }
    Enums: {
      interest_method: "simple" | "compound"
      interest_period: "daily" | "monthly" | "yearly"
      loan_direction: "given" | "taken"
      loan_status: "active" | "settled" | "cancelled"
      payment_method: "cash" | "upi" | "bank_transfer" | "cheque" | "other"
      record_visibility: "shared" | "private"
      transaction_kind:
        | "money_given"
        | "money_taken"
        | "repayment_received"
        | "repayment_paid"
        | "interest_accrual"
        | "adjustment"
        | "settlement"
        | "reversal"
      workspace_role:
        | "business_owner"
        | "manager"
        | "accountant"
        | "staff"
        | "viewer"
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
    Enums: {
      interest_method: ["simple", "compound"],
      interest_period: ["daily", "monthly", "yearly"],
      loan_direction: ["given", "taken"],
      loan_status: ["active", "settled", "cancelled"],
      payment_method: ["cash", "upi", "bank_transfer", "cheque", "other"],
      record_visibility: ["shared", "private"],
      transaction_kind: [
        "money_given",
        "money_taken",
        "repayment_received",
        "repayment_paid",
        "interest_accrual",
        "adjustment",
        "settlement",
        "reversal",
      ],
      workspace_role: [
        "business_owner",
        "manager",
        "accountant",
        "staff",
        "viewer",
      ],
    },
  },
} as const
