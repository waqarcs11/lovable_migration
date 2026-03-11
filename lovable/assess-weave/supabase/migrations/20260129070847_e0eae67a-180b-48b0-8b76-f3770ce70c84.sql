-- Drop and recreate the get_public_survey function to include celebration_effect
DROP FUNCTION IF EXISTS public.get_public_survey(text);

CREATE FUNCTION public.get_public_survey(p_public_id text)
 RETURNS TABLE(id uuid, title text, description text, collect_email boolean, collect_first_name boolean, collect_last_name boolean, collect_line_of_business boolean, tenant_id uuid, celebration_effect text)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    s.tenant_id,
    s.celebration_effect
  FROM public.surveys s
  WHERE s.public_id = p_public_id
    AND s.is_active = true;
END;
$function$;