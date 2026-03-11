-- Phase 3: Update RLS policies to use get_active_tenant_id() for multi-org support
-- This enables Stytch SSO users to switch between organizations they belong to

-- Create a helper function that checks if user belongs to the active tenant
CREATE OR REPLACE FUNCTION public.user_in_active_tenant(check_tenant_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT check_tenant_id = get_active_tenant_id();
$$;

-- Drop and recreate RLS policies for initiatives
DROP POLICY IF EXISTS "Users can view initiatives in their tenant" ON initiatives;
DROP POLICY IF EXISTS "Users can create initiatives in their tenant" ON initiatives;
DROP POLICY IF EXISTS "Users can update initiatives in their tenant" ON initiatives;
DROP POLICY IF EXISTS "Users can delete initiatives in their tenant" ON initiatives;

CREATE POLICY "Users can view initiatives in their tenant"
ON initiatives FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create initiatives in their tenant"
ON initiatives FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update initiatives in their tenant"
ON initiatives FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete initiatives in their tenant"
ON initiatives FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for categories
DROP POLICY IF EXISTS "Users can view categories in their tenant" ON categories;
DROP POLICY IF EXISTS "Users can create categories in their tenant" ON categories;
DROP POLICY IF EXISTS "Users can update categories in their tenant" ON categories;
DROP POLICY IF EXISTS "Users can delete categories in their tenant" ON categories;

CREATE POLICY "Users can view categories in their tenant"
ON categories FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create categories in their tenant"
ON categories FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update categories in their tenant"
ON categories FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete categories in their tenant"
ON categories FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for lines_of_business
DROP POLICY IF EXISTS "Users can view lines of business in their tenant" ON lines_of_business;
DROP POLICY IF EXISTS "Users can create lines of business in their tenant" ON lines_of_business;
DROP POLICY IF EXISTS "Users can update lines of business in their tenant" ON lines_of_business;
DROP POLICY IF EXISTS "Users can delete lines of business in their tenant" ON lines_of_business;

CREATE POLICY "Users can view lines of business in their tenant"
ON lines_of_business FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create lines of business in their tenant"
ON lines_of_business FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update lines of business in their tenant"
ON lines_of_business FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete lines of business in their tenant"
ON lines_of_business FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for topics
DROP POLICY IF EXISTS "Users can view topics in their tenant" ON topics;
DROP POLICY IF EXISTS "Users can create topics in their tenant" ON topics;
DROP POLICY IF EXISTS "Users can update topics in their tenant" ON topics;
DROP POLICY IF EXISTS "Users can delete topics in their tenant" ON topics;

CREATE POLICY "Users can view topics in their tenant"
ON topics FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create topics in their tenant"
ON topics FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update topics in their tenant"
ON topics FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete topics in their tenant"
ON topics FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for assessment_results
DROP POLICY IF EXISTS "Users can view assessment results in their tenant" ON assessment_results;
DROP POLICY IF EXISTS "Users can create assessment results in their tenant" ON assessment_results;
DROP POLICY IF EXISTS "Users can update assessment results in their tenant" ON assessment_results;
DROP POLICY IF EXISTS "Users can delete assessment results in their tenant" ON assessment_results;

CREATE POLICY "Users can view assessment results in their tenant"
ON assessment_results FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create assessment results in their tenant"
ON assessment_results FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update assessment results in their tenant"
ON assessment_results FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete assessment results in their tenant"
ON assessment_results FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for assessment_versions
DROP POLICY IF EXISTS "Users can view assessment versions in their tenant" ON assessment_versions;
DROP POLICY IF EXISTS "Users can create assessment versions in their tenant" ON assessment_versions;

CREATE POLICY "Users can view assessment versions in their tenant"
ON assessment_versions FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create assessment versions in their tenant"
ON assessment_versions FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for teams
DROP POLICY IF EXISTS "Users can view teams in their tenant" ON teams;
DROP POLICY IF EXISTS "Users can create teams in their tenant" ON teams;
DROP POLICY IF EXISTS "Users can update teams in their tenant" ON teams;
DROP POLICY IF EXISTS "Users can delete teams in their tenant" ON teams;

CREATE POLICY "Users can view teams in their tenant"
ON teams FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create teams in their tenant"
ON teams FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update teams in their tenant"
ON teams FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete teams in their tenant"
ON teams FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for team_members
DROP POLICY IF EXISTS "Users can view team members in their tenant" ON team_members;
DROP POLICY IF EXISTS "Users can create team members in their tenant" ON team_members;
DROP POLICY IF EXISTS "Users can update team members in their tenant" ON team_members;
DROP POLICY IF EXISTS "Users can delete team members in their tenant" ON team_members;

CREATE POLICY "Users can view team members in their tenant"
ON team_members FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create team members in their tenant"
ON team_members FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update team members in their tenant"
ON team_members FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete team members in their tenant"
ON team_members FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for surveys
DROP POLICY IF EXISTS "Users can view surveys in their tenant" ON surveys;
DROP POLICY IF EXISTS "Users can create surveys in their tenant" ON surveys;
DROP POLICY IF EXISTS "Users can update surveys in their tenant" ON surveys;
DROP POLICY IF EXISTS "Users can delete surveys in their tenant" ON surveys;

CREATE POLICY "Users can view surveys in their tenant"
ON surveys FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create surveys in their tenant"
ON surveys FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can update surveys in their tenant"
ON surveys FOR UPDATE
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete surveys in their tenant"
ON surveys FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for installed_playbooks
DROP POLICY IF EXISTS "Users can view installed playbooks in their tenant" ON installed_playbooks;
DROP POLICY IF EXISTS "Users can create installed playbooks in their tenant" ON installed_playbooks;
DROP POLICY IF EXISTS "Users can delete installed playbooks in their tenant" ON installed_playbooks;

CREATE POLICY "Users can view installed playbooks in their tenant"
ON installed_playbooks FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create installed playbooks in their tenant"
ON installed_playbooks FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can delete installed playbooks in their tenant"
ON installed_playbooks FOR DELETE
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for subscriptions
DROP POLICY IF EXISTS "Users can view subscriptions in their tenant" ON subscriptions;

CREATE POLICY "Users can view subscriptions in their tenant"
ON subscriptions FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for tenant_assessment_modules
DROP POLICY IF EXISTS "Users can view tenant assessment modules" ON tenant_assessment_modules;
DROP POLICY IF EXISTS "Users can manage tenant assessment modules" ON tenant_assessment_modules;

CREATE POLICY "Users can view tenant assessment modules"
ON tenant_assessment_modules FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can manage tenant assessment modules"
ON tenant_assessment_modules FOR ALL
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for tenant_documents
DROP POLICY IF EXISTS "Users can view tenant documents" ON tenant_documents;
DROP POLICY IF EXISTS "Users can manage tenant documents" ON tenant_documents;

CREATE POLICY "Users can view tenant documents"
ON tenant_documents FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can manage tenant documents"
ON tenant_documents FOR ALL
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for documentation_changelog
DROP POLICY IF EXISTS "Users can view documentation changelog in their tenant" ON documentation_changelog;
DROP POLICY IF EXISTS "Users can create documentation changelog in their tenant" ON documentation_changelog;

CREATE POLICY "Users can view documentation changelog in their tenant"
ON documentation_changelog FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create documentation changelog in their tenant"
ON documentation_changelog FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

-- Drop and recreate RLS policies for module_structure_changelog
DROP POLICY IF EXISTS "Users can view module structure changelog in their tenant" ON module_structure_changelog;
DROP POLICY IF EXISTS "Users can create module structure changelog in their tenant" ON module_structure_changelog;

CREATE POLICY "Users can view module structure changelog in their tenant"
ON module_structure_changelog FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

CREATE POLICY "Users can create module structure changelog in their tenant"
ON module_structure_changelog FOR INSERT
TO authenticated
WITH CHECK (user_in_active_tenant(tenant_id));

-- RLS for organization_memberships - users can see their own memberships
DROP POLICY IF EXISTS "Users can view their own memberships" ON organization_memberships;
DROP POLICY IF EXISTS "Users can update their own memberships" ON organization_memberships;

CREATE POLICY "Users can view their own memberships"
ON organization_memberships FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can view tenant memberships"
ON organization_memberships FOR SELECT
TO authenticated
USING (user_in_active_tenant(tenant_id));

-- RLS for tenants - users can view tenants they belong to
DROP POLICY IF EXISTS "Users can view their tenants" ON tenants;

CREATE POLICY "Users can view their tenants"
ON tenants FOR SELECT
TO authenticated
USING (
  id IN (
    SELECT tenant_id FROM organization_memberships 
    WHERE user_id = auth.uid() AND is_active = true
  )
);