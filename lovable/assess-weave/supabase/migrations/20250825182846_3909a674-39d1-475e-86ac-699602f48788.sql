-- Add additional security hardening to profiles table
-- This adds extra validation layers to prevent potential email exposure

-- Drop existing policies to recreate with enhanced security
DROP POLICY IF EXISTS "Users can view their own profile only" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile safe" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can delete their own profile" ON public.profiles;

-- Enhanced SELECT policy with additional safety checks
CREATE POLICY "Users can view their own profile only - enhanced" 
ON public.profiles 
FOR SELECT 
TO authenticated
USING (
  auth.uid() IS NOT NULL 
  AND auth.uid() = user_id 
  AND user_id IS NOT NULL
);

-- Enhanced INSERT policy with strict validation
CREATE POLICY "Users can insert their own profile - enhanced" 
ON public.profiles 
FOR INSERT 
TO authenticated
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND auth.uid() = user_id 
  AND user_id IS NOT NULL
  AND email IS NOT NULL
);

-- Enhanced UPDATE policy with ownership verification
CREATE POLICY "Users can update their own profile - enhanced" 
ON public.profiles 
FOR UPDATE 
TO authenticated
USING (
  auth.uid() IS NOT NULL 
  AND auth.uid() = user_id 
  AND user_id IS NOT NULL
)
WITH CHECK (
  auth.uid() IS NOT NULL 
  AND auth.uid() = user_id 
  AND user_id IS NOT NULL
);

-- Enhanced DELETE policy with strict ownership check
CREATE POLICY "Users can delete their own profile - enhanced" 
ON public.profiles 
FOR DELETE 
TO authenticated
USING (
  auth.uid() IS NOT NULL 
  AND auth.uid() = user_id 
  AND user_id IS NOT NULL
);

-- Add constraint to ensure user_id is never null (prevents security bypass)
ALTER TABLE public.profiles 
ALTER COLUMN user_id SET NOT NULL;

-- Add constraint to ensure email is never null
ALTER TABLE public.profiles 
ALTER COLUMN email SET NOT NULL;