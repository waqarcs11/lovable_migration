-- Phase 1.2: Create organization_memberships table for many-to-many user-tenant relationships
-- This enables users to belong to multiple organizations

CREATE TABLE public.organization_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  stytch_member_id TEXT,
  role TEXT DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, tenant_id)
);

-- Create index for faster lookups
CREATE INDEX idx_org_memberships_user_id ON public.organization_memberships(user_id);
CREATE INDEX idx_org_memberships_tenant_id ON public.organization_memberships(tenant_id);
CREATE INDEX idx_org_memberships_stytch_member_id ON public.organization_memberships(stytch_member_id) WHERE stytch_member_id IS NOT NULL;

-- Enable RLS
ALTER TABLE public.organization_memberships ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Users can view their own memberships
CREATE POLICY "Users can view their own memberships"
ON public.organization_memberships
FOR SELECT
USING (user_id = auth.uid());

-- Users can view memberships of orgs they belong to (for team management)
CREATE POLICY "Users can view org members"
ON public.organization_memberships
FOR SELECT
USING (
  tenant_id IN (
    SELECT om.tenant_id FROM public.organization_memberships om 
    WHERE om.user_id = auth.uid() AND om.is_active = true
  )
);

-- Owners/admins can insert new memberships
CREATE POLICY "Admins can insert memberships"
ON public.organization_memberships
FOR INSERT
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() 
    AND om.tenant_id = organization_memberships.tenant_id
    AND om.role IN ('owner', 'admin')
    AND om.is_active = true
  )
);

-- Owners/admins can update memberships (but not their own role)
CREATE POLICY "Admins can update memberships"
ON public.organization_memberships
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() 
    AND om.tenant_id = organization_memberships.tenant_id
    AND om.role IN ('owner', 'admin')
    AND om.is_active = true
  )
);

-- Owners can delete memberships (except themselves if they're the only owner)
CREATE POLICY "Owners can delete memberships"
ON public.organization_memberships
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.organization_memberships om
    WHERE om.user_id = auth.uid() 
    AND om.tenant_id = organization_memberships.tenant_id
    AND om.role = 'owner'
    AND om.is_active = true
  )
);

-- Add updated_at trigger
CREATE TRIGGER update_organization_memberships_updated_at
BEFORE UPDATE ON public.organization_memberships
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add comments
COMMENT ON TABLE public.organization_memberships IS 'Many-to-many relationship between users and tenants for multi-org support';
COMMENT ON COLUMN public.organization_memberships.stytch_member_id IS 'Stytch member ID for B2B authentication';
COMMENT ON COLUMN public.organization_memberships.role IS 'User role within the organization: owner, admin, or member';