
-- Table to persist AI-generated summaries for survey text responses
CREATE TABLE public.survey_ai_summaries (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.survey_questions(id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id),
  summary TEXT NOT NULL,
  themes JSONB NOT NULL DEFAULT '[]'::jsonb,
  insights JSONB NOT NULL DEFAULT '[]'::jsonb,
  generated_by UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  -- One summary per question per survey
  CONSTRAINT unique_summary_per_question UNIQUE (survey_id, question_id)
);

-- Enable RLS
ALTER TABLE public.survey_ai_summaries ENABLE ROW LEVEL SECURITY;

-- Tenant-scoped policies
CREATE POLICY "Users can view their tenant summaries"
ON public.survey_ai_summaries FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Users can insert their tenant summaries"
ON public.survey_ai_summaries FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Users can update their tenant summaries"
ON public.survey_ai_summaries FOR UPDATE
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Users can delete their tenant summaries"
ON public.survey_ai_summaries FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- Trigger for updated_at
CREATE TRIGGER update_survey_ai_summaries_updated_at
BEFORE UPDATE ON public.survey_ai_summaries
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
