-- Create team_members table for tracking team member profiles
CREATE TABLE public.team_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  tenant_id UUID NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  email TEXT,
  location TEXT,
  years_experience INTEGER DEFAULT 0,
  skills TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for tenant isolation
CREATE POLICY "Tenant members can view their team members"
ON public.team_members
FOR SELECT
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert team members"
ON public.team_members
FOR INSERT
WITH CHECK (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their team members"
ON public.team_members
FOR UPDATE
USING (tenant_id = get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their team members"
ON public.team_members
FOR DELETE
USING (tenant_id = get_current_user_tenant_id_safe());

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_team_members_updated_at
BEFORE UPDATE ON public.team_members
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data for ryan@goodmangroupllc.com's tenant
INSERT INTO public.team_members (tenant_id, first_name, last_name, title, department, email, location, years_experience, skills)
VALUES
  ('833396e4-befb-4376-97b5-ea4f47221ac1', 'Sarah', 'Johnson', 'Head of Data Science', 'Data Science', 'sarah.johnson@company.com', 'New York, NY', 8, ARRAY['Machine Learning', 'Python', 'R', 'Statistics']),
  ('833396e4-befb-4376-97b5-ea4f47221ac1', 'Mike', 'Chen', 'Senior Data Engineer', 'Data Engineering', 'mike.chen@company.com', 'San Francisco, CA', 6, ARRAY['AWS', 'Python', 'SQL', 'Apache Spark']),
  ('833396e4-befb-4376-97b5-ea4f47221ac1', 'Emily', 'Rodriguez', 'Business Analyst', 'Business Analytics', 'emily.rodriguez@company.com', 'Chicago, IL', 4, ARRAY['Tableau', 'SQL', 'Excel', 'Business Intelligence']),
  ('833396e4-befb-4376-97b5-ea4f47221ac1', 'David', 'Kim', 'Data Scientist', 'Data Science', 'david.kim@company.com', 'Seattle, WA', 5, ARRAY['Python', 'TensorFlow', 'Deep Learning', 'NLP']),
  ('833396e4-befb-4376-97b5-ea4f47221ac1', 'Lisa', 'Wang', 'Analytics Engineer', 'Data Engineering', 'lisa.wang@company.com', 'Austin, TX', 3, ARRAY['dbt', 'SQL', 'Python', 'Data Modeling']),
  ('833396e4-befb-4376-97b5-ea4f47221ac1', 'James', 'Wilson', 'Business Intelligence Developer', 'Business Analytics', 'james.wilson@company.com', 'Boston, MA', 7, ARRAY['Power BI', 'SQL Server', 'DAX', 'SSRS']);