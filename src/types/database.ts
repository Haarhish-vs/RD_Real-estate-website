export type Database = {
  public: {
    Tables: {
      admin_users: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          password_hash: string;
          is_active: boolean;
          last_login_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          full_name: string;
          email: string;
          password_hash: string;
          is_active?: boolean;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string;
          email?: string;
          password_hash?: string;
          is_active?: boolean;
          last_login_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      admin_sessions: {
        Row: {
          id: string;
          admin_user_id: string;
          token_hash: string;
          created_at: string;
          expires_at: string;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          admin_user_id: string;
          token_hash: string;
          created_at?: string;
          expires_at: string;
          revoked_at?: string | null;
        };
        Update: {
          id?: string;
          admin_user_id?: string;
          token_hash?: string;
          created_at?: string;
          expires_at?: string;
          revoked_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "admin_sessions_admin_user_id_fkey";
            columns: ["admin_user_id"];
            isOneToOne: false;
            referencedRelation: "admin_users";
            referencedColumns: ["id"];
          },
        ];
      };
      admin_login_attempts: {
        Row: {
          key_hash: string;
          window_started_at: string;
          attempt_count: number;
          blocked_until: string | null;
          updated_at: string;
        };
        Insert: {
          key_hash: string;
          window_started_at?: string;
          attempt_count?: number;
          blocked_until?: string | null;
          updated_at?: string;
        };
        Update: {
          key_hash?: string;
          window_started_at?: string;
          attempt_count?: number;
          blocked_until?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_admin_login_attempt: {
        Args: {
          p_key_hash: string;
          p_max_attempts: number;
          p_window_seconds: number;
          p_block_seconds: number;
        };
        Returns: {
          allowed: boolean;
          retry_after_seconds: number;
        }[];
      };
      clear_admin_login_attempt: {
        Args: {
          p_key_hash: string;
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
