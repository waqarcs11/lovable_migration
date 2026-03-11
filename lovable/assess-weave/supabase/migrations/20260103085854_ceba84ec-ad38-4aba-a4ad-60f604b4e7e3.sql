-- Add documentation and example_output fields to playbook_modules
ALTER TABLE public.playbook_modules 
ADD COLUMN documentation TEXT,
ADD COLUMN example_output TEXT;