import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { crypto } from "https://deno.land/std@0.168.0/crypto/mod.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Text sanitization - strip HTML, limit length, remove dangerous patterns
function sanitizeText(input: string | null | undefined, maxLength: number = 1000): string | null {
  if (!input || typeof input !== "string") return null;
  
  // Remove HTML tags
  let sanitized = input.replace(/<[^>]*>/g, "");
  
  // Remove script-like patterns
  sanitized = sanitized.replace(/javascript:/gi, "");
  sanitized = sanitized.replace(/on\w+\s*=/gi, "");
  sanitized = sanitized.replace(/data:/gi, "");
  
  // Remove null bytes and control characters (except newlines and tabs)
  sanitized = sanitized.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");
  
  // Trim and limit length
  sanitized = sanitized.trim().slice(0, maxLength);
  
  return sanitized || null;
}

// Hash IP and user agent for privacy
async function hashValue(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(value + Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.slice(0, 16));
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

// Validate email format
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 255;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const {
      public_id,
      turnstile_token,
      respondent_email,
      respondent_first_name,
      respondent_last_name,
      respondent_line_of_business,
      answers,
    } = await req.json();

    // Validate required fields
    if (!public_id || typeof public_id !== "string") {
      return new Response(
        JSON.stringify({ error: "Invalid survey ID" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!turnstile_token || typeof turnstile_token !== "string") {
      return new Response(
        JSON.stringify({ error: "Turnstile verification required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!answers || !Array.isArray(answers)) {
      return new Response(
        JSON.stringify({ error: "Answers are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify Turnstile token (bypass for development/preview environments)
    const origin = req.headers.get("origin") || "";
    const isDevelopment = origin.includes("localhost") || 
                         origin.includes("127.0.0.1") || 
                         origin.includes("lovableproject.com") ||
                         origin.includes("lovable.app");
    
    if (!isDevelopment) {
      const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY");
      if (!turnstileSecret) {
        console.error("TURNSTILE_SECRET_KEY not configured");
        return new Response(
          JSON.stringify({ error: "Server configuration error" }),
          { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const turnstileResponse = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            secret: turnstileSecret,
            response: turnstile_token,
          }),
        }
      );

      const turnstileResult = await turnstileResponse.json();
      if (!turnstileResult.success) {
        console.error("Turnstile verification failed:", turnstileResult);
        return new Response(
          JSON.stringify({ error: "Bot verification failed. Please try again." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
    } else {
      console.log("Development environment detected, bypassing Turnstile verification");
    }

    // Use service role to bypass RLS for public submissions
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get survey by public_id
    const { data: surveyData, error: surveyError } = await supabase
      .rpc("get_public_survey", { p_public_id: public_id });

    if (surveyError || !surveyData || surveyData.length === 0) {
      return new Response(
        JSON.stringify({ error: "Survey not found or inactive" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const survey = surveyData[0];

    // Validate email if provided and required
    const sanitizedEmail = sanitizeText(respondent_email, 255);
    if (sanitizedEmail && !isValidEmail(sanitizedEmail)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Hash IP and user agent for privacy-preserving deduplication
    const clientIP = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for") || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";
    const ipHash = await hashValue(clientIP);
    const userAgentHash = await hashValue(userAgent);

    // Create the response record
    const { data: responseRecord, error: responseError } = await supabase
      .from("survey_responses")
      .insert({
        survey_id: survey.id,
        respondent_email: sanitizedEmail,
        respondent_first_name: sanitizeText(respondent_first_name, 100),
        respondent_last_name: sanitizeText(respondent_last_name, 100),
        respondent_line_of_business: respondent_line_of_business || null,
        ip_hash: ipHash,
        user_agent_hash: userAgentHash,
        turnstile_verified: true,
      })
      .select("id")
      .single();

    if (responseError) {
      console.error("Error creating response:", responseError);
      throw new Error("Failed to save response");
    }

    // Get valid question IDs for this survey
    const { data: questionsData, error: questionsError } = await supabase
      .rpc("get_public_survey_questions", { p_survey_id: survey.id });

    if (questionsError) {
      console.error("Error fetching questions:", questionsError);
      throw new Error("Failed to validate questions");
    }

    const validQuestionIds = new Set(questionsData?.map((q: { id: string }) => q.id) || []);

    // Process and insert answers
    const answersToInsert = answers
      .filter((answer: { question_id: string }) => validQuestionIds.has(answer.question_id))
      .map((answer: {
        question_id: string;
        answer_text?: string;
        answer_options?: string[];
        answer_number?: number;
        answer_date?: string;
      }) => ({
        response_id: responseRecord.id,
        question_id: answer.question_id,
        answer_text: sanitizeText(answer.answer_text, 5000),
        answer_options: Array.isArray(answer.answer_options)
          ? answer.answer_options.slice(0, 20).map((opt: string) => sanitizeText(String(opt), 500))
          : null,
        answer_number: typeof answer.answer_number === "number"
          ? Math.min(Math.max(answer.answer_number, 0), 100)
          : null,
        answer_date: answer.answer_date || null,
      }));

    if (answersToInsert.length > 0) {
      const { error: answersError } = await supabase
        .from("survey_answers")
        .insert(answersToInsert);

      if (answersError) {
        console.error("Error saving answers:", answersError);
        // Don't fail the whole submission, response is already saved
      }
    }

    return new Response(
      JSON.stringify({ success: true, response_id: responseRecord.id }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("survey-submit error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
