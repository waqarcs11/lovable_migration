-- Create assessment_versions table for storing published snapshots
CREATE TABLE public.assessment_versions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
    version_tag TEXT NOT NULL,
    version_number INTEGER NOT NULL DEFAULT 1,
    published_by UUID NOT NULL,
    published_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    notes TEXT,
    commit_sha TEXT,
    snapshot JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create index for faster lookups
CREATE INDEX idx_assessment_versions_tenant_id ON public.assessment_versions(tenant_id);
CREATE INDEX idx_assessment_versions_version_tag ON public.assessment_versions(version_tag);
CREATE UNIQUE INDEX idx_assessment_versions_tenant_version ON public.assessment_versions(tenant_id, version_tag);

-- Enable RLS
ALTER TABLE public.assessment_versions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Tenant members can view their assessment versions"
ON public.assessment_versions
FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert assessment versions"
ON public.assessment_versions
FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe() AND published_by = auth.uid());

-- No update/delete - versions are immutable for audit purposes

-- Add comment for documentation
COMMENT ON TABLE public.assessment_versions IS 'Immutable snapshots of assessment state at publish time for historical viewing and GitHub sync';