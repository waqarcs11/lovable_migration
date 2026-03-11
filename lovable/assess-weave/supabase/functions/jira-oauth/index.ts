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

    const { action, code, state } = await req.json();

    if (action === 'initiate') {
      // Start OAuth flow
      const clientId = Deno.env.get('ATLASSIAN_CLIENT_ID');
      const redirectUri = 'https://assessment.datatoolspro.com/callback';
      
      if (!clientId) {
        throw new Error('Atlassian Client ID not configured');
      }

      const authUrl = `https://auth.atlassian.com/authorize?` +
        `audience=api.atlassian.com&` +
        `client_id=${clientId}&` +
        `scope=read:jira-user read:jira-work offline_access&` +
        `redirect_uri=${encodeURIComponent(redirectUri)}&` +
        `state=${crypto.randomUUID()}&` +
        `response_type=code&` +
        `prompt=consent`;

      return new Response(
        JSON.stringify({ authUrl }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    if (action === 'callback' && code) {
      // Handle OAuth callback
      const clientId = Deno.env.get('ATLASSIAN_CLIENT_ID');
      const clientSecret = Deno.env.get('ATLASSIAN_CLIENT_SECRET');
      const redirectUri = 'https://assessment.datatoolspro.com/callback';

      if (!clientId || !clientSecret) {
        throw new Error('Atlassian credentials not configured');
      }

      // Exchange code for tokens
      const tokenResponse = await fetch('https://auth.atlassian.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          grant_type: 'authorization_code',
          client_id: clientId,
          client_secret: clientSecret,
          code: code,
          redirect_uri: redirectUri,
        }),
      });

      const tokens = await tokenResponse.json();

      if (!tokenResponse.ok) {
        throw new Error(`Token exchange failed: ${tokens.error_description}`);
      }

      // Get accessible resources (Jira sites)
      const resourcesResponse = await fetch('https://api.atlassian.com/oauth/token/accessible-resources', {
        headers: {
          'Authorization': `Bearer ${tokens.access_token}`,
          'Accept': 'application/json',
        },
      });

      const resources = await resourcesResponse.json();
      const site = resources[0]; // Use first available site

      if (!site) {
        throw new Error('No accessible Jira sites found');
      }

      // Get user info from JWT token to link to auth.uid()
      const authHeader = req.headers.get('Authorization');
      if (!authHeader) {
        throw new Error('No authorization header');
      }

      const token = authHeader.replace('Bearer ', '');
      const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);

      if (userError || !user) {
        throw new Error('Invalid user token');
      }

      // Get user's tenant_id
      const { data: profile } = await supabaseClient
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (!profile) {
        throw new Error('User profile not found');
      }

      // Encrypt tokens before storing
      const encryptedAccessToken = await SecureTokenManager.encryptToken(tokens.access_token);
      const encryptedRefreshToken = tokens.refresh_token 
        ? await SecureTokenManager.encryptToken(tokens.refresh_token)
        : null;

      // Store connection in database with encrypted tokens
      const { error: insertError } = await supabaseClient
        .from('jira_connections')
        .upsert({
          user_id: user.id,
          tenant_id: profile.tenant_id,
          atlassian_account_id: site.id,
          site_url: site.url,
          site_name: site.name,
          access_token: encryptedAccessToken,
          refresh_token: encryptedRefreshToken,
          expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
        });

      if (insertError) {
        throw insertError;
      }

      return new Response(
        JSON.stringify({ success: true, site: site.name }),
        { 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    throw new Error('Invalid action');

  } catch (error) {
    console.error('Jira OAuth error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});