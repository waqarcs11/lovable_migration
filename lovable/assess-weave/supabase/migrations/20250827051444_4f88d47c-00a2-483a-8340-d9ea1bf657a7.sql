-- Fix the search path security warning for the function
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
  -- Only return connection metadata, never the actual tokens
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