-- Phase 1.3: Migrate existing users to organization_memberships
-- All existing users become 'owner' of their current tenant

INSERT INTO public.organization_memberships (user_id, tenant_id, role, is_active)
SELECT 
  p.user_id,
  p.tenant_id,
  'owner',  -- Existing users get owner role
  true
FROM public.profiles p
WHERE NOT EXISTS (
  -- Avoid duplicates if already migrated
  SELECT 1 FROM public.organization_memberships om 
  WHERE om.user_id = p.user_id AND om.tenant_id = p.tenant_id
);