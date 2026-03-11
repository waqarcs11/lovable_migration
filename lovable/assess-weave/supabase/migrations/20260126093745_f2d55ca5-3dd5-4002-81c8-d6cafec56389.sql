-- ============================================
-- UNIFIED CATEGORY SYSTEM MIGRATION
-- ============================================

-- 1. Create category_type enum
CREATE TYPE public.category_type AS ENUM (
  'line_of_business',
  'topic',
  'data_domain',
  'center_of_excellence',
  'information_category'
);

-- 2. Create unified categories table
CREATE TABLE public.categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  category_type category_type NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  objective TEXT, -- For LOB backwards compatibility
  color TEXT, -- Optional color for visual distinction
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, category_type, name)
);

-- 3. Create initiative_categories junction table
CREATE TABLE public.initiative_categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  initiative_id UUID NOT NULL REFERENCES public.initiatives(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(initiative_id, category_id)
);

-- 4. Create playbook_category_templates table
CREATE TABLE public.playbook_category_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  playbook_id UUID NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  category_type category_type NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(playbook_id, category_type, name)
);

-- 5. Create playbook_category_mappings table (links templates to tenant categories)
CREATE TABLE public.playbook_category_mappings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  installed_playbook_id UUID NOT NULL REFERENCES public.installed_playbooks(id) ON DELETE CASCADE,
  playbook_category_template_id UUID NOT NULL REFERENCES public.playbook_category_templates(id) ON DELETE CASCADE,
  tenant_category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(installed_playbook_id, playbook_category_template_id)
);

-- 6. Enable RLS on all new tables
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiative_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_category_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_category_mappings ENABLE ROW LEVEL SECURITY;

-- 7. RLS Policies for categories
CREATE POLICY "Tenant members can view their categories"
  ON public.categories FOR SELECT
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert categories"
  ON public.categories FOR INSERT
  WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their categories"
  ON public.categories FOR UPDATE
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their categories"
  ON public.categories FOR DELETE
  USING (tenant_id = get_current_user_tenant_id_safe());

-- 8. RLS Policies for initiative_categories
CREATE POLICY "Tenant members can view initiative categories"
  ON public.initiative_categories FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.initiatives i
    WHERE i.id = initiative_categories.initiative_id
    AND i.tenant_id = get_current_user_tenant_id_safe()
  ));

CREATE POLICY "Tenant members can insert initiative categories"
  ON public.initiative_categories FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.initiatives i
    WHERE i.id = initiative_categories.initiative_id
    AND i.tenant_id = get_current_user_tenant_id_safe()
  ));

CREATE POLICY "Tenant members can delete initiative categories"
  ON public.initiative_categories FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.initiatives i
    WHERE i.id = initiative_categories.initiative_id
    AND i.tenant_id = get_current_user_tenant_id_safe()
  ));

-- 9. RLS Policies for playbook_category_templates
CREATE POLICY "Authenticated users can view playbook category templates"
  ON public.playbook_category_templates FOR SELECT
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Playbook owners can manage category templates"
  ON public.playbook_category_templates FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_category_templates.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_category_templates.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  ));

-- 10. RLS Policies for playbook_category_mappings
CREATE POLICY "Tenant members can view their category mappings"
  ON public.playbook_category_mappings FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_category_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  ));

CREATE POLICY "Tenant members can manage their category mappings"
  ON public.playbook_category_mappings FOR ALL
  USING (EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_category_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_category_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  ));

-- 11. Migrate existing LOBs to categories
INSERT INTO public.categories (id, tenant_id, category_type, name, description, objective, sort_order, created_at, updated_at)
SELECT id, tenant_id, 'line_of_business'::category_type, name, description, objective, 0, created_at, updated_at
FROM public.lines_of_business;

-- 12. Migrate existing Topics to categories
INSERT INTO public.categories (id, tenant_id, category_type, name, description, sort_order, created_at, updated_at)
SELECT id, tenant_id, 'topic'::category_type, name, description, 0, created_at, updated_at
FROM public.topics;

-- 13. Migrate initiative_lines_of_business to initiative_categories
INSERT INTO public.initiative_categories (initiative_id, category_id, created_at)
SELECT initiative_id, line_of_business_id, created_at
FROM public.initiative_lines_of_business;

-- 14. Migrate initiative_topics to initiative_categories
INSERT INTO public.initiative_categories (initiative_id, category_id, created_at)
SELECT initiative_id, topic_id, created_at
FROM public.initiative_topics;

-- 15. Migrate playbook_lob_templates to playbook_category_templates
INSERT INTO public.playbook_category_templates (id, playbook_id, category_type, name, description, sort_order, created_at, updated_at)
SELECT id, playbook_id, 'line_of_business'::category_type, name, description, sort_order, created_at, updated_at
FROM public.playbook_lob_templates;

-- 16. Migrate playbook_topic_templates to playbook_category_templates
INSERT INTO public.playbook_category_templates (id, playbook_id, category_type, name, description, sort_order, created_at, updated_at)
SELECT id, playbook_id, 'topic'::category_type, name, description, sort_order, created_at, updated_at
FROM public.playbook_topic_templates;

-- 17. Migrate playbook_lob_mappings to playbook_category_mappings
INSERT INTO public.playbook_category_mappings (installed_playbook_id, playbook_category_template_id, tenant_category_id, created_at)
SELECT installed_playbook_id, playbook_lob_template_id, tenant_lob_id, created_at
FROM public.playbook_lob_mappings;

-- 18. Migrate playbook_topic_mappings to playbook_category_mappings
INSERT INTO public.playbook_category_mappings (installed_playbook_id, playbook_category_template_id, tenant_category_id, created_at)
SELECT installed_playbook_id, playbook_topic_template_id, tenant_topic_id, created_at
FROM public.playbook_topic_mappings;

-- 19. Create function to merge categories (transfers all linkages then deletes source)
CREATE OR REPLACE FUNCTION public.merge_categories(
  source_id UUID,
  target_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  source_tenant UUID;
  target_tenant UUID;
  current_tenant UUID;
BEGIN
  -- Get current user's tenant
  current_tenant := get_current_user_tenant_id_safe();
  
  -- Verify both categories belong to current tenant
  SELECT tenant_id INTO source_tenant FROM categories WHERE id = source_id;
  SELECT tenant_id INTO target_tenant FROM categories WHERE id = target_id;
  
  IF source_tenant != current_tenant OR target_tenant != current_tenant THEN
    RAISE EXCEPTION 'Both categories must belong to your tenant';
  END IF;
  
  IF source_id = target_id THEN
    RAISE EXCEPTION 'Cannot merge a category into itself';
  END IF;
  
  -- Transfer initiative_categories linkages (ignore duplicates)
  INSERT INTO initiative_categories (initiative_id, category_id, created_at)
  SELECT initiative_id, target_id, now()
  FROM initiative_categories
  WHERE category_id = source_id
  ON CONFLICT (initiative_id, category_id) DO NOTHING;
  
  -- Delete old linkages
  DELETE FROM initiative_categories WHERE category_id = source_id;
  
  -- Transfer playbook_category_mappings
  UPDATE playbook_category_mappings
  SET tenant_category_id = target_id
  WHERE tenant_category_id = source_id;
  
  -- Delete source category
  DELETE FROM categories WHERE id = source_id;
END;
$$;

-- 20. Update triggers for updated_at
CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_playbook_category_templates_updated_at
  BEFORE UPDATE ON public.playbook_category_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();