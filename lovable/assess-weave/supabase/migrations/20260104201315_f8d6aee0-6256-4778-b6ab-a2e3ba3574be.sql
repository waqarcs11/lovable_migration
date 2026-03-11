-- Create Lines of Business taxonomy table
CREATE TABLE public.lines_of_business (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, name)
);

-- Create Topics taxonomy table
CREATE TABLE public.topics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(tenant_id, name)
);

-- Create junction table for initiatives and lines of business (many-to-many)
CREATE TABLE public.initiative_lines_of_business (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  initiative_id uuid NOT NULL REFERENCES public.initiatives(id) ON DELETE CASCADE,
  line_of_business_id uuid NOT NULL REFERENCES public.lines_of_business(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(initiative_id, line_of_business_id)
);

-- Create junction table for initiatives and topics (many-to-many)
CREATE TABLE public.initiative_topics (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  initiative_id uuid NOT NULL REFERENCES public.initiatives(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE(initiative_id, topic_id)
);

-- Enable RLS on all tables
ALTER TABLE public.lines_of_business ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiative_lines_of_business ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiative_topics ENABLE ROW LEVEL SECURITY;

-- RLS policies for lines_of_business
CREATE POLICY "Tenant members can view their lines of business"
ON public.lines_of_business FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert lines of business"
ON public.lines_of_business FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their lines of business"
ON public.lines_of_business FOR UPDATE
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their lines of business"
ON public.lines_of_business FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- RLS policies for topics
CREATE POLICY "Tenant members can view their topics"
ON public.topics FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert topics"
ON public.topics FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their topics"
ON public.topics FOR UPDATE
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their topics"
ON public.topics FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- RLS policies for initiative_lines_of_business (via initiatives tenant check)
CREATE POLICY "Tenant members can view initiative LOBs"
ON public.initiative_lines_of_business FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.initiatives i 
  WHERE i.id = initiative_id AND i.tenant_id = get_current_user_tenant_id_safe()
));

CREATE POLICY "Tenant members can insert initiative LOBs"
ON public.initiative_lines_of_business FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM public.initiatives i 
  WHERE i.id = initiative_id AND i.tenant_id = get_current_user_tenant_id_safe()
));

CREATE POLICY "Tenant members can delete initiative LOBs"
ON public.initiative_lines_of_business FOR DELETE
USING (EXISTS (
  SELECT 1 FROM public.initiatives i 
  WHERE i.id = initiative_id AND i.tenant_id = get_current_user_tenant_id_safe()
));

-- RLS policies for initiative_topics (via initiatives tenant check)
CREATE POLICY "Tenant members can view initiative topics"
ON public.initiative_topics FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.initiatives i 
  WHERE i.id = initiative_id AND i.tenant_id = get_current_user_tenant_id_safe()
));

CREATE POLICY "Tenant members can insert initiative topics"
ON public.initiative_topics FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM public.initiatives i 
  WHERE i.id = initiative_id AND i.tenant_id = get_current_user_tenant_id_safe()
));

CREATE POLICY "Tenant members can delete initiative topics"
ON public.initiative_topics FOR DELETE
USING (EXISTS (
  SELECT 1 FROM public.initiatives i 
  WHERE i.id = initiative_id AND i.tenant_id = get_current_user_tenant_id_safe()
));

-- Add triggers for updated_at
CREATE TRIGGER update_lines_of_business_updated_at
BEFORE UPDATE ON public.lines_of_business
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_topics_updated_at
BEFORE UPDATE ON public.topics
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();