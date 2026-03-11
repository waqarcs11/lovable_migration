-- CRITICAL SECURITY FIXES

-- Step 1: Fix infinite recursion by creating a security definer function
-- This function can safely access profiles without triggering RLS policies
CREATE OR REPLACE FUNCTION public.get_current_user_tenant_id_safe()
RETURNS uuid
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT tenant_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
  LIMIT 1;
$function$;

-- Step 2: Drop problematic recursive policies on profiles table
DROP POLICY IF EXISTS "Users can view profiles from their tenant" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

-- Step 3: Create secure, non-recursive policies

-- Users can only view their own profile (fixes email exposure issue)
CREATE POLICY "Users can view their own profile only" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = user_id);

-- Users can insert their own profile using the safe function
CREATE POLICY "Users can insert their own profile safe" 
ON public.profiles 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Step 4: Update other policies to use the safe function where needed
-- Check if any other tables reference profiles in their policies

-- Update assessment_results policies to use the safe function
DROP POLICY IF EXISTS "Users can insert their own assessment results" ON public.assessment_results;
DROP POLICY IF EXISTS "Users can update their own assessment results" ON public.assessment_results;
DROP POLICY IF EXISTS "Users can view their own assessment results" ON public.assessment_results;

CREATE POLICY "Users can view their tenant assessment results safe" 
ON public.assessment_results 
FOR SELECT 
USING (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Users can insert their tenant assessment results safe" 
ON public.assessment_results 
FOR INSERT 
WITH CHECK (user_id = auth.uid() AND tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Users can update their own assessment results safe" 
ON public.assessment_results 
FOR UPDATE 
USING (user_id = auth.uid() AND tenant_id = public.get_current_user_tenant_id_safe());

-- Update initiatives policies
DROP POLICY IF EXISTS "Tenant members can view their initiatives" ON public.initiatives;
DROP POLICY IF EXISTS "Tenant members can insert initiatives" ON public.initiatives;
DROP POLICY IF EXISTS "Tenant members can update their initiatives" ON public.initiatives;
DROP POLICY IF EXISTS "Tenant members can delete their initiatives" ON public.initiatives;

CREATE POLICY "Tenant members can view their initiatives safe" 
ON public.initiatives 
FOR SELECT 
USING (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert initiatives safe" 
ON public.initiatives 
FOR INSERT 
WITH CHECK (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their initiatives safe" 
ON public.initiatives 
FOR UPDATE 
USING (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their initiatives safe" 
ON public.initiatives 
FOR DELETE 
USING (tenant_id = public.get_current_user_tenant_id_safe());

-- Update teams policies
DROP POLICY IF EXISTS "Tenant members can view their teams" ON public.teams;
DROP POLICY IF EXISTS "Tenant members can insert teams" ON public.teams;
DROP POLICY IF EXISTS "Tenant members can update their teams" ON public.teams;
DROP POLICY IF EXISTS "Tenant members can delete their teams" ON public.teams;

CREATE POLICY "Tenant members can view their teams safe" 
ON public.teams 
FOR SELECT 
USING (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can insert teams safe" 
ON public.teams 
FOR INSERT 
WITH CHECK (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their teams safe" 
ON public.teams 
FOR UPDATE 
USING (tenant_id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can delete their teams safe" 
ON public.teams 
FOR DELETE 
USING (tenant_id = public.get_current_user_tenant_id_safe());

-- Update tenants policies
DROP POLICY IF EXISTS "Users can view their own tenant" ON public.tenants;
DROP POLICY IF EXISTS "Tenant members can update their tenant" ON public.tenants;

CREATE POLICY "Users can view their own tenant safe" 
ON public.tenants 
FOR SELECT 
USING (id = public.get_current_user_tenant_id_safe());

CREATE POLICY "Tenant members can update their tenant safe" 
ON public.tenants 
FOR UPDATE 
USING (id = public.get_current_user_tenant_id_safe())
WITH CHECK (id = public.get_current_user_tenant_id_safe());

-- Add security comments
COMMENT ON FUNCTION public.get_current_user_tenant_id_safe() IS 'Security definer function to safely get current user tenant ID without RLS recursion';
COMMENT ON POLICY "Users can view their own profile only" ON public.profiles IS 'SECURITY: Restricts profile access to own profile only, prevents email exposure';