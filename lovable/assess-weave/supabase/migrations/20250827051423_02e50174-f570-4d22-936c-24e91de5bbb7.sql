-- Create a security definer function to get connection metadata without exposing tokens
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
) AS $$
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
$$ LANGUAGE plpgsql SECURITY DEFINER STABLE;

-- Add documentation about the security model
COMMENT ON TABLE jira_connections IS 'Stores Jira connection data with encrypted tokens. Tokens are only accessible via secure edge functions with proper encryption/decryption.';
COMMENT ON COLUMN jira_connections.access_token IS 'Encrypted access token - only accessible via edge functions';
COMMENT ON COLUMN jira_connections.refresh_token IS 'Encrypted refresh token - only accessible via edge functions';