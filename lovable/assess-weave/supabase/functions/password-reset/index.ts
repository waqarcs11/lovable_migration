import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface PasswordResetRequest {
  email: string;
}

async function sendCustomerIoEmail(to: string, templateId: string, messageData: Record<string, string>) {
  const customerioApiKey = Deno.env.get('CUSTOMERIO_API_KEY');
  
  if (!customerioApiKey) {
    throw new Error('CUSTOMERIO_API_KEY not configured');
  }

  const fromEmail = Deno.env.get('CUSTOMERIO_FROM_EMAIL') || 'noreply@datatoolspro.com';
  
  let configuredBaseUrl = (Deno.env.get('CUSTOMERIO_API_BASE_URL') || '').trim();
  if (configuredBaseUrl && !configuredBaseUrl.startsWith('http')) {
    configuredBaseUrl = `https://${configuredBaseUrl}`;
  }
  
  const baseUrls = configuredBaseUrl
    ? [configuredBaseUrl.replace(/\/+$/, '')]
    : ['https://api.customer.io', 'https://api-eu.customer.io'];

  const requestBody = {
    transactional_message_id: templateId,
    identifiers: { email: to.toLowerCase() },
    to: to.toLowerCase(),
    from: fromEmail,
    message_data: messageData,
  };

  let response: Response | null = null;
  let responseText = '';

  for (const baseUrl of baseUrls) {
    const url = `${baseUrl}/v1/send/email`;
    console.log('Sending password reset email via:', url);

    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${customerioApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    responseText = await response.text();
    // Log status only - don't log response body which may contain PII
    console.log('Customer.io response:', response.status, response.ok ? 'success' : 'failed');

    if (response.ok) break;
    if (response.status === 401 && !configuredBaseUrl) continue;
    break;
  }

  if (!response?.ok) {
    throw new Error(`Customer.io email send failed: ${responseText}`);
  }

  return JSON.parse(responseText);
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email }: PasswordResetRequest = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: 'Email is required' }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const siteUrl = Deno.env.get('SITE_URL') || 'https://bichart.lovable.app';

    // Check if user exists using listUsers with filter
    const { data: usersData } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1,
    });
    
    // Search for the user by email
    const existingUser = usersData?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());

    if (existingUser) {
      // User exists - generate password reset link using Supabase
      const { data: resetData, error: resetError } = await supabaseAdmin.auth.admin.generateLink({
        type: 'recovery',
        email: email,
        options: {
          redirectTo: `${siteUrl}/reset-password`,
        },
      });

      if (resetError) {
        console.error('Error generating reset link:', resetError);
      } else if (resetData?.properties?.action_link) {
        // Send password reset email via Customer.io
        try {
          await sendCustomerIoEmail(email, 'assessment_password_reset', {
            reset_link: resetData.properties.action_link,
            expires_in: '1 hour',
            app_name: 'BiChart',
          });
          console.log(`Password reset email sent to ${email}`);
        } catch (emailError) {
          console.error(`Failed to send password reset email to ${email}:`, emailError);
        }
      }
    } else {
      console.log(`Password reset requested for non-existent user: ${email}`);
      // Don't send any email for non-existent users (security)
    }

    // Always return success to prevent email enumeration
    return new Response(
      JSON.stringify({ 
        message: "If an account exists with this email, you'll receive a password reset link shortly.",
        success: true 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );

  } catch (error: any) {
    console.error("Error in password-reset function:", error);
    
    // Return success even on error to prevent enumeration
    return new Response(
      JSON.stringify({ 
        message: "If an account exists with this email, you'll receive a password reset link shortly.",
        success: true 
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
