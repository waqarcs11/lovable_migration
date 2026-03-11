import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Validate auth
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { type, survey_title, survey_questions, public_url } = await req.json();

    if (!type || !survey_title) {
      return new Response(
        JSON.stringify({ error: "type and survey_title are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    // Format questions for the prompt
    const questionsText = survey_questions?.length > 0
      ? survey_questions.map((q: { question_text: string; question_type: string }, i: number) => 
          `${i + 1}. ${q.question_text} (${q.question_type})`
        ).join("\n")
      : "No questions defined yet";

    let systemPrompt = "";
    let userPrompt = "";

    if (type === "description") {
      systemPrompt = `You are a professional survey copywriter. Generate a brief, engaging description for a survey that will be shown to respondents before they start.

RULES:
- Keep it to 1-2 sentences maximum
- Be professional but friendly
- Explain what the survey is about and why it matters
- Do not use bullet points
- Do not mention how long it will take
- Focus on the value to the respondent or organization`;

      userPrompt = `Generate a description for this survey:

Title: ${survey_title}

Questions being asked:
${questionsText}

Return ONLY the description text, nothing else.`;
    } else if (type === "email") {
      systemPrompt = `You are a professional email copywriter. Generate a concise email template to invite people to complete a survey.

RULES:
- Keep it brief and actionable
- Include a clear call-to-action
- Be professional but friendly
- Use placeholder [SURVEY_LINK] where the link should go
- Use placeholder [SENDER_NAME] for the sender
- Include a subject line
- Do not be overly formal or use corporate jargon`;

      userPrompt = `Generate an email template to invite people to complete this survey:

Title: ${survey_title}

Survey questions:
${questionsText}

${public_url ? `Survey URL: ${public_url}` : ""}

Return the email in this format:
SUBJECT: [subject line here]

[email body here]`;
    } else {
      return new Response(
        JSON.stringify({ error: "Invalid type. Use 'description' or 'email'" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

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
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded, please try again later." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required, please add funds." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("AI gateway error");
    }

    const aiResponse = await response.json();
    const content = aiResponse.choices?.[0]?.message?.content || "";

    return new Response(JSON.stringify({ content }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("survey-ai-content error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
