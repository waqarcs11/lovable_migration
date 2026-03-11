-- Create table for GitHub repository connections
-- Supports both global playbook repos and tenant-specific repos
CREATE TABLE public.github_connections (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    connection_type TEXT NOT NULL CHECK (connection_type IN ('playbook_templates', 'tenant_assessments')),
    repository_owner TEXT NOT NULL,
    repository_name TEXT NOT NULL,
    default_branch TEXT NOT NULL DEFAULT 'main',
    access_token TEXT NOT NULL,
    token_expires_at TIMESTAMP WITH TIME ZONE,
    last_synced_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    
    -- Ensure unique repo per tenant+type combination
    UNIQUE(tenant_id, connection_type)
);

-- Enable RLS
ALTER TABLE public.github_connections ENABLE ROW LEVEL SECURITY;

-- RLS policies for GitHub connections
CREATE POLICY "Users can view their tenant github connections"
ON public.github_connections
FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe() OR tenant_id IS NULL);

CREATE POLICY "Users can insert github connections for their tenant"
ON public.github_connections
FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe() AND user_id = auth.uid());

CREATE POLICY "Users can update their tenant github connections"
ON public.github_connections
FOR UPDATE
USING (tenant_id = get_current_user_tenant_id_safe() AND user_id = auth.uid());

CREATE POLICY "Users can delete their tenant github connections"
ON public.github_connections
FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe() AND user_id = auth.uid());

-- Create table for tracking published versions
CREATE TABLE public.playbook_versions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    playbook_id UUID NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
    version_tag TEXT NOT NULL,
    commit_sha TEXT,
    published_by UUID NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    notes TEXT,
    
    UNIQUE(playbook_id, version_tag)
);

-- Enable RLS
ALTER TABLE public.playbook_versions ENABLE ROW LEVEL SECURITY;

-- RLS policies for playbook versions
CREATE POLICY "Authenticated users can view playbook versions"
ON public.playbook_versions
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert playbook versions"
ON public.playbook_versions
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND published_by = auth.uid());

-- Add triggers for updated_at
CREATE TRIGGER update_github_connections_updated_at
BEFORE UPDATE ON public.github_connections
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();