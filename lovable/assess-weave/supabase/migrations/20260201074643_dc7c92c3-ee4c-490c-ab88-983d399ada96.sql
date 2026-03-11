-- Phase 1.4: Create get_active_tenant_id() function
-- Reads from JWT claims first, falls back to membership default

CREATE OR REPLACE FUNCTION public.get_active_tenant_id()
RETURNS uuid
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  jwt_tenant_id TEXT;
  default_tenant_id UUID;
BEGIN
  -- First, try to get active_tenant_id from JWT claims
  jwt_tenant_id := current_setting('request.jwt.claims', true)::json->>'active_tenant_id';
  
  IF jwt_tenant_id IS NOT NULL AND jwt_tenant_id != '' THEN
    -- Verify user actually has membership in this tenant
    IF EXISTS (
      SELECT 1 FROM public.organization_memberships
      WHERE user_id = auth.uid()
        AND tenant_id = jwt_tenant_id::uuid
        AND is_active = true
    ) THEN
      RETURN jwt_tenant_id::uuid;
    END IF;
  END IF;
  
  -- Fall back to user's default (first active) membership
  SELECT om.tenant_id INTO default_tenant_id
  FROM public.organization_memberships om
  WHERE om.user_id = auth.uid()
    AND om.is_active = true
  ORDER BY om.created_at ASC
  LIMIT 1;
  
  RETURN default_tenant_id;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.get_active_tenant_id() TO authenticated;

COMMENT ON FUNCTION public.get_active_tenant_id() IS 
'Returns the active tenant ID for the current user. Checks JWT claims first (for tenant switching), then falls back to default membership.';