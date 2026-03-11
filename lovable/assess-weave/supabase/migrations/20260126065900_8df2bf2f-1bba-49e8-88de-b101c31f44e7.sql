-- Add survey_date column to surveys table
ALTER TABLE public.surveys 
ADD COLUMN survey_date date NULL;