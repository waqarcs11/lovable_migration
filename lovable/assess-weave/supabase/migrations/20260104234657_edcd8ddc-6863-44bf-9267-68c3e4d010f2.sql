-- Add industries array column to playbooks (keeping industry for backward compatibility)
ALTER TABLE public.playbooks 
ADD COLUMN IF NOT EXISTS industries text[] DEFAULT ARRAY['general']::text[];

-- Migrate existing industry values to the new industries array
UPDATE public.playbooks 
SET industries = ARRAY[industry]::text[] 
WHERE industries IS NULL OR industries = ARRAY['general']::text[];