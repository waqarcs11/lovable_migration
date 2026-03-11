-- Fix 1: Recreate the github_connections_safe view with tenant scoping
-- This prevents cross-tenant data leakage (any authenticated user could see all connections)
CREATE OR REPLACE VIEW public.github_connections_safe AS
SELECT 
  id, tenant_id, user_id, connection_type,
  repository_owner, repository_name, default_branch,
  last_synced_at, created_at, updated_at
FROM github_connections
WHERE tenant_id = get_current_user_tenant_id_safe()
   OR tenant_id IS NULL;

-- Ensure authenticated role can still SELECT from the safe view
GRANT SELECT ON public.github_connections_safe TO authenticated;

-- Fix 2: Add encryption validation constraint (matching Jira's pattern)
-- Ensures tokens stored in the table appear to be encrypted (base64, >50 chars)
ALTER TABLE public.github_connections
ADD CONSTRAINT access_token_appears_encrypted 
CHECK (length(access_token) > 50 AND access_token ~ '^[A-Za-z0-9+/]+=*$');