-- Add celebration effect column to surveys table
ALTER TABLE public.surveys 
ADD COLUMN celebration_effect TEXT DEFAULT 'confetti'
CHECK (celebration_effect IN ('confetti', 'fireworks', 'sparkles', 'hearts', 'stars', 'none'));