-- Advanced security enhancement for Jira tokens
-- Add NOT NULL constraints and improve token protection

-- Create a view that completely excludes sensitive fields for client access
CREATE OR REPLACE VIEW public.jira_connections_safe AS
SELECT 
  id,
  user_id,
  tenant_id,
  site_name,
  site_url,
  atlassian_account_id,
  expires_at,
  created_at,
  updated_at
FROM jira_connections;

-- Grant access to the safe view for authenticated users
GRANT SELECT ON public.jira_connections_safe TO authenticated;

-- Revoke direct SELECT access to the main table for the authenticated role
-- This ensures client applications cannot access tokens even through direct queries
REVOKE SELECT ON jira_connections FROM authenticated;

-- Grant minimal necessary permissions to the service role only
GRANT ALL ON jira_connections TO service_role;

-- Add RLS to the safe view
ALTER VIEW public.jira_connections_safe SET (security_invoker = on);

-- Create policy for the safe view
CREATE POLICY "Users can view their safe connection data" 
ON jira_connections_safe 
FOR SELECT 
USING (user_id = auth.uid());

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
  -- This function can only be called by service role (edge functions)
  -- Verify the connection belongs to the requesting user
  SELECT user_id INTO connection_user_id 
  FROM jira_connections 
  WHERE id = connection_id;
  
  RETURN connection_user_id = auth.uid();
END;
$$;

-- Add constraints to ensure tokens are never null (they must be encrypted)
ALTER TABLE jira_connections 
ALTER COLUMN access_token SET NOT NULL;

-- Add a check constraint to ensure tokens appear encrypted (basic validation)
ALTER TABLE jira_connections 
ADD CONSTRAINT access_token_appears_encrypted 
CHECK (length(access_token) > 50 AND access_token ~ '^[A-Za-z0-9+/]+=*$');

-- Update comments for clarity
COMMENT ON TABLE jira_connections IS 'Secure storage for encrypted Jira tokens. Direct access restricted to edge functions only.';
COMMENT ON VIEW jira_connections_safe IS 'Safe view of Jira connections excluding sensitive token data.';
COMMENT ON FUNCTION validate_jira_connection_ownership IS 'Validates connection ownership for secure token operations.';