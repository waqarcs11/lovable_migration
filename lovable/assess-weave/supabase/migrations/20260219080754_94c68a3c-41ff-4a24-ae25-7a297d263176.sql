
-- ============================================================
-- Metrics Glossary V2 — Canonical / Variant / Alias model
-- ============================================================

-- 1. Canonical Metrics — the business concept (meaning)
CREATE TABLE public.canonical_metrics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  business_domain text,          -- e.g. Finance, Marketing, Operations
  owner text,                     -- person/team responsible
  status text NOT NULL DEFAULT 'draft',  -- draft | approved | deprecated | merged
  merged_into_id uuid REFERENCES public.canonical_metrics(id) ON DELETE SET NULL,
  tags text[] DEFAULT '{}',
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Metric Variants — same meaning, different expression/logic
CREATE TABLE public.metric_variants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  canonical_metric_id uuid NOT NULL REFERENCES public.canonical_metrics(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  source_system text,            -- e.g. Tableau, Power BI, Snowflake
  logic text,                    -- SQL / DAX / formula
  time_grain text,               -- daily, weekly, monthly, etc.
  aggregation text,              -- SUM, AVG, COUNT, etc.
  filters text,                  -- any filter conditions
  grain text,                    -- dimension grain (per customer, per product, etc.)
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Metric Aliases — just another name for a canonical
CREATE TABLE public.metric_aliases (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  canonical_metric_id uuid NOT NULL REFERENCES public.canonical_metrics(id) ON DELETE CASCADE,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  alias_name text NOT NULL,
  source_context text,           -- where this name is used
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================
-- RLS Policies
-- ============================================================

ALTER TABLE public.canonical_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.metric_aliases ENABLE ROW LEVEL SECURITY;

-- Canonical Metrics
CREATE POLICY "Tenant members can view their canonical metrics"
  ON public.canonical_metrics FOR SELECT
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert canonical metrics"
  ON public.canonical_metrics FOR INSERT
  WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their canonical metrics"
  ON public.canonical_metrics FOR UPDATE
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their canonical metrics"
  ON public.canonical_metrics FOR DELETE
  USING (tenant_id = get_current_user_tenant_id_safe());

-- Metric Variants
CREATE POLICY "Tenant members can view their metric variants"
  ON public.metric_variants FOR SELECT
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert metric variants"
  ON public.metric_variants FOR INSERT
  WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their metric variants"
  ON public.metric_variants FOR UPDATE
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their metric variants"
  ON public.metric_variants FOR DELETE
  USING (tenant_id = get_current_user_tenant_id_safe());

-- Metric Aliases
CREATE POLICY "Tenant members can view their metric aliases"
  ON public.metric_aliases FOR SELECT
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert metric aliases"
  ON public.metric_aliases FOR INSERT
  WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their metric aliases"
  ON public.metric_aliases FOR DELETE
  USING (tenant_id = get_current_user_tenant_id_safe());

-- Indexes
CREATE INDEX idx_canonical_metrics_tenant ON public.canonical_metrics(tenant_id);
CREATE INDEX idx_canonical_metrics_status ON public.canonical_metrics(tenant_id, status);
CREATE INDEX idx_metric_variants_canonical ON public.metric_variants(canonical_metric_id);
CREATE INDEX idx_metric_variants_tenant ON public.metric_variants(tenant_id);
CREATE INDEX idx_metric_aliases_canonical ON public.metric_aliases(canonical_metric_id);
CREATE INDEX idx_metric_aliases_tenant ON public.metric_aliases(tenant_id);

-- Updated_at triggers
CREATE TRIGGER update_canonical_metrics_updated_at
  BEFORE UPDATE ON public.canonical_metrics
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_metric_variants_updated_at
  BEFORE UPDATE ON public.metric_variants
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
