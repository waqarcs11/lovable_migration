import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Initiative {
  title: string;
  description: string;
  status: string;
  team: string;
  businessChallenge: number;
  businessChallengeTitle?: string;
  businessImpact: number;
  dueDate: string;
  currentBenefitText?: string;
  currentImpactText?: string;
  linesOfBusiness?: string[];
  topics?: string[];
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      console.error('Auth error:', userError?.message);
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`AI suggestion requested by user: ${user.id}`);

    const { initiative, field } = await req.json() as { initiative: Initiative; field: 'benefit' | 'impact' | 'challengeTitle' };
    
    if (!initiative || !field) {
      throw new Error('Initiative and field are required');
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Build context from initiative data
    const contextParts: string[] = [
      `Title: ${initiative.title}`,
      `Description: ${initiative.description}`,
      `Status: ${initiative.status}`,
      `Team: ${initiative.team || 'Not assigned'}`,
      `Business Challenge Score: ${initiative.businessChallenge}/5`,
      `Business Impact Score: ${initiative.businessImpact}/5`,
      `Due Date: ${initiative.dueDate || 'Not set'}`,
    ];

    if (initiative.linesOfBusiness?.length) {
      contextParts.push(`Lines of Business: ${initiative.linesOfBusiness.join(', ')}`);
    }
    if (initiative.topics?.length) {
      contextParts.push(`Topics: ${initiative.topics.join(', ')}`);
    }

    const initiativeContext = contextParts.join('\n');
    const currentText = field === 'benefit' ? initiative.currentBenefitText : initiative.currentImpactText;

    let systemPrompt: string;
    let userPrompt: string;

    if (field === 'challengeTitle') {
      systemPrompt = `You are a strategic business analyst helping create concise challenge titles.
Generate a short, descriptive title (3-6 words max) that captures the core business challenge.
The title should be clear, professional, and actionable.
DO NOT use bullet points. Respond with ONLY the title text, nothing else.`;

      userPrompt = `Based on this initiative, generate a short challenge title (3-6 words max):

${initiativeContext}

${initiative.businessChallengeTitle ? `Current title: ${initiative.businessChallengeTitle}\n\nImprove or refine this title.` : 'Generate a concise challenge title.'}

Respond with ONLY the title text.`;
    } else if (field === 'benefit') {
      systemPrompt = `You are a strategic business analyst helping articulate initiative benefits.
Write a concise benefit statement in 1-2 sentences maximum.
Focus on the most important quantifiable outcome or business value.
DO NOT use bullet points. Write in plain prose. Be specific, not generic.`;

      userPrompt = `Based on this initiative, generate a benefit statement in 1-2 sentences max:

${initiativeContext}

${currentText ? `Current benefit text being edited:\n${currentText}\n\nRefine this while keeping the user's intent.` : 'Generate a concise benefit statement.'}

Respond with 1-2 sentences only, no bullet points.`;
    } else {
      systemPrompt = `You are a strategic business analyst helping articulate initiative impact.
Write a concise impact statement in 1-2 sentences maximum.
Focus on the most important measurable outcome or strategic implication.
DO NOT use bullet points. Write in plain prose. Be specific, not generic.`;

      userPrompt = `Based on this initiative, generate an impact statement in 1-2 sentences max:

${initiativeContext}

${currentText ? `Current impact text being edited:\n${currentText}\n\nRefine this while keeping the user's intent.` : 'Generate a concise impact statement.'}

Respond with 1-2 sentences only, no bullet points.`;
    }

    console.log(`Generating ${field} suggestion for initiative: ${initiative.title}`);

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again in a moment." }), {
          status: 429,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add funds to continue." }), {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const data = await response.json();
    const suggestion = data.choices?.[0]?.message?.content;

    if (!suggestion) {
      throw new Error("No suggestion generated");
    }

    console.log(`Successfully generated ${field} suggestion`);

    return new Response(JSON.stringify({ suggestion }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("initiative-ai-suggest error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
