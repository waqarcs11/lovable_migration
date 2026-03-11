-- Add multi-tenant columns to existing tables that need them
-- (profiles and tenants already have proper structure)

-- Add tenant_id and created_by to all future tables in the assessment schema
-- Note: These will be added when we create the assessment tables

-- Create comprehensive RLS policies for existing tables

-- Enhanced RLS policies for profiles table
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;

-- Profiles: Users can only see profiles from their own tenant
CREATE POLICY "Users can view profiles from their tenant" 
ON public.profiles 
FOR SELECT 
USING (
  tenant_id IN (
    SELECT profiles.tenant_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  )
);

-- Profiles: Users can only insert their own profile with their tenant
CREATE POLICY "Users can insert their own profile" 
ON public.profiles 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id 
  AND tenant_id IN (
    SELECT profiles.tenant_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  )
);

-- Profiles: Users can only update their own profile
CREATE POLICY "Users can update their own profile" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Profiles: Users can only delete their own profile
CREATE POLICY "Users can delete their own profile" 
ON public.profiles 
FOR DELETE 
USING (auth.uid() = user_id);

-- Enhanced RLS policies for tenants table
DROP POLICY IF EXISTS "Users can view their own tenant" ON public.tenants;

-- Tenants: Users can only view their own tenant
CREATE POLICY "Users can view their own tenant" 
ON public.tenants 
FOR SELECT 
USING (
  id IN (
    SELECT profiles.tenant_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  )
);

-- Tenants: Only allow updates by tenant members (for future tenant admin features)
CREATE POLICY "Tenant members can update their tenant" 
ON public.tenants 
FOR UPDATE 
USING (
  id IN (
    SELECT profiles.tenant_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  )
)
WITH CHECK (
  id IN (
    SELECT profiles.tenant_id 
    FROM profiles 
    WHERE profiles.user_id = auth.uid()
  )
);

-- Create a security definer function to get current user's tenant_id
CREATE OR REPLACE FUNCTION public.get_current_user_tenant_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT tenant_id 
  FROM public.profiles 
  WHERE user_id = auth.uid()
  LIMIT 1;
$$;

-- Create a security definer function to check if user belongs to tenant
CREATE OR REPLACE FUNCTION public.user_belongs_to_tenant(check_tenant_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.profiles 
    WHERE user_id = auth.uid() 
    AND tenant_id = check_tenant_id
  );
$$;

-- Create a template for future table RLS policies
-- This is a comment template for when we create new tables:
/*
TEMPLATE FOR MULTI-TENANT RLS POLICIES:

-- Enable RLS
ALTER TABLE public.{table_name} ENABLE ROW LEVEL SECURITY;

-- SELECT: Users can only see records from their tenant
CREATE POLICY "Users can view {table_name} from their tenant" 
ON public.{table_name} 
FOR SELECT 
USING (public.user_belongs_to_tenant(tenant_id));

-- INSERT: Users can only insert records into their tenant
CREATE POLICY "Users can insert {table_name} into their tenant" 
ON public.{table_name} 
FOR INSERT 
WITH CHECK (
  tenant_id = public.get_current_user_tenant_id()
  AND created_by = auth.uid()
);

-- UPDATE: Users can only update records from their tenant
CREATE POLICY "Users can update {table_name} from their tenant" 
ON public.{table_name} 
FOR UPDATE 
USING (public.user_belongs_to_tenant(tenant_id))
WITH CHECK (public.user_belongs_to_tenant(tenant_id));

-- DELETE: Users can only delete records from their tenant (optional, based on business rules)
CREATE POLICY "Users can delete {table_name} from their tenant" 
ON public.{table_name} 
FOR DELETE 
USING (public.user_belongs_to_tenant(tenant_id));
*/

-- Create indexes for performance on tenant-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_tenant_id ON public.profiles(tenant_id);
CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles(user_id);

-- Add helpful comments for future developers
COMMENT ON FUNCTION public.get_current_user_tenant_id() IS 'Returns the tenant_id for the currently authenticated user';
COMMENT ON FUNCTION public.user_belongs_to_tenant(UUID) IS 'Checks if the currently authenticated user belongs to the specified tenant';

-- Create a view for tenant statistics (useful for admin features)
CREATE OR REPLACE VIEW public.tenant_stats AS
SELECT 
  t.id,
  t.name,
  t.created_at,
  COUNT(p.user_id) as member_count,
  MAX(p.updated_at) as last_activity
FROM public.tenants t
LEFT JOIN public.profiles p ON t.id = p.tenant_id
GROUP BY t.id, t.name, t.created_at;

-- RLS policy for the view
CREATE POLICY "Users can view their tenant stats" 
ON public.tenant_stats 
FOR SELECT 
USING (public.user_belongs_to_tenant(id));