-- 1. Add pricing tier and price to playbooks table
ALTER TABLE public.playbooks 
ADD COLUMN IF NOT EXISTS pricing_tier text DEFAULT 'free',
ADD COLUMN IF NOT EXISTS price_cents integer DEFAULT 0;

-- 2. Add license tier to installed_playbooks
ALTER TABLE public.installed_playbooks 
ADD COLUMN IF NOT EXISTS license_tier text DEFAULT 'simple';

-- 3. Create module connections table (cross-playbook linking)
CREATE TABLE public.playbook_module_connections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_module_id uuid NOT NULL REFERENCES public.playbook_modules(id) ON DELETE CASCADE,
  target_module_id uuid NOT NULL REFERENCES public.playbook_modules(id) ON DELETE CASCADE,
  connection_type text NOT NULL DEFAULT 'related',
  tenant_id uuid REFERENCES public.tenants(id) ON DELETE CASCADE,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT different_modules CHECK (source_module_id != target_module_id)
);

-- 4. Create tenant module customizations table (premium feature)
CREATE TABLE public.tenant_module_customizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  installed_playbook_id uuid NOT NULL REFERENCES public.installed_playbooks(id) ON DELETE CASCADE,
  module_id uuid NOT NULL REFERENCES public.playbook_modules(id) ON DELETE CASCADE,
  custom_name text,
  custom_description text,
  custom_documentation text,
  is_hidden boolean DEFAULT false,
  sort_order_override integer,
  custom_metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(installed_playbook_id, module_id)
);

-- 5. Enable RLS on new tables
ALTER TABLE public.playbook_module_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tenant_module_customizations ENABLE ROW LEVEL SECURITY;

-- 6. RLS policies for playbook_module_connections
-- Owner-defined connections (tenant_id IS NULL) visible to all authenticated
CREATE POLICY "Authenticated users can view owner-defined connections"
ON public.playbook_module_connections FOR SELECT
USING (auth.uid() IS NOT NULL AND tenant_id IS NULL);

-- Tenant-specific connections visible to tenant members
CREATE POLICY "Tenant members can view their connections"
ON public.playbook_module_connections FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

-- Playbook owners can create owner-defined connections
CREATE POLICY "Playbook owners can create owner connections"
ON public.playbook_module_connections FOR INSERT
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND tenant_id IS NULL 
  AND created_by = auth.uid()
  AND EXISTS (
    SELECT 1 FROM playbook_modules pm
    JOIN playbooks p ON p.id = pm.playbook_id
    WHERE pm.id = source_module_id
    AND (p.owner_id = auth.uid() OR p.owner_tenant_id = get_current_user_tenant_id_safe())
  )
);

-- Tenant members can create tenant-specific connections (premium feature)
CREATE POLICY "Tenant members can create tenant connections"
ON public.playbook_module_connections FOR INSERT
WITH CHECK (
  tenant_id = get_current_user_tenant_id_safe()
  AND created_by = auth.uid()
);

-- Delete policies
CREATE POLICY "Playbook owners can delete owner connections"
ON public.playbook_module_connections FOR DELETE
USING (
  tenant_id IS NULL 
  AND created_by = auth.uid()
);

CREATE POLICY "Tenant members can delete their connections"
ON public.playbook_module_connections FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- 7. RLS policies for tenant_module_customizations
CREATE POLICY "Tenant members can view their customizations"
ON public.tenant_module_customizations FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM installed_playbooks ip
    WHERE ip.id = installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

CREATE POLICY "Tenant members can create customizations"
ON public.tenant_module_customizations FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM installed_playbooks ip
    WHERE ip.id = installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

CREATE POLICY "Tenant members can update their customizations"
ON public.tenant_module_customizations FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM installed_playbooks ip
    WHERE ip.id = installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

CREATE POLICY "Tenant members can delete their customizations"
ON public.tenant_module_customizations FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM installed_playbooks ip
    WHERE ip.id = installed_playbook_id
    AND ip.tenant_id = get_current_user_tenant_id_safe()
  )
);

-- 8. Add updated_at trigger for customizations
CREATE TRIGGER update_tenant_module_customizations_updated_at
BEFORE UPDATE ON public.tenant_module_customizations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();