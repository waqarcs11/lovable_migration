-- Create tenant_assessment_modules table for tenant-specific module customizations
-- This allows each tenant to have their own module ordering/structure while referencing base playbook modules
CREATE TABLE public.tenant_assessment_modules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  base_module_id TEXT NOT NULL, -- References the original module ID (e.g., "1.1")
  display_order INTEGER NOT NULL,
  custom_name TEXT, -- Optional override of module name
  custom_description TEXT, -- Optional override of description
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, base_module_id)
);

-- Enable RLS
ALTER TABLE public.tenant_assessment_modules ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view their tenant's modules"
  ON public.tenant_assessment_modules
  FOR SELECT
  USING (public.user_belongs_to_tenant(tenant_id));

CREATE POLICY "Users can manage their tenant's modules"
  ON public.tenant_assessment_modules
  FOR ALL
  USING (public.user_belongs_to_tenant(tenant_id));

-- Create module_structure_changelog table for mandatory tracking of structure changes
CREATE TABLE public.module_structure_changelog (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  change_type TEXT NOT NULL CHECK (change_type IN ('reorder', 'rename', 'add', 'remove', 'disable')),
  affected_module_id UUID REFERENCES public.tenant_assessment_modules(id),
  base_module_id TEXT, -- For tracking even if module is deleted
  previous_value JSONB,
  new_value JSONB,
  change_reason TEXT NOT NULL, -- Mandatory explanation
  changed_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.module_structure_changelog ENABLE ROW LEVEL SECURITY;

-- RLS policies for changelog
CREATE POLICY "Users can view their tenant's changelog"
  ON public.module_structure_changelog
  FOR SELECT
  USING (public.user_belongs_to_tenant(tenant_id));

CREATE POLICY "Users can insert their tenant's changelog"
  ON public.module_structure_changelog
  FOR INSERT
  WITH CHECK (public.user_belongs_to_tenant(tenant_id));

-- Trigger for updated_at on tenant_assessment_modules
CREATE TRIGGER update_tenant_assessment_modules_updated_at
  BEFORE UPDATE ON public.tenant_assessment_modules
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();