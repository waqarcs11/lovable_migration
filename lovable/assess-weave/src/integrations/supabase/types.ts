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
    PostgrestVersion: "12.2.12 (cd3cf9e)"
  }
  public: {
    Tables: {
      aliases: {
        Row: {
          alias_name: string
          alias_type: Database["public"]["Enums"]["alias_type"]
          created_at: string
          created_by_user_id: string
          id: string
          status: Database["public"]["Enums"]["alias_status"]
          system: string | null
          team_id: string
          updated_at: string
        }
        Insert: {
          alias_name: string
          alias_type?: Database["public"]["Enums"]["alias_type"]
          created_at?: string
          created_by_user_id: string
          id?: string
          status?: Database["public"]["Enums"]["alias_status"]
          system?: string | null
          team_id: string
          updated_at?: string
        }
        Update: {
          alias_name?: string
          alias_type?: Database["public"]["Enums"]["alias_type"]
          created_at?: string
          created_by_user_id?: string
          id?: string
          status?: Database["public"]["Enums"]["alias_status"]
          system?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "aliases_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_modules: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          name: string
          outcome: string | null
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id: string
          name: string
          outcome?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          outcome?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      assessment_results: {
        Row: {
          completed: boolean | null
          created_at: string
          documentation: string | null
          execution_score: number | null
          existence_score: number | null
          id: string
          module_id: string
          notes: string | null
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          completed?: boolean | null
          created_at?: string
          documentation?: string | null
          execution_score?: number | null
          existence_score?: number | null
          id?: string
          module_id: string
          notes?: string | null
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed?: boolean | null
          created_at?: string
          documentation?: string | null
          execution_score?: number | null
          existence_score?: number | null
          id?: string
          module_id?: string
          notes?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_results_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      assessment_versions: {
        Row: {
          commit_sha: string | null
          created_at: string
          id: string
          notes: string | null
          published_at: string
          published_by: string
          snapshot: Json
          tenant_id: string
          version_number: number
          version_tag: string
        }
        Insert: {
          commit_sha?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          published_at?: string
          published_by: string
          snapshot: Json
          tenant_id: string
          version_number?: number
          version_tag: string
        }
        Update: {
          commit_sha?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          published_at?: string
          published_by?: string
          snapshot?: Json
          tenant_id?: string
          version_number?: number
          version_tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "assessment_versions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          changed_by_user_id: string
          created_at: string
          entity_id: string
          entity_type: string
          field_name: string
          id: string
          new_value: string | null
          old_value: string | null
          team_id: string
        }
        Insert: {
          changed_by_user_id: string
          created_at?: string
          entity_id: string
          entity_type: string
          field_name: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          team_id: string
        }
        Update: {
          changed_by_user_id?: string
          created_at?: string
          entity_id?: string
          entity_type?: string
          field_name?: string
          id?: string
          new_value?: string | null
          old_value?: string | null
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          category_type: Database["public"]["Enums"]["category_type"]
          color: string | null
          created_at: string
          description: string | null
          id: string
          name: string
          objective: string | null
          sort_order: number | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          category_type: Database["public"]["Enums"]["category_type"]
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name: string
          objective?: string | null
          sort_order?: number | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          category_type?: Database["public"]["Enums"]["category_type"]
          color?: string | null
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          objective?: string | null
          sort_order?: number | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      decision_logs: {
        Row: {
          created_at: string
          decided_by_user_id: string
          decision_payload: Json | null
          decision_type: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["decision_entity_type"]
          id: string
          team_id: string
        }
        Insert: {
          created_at?: string
          decided_by_user_id: string
          decision_payload?: Json | null
          decision_type: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["decision_entity_type"]
          id?: string
          team_id: string
        }
        Update: {
          created_at?: string
          decided_by_user_id?: string
          decision_payload?: Json | null
          decision_type?: string
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["decision_entity_type"]
          id?: string
          team_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "decision_logs_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      discussion_messages: {
        Row: {
          created_at: string
          id: string
          message: string
          thread_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          message: string
          thread_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discussion_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "discussion_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      discussion_threads: {
        Row: {
          created_at: string
          created_by_user_id: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["discussion_entity_type"]
          id: string
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_user_id: string
          entity_id: string
          entity_type: Database["public"]["Enums"]["discussion_entity_type"]
          id?: string
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string
          entity_id?: string
          entity_type?: Database["public"]["Enums"]["discussion_entity_type"]
          id?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "discussion_threads_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      documentation_changelog: {
        Row: {
          assessment_result_id: string
          change_notes: string | null
          created_at: string
          documentation_snapshot: string
          id: string
          module_id: string
          tenant_id: string
          user_id: string
        }
        Insert: {
          assessment_result_id: string
          change_notes?: string | null
          created_at?: string
          documentation_snapshot: string
          id?: string
          module_id: string
          tenant_id: string
          user_id: string
        }
        Update: {
          assessment_result_id?: string
          change_notes?: string | null
          created_at?: string
          documentation_snapshot?: string
          id?: string
          module_id?: string
          tenant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "documentation_changelog_assessment_result_id_fkey"
            columns: ["assessment_result_id"]
            isOneToOne: false
            referencedRelation: "assessment_results"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "documentation_changelog_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      github_connections: {
        Row: {
          access_token: string
          connection_type: string
          created_at: string
          default_branch: string
          id: string
          last_synced_at: string | null
          repository_name: string
          repository_owner: string
          tenant_id: string | null
          token_expires_at: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          connection_type: string
          created_at?: string
          default_branch?: string
          id?: string
          last_synced_at?: string | null
          repository_name: string
          repository_owner: string
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          connection_type?: string
          created_at?: string
          default_branch?: string
          id?: string
          last_synced_at?: string | null
          repository_name?: string
          repository_owner?: string
          tenant_id?: string | null
          token_expires_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "github_connections_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      initiative_categories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          initiative_id: string
        }
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          initiative_id: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          initiative_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "initiative_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "initiative_categories_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
        ]
      }
      initiative_lines_of_business: {
        Row: {
          created_at: string
          id: string
          initiative_id: string
          line_of_business_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          initiative_id: string
          line_of_business_id: string
        }
        Update: {
          created_at?: string
          id?: string
          initiative_id?: string
          line_of_business_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "initiative_lines_of_business_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "initiative_lines_of_business_line_of_business_id_fkey"
            columns: ["line_of_business_id"]
            isOneToOne: false
            referencedRelation: "lines_of_business"
            referencedColumns: ["id"]
          },
        ]
      }
      initiative_topics: {
        Row: {
          created_at: string
          id: string
          initiative_id: string
          topic_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          initiative_id: string
          topic_id: string
        }
        Update: {
          created_at?: string
          id?: string
          initiative_id?: string
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "initiative_topics_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "initiative_topics_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      initiatives: {
        Row: {
          benefit_text: string | null
          business_challenge: number | null
          business_challenge_title: string | null
          business_impact: number | null
          cancellation_reason: string | null
          created_at: string
          created_by: string | null
          description: string
          due_date: string | null
          due_date_type: string | null
          id: string
          impact_text: string | null
          is_strategic: boolean | null
          notes: Json | null
          progress: number | null
          scope: string | null
          status: string
          team: string | null
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          benefit_text?: string | null
          business_challenge?: number | null
          business_challenge_title?: string | null
          business_impact?: number | null
          cancellation_reason?: string | null
          created_at?: string
          created_by?: string | null
          description: string
          due_date?: string | null
          due_date_type?: string | null
          id?: string
          impact_text?: string | null
          is_strategic?: boolean | null
          notes?: Json | null
          progress?: number | null
          scope?: string | null
          status?: string
          team?: string | null
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          benefit_text?: string | null
          business_challenge?: number | null
          business_challenge_title?: string | null
          business_impact?: number | null
          cancellation_reason?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          due_date?: string | null
          due_date_type?: string | null
          id?: string
          impact_text?: string | null
          is_strategic?: boolean | null
          notes?: Json | null
          progress?: number | null
          scope?: string | null
          status?: string
          team?: string | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "initiatives_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      installed_playbooks: {
        Row: {
          id: string
          installed_at: string
          installed_by: string
          license_tier: string | null
          playbook_id: string
          tenant_id: string
        }
        Insert: {
          id?: string
          installed_at?: string
          installed_by: string
          license_tier?: string | null
          playbook_id: string
          tenant_id: string
        }
        Update: {
          id?: string
          installed_at?: string
          installed_by?: string
          license_tier?: string | null
          playbook_id?: string
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "installed_playbooks_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "installed_playbooks_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      jira_connections: {
        Row: {
          access_token: string
          atlassian_account_id: string
          created_at: string
          expires_at: string | null
          id: string
          refresh_token: string | null
          site_name: string
          site_url: string
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          access_token: string
          atlassian_account_id: string
          created_at?: string
          expires_at?: string | null
          id?: string
          refresh_token?: string | null
          site_name: string
          site_url: string
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          access_token?: string
          atlassian_account_id?: string
          created_at?: string
          expires_at?: string | null
          id?: string
          refresh_token?: string | null
          site_name?: string
          site_url?: string
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      jira_epics: {
        Row: {
          created_at: string
          epic_assignee: string | null
          epic_key: string
          epic_labels: string[] | null
          epic_name: string
          epic_status: string | null
          epic_summary: string | null
          id: string
          initiative_id: string | null
          jira_epic_id: string
          last_synced_at: string | null
          project_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          epic_assignee?: string | null
          epic_key: string
          epic_labels?: string[] | null
          epic_name: string
          epic_status?: string | null
          epic_summary?: string | null
          id?: string
          initiative_id?: string | null
          jira_epic_id: string
          last_synced_at?: string | null
          project_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          epic_assignee?: string | null
          epic_key?: string
          epic_labels?: string[] | null
          epic_name?: string
          epic_status?: string | null
          epic_summary?: string | null
          id?: string
          initiative_id?: string | null
          jira_epic_id?: string
          last_synced_at?: string | null
          project_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jira_epics_project_id_fkey"
            columns: ["project_id"]
            isOneToOne: false
            referencedRelation: "jira_projects"
            referencedColumns: ["id"]
          },
        ]
      }
      jira_projects: {
        Row: {
          connection_id: string
          created_at: string
          id: string
          is_selected: boolean | null
          jira_project_id: string
          jira_project_key: string
          project_name: string
          project_type: string | null
          updated_at: string
        }
        Insert: {
          connection_id: string
          created_at?: string
          id?: string
          is_selected?: boolean | null
          jira_project_id: string
          jira_project_key: string
          project_name: string
          project_type?: string | null
          updated_at?: string
        }
        Update: {
          connection_id?: string
          created_at?: string
          id?: string
          is_selected?: boolean | null
          jira_project_id?: string
          jira_project_key?: string
          project_name?: string
          project_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "jira_projects_connection_id_fkey"
            columns: ["connection_id"]
            isOneToOne: false
            referencedRelation: "jira_connections"
            referencedColumns: ["id"]
          },
        ]
      }
      lines_of_business: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          objective: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          objective?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          objective?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lines_of_business_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_aliases: {
        Row: {
          alias_id: string
          id: string
          is_primary: boolean
          metric_id: string | null
          variant_id: string | null
        }
        Insert: {
          alias_id: string
          id?: string
          is_primary?: boolean
          metric_id?: string | null
          variant_id?: string | null
        }
        Update: {
          alias_id?: string
          id?: string
          is_primary?: boolean
          metric_id?: string | null
          variant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "metric_aliases_alias_id_fkey"
            columns: ["alias_id"]
            isOneToOne: false
            referencedRelation: "aliases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_aliases_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_aliases_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "metric_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_feedback: {
        Row: {
          created_at: string
          created_by_user_id: string
          feedback_type: string
          id: string
          metric_id: string
          note: string | null
          status: string
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_user_id: string
          feedback_type: string
          id?: string
          metric_id: string
          note?: string | null
          status?: string
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string
          feedback_type?: string
          id?: string
          metric_id?: string
          note?: string | null
          status?: string
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metric_feedback_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_feedback_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_import_sessions: {
        Row: {
          created_at: string
          created_by_user_id: string
          id: string
          status: Database["public"]["Enums"]["import_session_status"]
          team_id: string
          tool_context: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_user_id: string
          id?: string
          status?: Database["public"]["Enums"]["import_session_status"]
          team_id: string
          tool_context: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string
          id?: string
          status?: Database["public"]["Enums"]["import_session_status"]
          team_id?: string
          tool_context?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metric_import_sessions_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_overlaps: {
        Row: {
          created_at: string
          created_by_user_id: string | null
          id: string
          metric_id_a: string
          metric_id_b: string
          resolution: Database["public"]["Enums"]["overlap_resolution"] | null
          similarity_breakdown: Json | null
          similarity_score: number
          status: Database["public"]["Enums"]["overlap_status"]
          team_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          metric_id_a: string
          metric_id_b: string
          resolution?: Database["public"]["Enums"]["overlap_resolution"] | null
          similarity_breakdown?: Json | null
          similarity_score?: number
          status?: Database["public"]["Enums"]["overlap_status"]
          team_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by_user_id?: string | null
          id?: string
          metric_id_a?: string
          metric_id_b?: string
          resolution?: Database["public"]["Enums"]["overlap_resolution"] | null
          similarity_breakdown?: Json | null
          similarity_score?: number
          status?: Database["public"]["Enums"]["overlap_status"]
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metric_overlaps_metric_id_a_fkey"
            columns: ["metric_id_a"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_overlaps_metric_id_b_fkey"
            columns: ["metric_id_b"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_overlaps_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_permissions: {
        Row: {
          can_edit_metrics: boolean
          can_list_metrics: boolean
          can_publish_metrics: boolean
          can_reconcile_metrics: boolean
          can_resolve_overlaps: boolean
          created_at: string
          id: string
          is_admin: boolean
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          can_edit_metrics?: boolean
          can_list_metrics?: boolean
          can_publish_metrics?: boolean
          can_reconcile_metrics?: boolean
          can_resolve_overlaps?: boolean
          created_at?: string
          id?: string
          is_admin?: boolean
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          can_edit_metrics?: boolean
          can_list_metrics?: boolean
          can_publish_metrics?: boolean
          can_reconcile_metrics?: boolean
          can_resolve_overlaps?: boolean
          created_at?: string
          id?: string
          is_admin?: boolean
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "metric_permissions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_suggestions: {
        Row: {
          cluster_id: string | null
          created_at: string
          id: string
          ignore: boolean
          known_metric_candidate_ids: Json | null
          recommended_action: Database["public"]["Enums"]["suggestion_action"]
          recommended_canonical_id: string | null
          session_id: string
          similarity_breakdown: Json | null
          source_object_ids: Json | null
          source_object_type: string
          source_system: string
          status: Database["public"]["Enums"]["suggestion_status"]
          suggested_date_field: string | null
          suggested_definition: string
          suggested_formula: string | null
          suggested_grain: string | null
          suggested_name: string
          suggested_time_scope: string | null
          suggested_topic: string | null
          updated_at: string
        }
        Insert: {
          cluster_id?: string | null
          created_at?: string
          id?: string
          ignore?: boolean
          known_metric_candidate_ids?: Json | null
          recommended_action?: Database["public"]["Enums"]["suggestion_action"]
          recommended_canonical_id?: string | null
          session_id: string
          similarity_breakdown?: Json | null
          source_object_ids?: Json | null
          source_object_type: string
          source_system: string
          status?: Database["public"]["Enums"]["suggestion_status"]
          suggested_date_field?: string | null
          suggested_definition?: string
          suggested_formula?: string | null
          suggested_grain?: string | null
          suggested_name: string
          suggested_time_scope?: string | null
          suggested_topic?: string | null
          updated_at?: string
        }
        Update: {
          cluster_id?: string | null
          created_at?: string
          id?: string
          ignore?: boolean
          known_metric_candidate_ids?: Json | null
          recommended_action?: Database["public"]["Enums"]["suggestion_action"]
          recommended_canonical_id?: string | null
          session_id?: string
          similarity_breakdown?: Json | null
          source_object_ids?: Json | null
          source_object_type?: string
          source_system?: string
          status?: Database["public"]["Enums"]["suggestion_status"]
          suggested_date_field?: string | null
          suggested_definition?: string
          suggested_formula?: string | null
          suggested_grain?: string | null
          suggested_name?: string
          suggested_time_scope?: string | null
          suggested_topic?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metric_suggestions_recommended_canonical_id_fkey"
            columns: ["recommended_canonical_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metric_suggestions_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "metric_import_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      metric_variants: {
        Row: {
          created_at: string
          created_by_user_id: string
          date_field_name: string | null
          grain: string | null
          id: string
          logic_expression: string | null
          logic_hash: string | null
          logic_summary: string | null
          metric_id: string
          source_type: Database["public"]["Enums"]["variant_source_type"]
          status: Database["public"]["Enums"]["variant_status"]
          system_of_record: string
          time_scope: string | null
          trust_score: number
          updated_at: string
          variant_name: string | null
        }
        Insert: {
          created_at?: string
          created_by_user_id: string
          date_field_name?: string | null
          grain?: string | null
          id?: string
          logic_expression?: string | null
          logic_hash?: string | null
          logic_summary?: string | null
          metric_id: string
          source_type?: Database["public"]["Enums"]["variant_source_type"]
          status?: Database["public"]["Enums"]["variant_status"]
          system_of_record: string
          time_scope?: string | null
          trust_score?: number
          updated_at?: string
          variant_name?: string | null
        }
        Update: {
          created_at?: string
          created_by_user_id?: string
          date_field_name?: string | null
          grain?: string | null
          id?: string
          logic_expression?: string | null
          logic_hash?: string | null
          logic_summary?: string | null
          metric_id?: string
          source_type?: Database["public"]["Enums"]["variant_source_type"]
          status?: Database["public"]["Enums"]["variant_status"]
          system_of_record?: string
          time_scope?: string | null
          trust_score?: number
          updated_at?: string
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "metric_variants_metric_id_fkey"
            columns: ["metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
        ]
      }
      metrics: {
        Row: {
          business_definition: string
          canonical_name: string
          confidence_score: number
          created_at: string
          created_by_user_id: string
          description: string | null
          domain: string | null
          governance_status: Database["public"]["Enums"]["governance_status"]
          id: string
          is_suppressed: boolean
          merged_into_metric_id: string | null
          origin_system: string | null
          steward_user_id: string | null
          suppression_note: string | null
          team_id: string
          updated_at: string
        }
        Insert: {
          business_definition?: string
          canonical_name: string
          confidence_score?: number
          created_at?: string
          created_by_user_id: string
          description?: string | null
          domain?: string | null
          governance_status?: Database["public"]["Enums"]["governance_status"]
          id?: string
          is_suppressed?: boolean
          merged_into_metric_id?: string | null
          origin_system?: string | null
          steward_user_id?: string | null
          suppression_note?: string | null
          team_id: string
          updated_at?: string
        }
        Update: {
          business_definition?: string
          canonical_name?: string
          confidence_score?: number
          created_at?: string
          created_by_user_id?: string
          description?: string | null
          domain?: string | null
          governance_status?: Database["public"]["Enums"]["governance_status"]
          id?: string
          is_suppressed?: boolean
          merged_into_metric_id?: string | null
          origin_system?: string | null
          steward_user_id?: string | null
          suppression_note?: string | null
          team_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "metrics_merged_into_metric_id_fkey"
            columns: ["merged_into_metric_id"]
            isOneToOne: false
            referencedRelation: "metrics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "metrics_team_id_fkey"
            columns: ["team_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      module_structure_changelog: {
        Row: {
          affected_module_id: string | null
          base_module_id: string | null
          change_reason: string
          change_type: string
          changed_by: string
          created_at: string
          id: string
          new_value: Json | null
          previous_value: Json | null
          tenant_id: string
        }
        Insert: {
          affected_module_id?: string | null
          base_module_id?: string | null
          change_reason: string
          change_type: string
          changed_by: string
          created_at?: string
          id?: string
          new_value?: Json | null
          previous_value?: Json | null
          tenant_id: string
        }
        Update: {
          affected_module_id?: string | null
          base_module_id?: string | null
          change_reason?: string
          change_type?: string
          changed_by?: string
          created_at?: string
          id?: string
          new_value?: Json | null
          previous_value?: Json | null
          tenant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "module_structure_changelog_affected_module_id_fkey"
            columns: ["affected_module_id"]
            isOneToOne: false
            referencedRelation: "tenant_assessment_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "module_structure_changelog_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_memberships: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          role: string | null
          stytch_member_id: string | null
          tenant_id: string
          updated_at: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          role?: string | null
          stytch_member_id?: string | null
          tenant_id: string
          updated_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          role?: string | null
          stytch_member_id?: string | null
          tenant_id?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_memberships_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_category_mappings: {
        Row: {
          created_at: string
          id: string
          installed_playbook_id: string
          playbook_category_template_id: string
          tenant_category_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          installed_playbook_id: string
          playbook_category_template_id: string
          tenant_category_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          installed_playbook_id?: string
          playbook_category_template_id?: string
          tenant_category_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playbook_category_mappings_installed_playbook_id_fkey"
            columns: ["installed_playbook_id"]
            isOneToOne: false
            referencedRelation: "installed_playbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_category_mappings_playbook_category_template_id_fkey"
            columns: ["playbook_category_template_id"]
            isOneToOne: false
            referencedRelation: "playbook_category_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_category_mappings_tenant_category_id_fkey"
            columns: ["tenant_category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_category_templates: {
        Row: {
          category_type: Database["public"]["Enums"]["category_type"]
          created_at: string
          description: string | null
          id: string
          name: string
          playbook_id: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          category_type: Database["public"]["Enums"]["category_type"]
          created_at?: string
          description?: string | null
          id?: string
          name: string
          playbook_id: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          category_type?: Database["public"]["Enums"]["category_type"]
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          playbook_id?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_category_templates_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_lob_mappings: {
        Row: {
          created_at: string
          id: string
          installed_playbook_id: string
          playbook_lob_template_id: string
          tenant_lob_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          installed_playbook_id: string
          playbook_lob_template_id: string
          tenant_lob_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          installed_playbook_id?: string
          playbook_lob_template_id?: string
          tenant_lob_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playbook_lob_mappings_installed_playbook_id_fkey"
            columns: ["installed_playbook_id"]
            isOneToOne: false
            referencedRelation: "installed_playbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_lob_mappings_playbook_lob_template_id_fkey"
            columns: ["playbook_lob_template_id"]
            isOneToOne: false
            referencedRelation: "playbook_lob_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_lob_mappings_tenant_lob_id_fkey"
            columns: ["tenant_lob_id"]
            isOneToOne: false
            referencedRelation: "lines_of_business"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_lob_templates: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          playbook_id: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          playbook_id: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          playbook_id?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_lob_templates_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_module_connections: {
        Row: {
          connection_type: string
          created_at: string
          created_by: string | null
          id: string
          source_module_id: string
          target_module_id: string
          tenant_id: string | null
        }
        Insert: {
          connection_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          source_module_id: string
          target_module_id: string
          tenant_id?: string | null
        }
        Update: {
          connection_type?: string
          created_at?: string
          created_by?: string | null
          id?: string
          source_module_id?: string
          target_module_id?: string
          tenant_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playbook_module_connections_source_module_id_fkey"
            columns: ["source_module_id"]
            isOneToOne: false
            referencedRelation: "playbook_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_module_connections_target_module_id_fkey"
            columns: ["target_module_id"]
            isOneToOne: false
            referencedRelation: "playbook_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_module_connections_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_module_reviews: {
        Row: {
          id: string
          is_new_module: boolean | null
          module_id: string
          playbook_id: string
          review_notes: string | null
          review_status: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          submitted_at: string
          submitted_by: string
        }
        Insert: {
          id?: string
          is_new_module?: boolean | null
          module_id: string
          playbook_id: string
          review_notes?: string | null
          review_status?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_at?: string
          submitted_by: string
        }
        Update: {
          id?: string
          is_new_module?: boolean | null
          module_id?: string
          playbook_id?: string
          review_notes?: string | null
          review_status?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          submitted_at?: string
          submitted_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_module_reviews_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "playbook_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_module_reviews_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_modules: {
        Row: {
          category: string
          created_at: string
          description: string | null
          documentation: string | null
          example_output: string | null
          id: string
          module_id: string
          module_name: string
          outcome: string | null
          playbook_id: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          documentation?: string | null
          example_output?: string | null
          id?: string
          module_id: string
          module_name: string
          outcome?: string | null
          playbook_id: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          documentation?: string | null
          example_output?: string | null
          id?: string
          module_id?: string
          module_name?: string
          outcome?: string | null
          playbook_id?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_modules_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_presentation_template_artifacts: {
        Row: {
          artifact_reference_id: string | null
          artifact_type: Database["public"]["Enums"]["presentation_artifact_type"]
          config: Json
          created_at: string
          id: string
          sort_order: number
          template_id: string
          updated_at: string
        }
        Insert: {
          artifact_reference_id?: string | null
          artifact_type: Database["public"]["Enums"]["presentation_artifact_type"]
          config?: Json
          created_at?: string
          id?: string
          sort_order?: number
          template_id: string
          updated_at?: string
        }
        Update: {
          artifact_reference_id?: string | null
          artifact_type?: Database["public"]["Enums"]["presentation_artifact_type"]
          config?: Json
          created_at?: string
          id?: string
          sort_order?: number
          template_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_presentation_template_artifacts_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "playbook_presentation_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_presentation_templates: {
        Row: {
          created_at: string
          description: string | null
          id: string
          playbook_id: string
          primary_color: string
          secondary_color: string
          sort_order: number
          theme: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          playbook_id: string
          primary_color?: string
          secondary_color?: string
          sort_order?: number
          theme?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          playbook_id?: string
          primary_color?: string
          secondary_color?: string
          sort_order?: number
          theme?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_presentation_templates_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_topic_mappings: {
        Row: {
          created_at: string
          id: string
          installed_playbook_id: string
          playbook_topic_template_id: string
          tenant_topic_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          installed_playbook_id: string
          playbook_topic_template_id: string
          tenant_topic_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          installed_playbook_id?: string
          playbook_topic_template_id?: string
          tenant_topic_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "playbook_topic_mappings_installed_playbook_id_fkey"
            columns: ["installed_playbook_id"]
            isOneToOne: false
            referencedRelation: "installed_playbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_topic_mappings_playbook_topic_template_id_fkey"
            columns: ["playbook_topic_template_id"]
            isOneToOne: false
            referencedRelation: "playbook_topic_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbook_topic_mappings_tenant_topic_id_fkey"
            columns: ["tenant_topic_id"]
            isOneToOne: false
            referencedRelation: "topics"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_topic_templates: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          playbook_id: string
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          playbook_id: string
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          playbook_id?: string
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_topic_templates_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbook_versions: {
        Row: {
          commit_sha: string | null
          id: string
          notes: string | null
          playbook_id: string
          published_at: string
          published_by: string
          version_tag: string
        }
        Insert: {
          commit_sha?: string | null
          id?: string
          notes?: string | null
          playbook_id: string
          published_at?: string
          published_by: string
          version_tag: string
        }
        Update: {
          commit_sha?: string | null
          id?: string
          notes?: string | null
          playbook_id?: string
          published_at?: string
          published_by?: string
          version_tag?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbook_versions_playbook_id_fkey"
            columns: ["playbook_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      playbooks: {
        Row: {
          category: string
          cloned_from_id: string | null
          content: string | null
          created_at: string
          description: string
          estimated_time: string | null
          id: string
          industries: string[] | null
          industry: string | null
          is_template: boolean | null
          linked_module_id: string | null
          logo_url: string | null
          marketplace_rejection_reason: string | null
          marketplace_reviewed_at: string | null
          marketplace_reviewed_by: string | null
          marketplace_status: string | null
          marketplace_submitted_at: string | null
          owner_id: string | null
          owner_tenant_id: string | null
          playbook_type: string | null
          price_cents: number | null
          pricing_tier: string | null
          sort_order: number | null
          status: string
          title: string
          updated_at: string
        }
        Insert: {
          category: string
          cloned_from_id?: string | null
          content?: string | null
          created_at?: string
          description: string
          estimated_time?: string | null
          id?: string
          industries?: string[] | null
          industry?: string | null
          is_template?: boolean | null
          linked_module_id?: string | null
          logo_url?: string | null
          marketplace_rejection_reason?: string | null
          marketplace_reviewed_at?: string | null
          marketplace_reviewed_by?: string | null
          marketplace_status?: string | null
          marketplace_submitted_at?: string | null
          owner_id?: string | null
          owner_tenant_id?: string | null
          playbook_type?: string | null
          price_cents?: number | null
          pricing_tier?: string | null
          sort_order?: number | null
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          cloned_from_id?: string | null
          content?: string | null
          created_at?: string
          description?: string
          estimated_time?: string | null
          id?: string
          industries?: string[] | null
          industry?: string | null
          is_template?: boolean | null
          linked_module_id?: string | null
          logo_url?: string | null
          marketplace_rejection_reason?: string | null
          marketplace_reviewed_at?: string | null
          marketplace_reviewed_by?: string | null
          marketplace_status?: string | null
          marketplace_submitted_at?: string | null
          owner_id?: string | null
          owner_tenant_id?: string | null
          playbook_type?: string | null
          price_cents?: number | null
          pricing_tier?: string | null
          sort_order?: number | null
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "playbooks_cloned_from_id_fkey"
            columns: ["cloned_from_id"]
            isOneToOne: false
            referencedRelation: "playbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbooks_linked_module_id_fkey"
            columns: ["linked_module_id"]
            isOneToOne: false
            referencedRelation: "assessment_modules"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "playbooks_owner_tenant_id_fkey"
            columns: ["owner_tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      presentation_artifacts: {
        Row: {
          artifact_reference_id: string | null
          artifact_type: Database["public"]["Enums"]["presentation_artifact_type"]
          config: Json
          created_at: string
          id: string
          presentation_id: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          artifact_reference_id?: string | null
          artifact_type: Database["public"]["Enums"]["presentation_artifact_type"]
          config?: Json
          created_at?: string
          id?: string
          presentation_id: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          artifact_reference_id?: string | null
          artifact_type?: Database["public"]["Enums"]["presentation_artifact_type"]
          config?: Json
          created_at?: string
          id?: string
          presentation_id?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentation_artifacts_presentation_id_fkey"
            columns: ["presentation_id"]
            isOneToOne: false
            referencedRelation: "presentations"
            referencedColumns: ["id"]
          },
        ]
      }
      presentations: {
        Row: {
          created_at: string
          created_by: string
          description: string | null
          id: string
          primary_color: string
          secondary_color: string
          source_template_id: string | null
          tenant_id: string
          theme: string
          title: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          primary_color?: string
          secondary_color?: string
          source_template_id?: string | null
          tenant_id: string
          theme?: string
          title: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          primary_color?: string
          secondary_color?: string
          source_template_id?: string | null
          tenant_id?: string
          theme?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "presentations_source_template_id_fkey"
            columns: ["source_template_id"]
            isOneToOne: false
            referencedRelation: "playbook_presentation_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "presentations_tenant_id_fkey"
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
          email: string
          first_name: string | null
          id: string
          last_name: string | null
          tenant_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          email: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          tenant_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          first_name?: string | null
          id?: string
          last_name?: string | null
          tenant_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          cancel_at_period_end: boolean | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan_type: string
          status: string
          stripe_customer_id: string | null
          stripe_subscription_id: string | null
          tenant_id: string
          updated_at: string
        }
        Insert: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_type?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tenant_id: string
          updated_at?: string
        }
        Update: {
          cancel_at_period_end?: boolean | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_type?: string
          status?: string
          stripe_customer_id?: string | null
          stripe_subscription_id?: string | null
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: true
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_ai_summaries: {
        Row: {
          created_at: string
          generated_by: string
          id: string
          insights: Json
          question_id: string
          summary: string
          survey_id: string
          tenant_id: string
          themes: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          generated_by: string
          id?: string
          insights?: Json
          question_id: string
          summary: string
          survey_id: string
          tenant_id: string
          themes?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          generated_by?: string
          id?: string
          insights?: Json
          question_id?: string
          summary?: string
          survey_id?: string
          tenant_id?: string
          themes?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_ai_summaries_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "survey_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_ai_summaries_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_ai_summaries_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_answers: {
        Row: {
          answer_date: string | null
          answer_number: number | null
          answer_options: Json | null
          answer_text: string | null
          created_at: string
          id: string
          question_id: string
          response_id: string
        }
        Insert: {
          answer_date?: string | null
          answer_number?: number | null
          answer_options?: Json | null
          answer_text?: string | null
          created_at?: string
          id?: string
          question_id: string
          response_id: string
        }
        Update: {
          answer_date?: string | null
          answer_number?: number | null
          answer_options?: Json | null
          answer_text?: string | null
          created_at?: string
          id?: string
          question_id?: string
          response_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "survey_questions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_answers_response_id_fkey"
            columns: ["response_id"]
            isOneToOne: false
            referencedRelation: "survey_responses"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_questions: {
        Row: {
          created_at: string
          id: string
          is_required: boolean
          max_label: string | null
          max_value: number | null
          min_label: string | null
          min_value: number | null
          options: Json | null
          question_text: string
          question_type: Database["public"]["Enums"]["survey_question_type"]
          sort_order: number
          survey_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_required?: boolean
          max_label?: string | null
          max_value?: number | null
          min_label?: string | null
          min_value?: number | null
          options?: Json | null
          question_text: string
          question_type: Database["public"]["Enums"]["survey_question_type"]
          sort_order?: number
          survey_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_required?: boolean
          max_label?: string | null
          max_value?: number | null
          min_label?: string | null
          min_value?: number | null
          options?: Json | null
          question_text?: string
          question_type?: Database["public"]["Enums"]["survey_question_type"]
          sort_order?: number
          survey_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_questions_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_responses: {
        Row: {
          id: string
          ip_hash: string | null
          respondent_email: string | null
          respondent_first_name: string | null
          respondent_last_name: string | null
          respondent_line_of_business: string | null
          submitted_at: string
          survey_id: string
          turnstile_verified: boolean
          user_agent_hash: string | null
        }
        Insert: {
          id?: string
          ip_hash?: string | null
          respondent_email?: string | null
          respondent_first_name?: string | null
          respondent_last_name?: string | null
          respondent_line_of_business?: string | null
          submitted_at?: string
          survey_id: string
          turnstile_verified?: boolean
          user_agent_hash?: string | null
        }
        Update: {
          id?: string
          ip_hash?: string | null
          respondent_email?: string | null
          respondent_first_name?: string | null
          respondent_last_name?: string | null
          respondent_line_of_business?: string | null
          submitted_at?: string
          survey_id?: string
          turnstile_verified?: boolean
          user_agent_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "survey_responses_respondent_line_of_business_fkey"
            columns: ["respondent_line_of_business"]
            isOneToOne: false
            referencedRelation: "lines_of_business"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "survey_responses_survey_id_fkey"
            columns: ["survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
        ]
      }
      survey_templates: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_system: boolean
          questions: Json
          tenant_id: string | null
          title: string
          updated_at: string
        }
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          questions?: Json
          tenant_id?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_system?: boolean
          questions?: Json
          tenant_id?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "survey_templates_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      surveys: {
        Row: {
          celebration_effect: string | null
          collect_email: boolean
          collect_first_name: boolean
          collect_last_name: boolean
          collect_line_of_business: boolean
          created_at: string
          created_by: string
          description: string | null
          id: string
          initiative_id: string | null
          is_active: boolean
          parent_survey_id: string | null
          public_id: string
          survey_date: string | null
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          celebration_effect?: string | null
          collect_email?: boolean
          collect_first_name?: boolean
          collect_last_name?: boolean
          collect_line_of_business?: boolean
          created_at?: string
          created_by: string
          description?: string | null
          id?: string
          initiative_id?: string | null
          is_active?: boolean
          parent_survey_id?: string | null
          public_id?: string
          survey_date?: string | null
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          celebration_effect?: string | null
          collect_email?: boolean
          collect_first_name?: boolean
          collect_last_name?: boolean
          collect_line_of_business?: boolean
          created_at?: string
          created_by?: string
          description?: string | null
          id?: string
          initiative_id?: string | null
          is_active?: boolean
          parent_survey_id?: string | null
          public_id?: string
          survey_date?: string | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "surveys_initiative_id_fkey"
            columns: ["initiative_id"]
            isOneToOne: false
            referencedRelation: "initiatives"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surveys_parent_survey_id_fkey"
            columns: ["parent_survey_id"]
            isOneToOne: false
            referencedRelation: "surveys"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "surveys_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      team_members: {
        Row: {
          created_at: string
          department: string
          email: string | null
          first_name: string
          id: string
          last_name: string
          location: string | null
          skills: string[] | null
          tenant_id: string
          title: string
          updated_at: string
          years_experience: number | null
        }
        Insert: {
          created_at?: string
          department: string
          email?: string | null
          first_name: string
          id?: string
          last_name: string
          location?: string | null
          skills?: string[] | null
          tenant_id: string
          title: string
          updated_at?: string
          years_experience?: number | null
        }
        Update: {
          created_at?: string
          department?: string
          email?: string | null
          first_name?: string
          id?: string
          last_name?: string
          location?: string | null
          skills?: string[] | null
          tenant_id?: string
          title?: string
          updated_at?: string
          years_experience?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "team_members_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      teams: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "teams_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_assessment_modules: {
        Row: {
          base_module_id: string
          created_at: string
          custom_description: string | null
          custom_name: string | null
          display_order: number
          id: string
          is_active: boolean
          tenant_id: string
          updated_at: string
        }
        Insert: {
          base_module_id: string
          created_at?: string
          custom_description?: string | null
          custom_name?: string | null
          display_order: number
          id?: string
          is_active?: boolean
          tenant_id: string
          updated_at?: string
        }
        Update: {
          base_module_id?: string
          created_at?: string
          custom_description?: string | null
          custom_name?: string | null
          display_order?: number
          id?: string
          is_active?: boolean
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_assessment_modules_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_documents: {
        Row: {
          content: string
          content_type: string
          created_at: string
          created_by: string | null
          embedding: string | null
          id: string
          metadata: Json | null
          tenant_id: string
          title: string
          updated_at: string
        }
        Insert: {
          content: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
          tenant_id: string
          title: string
          updated_at?: string
        }
        Update: {
          content?: string
          content_type?: string
          created_at?: string
          created_by?: string | null
          embedding?: string | null
          id?: string
          metadata?: Json | null
          tenant_id?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_documents_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_module_customizations: {
        Row: {
          created_at: string
          custom_description: string | null
          custom_documentation: string | null
          custom_metadata: Json | null
          custom_name: string | null
          id: string
          installed_playbook_id: string
          is_hidden: boolean | null
          module_id: string
          sort_order_override: number | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_description?: string | null
          custom_documentation?: string | null
          custom_metadata?: Json | null
          custom_name?: string | null
          id?: string
          installed_playbook_id: string
          is_hidden?: boolean | null
          module_id: string
          sort_order_override?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_description?: string | null
          custom_documentation?: string | null
          custom_metadata?: Json | null
          custom_name?: string | null
          id?: string
          installed_playbook_id?: string
          is_hidden?: boolean | null
          module_id?: string
          sort_order_override?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_module_customizations_installed_playbook_id_fkey"
            columns: ["installed_playbook_id"]
            isOneToOne: false
            referencedRelation: "installed_playbooks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tenant_module_customizations_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "playbook_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      tenant_playbook_modules: {
        Row: {
          category: string
          created_at: string
          created_by: string
          description: string | null
          documentation: string | null
          example_output: string | null
          id: string
          installed_playbook_id: string
          module_id: string
          module_name: string
          outcome: string | null
          sort_order: number | null
          updated_at: string
        }
        Insert: {
          category: string
          created_at?: string
          created_by: string
          description?: string | null
          documentation?: string | null
          example_output?: string | null
          id?: string
          installed_playbook_id: string
          module_id: string
          module_name: string
          outcome?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string
          description?: string | null
          documentation?: string | null
          example_output?: string | null
          id?: string
          installed_playbook_id?: string
          module_id?: string
          module_name?: string
          outcome?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "tenant_playbook_modules_installed_playbook_id_fkey"
            columns: ["installed_playbook_id"]
            isOneToOne: false
            referencedRelation: "installed_playbooks"
            referencedColumns: ["id"]
          },
        ]
      }
      tenants: {
        Row: {
          allowed_auth_methods: string[] | null
          created_at: string
          id: string
          name: string
          sso_enabled: boolean | null
          stytch_org_id: string | null
          updated_at: string
        }
        Insert: {
          allowed_auth_methods?: string[] | null
          created_at?: string
          id?: string
          name: string
          sso_enabled?: boolean | null
          stytch_org_id?: string | null
          updated_at?: string
        }
        Update: {
          allowed_auth_methods?: string[] | null
          created_at?: string
          id?: string
          name?: string
          sso_enabled?: boolean | null
          stytch_org_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      topics: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
          tenant_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
          tenant_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
          tenant_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "topics_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      github_connections_safe: {
        Row: {
          connection_type: string | null
          created_at: string | null
          default_branch: string | null
          id: string | null
          last_synced_at: string | null
          repository_name: string | null
          repository_owner: string | null
          tenant_id: string | null
          updated_at: string | null
          user_id: string | null
        }
        Insert: {
          connection_type?: string | null
          created_at?: string | null
          default_branch?: string | null
          id?: string | null
          last_synced_at?: string | null
          repository_name?: string | null
          repository_owner?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Update: {
          connection_type?: string | null
          created_at?: string | null
          default_branch?: string | null
          id?: string | null
          last_synced_at?: string | null
          repository_name?: string | null
          repository_owner?: string | null
          tenant_id?: string | null
          updated_at?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "github_connections_tenant_id_fkey"
            columns: ["tenant_id"]
            isOneToOne: false
            referencedRelation: "tenants"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      check_metric_permission: {
        Args: { _permission: string; _user_id: string }
        Returns: boolean
      }
      cleanup_expired_jira_tokens: { Args: never; Returns: number }
      clone_survey: {
        Args: {
          p_new_survey_date?: string
          p_new_title: string
          p_source_survey_id: string
        }
        Returns: string
      }
      get_active_tenant_id: { Args: never; Returns: string }
      get_current_user_tenant_id: { Args: never; Returns: string }
      get_current_user_tenant_id_safe: { Args: never; Returns: string }
      get_public_lines_of_business: {
        Args: { p_tenant_id: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      get_public_survey: {
        Args: { p_public_id: string }
        Returns: {
          celebration_effect: string
          collect_email: boolean
          collect_first_name: boolean
          collect_last_name: boolean
          collect_line_of_business: boolean
          description: string
          id: string
          tenant_id: string
          title: string
        }[]
      }
      get_public_survey_questions: {
        Args: { p_survey_id: string }
        Returns: {
          id: string
          is_required: boolean
          max_label: string
          max_value: number
          min_label: string
          min_value: number
          options: Json
          question_text: string
          question_type: Database["public"]["Enums"]["survey_question_type"]
          sort_order: number
        }[]
      }
      get_tenant_stats: {
        Args: never
        Returns: {
          created_at: string
          id: string
          last_activity: string
          member_count: number
          name: string
        }[]
      }
      get_user_github_connections: {
        Args: never
        Returns: {
          connection_type: string
          created_at: string
          default_branch: string
          id: string
          last_synced_at: string
          repository_name: string
          repository_owner: string
          tenant_id: string
          updated_at: string
          user_id: string
        }[]
      }
      get_user_jira_connection_safe: {
        Args: never
        Returns: {
          atlassian_account_id: string
          created_at: string
          expires_at: string
          id: string
          site_name: string
          site_url: string
          tenant_id: string
          updated_at: string
          user_id: string
        }[]
      }
      merge_categories: {
        Args: { source_id: string; target_id: string }
        Returns: undefined
      }
      search_tenant_documents: {
        Args: {
          match_count?: number
          match_threshold?: number
          query_embedding: string
        }
        Returns: {
          content: string
          content_type: string
          id: string
          metadata: Json
          similarity: number
          title: string
        }[]
      }
      user_belongs_to_tenant: {
        Args: { check_tenant_id: string }
        Returns: boolean
      }
      user_in_active_tenant: {
        Args: { check_tenant_id: string }
        Returns: boolean
      }
      validate_github_connection_ownership: {
        Args: { connection_id: string }
        Returns: boolean
      }
      validate_jira_connection_ownership: {
        Args: { connection_id: string }
        Returns: boolean
      }
      validate_jira_token_access: {
        Args: { connection_id: string }
        Returns: boolean
      }
    }
    Enums: {
      alias_status: "Active" | "Deprecated"
      alias_type:
        | "Legacy"
        | "BI_Label"
        | "CRM_Field"
        | "External_Label"
        | "Synonym"
      category_type:
        | "line_of_business"
        | "topic"
        | "data_domain"
        | "center_of_excellence"
        | "information_category"
      decision_entity_type: "Canonical" | "Variant" | "Overlap" | "Suggestion"
      discussion_entity_type: "Canonical" | "Variant" | "Overlap" | "Suggestion"
      governance_status:
        | "Draft"
        | "Active"
        | "UnderReview"
        | "Contested"
        | "Merged"
        | "Deprecated"
      import_session_status: "Running" | "Completed" | "Failed"
      module_review_status: "pending" | "approved" | "rejected"
      overlap_resolution: "Merged" | "Distinct" | "Competing" | "Deferred"
      overlap_status: "Suggested" | "UnderReview" | "Resolved" | "Ignored"
      playbook_marketplace_status:
        | "draft"
        | "pending_review"
        | "approved"
        | "rejected"
        | "published"
      playbook_type: "strategy" | "initiative"
      presentation_artifact_type:
        | "vision"
        | "survey"
        | "assessment"
        | "platform"
        | "roadmap"
      suggestion_action:
        | "NewCanonical"
        | "AliasToCanonical"
        | "VariantOfCanonical"
        | "Conflict"
        | "Defer"
      suggestion_status:
        | "New"
        | "Reviewed"
        | "Accepted"
        | "Dismissed"
        | "Deferred"
      survey_question_type:
        | "rating"
        | "linear_scale"
        | "dropdown"
        | "multiple_choice"
        | "checkboxes"
        | "short_answer"
        | "long_answer"
        | "date"
      variant_source_type:
        | "api_metric"
        | "import"
        | "input"
        | "manual"
        | "ga4"
        | "tableau"
        | "snowflake"
      variant_status: "Active" | "Deprecated"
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
  public: {
    Enums: {
      alias_status: ["Active", "Deprecated"],
      alias_type: [
        "Legacy",
        "BI_Label",
        "CRM_Field",
        "External_Label",
        "Synonym",
      ],
      category_type: [
        "line_of_business",
        "topic",
        "data_domain",
        "center_of_excellence",
        "information_category",
      ],
      decision_entity_type: ["Canonical", "Variant", "Overlap", "Suggestion"],
      discussion_entity_type: ["Canonical", "Variant", "Overlap", "Suggestion"],
      governance_status: [
        "Draft",
        "Active",
        "UnderReview",
        "Contested",
        "Merged",
        "Deprecated",
      ],
      import_session_status: ["Running", "Completed", "Failed"],
      module_review_status: ["pending", "approved", "rejected"],
      overlap_resolution: ["Merged", "Distinct", "Competing", "Deferred"],
      overlap_status: ["Suggested", "UnderReview", "Resolved", "Ignored"],
      playbook_marketplace_status: [
        "draft",
        "pending_review",
        "approved",
        "rejected",
        "published",
      ],
      playbook_type: ["strategy", "initiative"],
      presentation_artifact_type: [
        "vision",
        "survey",
        "assessment",
        "platform",
        "roadmap",
      ],
      suggestion_action: [
        "NewCanonical",
        "AliasToCanonical",
        "VariantOfCanonical",
        "Conflict",
        "Defer",
      ],
      suggestion_status: [
        "New",
        "Reviewed",
        "Accepted",
        "Dismissed",
        "Deferred",
      ],
      survey_question_type: [
        "rating",
        "linear_scale",
        "dropdown",
        "multiple_choice",
        "checkboxes",
        "short_answer",
        "long_answer",
        "date",
      ],
      variant_source_type: [
        "api_metric",
        "import",
        "input",
        "manual",
        "ga4",
        "tableau",
        "snowflake",
      ],
      variant_status: ["Active", "Deprecated"],
    },
  },
} as const
