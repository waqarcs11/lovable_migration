import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface SendEmailParams {
  to: string;
  templateId: string;
  messageData: Record<string, string | number | boolean>;
}

async function sendCustomerIoEmail({ to, templateId, messageData }: SendEmailParams) {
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
    throw new Error(`Email send failed: ${responseText}`);
  }

  return JSON.parse(responseText);
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, templateId, messageData } = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: 'Email is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!templateId) {
      return new Response(
        JSON.stringify({ error: 'Template ID is required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Sending email to ${email} using template ${templateId}`);

    // Send the email
    const result = await sendCustomerIoEmail({
      to: email,
      templateId,
      messageData: messageData || {},
    });

    console.log('Email sent successfully:', result);

    return new Response(
      JSON.stringify({ success: true, result }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error sending email:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
