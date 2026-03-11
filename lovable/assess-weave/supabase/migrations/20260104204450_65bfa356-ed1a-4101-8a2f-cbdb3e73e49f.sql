-- Add logo_url and linked_module_id to playbooks
ALTER TABLE public.playbooks 
ADD COLUMN logo_url text,
ADD COLUMN linked_module_id text REFERENCES public.assessment_modules(id);