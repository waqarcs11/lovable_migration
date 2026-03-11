import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface MetricPermissions {
  canListMetrics: boolean;
  canEditMetrics: boolean;
  canReconcileMetrics: boolean;
  canResolveOverlaps: boolean;
  canPublishMetrics: boolean;
  isAdmin: boolean;
  loading: boolean;
}

const DEFAULT_PERMISSIONS: Omit<MetricPermissions, 'loading'> = {
  canListMetrics: true,
  canEditMetrics: false,
  canReconcileMetrics: false,
  canResolveOverlaps: false,
  canPublishMetrics: false,
  isAdmin: false,
};

export function useMetricPermissions(): MetricPermissions {
  const { user } = useAuth();
  const [permissions, setPermissions] = useState<Omit<MetricPermissions, 'loading'>>(DEFAULT_PERMISSIONS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setPermissions(DEFAULT_PERMISSIONS);
      setLoading(false);
      return;
    }

    const fetch = async () => {
      setLoading(true);
      const { data, error } = await (supabase as any)
        .from('metric_permissions')
        .select('can_list_metrics, can_edit_metrics, can_reconcile_metrics, can_resolve_overlaps, can_publish_metrics, is_admin')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error || !data) {
        // No row = defaults (canListMetrics=true, rest false)
        setPermissions(DEFAULT_PERMISSIONS);
      } else {
        setPermissions({
          canListMetrics: data.can_list_metrics ?? true,
          canEditMetrics: data.can_edit_metrics ?? false,
          canReconcileMetrics: data.can_reconcile_metrics ?? false,
          canResolveOverlaps: data.can_resolve_overlaps ?? false,
          canPublishMetrics: data.can_publish_metrics ?? false,
          isAdmin: data.is_admin ?? false,
        });
      }
      setLoading(false);
    };

    fetch();
  }, [user]);

  return { ...permissions, loading };
}
