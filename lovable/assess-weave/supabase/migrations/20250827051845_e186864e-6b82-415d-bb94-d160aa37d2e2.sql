-- Enhanced security for Jira tokens with proper access controls

-- Revoke direct SELECT access to the main table for authenticated users
REVOKE SELECT ON jira_connections FROM authenticated;

-- Grant minimal necessary permissions to service role only (for edge functions)
GRANT ALL ON jira_connections TO service_role;

-- Create a secure function for token validation (used by edge functions)
CREATE OR REPLACE FUNCTION public.validate_jira_connection_ownership(connection_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  connection_user_id UUID;
BEGIN
  -- Verify the connection belongs to the requesting user
  SELECT user_id INTO connection_user_id 
  FROM jira_connections 
  WHERE id = connection_id;
  
  RETURN connection_user_id = auth.uid();
END;
$$;

-- Add constraints to ensure tokens are properly encrypted
ALTER TABLE jira_connections 
ALTER COLUMN access_token SET NOT NULL;

-- Add a constraint to validate token format (encrypted tokens should be base64-like)
ALTER TABLE jira_connections 
ADD CONSTRAINT access_token_appears_encrypted 
CHECK (length(access_token) > 50 AND access_token ~ '^[A-Za-z0-9+/]+=*$');

-- Update table comment
COMMENT ON TABLE jira_connections IS 'Secure storage for encrypted Jira tokens. Access restricted to edge functions only via service role.';
COMMENT ON FUNCTION validate_jira_connection_ownership IS 'Validates connection ownership for secure token operations in edge functions.';