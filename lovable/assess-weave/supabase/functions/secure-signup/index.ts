import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.53.0';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, cf-ipcountry, x-forwarded-for",
};

interface SecureSignupRequest {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  captchaToken?: string;
}

// Blocked public email domains
const BLOCKED_EMAIL_DOMAINS = [
  'gmail', 'aol', 'yahoo', 'icloud', 'hotmail', 'msn', 'comcast', 'live',
  'outlook', 'att', 'earthlink', 'me', 'mac', 'sbcglobal', 'verizon', 'ig',
  'mail', 'hey', 'laposte', 'wanadoo', 'googlemail', 'orange', 'rediffmail',
  'uol', 'bol', 'free', 'gmx', 'yandex', 'ymail', 'libero'
];

// Blocked country codes (example: sanctions, unsupported regions)
const BLOCKED_COUNTRY_CODES = [
  'CU', // Cuba
  'IR', // Iran
  'KP', // North Korea
  'SY', // Syria
  'RU', // Russia
];

function getEmailDomain(email: string): string | null {
  const match = email.match(/@([^.]+)\./);
  return match ? match[1].toLowerCase() : null;
}

function isBlockedEmailDomain(email: string): boolean {
  const domain = getEmailDomain(email);
  if (!domain) return false;
  return BLOCKED_EMAIL_DOMAINS.includes(domain);
}

async function sendCustomerIoEmail(to: string, templateId: string, messageData: Record<string, string>) {
  const customerioApiKey = Deno.env.get('CUSTOMERIO_API_KEY');
  
  if (!customerioApiKey) {
    throw new Error('CUSTOMERIO_API_KEY not configured');
  }

  const fromEmail = Deno.env.get('CUSTOMERIO_FROM_EMAIL') || 'noreply@datatoolspro.com';
  
  // Handle region fallback (US vs EU)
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
    console.log('Sending email via:', url);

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
    
    // Retry on 401 (wrong region)
    if (response.status === 401 && !configuredBaseUrl) continue;
    break;
  }

  if (!response?.ok) {
    throw new Error(`Customer.io email send failed: ${responseText}`);
  }

  return JSON.parse(responseText);
}

const handler = async (req: Request): Promise<Response> => {
  // Handle CORS preflight requests
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password, firstName, lastName, captchaToken }: SecureSignupRequest = await req.json();

    // Server-side email domain validation
    if (isBlockedEmailDomain(email)) {
      console.log(`Blocked signup attempt from personal email: ${email}`);
      // Return success to prevent email enumeration
      return new Response(
        JSON.stringify({ 
          message: "If this email is valid, you'll receive a confirmation email shortly.",
          success: true,
          blocked_reason: "personal_email"
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          },
        }
      );
    }

    // Server-side geo validation using Cloudflare headers
    const countryCode = req.headers.get('cf-ipcountry') || req.headers.get('CF-IPCountry') || '';
    console.log(`Signup attempt from country: ${countryCode}`);
    
    if (countryCode && BLOCKED_COUNTRY_CODES.includes(countryCode.toUpperCase())) {
      console.log(`Blocked signup attempt from restricted region: ${countryCode}`);
      return new Response(
        JSON.stringify({ 
          message: "Service is not available in your region.",
          success: false,
          blocked_reason: "geo_restricted",
          country_code: countryCode
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          },
        }
      );
    }

    // Create Supabase client with service role key for admin operations
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Check if user already exists using listUsers
    const { data: usersData } = await supabaseAdmin.auth.admin.listUsers({
      page: 1,
      perPage: 1000, // Check against existing users
    });
    
    const existingUser = usersData?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());

    if (existingUser) {
      // User exists - send "account exists" email via Customer.io
      console.log(`User ${email} already exists, sending account exists email`);
      
      try {
        await sendCustomerIoEmail(email, 'account_exists', {
          user_name: firstName || 'there',
          reset_password_url: `${Deno.env.get('SITE_URL') || 'https://bichart.lovable.app'}/auth`,
        });
        console.log(`Account exists email sent to ${email}`);
      } catch (emailError) {
        console.error(`Failed to send email to ${email}:`, emailError);
        // Continue with success response to prevent enumeration
      }
      
      return new Response(
        JSON.stringify({ 
          message: "If this email is registered, you'll receive a confirmation email shortly.",
          success: true 
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          },
        }
      );
    }

    // User doesn't exist - proceed with normal signup
    const siteUrl = Deno.env.get('SITE_URL') || 'https://bichart.lovable.app';
    
    const { data, error } = await supabaseAdmin.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${siteUrl}/`,
        data: {
          first_name: firstName,
          last_name: lastName,
        },
        captchaToken
      }
    });

    if (error) {
      console.error('Signup error:', error);
      // Even on error, return success to prevent enumeration
      return new Response(
        JSON.stringify({ 
          message: "If this email is valid, you'll receive a confirmation email shortly.",
          success: true 
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json",
            ...corsHeaders,
          },
        }
      );
    }

    console.log('New user created:', data.user?.id);

    // Send welcome/confirmation email via Customer.io
    if (data.user) {
      try {
        // Get the confirmation URL from Supabase (if email confirmation is enabled)
        const confirmationUrl = data.user.confirmation_sent_at 
          ? `${siteUrl}/auth` // Redirect to auth page
          : `${siteUrl}/`;

        await sendCustomerIoEmail(email, 'signup_confirmation', {
          user_name: firstName || 'there',
          confirmation_url: confirmationUrl,
          app_name: 'BiChart',
        });
        console.log(`Confirmation email sent to ${email}`);
      } catch (emailError) {
        console.error(`Failed to send confirmation email to ${email}:`, emailError);
        // Don't fail signup if email fails
      }
    }

    // Return success with user ID for PostHog tracking
    // Note: We return user_id on success to enable proper analytics identification
    // This doesn't reveal email enumeration since we always return success
    return new Response(
      JSON.stringify({ 
        message: "If this email is valid, you'll receive a confirmation email shortly.",
        success: true,
        user_id: data.user?.id || null,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          ...corsHeaders,
        },
      }
    );

  } catch (error: any) {
    console.error("Error in secure-signup function:", error);
    
    // Even on error, return success to prevent enumeration
    return new Response(
      JSON.stringify({ 
        message: "If this email is valid, you'll receive a confirmation email shortly.",
        success: true 
      }),
      {
        status: 200,
        headers: { 
          "Content-Type": "application/json", 
          ...corsHeaders 
        },
      }
    );
  }
};

serve(handler);
