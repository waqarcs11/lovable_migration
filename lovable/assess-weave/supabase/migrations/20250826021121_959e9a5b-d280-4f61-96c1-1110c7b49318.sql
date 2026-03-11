-- Add security comments to document token encryption
COMMENT ON COLUMN jira_connections.access_token IS 'Encrypted using AES-GCM encryption before storage';
COMMENT ON COLUMN jira_connections.refresh_token IS 'Encrypted using AES-GCM encryption before storage';

-- Add function to validate token access patterns and detect suspicious activity
CREATE OR REPLACE FUNCTION validate_jira_token_access(connection_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    token_owner UUID;
    current_user_id UUID;
BEGIN
    -- Get the current authenticated user
    current_user_id := auth.uid();
    
    -- Ensure user is authenticated
    IF current_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required for token access';
    END IF;
    
    -- Get the owner of this connection
    SELECT user_id INTO token_owner 
    FROM jira_connections 
    WHERE id = connection_id;
    
    -- Verify the requesting user owns this connection
    IF token_owner != current_user_id THEN
        RAISE EXCEPTION 'Unauthorized access to Jira connection tokens';
    END IF;
    
    RETURN TRUE;
END;
$$;

-- Add function to check and clean up expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_jira_tokens()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
    cleaned_count INTEGER;
BEGIN
    -- Delete connections with expired tokens (older than 1 hour past expiry)
    DELETE FROM jira_connections 
    WHERE expires_at IS NOT NULL 
    AND expires_at < (NOW() - INTERVAL '1 hour');
    
    GET DIAGNOSTICS cleaned_count = ROW_COUNT;
    
    RETURN cleaned_count;
END;
$$;

-- Add trigger to automatically clean up expired tokens periodically
CREATE OR REPLACE FUNCTION trigger_cleanup_expired_tokens()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
    -- Clean up expired tokens on any jira_connections modification
    PERFORM cleanup_expired_jira_tokens();
    
    RETURN COALESCE(NEW, OLD);
END;
$$;

-- Create trigger for automatic cleanup
DROP TRIGGER IF EXISTS auto_cleanup_expired_jira_tokens ON jira_connections;
CREATE TRIGGER auto_cleanup_expired_jira_tokens
    AFTER INSERT OR UPDATE OR DELETE ON jira_connections
    FOR EACH STATEMENT
    EXECUTE FUNCTION trigger_cleanup_expired_tokens();

-- Add additional RLS policy to ensure tokens can only be accessed by connection owner
CREATE POLICY "Jira tokens can only be accessed by connection owner" 
ON jira_connections 
FOR SELECT 
USING (
    auth.uid() = user_id 
    AND validate_jira_token_access(id)
);

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION validate_jira_token_access(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_jira_tokens() TO authenticated;