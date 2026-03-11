-- Phase 1.1: Add Stytch identity columns to tenants table
-- This is non-destructive: adds nullable columns only

ALTER TABLE public.tenants 
ADD COLUMN IF NOT EXISTS stytch_org_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS sso_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS allowed_auth_methods TEXT[] DEFAULT ARRAY['password', 'oauth'];

-- Add comment for documentation
COMMENT ON COLUMN public.tenants.stytch_org_id IS 'Stytch organization ID for B2B authentication';
COMMENT ON COLUMN public.tenants.sso_enabled IS 'Whether SSO is enabled for this tenant';
COMMENT ON COLUMN public.tenants.allowed_auth_methods IS 'Allowed authentication methods: password, oauth, sso, magic_link';