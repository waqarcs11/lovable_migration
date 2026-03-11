-- Add any missing fields to initiatives table to match the frontend interface
-- Ensure proper taxonomy values and constraints

-- Add missing columns if they don't exist
DO $$ 
BEGIN
    -- Add team_name column if it doesn't exist (appears to be different from existing team_name)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'initiatives' AND column_name = 'team') THEN
        ALTER TABLE public.initiatives RENAME COLUMN team_name TO team;
    END IF;
    
    -- Add due_date_type column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'initiatives' AND column_name = 'due_date_type') THEN
        ALTER TABLE public.initiatives ADD COLUMN due_date_type TEXT DEFAULT 'quarter' CHECK (due_date_type IN ('exact', 'month', 'quarter'));
    END IF;
    
    -- Add notes column as JSONB if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'initiatives' AND column_name = 'notes') THEN
        ALTER TABLE public.initiatives ADD COLUMN notes JSONB DEFAULT '[]'::jsonb;
    END IF;
END $$;

-- Update constraints to ensure proper data validation
ALTER TABLE public.initiatives 
    ADD CONSTRAINT check_status_valid 
    CHECK (status IN ('not-started', 'planning', 'in-progress', 'completed', 'cancelled'));

ALTER TABLE public.initiatives 
    ADD CONSTRAINT check_progress_range 
    CHECK (progress >= 0 AND progress <= 100);

ALTER TABLE public.initiatives 
    ADD CONSTRAINT check_business_challenge_range 
    CHECK (business_challenge >= 0 AND business_challenge <= 5);

ALTER TABLE public.initiatives 
    ADD CONSTRAINT check_business_impact_range 
    CHECK (business_impact >= 0 AND business_impact <= 5);

-- Ensure tenant isolation is properly enforced
-- The existing RLS policies already handle this with get_current_user_tenant_id_safe()

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_initiatives_tenant_id ON public.initiatives(tenant_id);
CREATE INDEX IF NOT EXISTS idx_initiatives_status ON public.initiatives(status);
CREATE INDEX IF NOT EXISTS idx_initiatives_business_challenge ON public.initiatives(business_challenge);
CREATE INDEX IF NOT EXISTS idx_initiatives_business_impact ON public.initiatives(business_impact);