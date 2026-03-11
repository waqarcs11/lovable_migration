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

    const token = authHeader.replace("Bearer ", "");
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims(token);
    if (claimsError || !claimsData?.claims) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { questions_text } = await req.json();

    if (!questions_text || typeof questions_text !== "string" || questions_text.trim().length === 0) {
      return new Response(
        JSON.stringify({ error: "questions_text is required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Limit input size
    const sanitizedInput = questions_text.slice(0, 5000).trim();

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const systemPrompt = `You are a survey question interpreter and generator. Your job is to parse user-provided survey content and structure it into proper survey questions.

CRITICAL PARSING RULES:
1. If options are explicitly provided (marked with ☐, □, -, •, *, numbers, or letters), use EXACTLY those options - do not add or modify them
2. If a question has hints like "(One sentence.)", "(Tool and task)", "(Brief description)", use "short_answer" type
3. If a question has hints like "(Detailed explanation)" or asks for paragraphs, use "long_answer" type
4. If checkboxes (☐) or bullets with options are shown, determine if single-select or multi-select based on context
5. For questions without clear options or hints, add a placeholder_note and use your best judgment

DROPDOWN vs MULTIPLE_CHOICE decision rules:
- Use "dropdown" when:
  * 6+ options are provided (long lists are better as dropdowns)
  * Options are from a predefined category (countries, states, departments, job titles, industries)
  * Options follow a sequential/hierarchical pattern (age ranges, income brackets, years of experience)
  * The question asks "Select your..." or "Choose your..." for categorical data
- Use "multiple_choice" when:
  * 2-5 options are provided (short lists work better as radio buttons)
  * Options are conceptual choices (Yes/No, Agree/Disagree, satisfaction levels)
  * Options represent opinions, preferences, or qualitative answers
  * The user needs to see all options at once to make a decision
- Use "checkboxes" when:
  * The question implies multiple answers are valid ("Select all that apply", "Which of the following...")
  * Options are not mutually exclusive (skills, interests, features used)

Question types available:
- rating: 1-5 star rating (use for satisfaction, quality ratings)
- linear_scale: numeric scale with min/max labels (use for likelihood, agreement scales)
- dropdown: single selection from LONG option lists (6+ items) or categorical data
- multiple_choice: single selection with radio buttons for SHORT option lists (2-5 items)
- checkboxes: multiple selection allowed (use when multiple answers make sense)
- short_answer: brief text response (1-2 sentences)
- long_answer: detailed text response (paragraphs)
- date: date picker

Return a JSON array of question objects. Each object must have:
- question_text: The exact question text (clean up formatting but preserve meaning)
- question_type: One of the types above
- is_required: Boolean (true for most questions, false for optional ones)
- options: Array of strings for dropdown/multiple_choice/checkboxes - USE EXACT PROVIDED OPTIONS if given
- min_value: Number for linear_scale (usually 1)
- max_value: Number for linear_scale (usually 5 or 10)
- min_label: String for linear_scale
- max_label: String for linear_scale
- placeholder_note: OPTIONAL - If the question structure is ambiguous, add a short note explaining your interpretation

IMPORTANT: 
- Preserve the exact wording of provided options
- Do NOT hallucinate options that weren't in the original text
- For open-ended questions, use short_answer or long_answer appropriately
- Include placeholder_note when you're uncertain about the interpretation`;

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
          { role: "user", content: `Generate survey questions from this input:\n\n${sanitizedInput}` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "generate_survey_questions",
              description: "Generate structured survey questions with appropriate answer options",
              parameters: {
                type: "object",
                properties: {
                  questions: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        question_text: { type: "string" },
                        question_type: {
                          type: "string",
                          enum: ["rating", "linear_scale", "dropdown", "multiple_choice", "checkboxes", "short_answer", "long_answer", "date"],
                        },
                        is_required: { type: "boolean" },
                        options: { type: "array", items: { type: "string" } },
                        min_value: { type: "number" },
                        max_value: { type: "number" },
                        min_label: { type: "string" },
                        max_label: { type: "string" },
                        placeholder_note: { type: "string" },
                      },
                      required: ["question_text", "question_type", "is_required"],
                      additionalProperties: false,
                    },
                  },
                },
                required: ["questions"],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "generate_survey_questions" } },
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
    const toolCall = aiResponse.choices?.[0]?.message?.tool_calls?.[0];

    if (!toolCall?.function?.arguments) {
      throw new Error("Invalid AI response format");
    }

    const parsed = JSON.parse(toolCall.function.arguments);

    return new Response(JSON.stringify({ questions: parsed.questions }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("survey-ai-generate error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
