-- Block all direct SELECT access to github_connections table (match Jira security pattern)
-- The safe view already exists (github_connections_safe) which excludes access_token

-- First drop the existing permissive SELECT policy if any exists
DROP POLICY IF EXISTS "Users can view their tenant github connections" ON github_connections;
DROP POLICY IF EXISTS "Users can view github connections" ON github_connections;

-- Revoke direct SELECT from authenticated role on the base table
REVOKE SELECT ON github_connections FROM authenticated;

-- Grant SELECT on the safe view (which excludes access_token)
GRANT SELECT ON github_connections_safe TO authenticated;