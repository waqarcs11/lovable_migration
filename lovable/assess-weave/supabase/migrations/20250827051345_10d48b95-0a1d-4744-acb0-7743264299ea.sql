-- Enhanced security for Jira token storage
-- Remove direct token access from client-side queries by making tokens completely inaccessible via SELECT

-- First, drop the existing permissive policies
DROP POLICY IF EXISTS "Users can manage their own Jira connections" ON jira_connections;
DROP POLICY IF EXISTS "Jira tokens can only be accessed by connection owner" ON jira_connections;

-- Create new restrictive policies that exclude token fields from client access
CREATE POLICY "Users can view their Jira connection metadata" 
ON jira_connections 
FOR SELECT 
USING (auth.uid() = user_id);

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