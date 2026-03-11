-- Add benefit and impact text fields to initiatives table for AI-assisted input
ALTER TABLE public.initiatives 
ADD COLUMN IF NOT EXISTS benefit_text text,
ADD COLUMN IF NOT EXISTS impact_text text;