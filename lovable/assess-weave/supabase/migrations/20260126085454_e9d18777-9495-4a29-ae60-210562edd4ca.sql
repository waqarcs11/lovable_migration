-- Create enum for playbook types
CREATE TYPE public.playbook_type AS ENUM ('strategy', 'initiative');

-- Create enum for marketplace status
CREATE TYPE public.playbook_marketplace_status AS ENUM ('draft', 'pending_review', 'approved', 'rejected', 'published');

-- Create enum for module review status  
CREATE TYPE public.module_review_status AS ENUM ('pending', 'approved', 'rejected');

-- Add new columns to playbooks table for ownership and marketplace
ALTER TABLE public.playbooks
ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS owner_tenant_id uuid REFERENCES public.tenants(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS playbook_type text DEFAULT 'strategy',
ADD COLUMN IF NOT EXISTS cloned_from_id uuid REFERENCES public.playbooks(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS marketplace_status text DEFAULT 'draft',
ADD COLUMN IF NOT EXISTS marketplace_submitted_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS marketplace_reviewed_at timestamp with time zone,
ADD COLUMN IF NOT EXISTS marketplace_reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS marketplace_rejection_reason text;

-- Create playbook_lob_templates table for LOB templates within playbooks
CREATE TABLE IF NOT EXISTS public.playbook_lob_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playbook_id uuid NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create playbook_topic_templates table for topic templates within playbooks
CREATE TABLE IF NOT EXISTS public.playbook_topic_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playbook_id uuid NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  sort_order integer DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create installed_playbooks table to track which playbooks are installed per tenant
CREATE TABLE IF NOT EXISTS public.installed_playbooks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  playbook_id uuid NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  installed_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  installed_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, playbook_id)
);

-- Create playbook_lob_mappings table for mapping playbook LOB templates to tenant LOBs
CREATE TABLE IF NOT EXISTS public.playbook_lob_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installed_playbook_id uuid NOT NULL REFERENCES public.installed_playbooks(id) ON DELETE CASCADE,
  playbook_lob_template_id uuid NOT NULL REFERENCES public.playbook_lob_templates(id) ON DELETE CASCADE,
  tenant_lob_id uuid REFERENCES public.lines_of_business(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create playbook_topic_mappings table for mapping playbook topics to tenant topics
CREATE TABLE IF NOT EXISTS public.playbook_topic_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installed_playbook_id uuid NOT NULL REFERENCES public.installed_playbooks(id) ON DELETE CASCADE,
  playbook_topic_template_id uuid NOT NULL REFERENCES public.playbook_topic_templates(id) ON DELETE CASCADE,
  tenant_topic_id uuid REFERENCES public.topics(id) ON DELETE SET NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Create playbook_module_reviews for tracking new module submissions
CREATE TABLE IF NOT EXISTS public.playbook_module_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  playbook_id uuid NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.playbook_modules(id) ON DELETE CASCADE,
  review_status text DEFAULT 'pending',
  submitted_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  submitted_at timestamp with time zone NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamp with time zone,
  review_notes text,
  is_new_module boolean DEFAULT true
);

-- Enable RLS on new tables
ALTER TABLE public.playbook_lob_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_topic_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.installed_playbooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_lob_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_topic_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbook_module_reviews ENABLE ROW LEVEL SECURITY;

-- RLS Policies for playbook_lob_templates
CREATE POLICY "Authenticated users can view playbook LOB templates"
ON public.playbook_lob_templates FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Playbook owners can manage LOB templates"
ON public.playbook_lob_templates FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_lob_templates.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_lob_templates.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  )
);

-- RLS Policies for playbook_topic_templates
CREATE POLICY "Authenticated users can view playbook topic templates"
ON public.playbook_topic_templates FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Playbook owners can manage topic templates"
ON public.playbook_topic_templates FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_topic_templates.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_topic_templates.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  )
);

-- RLS Policies for installed_playbooks
CREATE POLICY "Tenant members can view their installed playbooks"
ON public.installed_playbooks FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can install playbooks"
ON public.installed_playbooks FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe() AND installed_by = auth.uid());

CREATE POLICY "Tenant members can uninstall playbooks"
ON public.installed_playbooks FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- RLS Policies for playbook_lob_mappings
CREATE POLICY "Tenant members can view their LOB mappings"
ON public.playbook_lob_mappings FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_lob_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

CREATE POLICY "Tenant members can manage their LOB mappings"
ON public.playbook_lob_mappings FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_lob_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_lob_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

-- RLS Policies for playbook_topic_mappings
CREATE POLICY "Tenant members can view their topic mappings"
ON public.playbook_topic_mappings FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_topic_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

CREATE POLICY "Tenant members can manage their topic mappings"
ON public.playbook_topic_mappings FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_topic_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.installed_playbooks ip
    WHERE ip.id = playbook_topic_mappings.installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

-- RLS Policies for playbook_module_reviews
CREATE POLICY "Authenticated users can view module reviews"
ON public.playbook_module_reviews FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Playbook owners can submit module reviews"
ON public.playbook_module_reviews FOR INSERT
WITH CHECK (
  submitted_by = auth.uid() AND
  EXISTS (
    SELECT 1 FROM public.playbooks p
    WHERE p.id = playbook_module_reviews.playbook_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  )
);

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_playbooks_owner_id ON public.playbooks(owner_id);
CREATE INDEX IF NOT EXISTS idx_playbooks_owner_tenant_id ON public.playbooks(owner_tenant_id);
CREATE INDEX IF NOT EXISTS idx_playbooks_marketplace_status ON public.playbooks(marketplace_status);
CREATE INDEX IF NOT EXISTS idx_installed_playbooks_tenant_id ON public.installed_playbooks(tenant_id);
CREATE INDEX IF NOT EXISTS idx_playbook_lob_templates_playbook_id ON public.playbook_lob_templates(playbook_id);
CREATE INDEX IF NOT EXISTS idx_playbook_topic_templates_playbook_id ON public.playbook_topic_templates(playbook_id);