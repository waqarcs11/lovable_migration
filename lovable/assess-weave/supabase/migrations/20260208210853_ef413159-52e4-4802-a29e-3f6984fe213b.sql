
-- Playbook presentation templates: deck templates owned by a playbook
CREATE TABLE public.playbook_presentation_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  playbook_id UUID NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  theme TEXT NOT NULL DEFAULT 'dark',
  primary_color TEXT NOT NULL DEFAULT '#16a34a',
  secondary_color TEXT NOT NULL DEFAULT '#059669',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Slides within a presentation template
CREATE TABLE public.playbook_presentation_template_artifacts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  template_id UUID NOT NULL REFERENCES public.playbook_presentation_templates(id) ON DELETE CASCADE,
  artifact_type public.presentation_artifact_type NOT NULL,
  artifact_reference_id TEXT,
  config JSONB NOT NULL DEFAULT '{}',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Track presentation origin: which template was it created from
ALTER TABLE public.presentations
ADD COLUMN source_template_id UUID REFERENCES public.playbook_presentation_templates(id) ON DELETE SET NULL;

-- RLS: Templates are readable by all authenticated users (marketplace content)
ALTER TABLE public.playbook_presentation_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_presentation_template_artifacts ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read templates
CREATE POLICY "Authenticated users can view playbook presentation templates"
ON public.playbook_presentation_templates FOR SELECT
TO authenticated
USING (true);

-- Playbook owners can insert/update/delete templates
CREATE POLICY "Playbook owners can insert templates"
ON public.playbook_presentation_templates FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = (
      SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
    ))
  )
);

CREATE POLICY "Playbook owners can update templates"
ON public.playbook_presentation_templates FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = (
      SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
    ))
  )
);

CREATE POLICY "Playbook owners can delete templates"
ON public.playbook_presentation_templates FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = (
      SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
    ))
  )
);

-- Template artifacts: readable by all authenticated
CREATE POLICY "Authenticated users can view template artifacts"
ON public.playbook_presentation_template_artifacts FOR SELECT
TO authenticated
USING (true);

-- Write access for template artifacts via template ownership
CREATE POLICY "Template owners can insert artifacts"
ON public.playbook_presentation_template_artifacts FOR INSERT
TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.playbook_presentation_templates t
    JOIN public.playbooks p ON p.id = t.playbook_id
    WHERE t.id = template_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = (
      SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
    ))
  )
);

CREATE POLICY "Template owners can update artifacts"
ON public.playbook_presentation_template_artifacts FOR UPDATE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.playbook_presentation_templates t
    JOIN public.playbooks p ON p.id = t.playbook_id
    WHERE t.id = template_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = (
      SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
    ))
  )
);

CREATE POLICY "Template owners can delete artifacts"
ON public.playbook_presentation_template_artifacts FOR DELETE
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.playbook_presentation_templates t
    JOIN public.playbooks p ON p.id = t.playbook_id
    WHERE t.id = template_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = (
      SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid() LIMIT 1
    ))
  )
);

-- Seed: BI Migration Blueprint presentation template
INSERT INTO public.playbook_presentation_templates (id, playbook_id, title, description, theme, primary_color, secondary_color, sort_order)
VALUES (
  'b1a1b001-0001-4000-8000-000000000001',
  '072f0643-8003-44f7-ae2c-fd8ad1ef5836',
  'BI Migration Executive Brief',
  'Pre-configured deck for presenting BI platform migration strategy, readiness assessment, and phased roadmap',
  'dark',
  '#0891b2',
  '#06b6d4',
  0
);

-- Seed template artifacts (slides)
INSERT INTO public.playbook_presentation_template_artifacts (template_id, artifact_type, config, sort_order)
VALUES
  (
    'b1a1b001-0001-4000-8000-000000000001',
    'vision',
    '{"title": "BI Migration Strategy", "subtitle": "Platform Modernization Roadmap", "highlight": "Migration Blueprint", "filterMode": "strategic", "viewMode": "challenge"}'::jsonb,
    0
  ),
  (
    'b1a1b001-0001-4000-8000-000000000001',
    'platform',
    '{"platformType": "BI", "title": "Platform Landscape", "subtitle": "Current State → Target Architecture", "domainCategoryType": "data_domain"}'::jsonb,
    1
  ),
  (
    'b1a1b001-0001-4000-8000-000000000001',
    'assessment',
    '{"title": "Migration Readiness", "subtitle": "Organizational Assessment Results"}'::jsonb,
    2
  ),
  (
    'b1a1b001-0001-4000-8000-000000000001',
    'roadmap',
    '{"title": "Migration Roadmap", "subtitle": "Phased Implementation Plan", "categoryType": "topic", "metrics": ["Platform adoption rate", "Report migration %", "User satisfaction score", "TCO reduction"]}'::jsonb,
    3
  );

-- Add timestamp trigger
CREATE TRIGGER update_playbook_presentation_templates_updated_at
BEFORE UPDATE ON public.playbook_presentation_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_playbook_presentation_template_artifacts_updated_at
BEFORE UPDATE ON public.playbook_presentation_template_artifacts
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
