-- Create enum for question types
CREATE TYPE public.survey_question_type AS ENUM (
  'rating',
  'linear_scale',
  'dropdown',
  'multiple_choice',
  'checkboxes',
  'short_answer',
  'long_answer',
  'date'
);

-- Create surveys table
CREATE TABLE public.surveys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  public_id TEXT NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  title TEXT NOT NULL,
  description TEXT,
  initiative_id UUID REFERENCES public.initiatives(id) ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  collect_email BOOLEAN NOT NULL DEFAULT true,
  collect_first_name BOOLEAN NOT NULL DEFAULT true,
  collect_last_name BOOLEAN NOT NULL DEFAULT true,
  collect_line_of_business BOOLEAN NOT NULL DEFAULT true,
  created_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create survey questions table
CREATE TABLE public.survey_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  question_type public.survey_question_type NOT NULL,
  is_required BOOLEAN NOT NULL DEFAULT false,
  options JSONB DEFAULT '[]'::jsonb,
  min_value INTEGER,
  max_value INTEGER,
  min_label TEXT,
  max_label TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create survey responses table (captures submission metadata)
CREATE TABLE public.survey_responses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  survey_id UUID NOT NULL REFERENCES public.surveys(id) ON DELETE CASCADE,
  respondent_email TEXT,
  respondent_first_name TEXT,
  respondent_last_name TEXT,
  respondent_line_of_business UUID REFERENCES public.lines_of_business(id) ON DELETE SET NULL,
  ip_hash TEXT,
  user_agent_hash TEXT,
  turnstile_verified BOOLEAN NOT NULL DEFAULT false,
  submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create survey answers table (individual answers per question)
CREATE TABLE public.survey_answers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  response_id UUID NOT NULL REFERENCES public.survey_responses(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.survey_questions(id) ON DELETE CASCADE,
  answer_text TEXT,
  answer_options JSONB,
  answer_number INTEGER,
  answer_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.surveys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.survey_answers ENABLE ROW LEVEL SECURITY;

-- Surveys RLS policies (tenant members manage their surveys)
CREATE POLICY "Tenant members can view their surveys"
  ON public.surveys FOR SELECT
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert surveys"
  ON public.surveys FOR INSERT
  WITH CHECK (tenant_id = get_current_user_tenant_id_safe() AND created_by = auth.uid());

CREATE POLICY "Tenant members can update their surveys"
  ON public.surveys FOR UPDATE
  USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their surveys"
  ON public.surveys FOR DELETE
  USING (tenant_id = get_current_user_tenant_id_safe());

-- Survey questions RLS policies
CREATE POLICY "Tenant members can view their survey questions"
  ON public.survey_questions FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.surveys s
    WHERE s.id = survey_questions.survey_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  ));

CREATE POLICY "Tenant members can insert survey questions"
  ON public.survey_questions FOR INSERT
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.surveys s
    WHERE s.id = survey_questions.survey_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  ));

CREATE POLICY "Tenant members can update their survey questions"
  ON public.survey_questions FOR UPDATE
  USING (EXISTS (
    SELECT 1 FROM public.surveys s
    WHERE s.id = survey_questions.survey_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  ));

CREATE POLICY "Tenant members can delete their survey questions"
  ON public.survey_questions FOR DELETE
  USING (EXISTS (
    SELECT 1 FROM public.surveys s
    WHERE s.id = survey_questions.survey_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  ));

-- Survey responses RLS policies (tenant members can view responses to their surveys)
CREATE POLICY "Tenant members can view their survey responses"
  ON public.survey_responses FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.surveys s
    WHERE s.id = survey_responses.survey_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  ));

-- Survey answers RLS policies
CREATE POLICY "Tenant members can view their survey answers"
  ON public.survey_answers FOR SELECT
  USING (EXISTS (
    SELECT 1 FROM public.survey_responses r
    JOIN public.surveys s ON s.id = r.survey_id
    WHERE r.id = survey_answers.response_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  ));

-- Create function to get survey by public_id (for public access, no auth required)
CREATE OR REPLACE FUNCTION public.get_public_survey(p_public_id TEXT)
RETURNS TABLE (
  id UUID,
  title TEXT,
  description TEXT,
  collect_email BOOLEAN,
  collect_first_name BOOLEAN,
  collect_last_name BOOLEAN,
  collect_line_of_business BOOLEAN,
  tenant_id UUID
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.id,
    s.title,
    s.description,
    s.collect_email,
    s.collect_first_name,
    s.collect_last_name,
    s.collect_line_of_business,
    s.tenant_id
  FROM public.surveys s
  WHERE s.public_id = p_public_id
    AND s.is_active = true;
END;
$$;

-- Create function to get survey questions by survey_id (for public access)
CREATE OR REPLACE FUNCTION public.get_public_survey_questions(p_survey_id UUID)
RETURNS TABLE (
  id UUID,
  question_text TEXT,
  question_type public.survey_question_type,
  is_required BOOLEAN,
  options JSONB,
  min_value INTEGER,
  max_value INTEGER,
  min_label TEXT,
  max_label TEXT,
  sort_order INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    q.id,
    q.question_text,
    q.question_type,
    q.is_required,
    q.options,
    q.min_value,
    q.max_value,
    q.min_label,
    q.max_label,
    q.sort_order
  FROM public.survey_questions q
  JOIN public.surveys s ON s.id = q.survey_id
  WHERE q.survey_id = p_survey_id
    AND s.is_active = true
  ORDER BY q.sort_order;
END;
$$;

-- Create function to get LOBs for a tenant (for public survey dropdowns)
CREATE OR REPLACE FUNCTION public.get_public_lines_of_business(p_tenant_id UUID)
RETURNS TABLE (
  id UUID,
  name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    lob.id,
    lob.name
  FROM public.lines_of_business lob
  WHERE lob.tenant_id = p_tenant_id
  ORDER BY lob.name;
END;
$$;

-- Create indexes for performance
CREATE INDEX idx_surveys_tenant_id ON public.surveys(tenant_id);
CREATE INDEX idx_surveys_public_id ON public.surveys(public_id);
CREATE INDEX idx_surveys_initiative_id ON public.surveys(initiative_id);
CREATE INDEX idx_survey_questions_survey_id ON public.survey_questions(survey_id);
CREATE INDEX idx_survey_responses_survey_id ON public.survey_responses(survey_id);
CREATE INDEX idx_survey_answers_response_id ON public.survey_answers(response_id);
CREATE INDEX idx_survey_answers_question_id ON public.survey_answers(question_id);

-- Add triggers for updated_at
CREATE TRIGGER update_surveys_updated_at
  BEFORE UPDATE ON public.surveys
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_survey_questions_updated_at
  BEFORE UPDATE ON public.survey_questions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();