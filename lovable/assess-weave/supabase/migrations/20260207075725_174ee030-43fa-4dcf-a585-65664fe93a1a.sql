
-- Add parent_survey_id to surveys for linking cloned series
ALTER TABLE public.surveys
ADD COLUMN parent_survey_id UUID REFERENCES public.surveys(id) ON DELETE SET NULL;

-- Index for efficient series lookups
CREATE INDEX idx_surveys_parent_survey_id ON public.surveys(parent_survey_id);

-- Create a function to clone a survey with its questions
CREATE OR REPLACE FUNCTION public.clone_survey(
  p_source_survey_id UUID,
  p_new_title TEXT,
  p_new_survey_date DATE DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_source_survey RECORD;
  v_new_survey_id UUID;
  v_parent_id UUID;
  v_current_tenant UUID;
BEGIN
  -- Get current user's tenant
  v_current_tenant := get_current_user_tenant_id_safe();
  
  IF v_current_tenant IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Get source survey (must belong to user's tenant)
  SELECT * INTO v_source_survey
  FROM surveys
  WHERE id = p_source_survey_id AND tenant_id = v_current_tenant;

  IF v_source_survey IS NULL THEN
    RAISE EXCEPTION 'Survey not found or access denied';
  END IF;

  -- Determine the parent: if source already has a parent, use that parent; otherwise source becomes the parent
  v_parent_id := COALESCE(v_source_survey.parent_survey_id, p_source_survey_id);

  -- Create the new survey
  INSERT INTO surveys (
    title, description, tenant_id, created_by,
    collect_email, collect_first_name, collect_last_name, collect_line_of_business,
    celebration_effect, initiative_id, is_active, survey_date, parent_survey_id
  )
  VALUES (
    p_new_title,
    v_source_survey.description,
    v_source_survey.tenant_id,
    auth.uid(),
    v_source_survey.collect_email,
    v_source_survey.collect_first_name,
    v_source_survey.collect_last_name,
    v_source_survey.collect_line_of_business,
    v_source_survey.celebration_effect,
    v_source_survey.initiative_id,
    false, -- new clone starts inactive
    p_new_survey_date,
    v_parent_id
  )
  RETURNING id INTO v_new_survey_id;

  -- Clone all questions
  INSERT INTO survey_questions (
    survey_id, question_text, question_type, is_required,
    options, min_value, max_value, min_label, max_label, sort_order
  )
  SELECT
    v_new_survey_id, question_text, question_type, is_required,
    options, min_value, max_value, min_label, max_label, sort_order
  FROM survey_questions
  WHERE survey_id = p_source_survey_id
  ORDER BY sort_order;

  RETURN v_new_survey_id;
END;
$$;
