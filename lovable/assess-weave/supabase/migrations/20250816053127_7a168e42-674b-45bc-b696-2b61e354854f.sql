-- Create comprehensive schema for analytics maturity assessment platform

-- Create assessment modules table
CREATE TABLE public.assessment_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create assessment results table to track user responses
CREATE TABLE public.assessment_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  module_id UUID REFERENCES public.assessment_modules(id) ON DELETE CASCADE NOT NULL,
  existence_score INTEGER DEFAULT 0 CHECK (existence_score >= 0 AND existence_score <= 5),
  execution_score INTEGER DEFAULT 0 CHECK (execution_score >= 0 AND execution_score <= 5),
  completed BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, module_id)
);

-- Create teams table
CREATE TABLE public.teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create initiatives table
CREATE TABLE public.initiatives (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'not-started' CHECK (status IN ('not-started', 'planning', 'in-progress', 'completed', 'cancelled')),
  progress INTEGER DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
  business_challenge INTEGER DEFAULT 0 CHECK (business_challenge >= 0 AND business_challenge <= 5),
  business_impact INTEGER DEFAULT 0 CHECK (business_impact >= 0 AND business_impact <= 5),
  due_date TEXT,
  team_name TEXT,
  cancellation_reason TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create playbooks table
CREATE TABLE public.playbooks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'coming-soon', 'draft')),
  estimated_time TEXT,
  content TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.assessment_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assessment_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.initiatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.playbooks ENABLE ROW LEVEL SECURITY;

-- RLS Policies for assessment_modules (public read, admin write)
CREATE POLICY "Anyone can view assessment modules" ON public.assessment_modules
FOR SELECT USING (true);

-- RLS Policies for assessment_results (tenant isolation)
CREATE POLICY "Users can view their own assessment results" ON public.assessment_results
FOR SELECT USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Users can insert their own assessment results" ON public.assessment_results
FOR INSERT WITH CHECK (
  user_id = auth.uid() AND 
  tenant_id IN (SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid())
);

CREATE POLICY "Users can update their own assessment results" ON public.assessment_results
FOR UPDATE USING (
  user_id = auth.uid() AND 
  tenant_id IN (SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid())
);

-- RLS Policies for teams (tenant isolation)
CREATE POLICY "Tenant members can view their teams" ON public.teams
FOR SELECT USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Tenant members can insert teams" ON public.teams
FOR INSERT WITH CHECK (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Tenant members can update their teams" ON public.teams
FOR UPDATE USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Tenant members can delete their teams" ON public.teams
FOR DELETE USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

-- RLS Policies for initiatives (tenant isolation)
CREATE POLICY "Tenant members can view their initiatives" ON public.initiatives
FOR SELECT USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Tenant members can insert initiatives" ON public.initiatives
FOR INSERT WITH CHECK (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Tenant members can update their initiatives" ON public.initiatives
FOR UPDATE USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

CREATE POLICY "Tenant members can delete their initiatives" ON public.initiatives
FOR DELETE USING (tenant_id IN (
  SELECT profiles.tenant_id FROM public.profiles WHERE profiles.user_id = auth.uid()
));

-- RLS Policies for playbooks (public read, admin write for now)
CREATE POLICY "Anyone can view playbooks" ON public.playbooks
FOR SELECT USING (true);

-- Create updated_at triggers for all tables
CREATE TRIGGER update_assessment_modules_updated_at
  BEFORE UPDATE ON public.assessment_modules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_assessment_results_updated_at
  BEFORE UPDATE ON public.assessment_results
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_teams_updated_at
  BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_initiatives_updated_at
  BEFORE UPDATE ON public.initiatives
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_playbooks_updated_at
  BEFORE UPDATE ON public.playbooks
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Create indexes for performance
CREATE INDEX idx_assessment_results_user_tenant ON public.assessment_results(user_id, tenant_id);
CREATE INDEX idx_assessment_results_module ON public.assessment_results(module_id);
CREATE INDEX idx_teams_tenant ON public.teams(tenant_id);
CREATE INDEX idx_initiatives_tenant ON public.initiatives(tenant_id);
CREATE INDEX idx_initiatives_status ON public.initiatives(status);
CREATE INDEX idx_playbooks_category ON public.playbooks(category);
CREATE INDEX idx_playbooks_status ON public.playbooks(status);

-- Insert default assessment modules
INSERT INTO public.assessment_modules (name, category, description, sort_order) VALUES
('Strategic Objectives', 'objectives', 'Clear business objectives and KPIs', 1),
('Analytics Team Structure', 'team', 'Dedicated analytics team and roles', 2),
('Business Intelligence Needs', 'analytics-needs', 'Understanding of analytics requirements', 3),
('Data Infrastructure', 'data-structure', 'Data architecture and technology stack', 4),
('Data Governance', 'governance', 'Data quality and governance processes', 5),
('Business Case Development', 'business-cases', 'ROI and business case creation', 6),
('AI & ML Capabilities', 'ai', 'Machine learning and AI implementation', 7);

-- Insert default playbook items
INSERT INTO public.playbooks (title, description, category, status, estimated_time, sort_order) VALUES
('Analytics Strategy Framework', 'Comprehensive guide to developing your analytics strategy', 'Strategy', 'available', '45 min', 1),
('Data Governance Implementation', 'Step-by-step process for establishing data governance', 'Governance', 'available', '60 min', 2),
('ML Model Development Guide', 'Best practices for machine learning model development', 'AI/ML', 'coming-soon', '90 min', 3),
('Business Case Development', 'Framework for building compelling analytics business cases', 'Business', 'available', '30 min', 4);

-- Add comments for documentation
COMMENT ON TABLE public.assessment_modules IS 'Master list of assessment modules/questions';
COMMENT ON TABLE public.assessment_results IS 'User responses and scores for assessment modules';
COMMENT ON TABLE public.teams IS 'Teams within each tenant organization';
COMMENT ON TABLE public.initiatives IS 'Business initiatives tracked by tenants';
COMMENT ON TABLE public.playbooks IS 'Playbook items and guides available to users';