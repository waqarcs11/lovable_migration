import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { SecureTokenManager } from '../_shared/secure-token-manager.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { action, connection_id, project_id } = await req.json();

    // Get user from auth header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

    if (userError || !user) {
      throw new Error('Invalid user token');
    }

    if (action === 'sync_projects') {
      // Get connection details
      const { data: connection, error: connError } = await supabaseClient
        .from('jira_connections')
        .select('*')
        .eq('id', connection_id)
        .eq('user_id', user.id)
        .single();

      if (connError || !connection) {
        throw new Error('Connection not found');
      }

      // Decrypt the access token for API calls
      const accessToken = await SecureTokenManager.decryptToken(connection.access_token);

      // Fetch projects from Jira
      const projectsResponse = await fetch(`${connection.site_url}/rest/api/3/project`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      });

      if (!projectsResponse.ok) {
        throw new Error('Failed to fetch projects from Jira');
      }

      const projects = await projectsResponse.json();

      // Store projects in database
      const projectData = projects.map((project: any) => ({
        connection_id: connection.id,
        jira_project_id: project.id,
        jira_project_key: project.key,
        project_name: project.name,
        project_type: project.projectTypeKey,
      }));

      const { error: upsertError } = await supabaseClient
        .from('jira_projects')
        .upsert(projectData, { 
          onConflict: 'jira_project_id,connection_id',
          ignoreDuplicates: false 
        });

      if (upsertError) {
        throw upsertError;
      }

      return new Response(
        JSON.stringify({ success: true, count: projects.length }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }}
      );
    }

    if (action === 'sync_epics') {
      // Get project details
      const { data: project, error: projError } = await supabaseClient
        .from('jira_projects')
        .select('*, jira_connections!inner(*)')
        .eq('id', project_id)
        .eq('jira_connections.user_id', user.id)
        .single();

      if (projError || !project) {
        throw new Error('Project not found');
      }

      const connection = project.jira_connections;

      // Decrypt the access token for API calls
      const accessToken = await SecureTokenManager.decryptToken(connection.access_token);

      // Fetch epics from Jira using JQL
      const jql = `project = "${project.jira_project_key}" AND type = Epic`;
      const epicsResponse = await fetch(`${connection.site_url}/rest/api/3/search?jql=${encodeURIComponent(jql)}&fields=summary,status,assignee,labels`, {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Accept': 'application/json',
        },
      });

      if (!epicsResponse.ok) {
        throw new Error('Failed to fetch epics from Jira');
      }

      const epicsData = await epicsResponse.json();

      // Store epics in database
      const epicData = epicsData.issues.map((epic: any) => ({
        project_id: project.id,
        jira_epic_id: epic.id,
        epic_key: epic.key,
        epic_name: epic.fields.summary,
        epic_summary: epic.fields.summary,
        epic_status: epic.fields.status?.name,
        epic_assignee: epic.fields.assignee?.displayName,
        epic_labels: epic.fields.labels || [],
      }));

      const { error: upsertError } = await supabaseClient
        .from('jira_epics')
        .upsert(epicData, { 
          onConflict: 'jira_epic_id',
          ignoreDuplicates: false 
        });

      if (upsertError) {
        throw upsertError;
      }

      return new Response(
        JSON.stringify({ success: true, count: epicsData.issues.length }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }}
      );
    }

    throw new Error('Invalid action');

  } catch (error) {
    console.error('Jira sync error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});