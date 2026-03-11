-- Fix security issues from linter

-- Fix Function Search Path Mutable issues by setting search_path
-- Recreate functions with proper search_path settings

-- Drop and recreate get_current_user_tenant_id with proper search_path
DROP FUNCTION IF EXISTS public.get_current_user_tenant_id();
CREATE OR REPLACE FUNCTION public.get_current_user_tenant_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT tenant_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

-- Drop and recreate user_belongs_to_tenant with proper search_path
DROP FUNCTION IF EXISTS public.user_belongs_to_tenant(UUID);
CREATE OR REPLACE FUNCTION public.user_belongs_to_tenant(check_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND tenant_id = check_tenant_id
  );
$$;

-- Remove the security definer view and replace with a regular function
-- that users can call explicitly for tenant stats
DROP VIEW IF EXISTS public.tenant_stats;

-- Create a security definer function instead of a view for tenant stats
CREATE OR REPLACE FUNCTION public.get_tenant_stats()
RETURNS TABLE (
  id UUID,
  name TEXT,
  created_at TIMESTAMPTZ,
  member_count BIGINT,
  last_activity TIMESTAMPTZ
)
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT 
    t.id,
    t.name,
    t.created_at,
    COUNT(p.user_id) as member_count,
    MAX(p.updated_at) as last_activity
  FROM public.tenants t
  LEFT JOIN public.profiles p ON t.id = p.tenant_id
  WHERE t.id = public.get_current_user_tenant_id()
  GROUP BY t.id, t.name, t.created_at;
$$;

-- Update comments for the new functions
COMMENT ON FUNCTION public.get_current_user_tenant_id() IS 'Returns the tenant_id for the currently authenticated user - SECURITY DEFINER with restricted search_path';
COMMENT ON FUNCTION public.user_belongs_to_tenant(UUID) IS 'Checks if the currently authenticated user belongs to the specified tenant - SECURITY DEFINER with restricted search_path';
COMMENT ON FUNCTION public.get_tenant_stats() IS 'Returns tenant statistics for the current user\'s tenant only - SECURITY DEFINER with restricted search_path';