-- Fix security issue: Restrict assessment_modules table to authenticated users only
-- This prevents competitors from stealing your business methodology

DROP POLICY IF EXISTS "Anyone can view assessment modules" ON public.assessment_modules;

CREATE POLICY "Authenticated users can view assessment modules" 
ON public.assessment_modules 
FOR SELECT 
TO authenticated
USING (auth.uid() IS NOT NULL);