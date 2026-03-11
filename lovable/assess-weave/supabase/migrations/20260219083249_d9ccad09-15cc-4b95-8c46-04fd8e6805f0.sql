
-- Metric-specific permissions per user per tenant
CREATE TABLE public.metric_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  can_list_metrics boolean NOT NULL DEFAULT true,
  can_edit_metrics boolean NOT NULL DEFAULT false,
  can_reconcile_metrics boolean NOT NULL DEFAULT false,
  can_resolve_overlaps boolean NOT NULL DEFAULT false,
  can_publish_metrics boolean NOT NULL DEFAULT false,
  is_admin boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, tenant_id)
);

ALTER TABLE public.metric_permissions ENABLE ROW LEVEL SECURITY;

-- Users can view their own permissions
CREATE POLICY "metric_permissions_select_own"
  ON public.metric_permissions FOR SELECT
  USING (user_id = auth.uid());

-- Tenant members can view all permissions in their tenant (for admin UI)
CREATE POLICY "metric_permissions_select_tenant"
  ON public.metric_permissions FOR SELECT
  USING (tenant_id = get_current_user_tenant_id_safe());

-- Only admins can insert/update/delete permissions
CREATE POLICY "metric_permissions_insert_admin"
  ON public.metric_permissions FOR INSERT
  WITH CHECK (
    tenant_id = get_current_user_tenant_id_safe()
    AND EXISTS (
      SELECT 1 FROM public.metric_permissions mp
      WHERE mp.user_id = auth.uid()
        AND mp.tenant_id = metric_permissions.tenant_id
        AND mp.is_admin = true
    )
  );

CREATE POLICY "metric_permissions_update_admin"
  ON public.metric_permissions FOR UPDATE
  USING (
    tenant_id = get_current_user_tenant_id_safe()
    AND EXISTS (
      SELECT 1 FROM public.metric_permissions mp
      WHERE mp.user_id = auth.uid()
        AND mp.tenant_id = metric_permissions.tenant_id
        AND mp.is_admin = true
    )
  );

CREATE POLICY "metric_permissions_delete_admin"
  ON public.metric_permissions FOR DELETE
  USING (
    tenant_id = get_current_user_tenant_id_safe()
    AND EXISTS (
      SELECT 1 FROM public.metric_permissions mp
      WHERE mp.user_id = auth.uid()
        AND mp.tenant_id = metric_permissions.tenant_id
        AND mp.is_admin = true
    )
  );

-- Security-definer helper to check metric permissions without RLS recursion
CREATE OR REPLACE FUNCTION public.check_metric_permission(
  _user_id uuid,
  _permission text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE _permission
    WHEN 'can_list_metrics' THEN COALESCE((SELECT can_list_metrics FROM metric_permissions WHERE user_id = _user_id LIMIT 1), true)
    WHEN 'can_edit_metrics' THEN COALESCE((SELECT can_edit_metrics FROM metric_permissions WHERE user_id = _user_id LIMIT 1), false)
    WHEN 'can_reconcile_metrics' THEN COALESCE((SELECT can_reconcile_metrics FROM metric_permissions WHERE user_id = _user_id LIMIT 1), false)
    WHEN 'can_resolve_overlaps' THEN COALESCE((SELECT can_resolve_overlaps FROM metric_permissions WHERE user_id = _user_id LIMIT 1), false)
    WHEN 'can_publish_metrics' THEN COALESCE((SELECT can_publish_metrics FROM metric_permissions WHERE user_id = _user_id LIMIT 1), false)
    WHEN 'is_admin' THEN COALESCE((SELECT is_admin FROM metric_permissions WHERE user_id = _user_id LIMIT 1), false)
    ELSE false
  END
$$;

-- Auto-create default permissions row when a user joins a tenant
CREATE OR REPLACE FUNCTION public.auto_create_metric_permissions()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.metric_permissions (user_id, tenant_id, can_list_metrics, can_edit_metrics)
  VALUES (NEW.user_id, NEW.tenant_id, true, true)
  ON CONFLICT (user_id, tenant_id) DO NOTHING;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_metric_permissions
  AFTER INSERT ON public.organization_memberships
  FOR EACH ROW
  EXECUTE FUNCTION public.auto_create_metric_permissions();

-- Backfill existing members
INSERT INTO public.metric_permissions (user_id, tenant_id, can_list_metrics, can_edit_metrics)
SELECT user_id, tenant_id, true, true
FROM public.organization_memberships
WHERE is_active = true
ON CONFLICT (user_id, tenant_id) DO NOTHING;
