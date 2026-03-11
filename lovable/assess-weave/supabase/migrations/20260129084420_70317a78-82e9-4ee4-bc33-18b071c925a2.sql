-- Allow tenant members to delete their survey responses
CREATE POLICY "Tenant members can delete their survey responses"
ON public.survey_responses
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM surveys s
    WHERE s.id = survey_responses.survey_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  )
);

-- Allow tenant members to delete their survey answers
CREATE POLICY "Tenant members can delete their survey answers"
ON public.survey_answers
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM survey_responses r
    JOIN surveys s ON s.id = r.survey_id
    WHERE r.id = survey_answers.response_id
    AND s.tenant_id = get_current_user_tenant_id_safe()
  )
);