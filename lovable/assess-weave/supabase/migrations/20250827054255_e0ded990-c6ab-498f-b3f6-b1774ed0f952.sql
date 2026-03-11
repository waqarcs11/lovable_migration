-- Ultimate security: Remove all direct access to token fields at database level

-- Drop existing policies completely 
DROP POLICY IF EXISTS "Users can view their Jira connection metadata" ON jira_connections;
DROP POLICY IF EXISTS "Users can update their Jira connection metadata" ON jira_connections;
DROP POLICY IF EXISTS "Users can delete their own Jira connections" ON jira_connections;
DROP POLICY IF EXISTS "Jira connections can be inserted via edge functions" ON jira_connections;

-- Completely disable RLS and remove any possibility of client access
ALTER TABLE jira_connections DISABLE ROW LEVEL SECURITY;

-- Revoke ALL permissions from authenticated role
REVOKE ALL ON jira_connections FROM authenticated;
REVOKE ALL ON jira_connections FROM anon;

-- Only service role can access this table (for edge functions)
GRANT ALL ON jira_connections TO service_role;

-- Update the safe function to be the ONLY way to access connection data
CREATE OR REPLACE FUNCTION public.get_user_jira_connection_safe()
RETURNS TABLE(
  id UUID,
  user_id UUID,
  tenant_id UUID,
  site_name TEXT,
  site_url TEXT,
  atlassian_account_id TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE
) 
LANGUAGE plpgsql 
SECURITY DEFINER 
STABLE
SET search_path = public
AS $$
BEGIN
  -- Verify user is authenticated
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Return only non-sensitive connection data for the authenticated user
  RETURN QUERY
  SELECT 
    jc.id,
    jc.user_id,
    jc.tenant_id,
    jc.site_name,
    jc.site_url,
    jc.atlassian_account_id,
    jc.expires_at,
    jc.created_at,
    jc.updated_at
  FROM jira_connections jc
  WHERE jc.user_id = auth.uid();
END;
$$;

-- Grant execute permission on the safe function to authenticated users
GRANT EXECUTE ON FUNCTION get_user_jira_connection_safe() TO authenticated;

-- Add final comment
COMMENT ON TABLE jira_connections IS 'SECURE: Token storage accessible only via service role. All client access must use get_user_jira_connection_safe() function.';