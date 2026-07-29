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
      notification_jobs: {
        Row: {
          available_at: string
          category: string
          created_at: string
          delivered_at: string | null
          destination: string
          id: string
          opaque_record_id: string | null
          recipient_id: string
          workspace_id: string
        }
        Insert: {
          available_at?: string
          category: string
          created_at?: string
          delivered_at?: string | null
          destination: string
          id?: string
          opaque_record_id?: string | null
          recipient_id: string
          workspace_id: string
        }
        Update: {
          available_at?: string
          category?: string
          created_at?: string
          delivered_at?: string | null
          destination?: string
          id?: string
          opaque_record_id?: string | null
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
          author_id: string
          created_at: string
          deleted_at: string | null
          detail: string | null
          due_at: string | null
          id: string
          kind: Database["public"]["Enums"]["relationship_item_kind"]
          snoozed_until: string | null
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
          author_id: string
          created_at?: string
          deleted_at?: string | null
          detail?: string | null
          due_at?: string | null
          id: string
          kind: Database["public"]["Enums"]["relationship_item_kind"]
          snoozed_until?: string | null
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
          author_id?: string
          created_at?: string
          deleted_at?: string | null
          detail?: string | null
          due_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["relationship_item_kind"]
          snoozed_until?: string | null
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
      set_check_in_next_step: {
        Args: { target_check_in: string; value: string }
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
      check_in_status:
        | "draft"
        | "waiting_for_partner"
        | "revealed"
        | "completed"
      item_status: "open" | "snoozed" | "completed" | "cancelled"
      relationship_item_kind:
        | "mention"
        | "event"
        | "date_idea"
        | "promise"
        | "action"
        | "profile_fact"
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
      check_in_status: [
        "draft",
        "waiting_for_partner",
        "revealed",
        "completed",
      ],
      item_status: ["open", "snoozed", "completed", "cancelled"],
      relationship_item_kind: [
        "mention",
        "event",
        "date_idea",
        "promise",
        "action",
        "profile_fact",
      ],
      visibility: ["shared", "private"],
      workspace_status: ["awaiting_partner", "active", "archived"],
    },
  },
} as const

