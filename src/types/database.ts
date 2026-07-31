export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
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
      archive_access: {
        Row: {
          couple_id: string
          created_at: string
          deleted_at: string | null
          user_id: string
        }
        Insert: {
          couple_id: string
          created_at?: string
          deleted_at?: string | null
          user_id: string
        }
        Update: {
          couple_id?: string
          created_at?: string
          deleted_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "archive_access_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      calendar_connections: {
        Row: {
          account_label: string | null
          connected_at: string | null
          provider: string
          status: Database["public"]["Enums"]["calendar_connection_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          account_label?: string | null
          connected_at?: string | null
          provider: string
          status?: Database["public"]["Enums"]["calendar_connection_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          account_label?: string | null
          connected_at?: string | null
          provider?: string
          status?: Database["public"]["Enums"]["calendar_connection_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      calendar_exports: {
        Row: {
          created_at: string
          error_code: string | null
          exported_at: string | null
          exported_version: number | null
          external_event_id: string | null
          id: string
          item_id: string
          status: Database["public"]["Enums"]["calendar_export_status"]
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          error_code?: string | null
          exported_at?: string | null
          exported_version?: number | null
          external_event_id?: string | null
          id?: string
          item_id: string
          status?: Database["public"]["Enums"]["calendar_export_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          error_code?: string | null
          exported_at?: string | null
          exported_version?: number | null
          external_event_id?: string | null
          id?: string
          item_id?: string
          status?: Database["public"]["Enums"]["calendar_export_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "calendar_exports_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "relationship_items"
            referencedColumns: ["id"]
          },
        ]
      }
      check_in_responses: {
        Row: {
          author_id: string
          check_in_id: string
          felt_good: string
          needs_attention: string
          next_week: string
          submitted_at: string | null
          updated_at: string
          version: number
        }
        Insert: {
          author_id: string
          check_in_id: string
          felt_good: string
          needs_attention: string
          next_week: string
          submitted_at?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          author_id?: string
          check_in_id?: string
          felt_good?: string
          needs_attention?: string
          next_week?: string
          submitted_at?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "check_in_responses_check_in_id_fkey"
            columns: ["check_in_id"]
            isOneToOne: false
            referencedRelation: "check_ins"
            referencedColumns: ["id"]
          },
        ]
      }
      check_ins: {
        Row: {
          created_at: string
          id: string
          next_step: string | null
          next_step_completed_at: string | null
          revealed_at: string | null
          status: Database["public"]["Enums"]["check_in_status"]
          updated_at: string
          version: number
          week_of: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          id: string
          next_step?: string | null
          next_step_completed_at?: string | null
          revealed_at?: string | null
          status?: Database["public"]["Enums"]["check_in_status"]
          updated_at?: string
          version?: number
          week_of: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          id?: string
          next_step?: string | null
          next_step_completed_at?: string | null
          revealed_at?: string | null
          status?: Database["public"]["Enums"]["check_in_status"]
          updated_at?: string
          version?: number
          week_of?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "check_ins_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_consents: {
        Row: {
          accepted_at: string
          created_at: string
          policy_version: string
          provider: string
          revoked_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          accepted_at: string
          created_at?: string
          policy_version: string
          provider: string
          revoked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          accepted_at?: string
          created_at?: string
          policy_version?: string
          provider?: string
          revoked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coach_message_attachments: {
        Row: {
          created_at: string
          id: string
          message_id: string
          owner_id: string
          snapshot_text: string
          snapshot_title: string
          source_record_id: string | null
          source_type: Database["public"]["Enums"]["letter_memory_source"]
        }
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          owner_id: string
          snapshot_text: string
          snapshot_title: string
          source_record_id?: string | null
          source_type: Database["public"]["Enums"]["letter_memory_source"]
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          owner_id?: string
          snapshot_text?: string
          snapshot_title?: string
          source_record_id?: string | null
          source_type?: Database["public"]["Enums"]["letter_memory_source"]
        }
        Relationships: [
          {
            foreignKeyName: "coach_message_attachments_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "coach_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_messages: {
        Row: {
          client_idempotency_key: string | null
          content: string
          created_at: string
          error_code: string | null
          id: string
          owner_id: string
          risk_level: string | null
          role: Database["public"]["Enums"]["coach_message_role"]
          status: Database["public"]["Enums"]["coach_message_status"]
          thread_id: string
        }
        Insert: {
          client_idempotency_key?: string | null
          content?: string
          created_at?: string
          error_code?: string | null
          id: string
          owner_id: string
          risk_level?: string | null
          role: Database["public"]["Enums"]["coach_message_role"]
          status: Database["public"]["Enums"]["coach_message_status"]
          thread_id: string
        }
        Update: {
          client_idempotency_key?: string | null
          content?: string
          created_at?: string
          error_code?: string | null
          id?: string
          owner_id?: string
          risk_level?: string | null
          role?: Database["public"]["Enums"]["coach_message_role"]
          status?: Database["public"]["Enums"]["coach_message_status"]
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "coach_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      coach_threads: {
        Row: {
          created_at: string
          deleted_at: string | null
          id: string
          mode: Database["public"]["Enums"]["coach_mode"]
          owner_id: string
          title: string
          updated_at: string
          workspace_id: string
        }
        Insert: {
          created_at?: string
          deleted_at?: string | null
          id: string
          mode: Database["public"]["Enums"]["coach_mode"]
          owner_id: string
          title: string
          updated_at?: string
          workspace_id: string
        }
        Update: {
          created_at?: string
          deleted_at?: string | null
          id?: string
          mode?: Database["public"]["Enums"]["coach_mode"]
          owner_id?: string
          title?: string
          updated_at?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "coach_threads_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couple_members: {
        Row: {
          couple_id: string
          display_name_snapshot: string | null
          joined_at: string
          left_at: string | null
          user_id: string
        }
        Insert: {
          couple_id: string
          display_name_snapshot?: string | null
          joined_at?: string
          left_at?: string | null
          user_id: string
        }
        Update: {
          couple_id?: string
          display_name_snapshot?: string | null
          joined_at?: string
          left_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "couple_members_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      couples: {
        Row: {
          archived_at: string | null
          created_at: string
          created_by: string
          id: string
          name: string
          status: Database["public"]["Enums"]["workspace_status"]
          updated_at: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["workspace_status"]
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          status?: Database["public"]["Enums"]["workspace_status"]
          updated_at?: string
        }
        Relationships: []
      }
      daily_reflections: {
        Row: {
          author_id: string
          created_at: string
          deleted_at: string | null
          feeling: string | null
          felt_good: string
          id: string
          needs_attention: string
          next_intention: string
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          author_id: string
          created_at?: string
          deleted_at?: string | null
          feeling?: string | null
          felt_good?: string
          id: string
          needs_attention?: string
          next_intention?: string
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          deleted_at?: string | null
          feeling?: string | null
          felt_good?: string
          id?: string
          needs_attention?: string
          next_intention?: string
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "daily_reflections_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      deletion_tombstones: {
        Row: {
          deleted_at: string
          deleted_by: string
          id: string
          table_name: string
          workspace_id: string
        }
        Insert: {
          deleted_at?: string
          deleted_by: string
          id: string
          table_name: string
          workspace_id: string
        }
        Update: {
          deleted_at?: string
          deleted_by?: string
          id?: string
          table_name?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "deletion_tombstones_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      device_push_tokens: {
        Row: {
          created_at: string
          enabled: boolean
          expo_push_token: string
          id: string
          platform: string
          timezone: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          expo_push_token: string
          id?: string
          platform: string
          timezone: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          expo_push_token?: string
          id?: string
          platform?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      idempotency_keys: {
        Row: {
          created_at: string
          key: string
          operation: string
          response: Json | null
          user_id: string
        }
        Insert: {
          created_at?: string
          key: string
          operation: string
          response?: Json | null
          user_id: string
        }
        Update: {
          created_at?: string
          key?: string
          operation?: string
          response?: Json | null
          user_id?: string
        }
        Relationships: []
      }
      invitations: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          couple_id: string
          created_at: string
          created_by: string
          expires_at: string
          id: string
          revoked_at: string | null
          token_hash: string
        }
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          couple_id: string
          created_at?: string
          created_by: string
          expires_at: string
          id?: string
          revoked_at?: string | null
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          couple_id?: string
          created_at?: string
          created_by?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitations_couple_id_fkey"
            columns: ["couple_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_attachments: {
        Row: {
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["letter_attachment_kind"]
          letter_id: string
          memory_source:
            | Database["public"]["Enums"]["letter_memory_source"]
            | null
          snapshot_text: string | null
          snapshot_title: string | null
          source_record_id: string | null
          storage_path: string | null
        }
        Insert: {
          created_at?: string
          id: string
          kind: Database["public"]["Enums"]["letter_attachment_kind"]
          letter_id: string
          memory_source?:
            | Database["public"]["Enums"]["letter_memory_source"]
            | null
          snapshot_text?: string | null
          snapshot_title?: string | null
          source_record_id?: string | null
          storage_path?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["letter_attachment_kind"]
          letter_id?: string
          memory_source?:
            | Database["public"]["Enums"]["letter_memory_source"]
            | null
          snapshot_text?: string | null
          snapshot_title?: string | null
          source_record_id?: string | null
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "letter_attachments_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "letters"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_member_state: {
        Row: {
          archived_at: string | null
          created_at: string
          letter_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          created_at?: string
          letter_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          created_at?: string
          letter_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "letter_member_state_letter_id_fkey"
            columns: ["letter_id"]
            isOneToOne: false
            referencedRelation: "letters"
            referencedColumns: ["id"]
          },
        ]
      }
      letters: {
        Row: {
          author_id: string
          body: string
          cancelled_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          recipient_id: string
          scheduled_for: string | null
          scheduled_timezone: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["letter_status"]
          subject: string | null
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          author_id: string
          body?: string
          cancelled_at?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_at?: string | null
          id: string
          read_at?: string | null
          recipient_id: string
          scheduled_for?: string | null
          scheduled_timezone?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["letter_status"]
          subject?: string | null
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          author_id?: string
          body?: string
          cancelled_at?: string | null
          created_at?: string
          deleted_at?: string | null
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          recipient_id?: string
          scheduled_for?: string | null
          scheduled_timezone?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["letter_status"]
          subject?: string | null
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "letters_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_jobs: {
        Row: {
          attempts: number
          available_at: string
          category: string
          created_at: string
          delivered_at: string | null
          destination: string
          id: string
          opaque_record_id: string | null
          processing_at: string | null
          recipient_id: string
          workspace_id: string
        }
        Insert: {
          attempts?: number
          available_at?: string
          category: string
          created_at?: string
          delivered_at?: string | null
          destination: string
          id?: string
          opaque_record_id?: string | null
          processing_at?: string | null
          recipient_id: string
          workspace_id: string
        }
        Update: {
          attempts?: number
          available_at?: string
          category?: string
          created_at?: string
          delivered_at?: string | null
          destination?: string
          id?: string
          opaque_record_id?: string | null
          processing_at?: string | null
          recipient_id?: string
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_jobs_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          display_name: string
          favorites: string[]
          id: string
          important_people: string[]
          preferences: string[]
          preferred_support: string[]
          stressors: string[]
          updated_at: string
        }
        Insert: {
          avatar_path?: string | null
          created_at?: string
          display_name: string
          favorites?: string[]
          id: string
          important_people?: string[]
          preferences?: string[]
          preferred_support?: string[]
          stressors?: string[]
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          display_name?: string
          favorites?: string[]
          id?: string
          important_people?: string[]
          preferences?: string[]
          preferred_support?: string[]
          stressors?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      relationship_items: {
        Row: {
          assignee_id: string | null
          assignee_mode: string | null
          author_id: string
          bucket_category: string | null
          completed_at: string | null
          cover_path: string | null
          created_at: string
          deleted_at: string | null
          detail: string | null
          due_at: string | null
          id: string
          kind: Database["public"]["Enums"]["relationship_item_kind"]
          snoozed_until: string | null
          source_item_id: string | null
          starts_at: string | null
          status: Database["public"]["Enums"]["item_status"]
          subject_id: string | null
          title: string
          updated_at: string
          version: number
          visibility: Database["public"]["Enums"]["visibility"]
          workspace_id: string
        }
        Insert: {
          assignee_id?: string | null
          assignee_mode?: string | null
          author_id: string
          bucket_category?: string | null
          completed_at?: string | null
          cover_path?: string | null
          created_at?: string
          deleted_at?: string | null
          detail?: string | null
          due_at?: string | null
          id: string
          kind: Database["public"]["Enums"]["relationship_item_kind"]
          snoozed_until?: string | null
          source_item_id?: string | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["item_status"]
          subject_id?: string | null
          title: string
          updated_at?: string
          version?: number
          visibility?: Database["public"]["Enums"]["visibility"]
          workspace_id: string
        }
        Update: {
          assignee_id?: string | null
          assignee_mode?: string | null
          author_id?: string
          bucket_category?: string | null
          completed_at?: string | null
          cover_path?: string | null
          created_at?: string
          deleted_at?: string | null
          detail?: string | null
          due_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["relationship_item_kind"]
          snoozed_until?: string | null
          source_item_id?: string | null
          starts_at?: string | null
          status?: Database["public"]["Enums"]["item_status"]
          subject_id?: string | null
          title?: string
          updated_at?: string
          version?: number
          visibility?: Database["public"]["Enums"]["visibility"]
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "relationship_items_source_item_id_fkey"
            columns: ["source_item_id"]
            isOneToOne: false
            referencedRelation: "relationship_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "relationship_items_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
      shared_reflection_excerpts: {
        Row: {
          author_id: string
          created_at: string
          deleted_at: string | null
          excerpt: string
          id: string
          source_reflection_id: string
          updated_at: string
          version: number
          workspace_id: string
        }
        Insert: {
          author_id: string
          created_at?: string
          deleted_at?: string | null
          excerpt: string
          id: string
          source_reflection_id: string
          updated_at?: string
          version?: number
          workspace_id: string
        }
        Update: {
          author_id?: string
          created_at?: string
          deleted_at?: string | null
          excerpt?: string
          id?: string
          source_reflection_id?: string
          updated_at?: string
          version?: number
          workspace_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_reflection_excerpts_source_reflection_id_fkey"
            columns: ["source_reflection_id"]
            isOneToOne: false
            referencedRelation: "daily_reflections"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_reflection_excerpts_workspace_id_fkey"
            columns: ["workspace_id"]
            isOneToOne: false
            referencedRelation: "couples"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_couple_invitation: { Args: { raw_token: string }; Returns: string }
      acknowledge_letter_delivery: {
        Args: { target_letter: string }
        Returns: {
          author_id: string
          body: string
          cancelled_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          recipient_id: string
          scheduled_for: string | null
          scheduled_timezone: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["letter_status"]
          subject: string | null
          updated_at: string
          version: number
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "letters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      archive_letter_for_member: {
        Args: { target_letter: string }
        Returns: undefined
      }
      begin_coach_request: { Args: { target_user: string }; Returns: undefined }
      cancel_scheduled_letter: {
        Args: { target_letter: string }
        Returns: {
          author_id: string
          body: string
          cancelled_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          recipient_id: string
          scheduled_for: string | null
          scheduled_timezone: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["letter_status"]
          subject: string | null
          updated_at: string
          version: number
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "letters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      complete_check_in: {
        Args: { target_check_in: string }
        Returns: undefined
      }
      create_couple_invitation: {
        Args: { raw_token: string; space_name?: string }
        Returns: {
          couple_id: string
          expires_at: string
          invitation_id: string
        }[]
      }
      delete_archive_access: {
        Args: { target_couple: string }
        Returns: undefined
      }
      delete_google_calendar_credential: {
        Args: { target_user: string }
        Returns: undefined
      }
      finish_coach_request: {
        Args: {
          cache_hit_count?: number
          cache_miss_count?: number
          input_count?: number
          output_count?: number
          target_user: string
          was_completed: boolean
        }
        Returns: undefined
      }
      mark_letter_read: {
        Args: { target_letter: string }
        Returns: {
          author_id: string
          body: string
          cancelled_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          recipient_id: string
          scheduled_for: string | null
          scheduled_timezone: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["letter_status"]
          subject: string | null
          updated_at: string
          version: number
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "letters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      read_google_calendar_credential: {
        Args: { target_user: string }
        Returns: {
          encrypted_refresh_token: string
          expires_at: string
          oauth_client_id: string
          scope: string
        }[]
      }
      release_due_letters: { Args: { batch_size?: number }; Returns: number }
      schedule_letter: {
        Args: {
          author_timezone: string
          release_at: string
          target_letter: string
        }
        Returns: {
          author_id: string
          body: string
          cancelled_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          recipient_id: string
          scheduled_for: string | null
          scheduled_timezone: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["letter_status"]
          subject: string | null
          updated_at: string
          version: number
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "letters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      send_letter: {
        Args: { target_letter: string }
        Returns: {
          author_id: string
          body: string
          cancelled_at: string | null
          created_at: string
          deleted_at: string | null
          delivered_at: string | null
          id: string
          read_at: string | null
          recipient_id: string
          scheduled_for: string | null
          scheduled_timezone: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["letter_status"]
          subject: string | null
          updated_at: string
          version: number
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "letters"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      set_check_in_next_step: {
        Args: { target_check_in: string; value: string }
        Returns: undefined
      }
      store_google_calendar_credential: {
        Args: {
          connected_client_id: string
          encrypted_token: string
          granted_scope: string
          target_user: string
          token_expires_at: string
        }
        Returns: undefined
      }
      submit_check_in_response: {
        Args: {
          response_felt_good: string
          response_needs_attention: string
          response_next_week: string
          target_check_in: string
        }
        Returns: {
          created_at: string
          id: string
          next_step: string | null
          next_step_completed_at: string | null
          revealed_at: string | null
          status: Database["public"]["Enums"]["check_in_status"]
          updated_at: string
          version: number
          week_of: string
          workspace_id: string
        }
        SetofOptions: {
          from: "*"
          to: "check_ins"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      unlink_active_couple: {
        Args: { target_couple: string }
        Returns: undefined
      }
      withdraw_check_in_response: {
        Args: { target_check_in: string }
        Returns: undefined
      }
    }
    Enums: {
      calendar_connection_status:
        | "disconnected"
        | "connected"
        | "needs_reauth"
        | "error"
      calendar_export_status:
        | "not_exported"
        | "exporting"
        | "exported"
        | "stale"
        | "failed"
      check_in_status:
        | "draft"
        | "waiting_for_partner"
        | "revealed"
        | "completed"
      coach_message_role: "user" | "assistant"
      coach_message_status: "pending" | "complete" | "blocked" | "failed"
      coach_mode:
        | "cool_down"
        | "understand"
        | "perspective"
        | "prepare_message"
        | "disagreement"
      item_status: "open" | "snoozed" | "completed" | "cancelled"
      letter_attachment_kind: "photo" | "memory_snapshot"
      letter_memory_source:
        | "mention"
        | "profile_fact"
        | "bucket_item"
        | "event"
        | "completed_todo"
        | "reflection_excerpt"
      letter_status:
        | "draft"
        | "scheduled"
        | "sent"
        | "delivered"
        | "read"
        | "cancelled"
      relationship_item_kind:
        | "mention"
        | "event"
        | "date_idea"
        | "promise"
        | "action"
        | "profile_fact"
        | "bucket_item"
        | "todo"
      visibility: "shared" | "private"
      workspace_status: "awaiting_partner" | "active" | "archived"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      calendar_connection_status: [
        "disconnected",
        "connected",
        "needs_reauth",
        "error",
      ],
      calendar_export_status: [
        "not_exported",
        "exporting",
        "exported",
        "stale",
        "failed",
      ],
      check_in_status: [
        "draft",
        "waiting_for_partner",
        "revealed",
        "completed",
      ],
      coach_message_role: ["user", "assistant"],
      coach_message_status: ["pending", "complete", "blocked", "failed"],
      coach_mode: [
        "cool_down",
        "understand",
        "perspective",
        "prepare_message",
        "disagreement",
      ],
      item_status: ["open", "snoozed", "completed", "cancelled"],
      letter_attachment_kind: ["photo", "memory_snapshot"],
      letter_memory_source: [
        "mention",
        "profile_fact",
        "bucket_item",
        "event",
        "completed_todo",
        "reflection_excerpt",
      ],
      letter_status: [
        "draft",
        "scheduled",
        "sent",
        "delivered",
        "read",
        "cancelled",
      ],
      relationship_item_kind: [
        "mention",
        "event",
        "date_idea",
        "promise",
        "action",
        "profile_fact",
        "bucket_item",
        "todo",
      ],
      visibility: ["shared", "private"],
      workspace_status: ["awaiting_partner", "active", "archived"],
    },
  },
} as const

