
-- ============================================================
-- Drop initial Metrics tables (no data yet)
-- ============================================================
DROP TABLE IF EXISTS public.metric_aliases CASCADE;
DROP TABLE IF EXISTS public.metric_variants CASCADE;
DROP TABLE IF EXISTS public.canonical_metrics CASCADE;

-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE public.governance_status AS ENUM ('Draft','Active','UnderReview','Contested','Merged','Deprecated');
CREATE TYPE public.variant_source_type AS ENUM ('api_metric','import','input','manual','ga4','tableau','snowflake');
CREATE TYPE public.variant_status AS ENUM ('Active','Deprecated');
CREATE TYPE public.alias_status AS ENUM ('Active','Deprecated');
CREATE TYPE public.alias_type AS ENUM ('Legacy','BI_Label','CRM_Field','External_Label','Synonym');
CREATE TYPE public.import_session_status AS ENUM ('Running','Completed','Failed');
CREATE TYPE public.suggestion_action AS ENUM ('NewCanonical','AliasToCanonical','VariantOfCanonical','Conflict','Defer');
CREATE TYPE public.suggestion_status AS ENUM ('New','Reviewed','Accepted','Dismissed','Deferred');
CREATE TYPE public.overlap_status AS ENUM ('Suggested','UnderReview','Resolved','Ignored');
CREATE TYPE public.overlap_resolution AS ENUM ('Merged','Distinct','Competing','Deferred');
CREATE TYPE public.discussion_entity_type AS ENUM ('Canonical','Variant','Overlap','Suggestion');
CREATE TYPE public.decision_entity_type AS ENUM ('Canonical','Variant','Overlap','Suggestion');

-- ============================================================
-- 1. metrics (CanonicalMetricIdentity)
-- ============================================================
CREATE TABLE public.metrics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  canonical_name text NOT NULL,
  business_definition text NOT NULL DEFAULT '',
  description text,
  domain text,
  governance_status public.governance_status NOT NULL DEFAULT 'Draft',
  confidence_score integer NOT NULL DEFAULT 50,
  steward_user_id uuid,
  merged_into_metric_id uuid REFERENCES public.metrics(id) ON DELETE SET NULL,
  created_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. metric_variants
CREATE TABLE public.metric_variants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_id uuid NOT NULL REFERENCES public.metrics(id) ON DELETE CASCADE,
  variant_name text,
  system_of_record text NOT NULL,
  source_type public.variant_source_type NOT NULL DEFAULT 'manual',
  grain text,
  time_scope text,
  date_field_name text,
  logic_expression text,
  logic_hash text,
  logic_summary text,
  trust_score integer NOT NULL DEFAULT 50,
  status public.variant_status NOT NULL DEFAULT 'Active',
  created_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. aliases
CREATE TABLE public.aliases (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  alias_name text NOT NULL,
  status public.alias_status NOT NULL DEFAULT 'Active',
  alias_type public.alias_type NOT NULL DEFAULT 'Synonym',
  system text,
  created_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. metric_aliases (pivot)
CREATE TABLE public.metric_aliases (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  metric_id uuid REFERENCES public.metrics(id) ON DELETE CASCADE,
  variant_id uuid REFERENCES public.metric_variants(id) ON DELETE CASCADE,
  alias_id uuid NOT NULL REFERENCES public.aliases(id) ON DELETE CASCADE,
  is_primary boolean NOT NULL DEFAULT false,
  CONSTRAINT metric_or_variant_required CHECK (
    (metric_id IS NOT NULL AND variant_id IS NULL)
    OR (metric_id IS NULL AND variant_id IS NOT NULL)
  )
);

-- 5. metric_import_sessions
CREATE TABLE public.metric_import_sessions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  tool_context text NOT NULL,
  status public.import_session_status NOT NULL DEFAULT 'Running',
  created_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 6. metric_suggestions
CREATE TABLE public.metric_suggestions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id uuid NOT NULL REFERENCES public.metric_import_sessions(id) ON DELETE CASCADE,
  source_system text NOT NULL,
  source_object_type text NOT NULL,
  source_object_ids jsonb DEFAULT '[]',
  suggested_name text NOT NULL,
  suggested_definition text NOT NULL DEFAULT '',
  suggested_formula text,
  suggested_topic text,
  suggested_grain text,
  suggested_time_scope text,
  suggested_date_field text,
  known_metric_candidate_ids jsonb,
  similarity_breakdown jsonb,
  recommended_action public.suggestion_action NOT NULL DEFAULT 'NewCanonical',
  recommended_canonical_id uuid REFERENCES public.metrics(id) ON DELETE SET NULL,
  ignore boolean NOT NULL DEFAULT false,
  status public.suggestion_status NOT NULL DEFAULT 'New',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 7. metric_overlaps
CREATE TABLE public.metric_overlaps (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  metric_id_a uuid NOT NULL REFERENCES public.metrics(id) ON DELETE CASCADE,
  metric_id_b uuid NOT NULL REFERENCES public.metrics(id) ON DELETE CASCADE,
  similarity_score integer NOT NULL DEFAULT 0,
  similarity_breakdown jsonb,
  status public.overlap_status NOT NULL DEFAULT 'Suggested',
  resolution public.overlap_resolution,
  created_by_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 8. discussion_threads
CREATE TABLE public.discussion_threads (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type public.discussion_entity_type NOT NULL,
  entity_id text NOT NULL,
  created_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 9. discussion_messages
CREATE TABLE public.discussion_messages (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  thread_id uuid NOT NULL REFERENCES public.discussion_threads(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 10. decision_logs
CREATE TABLE public.decision_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type public.decision_entity_type NOT NULL,
  entity_id text NOT NULL,
  decision_type text NOT NULL,
  decision_payload jsonb DEFAULT '{}',
  decided_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 11. audit_logs
CREATE TABLE public.audit_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  field_name text NOT NULL,
  old_value text,
  new_value text,
  changed_by_user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- RLS
-- ============================================================
ALTER TABLE public.metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_aliases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_import_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_overlaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.decision_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- metrics
CREATE POLICY "metrics_select" ON public.metrics FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "metrics_insert" ON public.metrics FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "metrics_update" ON public.metrics FOR UPDATE USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "metrics_delete" ON public.metrics FOR DELETE USING (team_id = get_current_user_tenant_id_safe());

-- metric_variants (tenant-scoped via parent metrics)
CREATE POLICY "variants_select" ON public.metric_variants FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.metrics m WHERE m.id = metric_variants.metric_id AND m.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "variants_insert" ON public.metric_variants FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.metrics m WHERE m.id = metric_variants.metric_id AND m.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "variants_update" ON public.metric_variants FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.metrics m WHERE m.id = metric_variants.metric_id AND m.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "variants_delete" ON public.metric_variants FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.metrics m WHERE m.id = metric_variants.metric_id AND m.team_id = get_current_user_tenant_id_safe()));

-- aliases
CREATE POLICY "aliases_select" ON public.aliases FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "aliases_insert" ON public.aliases FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "aliases_update" ON public.aliases FOR UPDATE USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "aliases_delete" ON public.aliases FOR DELETE USING (team_id = get_current_user_tenant_id_safe());

-- metric_aliases (pivot — scoped via alias)
CREATE POLICY "metric_aliases_select" ON public.metric_aliases FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.aliases a WHERE a.id = metric_aliases.alias_id AND a.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "metric_aliases_insert" ON public.metric_aliases FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.aliases a WHERE a.id = metric_aliases.alias_id AND a.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "metric_aliases_delete" ON public.metric_aliases FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.aliases a WHERE a.id = metric_aliases.alias_id AND a.team_id = get_current_user_tenant_id_safe()));

-- import sessions
CREATE POLICY "import_sessions_select" ON public.metric_import_sessions FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "import_sessions_insert" ON public.metric_import_sessions FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "import_sessions_update" ON public.metric_import_sessions FOR UPDATE USING (team_id = get_current_user_tenant_id_safe());

-- suggestions (scoped via session -> team)
CREATE POLICY "suggestions_select" ON public.metric_suggestions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.metric_import_sessions s WHERE s.id = metric_suggestions.session_id AND s.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "suggestions_insert" ON public.metric_suggestions FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.metric_import_sessions s WHERE s.id = metric_suggestions.session_id AND s.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "suggestions_update" ON public.metric_suggestions FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.metric_import_sessions s WHERE s.id = metric_suggestions.session_id AND s.team_id = get_current_user_tenant_id_safe()));

-- overlaps
CREATE POLICY "overlaps_select" ON public.metric_overlaps FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "overlaps_insert" ON public.metric_overlaps FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "overlaps_update" ON public.metric_overlaps FOR UPDATE USING (team_id = get_current_user_tenant_id_safe());

-- discussion threads
CREATE POLICY "threads_select" ON public.discussion_threads FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "threads_insert" ON public.discussion_threads FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());

-- discussion messages (scoped via thread)
CREATE POLICY "messages_select" ON public.discussion_messages FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.discussion_threads t WHERE t.id = discussion_messages.thread_id AND t.team_id = get_current_user_tenant_id_safe()));
CREATE POLICY "messages_insert" ON public.discussion_messages FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.discussion_threads t WHERE t.id = discussion_messages.thread_id AND t.team_id = get_current_user_tenant_id_safe()));

-- decision logs
CREATE POLICY "decisions_select" ON public.decision_logs FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "decisions_insert" ON public.decision_logs FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());

-- audit logs
CREATE POLICY "audit_select" ON public.audit_logs FOR SELECT USING (team_id = get_current_user_tenant_id_safe());
CREATE POLICY "audit_insert" ON public.audit_logs FOR INSERT WITH CHECK (team_id = get_current_user_tenant_id_safe());

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX idx_metrics_team_name ON public.metrics(team_id, canonical_name);
CREATE INDEX idx_variants_metric_system ON public.metric_variants(metric_id, system_of_record);
CREATE INDEX idx_aliases_team_name ON public.aliases(team_id, alias_name);
CREATE INDEX idx_suggestions_session_status ON public.metric_suggestions(session_id, status);
CREATE INDEX idx_overlaps_team_status_score ON public.metric_overlaps(team_id, status, similarity_score);
CREATE INDEX idx_metric_aliases_metric ON public.metric_aliases(metric_id);
CREATE INDEX idx_metric_aliases_variant ON public.metric_aliases(variant_id);
CREATE INDEX idx_metric_aliases_alias ON public.metric_aliases(alias_id);
CREATE INDEX idx_threads_entity ON public.discussion_threads(team_id, entity_type, entity_id);
CREATE INDEX idx_messages_thread ON public.discussion_messages(thread_id);
CREATE INDEX idx_decisions_entity ON public.decision_logs(team_id, entity_type, entity_id);
CREATE INDEX idx_audit_entity ON public.audit_logs(team_id, entity_type, entity_id);

-- ============================================================
-- TRIGGERS (updated_at)
-- ============================================================
CREATE TRIGGER update_metrics_updated_at BEFORE UPDATE ON public.metrics FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_metric_variants_updated_at BEFORE UPDATE ON public.metric_variants FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_aliases_updated_at BEFORE UPDATE ON public.aliases FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_import_sessions_updated_at BEFORE UPDATE ON public.metric_import_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_suggestions_updated_at BEFORE UPDATE ON public.metric_suggestions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_overlaps_updated_at BEFORE UPDATE ON public.metric_overlaps FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_threads_updated_at BEFORE UPDATE ON public.discussion_threads FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
