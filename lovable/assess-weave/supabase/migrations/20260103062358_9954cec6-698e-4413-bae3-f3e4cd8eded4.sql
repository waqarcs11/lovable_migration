-- Add documentation column to assessment_results (separate from notes)
ALTER TABLE public.assessment_results 
ADD COLUMN IF NOT EXISTS documentation TEXT;

-- Create documentation changelog table
CREATE TABLE IF NOT EXISTS public.documentation_changelog (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  assessment_result_id UUID REFERENCES public.assessment_results(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE NOT NULL,
  module_id TEXT NOT NULL,
  change_notes TEXT,
  documentation_snapshot TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on changelog
ALTER TABLE public.documentation_changelog ENABLE ROW LEVEL SECURITY;

-- RLS policies for documentation_changelog
CREATE POLICY "Users can view their tenant changelog"
  ON public.documentation_changelog
  FOR SELECT
  USING (tenant_id IN (
    SELECT tenant_id FROM public.profiles WHERE user_id = auth.uid()
  ));

CREATE POLICY "Users can insert their own changelog entries"
  ON public.documentation_changelog
  FOR INSERT
  WITH CHECK (user_id = auth.uid());

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_documentation_changelog_module 
  ON public.documentation_changelog(module_id, tenant_id);