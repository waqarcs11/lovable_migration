
-- Create presentation artifact type enum
CREATE TYPE public.presentation_artifact_type AS ENUM ('vision', 'survey', 'assessment');

-- Create presentations table
CREATE TABLE public.presentations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  theme TEXT NOT NULL DEFAULT 'dark' CHECK (theme IN ('light', 'dark')),
  primary_color TEXT NOT NULL DEFAULT '#16a34a',
  secondary_color TEXT NOT NULL DEFAULT '#059669',
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create presentation_artifacts table (ordered collection of artifacts)
CREATE TABLE public.presentation_artifacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  artifact_type public.presentation_artifact_type NOT NULL,
  artifact_reference_id UUID, -- points to survey.id, assessment_version.id, etc. (nullable for vision type)
  config JSONB NOT NULL DEFAULT '{}', -- type-specific configuration
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.presentation_artifacts ENABLE ROW LEVEL SECURITY;

-- Presentations RLS policies (tenant-scoped)
CREATE POLICY "Users can view their tenant presentations"
  ON public.presentations FOR SELECT
  USING (public.user_belongs_to_tenant(tenant_id));

CREATE POLICY "Users can create presentations in their tenant"
  ON public.presentations FOR INSERT
  WITH CHECK (public.user_belongs_to_tenant(tenant_id));

CREATE POLICY "Users can update their tenant presentations"
  ON public.presentations FOR UPDATE
  USING (public.user_belongs_to_tenant(tenant_id));

CREATE POLICY "Users can delete their tenant presentations"
  ON public.presentations FOR DELETE
  USING (public.user_belongs_to_tenant(tenant_id));

-- Presentation artifacts RLS (via parent presentation tenant)
CREATE POLICY "Users can view artifacts of their tenant presentations"
  ON public.presentation_artifacts FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.presentations p
    WHERE p.id = presentation_id
    AND public.user_belongs_to_tenant(p.tenant_id)
  ));

CREATE POLICY "Users can create artifacts in their tenant presentations"
  ON public.presentation_artifacts FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.presentations p
    WHERE p.id = presentation_id
    AND public.user_belongs_to_tenant(p.tenant_id)
  ));

CREATE POLICY "Users can update artifacts in their tenant presentations"
  ON public.presentation_artifacts FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.presentations p
    WHERE p.id = presentation_id
    AND public.user_belongs_to_tenant(p.tenant_id)
  ));

CREATE POLICY "Users can delete artifacts from their tenant presentations"
  ON public.presentation_artifacts FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.presentations p
    WHERE p.id = presentation_id
    AND public.user_belongs_to_tenant(p.tenant_id)
  ));

-- Indexes
CREATE INDEX idx_presentations_tenant ON public.presentations(tenant_id);
CREATE INDEX idx_presentation_artifacts_presentation ON public.presentation_artifacts(presentation_id);
CREATE INDEX idx_presentation_artifacts_sort ON public.presentation_artifacts(presentation_id, sort_order);

-- Updated_at triggers
CREATE TRIGGER update_presentations_updated_at
  BEFORE UPDATE ON public.presentations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_presentation_artifacts_updated_at
  BEFORE UPDATE ON public.presentation_artifacts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
