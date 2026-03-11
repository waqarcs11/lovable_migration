-- Fix security issue: Restrict playbooks access to authenticated users only

-- Drop the existing public policy
DROP POLICY "Anyone can view playbooks" ON public.playbooks;

-- Create new policy to restrict access to authenticated users only
CREATE POLICY "Authenticated users can view playbooks" ON public.playbooks
FOR SELECT 
USING (auth.uid() IS NOT NULL);

-- Add comment for documentation
COMMENT ON POLICY "Authenticated users can view playbooks" ON public.playbooks 
IS 'Restricts access to proprietary business content to authenticated users only';