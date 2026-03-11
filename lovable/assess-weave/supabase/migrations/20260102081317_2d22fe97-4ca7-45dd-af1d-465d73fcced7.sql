-- Add industry field and outcome to support playbook templates
ALTER TABLE public.playbooks 
ADD COLUMN IF NOT EXISTS industry TEXT DEFAULT 'general',
ADD COLUMN IF NOT EXISTS is_template BOOLEAN DEFAULT false;

-- Add outcome field to assessment_modules
ALTER TABLE public.assessment_modules 
ADD COLUMN IF NOT EXISTS outcome TEXT;

-- Create junction table to link playbooks to their modules
CREATE TABLE public.playbook_modules (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  playbook_id UUID NOT NULL REFERENCES public.playbooks(id) ON DELETE CASCADE,
  module_id TEXT NOT NULL,
  category TEXT NOT NULL,
  module_name TEXT NOT NULL,
  description TEXT,
  outcome TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(playbook_id, module_id)
);

-- Enable RLS
ALTER TABLE public.playbook_modules ENABLE ROW LEVEL SECURITY;

-- Authenticated users can view playbook modules (read-only for non-admins)
CREATE POLICY "Authenticated users can view playbook modules"
ON public.playbook_modules
FOR SELECT
USING (auth.uid() IS NOT NULL);

-- Add admin policies for playbooks (we'll need admin role check)
-- For now, allow authenticated users to manage (we'll tighten with roles later)
CREATE POLICY "Authenticated users can manage playbook modules"
ON public.playbook_modules
FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Update playbooks table with admin policies
DROP POLICY IF EXISTS "Authenticated users can view playbooks" ON public.playbooks;

CREATE POLICY "Authenticated users can view playbooks"
ON public.playbooks
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can manage playbooks"
ON public.playbooks
FOR ALL
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- Seed the Analytics Strategy Framework playbook with current modules
INSERT INTO public.playbook_modules (playbook_id, module_id, category, module_name, description, outcome, sort_order)
SELECT 
  '61e5a677-e812-4de9-b152-861bf0b100a7'::UUID,
  am.id,
  am.category,
  am.name,
  am.description,
  NULL, -- outcome to be added
  am.sort_order
FROM public.assessment_modules am
ON CONFLICT (playbook_id, module_id) DO NOTHING;

-- Mark Analytics Strategy Framework as a template
UPDATE public.playbooks 
SET is_template = true, industry = 'general'
WHERE id = '61e5a677-e812-4de9-b152-861bf0b100a7';

-- Create trigger for updated_at
CREATE TRIGGER update_playbook_modules_updated_at
BEFORE UPDATE ON public.playbook_modules
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();