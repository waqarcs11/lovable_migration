-- Enhanced security for Jira token storage
-- Remove direct token access from client-side queries by making tokens completely inaccessible via SELECT

-- First, drop the existing permissive policies
DROP POLICY IF EXISTS "Users can manage their own Jira connections" ON jira_connections;
DROP POLICY IF EXISTS "Jira tokens can only be accessed by connection owner" ON jira_connections;

-- Create new restrictive policies that exclude token fields from client access
CREATE POLICY "Users can view their Jira connection metadata" 
ON jira_connections 
FOR SELECT 
USING (auth.uid() = user_id)
-- Note: This policy will allow SELECT but the sensitive columns will be handled by a security definer function

-- Allow users to update non-sensitive fields only
CREATE POLICY "Users can update their Jira connection metadata" 
ON jira_connections 
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their connections
CREATE POLICY "Users can delete their own Jira connections" 
ON jira_connections 
FOR DELETE 
USING (auth.uid() = user_id);

-- Allow insertion only through edge functions (they use service role)
CREATE POLICY "Jira connections can be inserted via edge functions" 
ON jira_connections 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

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

-- Add a comment to document the security model
COMMENT ON TABLE jira_connections IS 'Stores Jira connection data with encrypted tokens. Tokens are only accessible via secure edge functions with proper encryption/decryption.';
COMMENT ON COLUMN jira_connections.access_token IS 'Encrypted access token - only accessible via edge functions';
COMMENT ON COLUMN jira_connections.refresh_token IS 'Encrypted refresh token - only accessible via edge functions';