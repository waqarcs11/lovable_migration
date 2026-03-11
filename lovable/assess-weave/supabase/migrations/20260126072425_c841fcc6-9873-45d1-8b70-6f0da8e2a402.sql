-- Add scope and strategic flag to initiatives
ALTER TABLE public.initiatives
ADD COLUMN scope text DEFAULT 'lob' CHECK (scope IN ('lob', 'enterprise')),
ADD COLUMN is_strategic boolean DEFAULT false;

-- Add comments for documentation
COMMENT ON COLUMN public.initiatives.scope IS 'Initiative scope: lob (Line of Business) or enterprise (Enterprise-wide)';
COMMENT ON COLUMN public.initiatives.is_strategic IS 'Flag indicating if this is a strategic initiative';