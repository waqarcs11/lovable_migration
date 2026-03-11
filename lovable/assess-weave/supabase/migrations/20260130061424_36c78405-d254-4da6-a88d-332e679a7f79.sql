-- Table for tenant-created modules that extend an installed playbook
CREATE TABLE public.tenant_playbook_modules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  installed_playbook_id UUID NOT NULL REFERENCES installed_playbooks(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL, -- Custom module ID (tenant-defined)
  category TEXT NOT NULL,
  module_name TEXT NOT NULL,
  description TEXT,
  outcome TEXT,
  documentation TEXT,
  example_output TEXT,
  sort_order INTEGER DEFAULT 0,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.tenant_playbook_modules ENABLE ROW LEVEL SECURITY;

-- Tenant members can view their custom modules
CREATE POLICY "Tenant members can view their custom modules"
  ON public.tenant_playbook_modules
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM installed_playbooks ip
      WHERE ip.id = tenant_playbook_modules.installed_playbook_id
      AND ip.tenant_id = get_current_user_tenant_id_safe()
    )
  );

-- Tenant members can create custom modules
CREATE POLICY "Tenant members can create custom modules"
  ON public.tenant_playbook_modules
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM installed_playbooks ip
      WHERE ip.id = tenant_playbook_modules.installed_playbook_id
      AND ip.tenant_id = get_current_user_tenant_id_safe()
    )
    AND created_by = auth.uid()
  );

-- Tenant members can update their custom modules
CREATE POLICY "Tenant members can update custom modules"
  ON public.tenant_playbook_modules
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM installed_playbooks ip
      WHERE ip.id = tenant_playbook_modules.installed_playbook_id
      AND ip.tenant_id = get_current_user_tenant_id_safe()
    )
  );

-- Tenant members can delete their custom modules
CREATE POLICY "Tenant members can delete custom modules"
  ON public.tenant_playbook_modules
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM installed_playbooks ip
      WHERE ip.id = tenant_playbook_modules.installed_playbook_id
      AND ip.tenant_id = get_current_user_tenant_id_safe()
    )
  );

-- Trigger for updated_at
CREATE TRIGGER update_tenant_playbook_modules_updated_at
  BEFORE UPDATE ON public.tenant_playbook_modules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();