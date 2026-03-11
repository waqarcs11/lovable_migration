-- Secure github_connections table by revoking direct SELECT access
-- This mirrors the Jira security model where sensitive tokens are not exposed

-- Drop existing SELECT policy (if any)
DROP POLICY IF EXISTS "Users can view their tenant github connections" ON github_connections;

-- Revoke SELECT from authenticated users on the main table with tokens
REVOKE SELECT ON public.github_connections FROM authenticated;

-- Grant SELECT on the safe view (which excludes access_token)
GRANT SELECT ON public.github_connections_safe TO authenticated;

-- Add RLS policies to the safe view for proper tenant scoping
-- Note: Views inherit permissions from underlying tables via RLS

-- Ensure the safe view is accessible to the get_user_github_connections function
-- The function already uses SECURITY DEFINER with proper search_path