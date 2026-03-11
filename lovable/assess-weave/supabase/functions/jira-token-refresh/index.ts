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

    const { action, connection_id } = await req.json();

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

    if (action === 'refresh_token') {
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

      // Check if token needs refresh (expires within 5 minutes)
      const expiresAt = new Date(connection.expires_at);
      const now = new Date();
      const fiveMinutesFromNow = new Date(now.getTime() + 5 * 60 * 1000);

      if (expiresAt > fiveMinutesFromNow) {
        return new Response(
          JSON.stringify({ success: true, message: 'Token still valid' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }}
        );
      }

      if (!connection.refresh_token) {
        throw new Error('No refresh token available');
      }

      // Decrypt the refresh token
      const refreshToken = await SecureTokenManager.decryptToken(connection.refresh_token);

      const clientId = Deno.env.get('ATLASSIAN_CLIENT_ID');
      const clientSecret = Deno.env.get('ATLASSIAN_CLIENT_SECRET');

      if (!clientId || !clientSecret) {
        throw new Error('Atlassian credentials not configured');
      }

      // Refresh the access token
      const tokenResponse = await fetch('https://auth.atlassian.com/oauth/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          grant_type: 'refresh_token',
          client_id: clientId,
          client_secret: clientSecret,
          refresh_token: refreshToken,
        }),
      });

      const tokens = await tokenResponse.json();

      if (!tokenResponse.ok) {
        throw new Error(`Token refresh failed: ${tokens.error_description}`);
      }

      // Encrypt the new tokens
      const encryptedAccessToken = await SecureTokenManager.encryptToken(tokens.access_token);
      const encryptedRefreshToken = tokens.refresh_token 
        ? await SecureTokenManager.encryptToken(tokens.refresh_token)
        : connection.refresh_token; // Keep old refresh token if new one not provided

      // Update the connection with new tokens
      const { error: updateError } = await supabaseClient
        .from('jira_connections')
        .update({
          access_token: encryptedAccessToken,
          refresh_token: encryptedRefreshToken,
          expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', connection.id);

      if (updateError) {
        throw updateError;
      }

      return new Response(
        JSON.stringify({ success: true, message: 'Token refreshed successfully' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }}
      );
    }

    throw new Error('Invalid action');

  } catch (error) {
    console.error('Token refresh error:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});