-- Create Jira integration tables
CREATE TABLE public.jira_connections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  tenant_id UUID NOT NULL,
  access_token TEXT NOT NULL,
  refresh_token TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  atlassian_account_id TEXT NOT NULL,
  site_url TEXT NOT NULL,
  site_name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create Jira projects table
CREATE TABLE public.jira_projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  connection_id UUID NOT NULL REFERENCES public.jira_connections(id) ON DELETE CASCADE,
  jira_project_id TEXT NOT NULL,
  jira_project_key TEXT NOT NULL,
  project_name TEXT NOT NULL,
  project_type TEXT,
  is_selected BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create Jira epics table
CREATE TABLE public.jira_epics (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.jira_projects(id) ON DELETE CASCADE,
  initiative_id UUID, -- Will reference initiatives table when created
  jira_epic_id TEXT NOT NULL,
  epic_key TEXT NOT NULL,
  epic_name TEXT NOT NULL,
  epic_summary TEXT,
  epic_status TEXT,
  epic_assignee TEXT,
  epic_labels TEXT[],
  last_synced_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.jira_connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jira_projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.jira_epics ENABLE ROW LEVEL SECURITY;

-- RLS policies for jira_connections
CREATE POLICY "Users can manage their own Jira connections" 
ON public.jira_connections 
FOR ALL 
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- RLS policies for jira_projects
CREATE POLICY "Users can manage Jira projects for their connections" 
ON public.jira_projects 
FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.jira_connections 
    WHERE id = connection_id AND user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.jira_connections 
    WHERE id = connection_id AND user_id = auth.uid()
  )
);

-- RLS policies for jira_epics
CREATE POLICY "Users can manage Jira epics for their projects" 
ON public.jira_epics 
FOR ALL 
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.jira_projects jp
    JOIN public.jira_connections jc ON jp.connection_id = jc.id
    WHERE jp.id = project_id AND jc.user_id = auth.uid()
  )
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.jira_projects jp
    JOIN public.jira_connections jc ON jp.connection_id = jc.id
    WHERE jp.id = project_id AND jc.user_id = auth.uid()
  )
);

-- Add triggers for updated_at
CREATE TRIGGER update_jira_connections_updated_at
BEFORE UPDATE ON public.jira_connections
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_jira_projects_updated_at
BEFORE UPDATE ON public.jira_projects
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_jira_epics_updated_at
BEFORE UPDATE ON public.jira_epics
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Add unique constraints
ALTER TABLE public.jira_connections ADD CONSTRAINT unique_user_site UNIQUE (user_id, site_url);
ALTER TABLE public.jira_projects ADD CONSTRAINT unique_connection_project UNIQUE (connection_id, jira_project_id);
ALTER TABLE public.jira_epics ADD CONSTRAINT unique_project_epic UNIQUE (project_id, jira_epic_id);