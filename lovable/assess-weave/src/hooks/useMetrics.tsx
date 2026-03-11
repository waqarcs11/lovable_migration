import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

// ── Types matching new schema ──

export interface Metric {
  id: string;
  team_id: string;
  canonical_name: string;
  business_definition: string;
  description: string | null;
  domain: string | null;
  governance_status: string;
  confidence_score: number;
  steward_user_id: string | null;
  merged_into_metric_id: string | null;
  origin_system: string | null;
  is_suppressed: boolean;
  suppression_note: string | null;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface MetricFeedback {
  id: string;
  metric_id: string;
  team_id: string;
  feedback_type: 'suppression' | 'update_request' | 'incorrect_flag' | 'note';
  note: string | null;
  status: 'pending' | 'acknowledged' | 'resolved' | 'dismissed';
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface MetricVariant {
  id: string;
  metric_id: string;
  variant_name: string | null;
  system_of_record: string;
  source_type: string;
  grain: string | null;
  time_scope: string | null;
  date_field_name: string | null;
  logic_expression: string | null;
  logic_hash: string | null;
  logic_summary: string | null;
  trust_score: number;
  status: string;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface Alias {
  id: string;
  team_id: string;
  alias_name: string;
  status: string;
  alias_type: string;
  system: string | null;
  created_by_user_id: string;
  created_at: string;
  updated_at: string;
}

export interface MetricAlias {
  id: string;
  metric_id: string | null;
  variant_id: string | null;
  alias_id: string;
  is_primary: boolean;
}

export interface MetricWithChildren extends Metric {
  variants: MetricVariant[];
  aliases: (MetricAlias & { alias: Alias })[];
}

export function useMetrics() {
  const { user } = useAuth();
  const [metrics, setMetrics] = useState<MetricWithChildren[]>([]);
  const [loading, setLoading] = useState(true);
  const [teamId, setTeamId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const fetchTenant = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();
      if (data) setTeamId(data.tenant_id);
    };
    fetchTenant();
  }, [user]);

  const fetchAll = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      // Use .from() with any cast since types aren't regenerated yet
      const [mRes, vRes, maRes, aRes] = await Promise.all([
        (supabase as any).from('metrics').select('*').eq('team_id', teamId).order('created_at', { ascending: false }),
        (supabase as any).from('metric_variants').select('*'),
        (supabase as any).from('metric_aliases').select('*'),
        (supabase as any).from('aliases').select('*').eq('team_id', teamId),
      ]);

      if (mRes.error) throw mRes.error;

      const metricsData: Metric[] = mRes.data || [];
      const variantsData: MetricVariant[] = vRes.data || [];
      const metricAliasesData: MetricAlias[] = maRes.data || [];
      const aliasesData: Alias[] = aRes.data || [];

      const aliasMap = new Map<string, Alias>();
      aliasesData.forEach(a => aliasMap.set(a.id, a));

      const variantsMap = new Map<string, MetricVariant[]>();
      variantsData.forEach(v => {
        const list = variantsMap.get(v.metric_id) || [];
        list.push(v);
        variantsMap.set(v.metric_id, list);
      });

      const aliasesByMetric = new Map<string, (MetricAlias & { alias: Alias })[]>();
      metricAliasesData.forEach(ma => {
        const alias = aliasMap.get(ma.alias_id);
        if (!alias) return;
        const key = ma.metric_id || '';
        if (!key) return;
        const list = aliasesByMetric.get(key) || [];
        list.push({ ...ma, alias });
        aliasesByMetric.set(key, list);
      });

      const enriched: MetricWithChildren[] = metricsData.map(m => ({
        ...m,
        variants: variantsMap.get(m.id) || [],
        aliases: aliasesByMetric.get(m.id) || [],
      }));

      setMetrics(enriched);
    } catch (err: any) {
      toast({ title: 'Error loading metrics', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const createMetric = async (data: Partial<Metric>) => {
    if (!teamId || !user) return null;
    const { data: created, error } = await (supabase as any)
      .from('metrics')
      .insert({ ...data, team_id: teamId, created_by_user_id: user.id })
      .select()
      .single();
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return null; }
    await fetchAll();
    return created;
  };

  const updateMetric = async (id: string, data: Partial<Metric>) => {
    const { error } = await (supabase as any).from('metrics').update(data).eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    await fetchAll();
  };

  const deleteMetric = async (id: string) => {
    const { error } = await (supabase as any).from('metrics').delete().eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    await fetchAll();
  };

  const createVariant = async (data: Partial<MetricVariant>) => {
    if (!user) return null;
    const { data: created, error } = await (supabase as any)
      .from('metric_variants')
      .insert({ ...data, created_by_user_id: user.id })
      .select()
      .single();
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return null; }
    await fetchAll();
    return created;
  };

  const updateVariant = async (id: string, data: Partial<MetricVariant>) => {
    const { error } = await (supabase as any).from('metric_variants').update(data).eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    await fetchAll();
  };

  const deleteVariant = async (id: string) => {
    const { error } = await (supabase as any).from('metric_variants').delete().eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    await fetchAll();
  };

  const createAlias = async (aliasData: Partial<Alias>, metricId: string) => {
    if (!teamId || !user) return null;
    // 1. Create the alias
    const { data: alias, error: aErr } = await (supabase as any)
      .from('aliases')
      .insert({ ...aliasData, team_id: teamId, created_by_user_id: user.id })
      .select()
      .single();
    if (aErr) { toast({ title: 'Error', description: aErr.message, variant: 'destructive' }); return null; }
    // 2. Create the pivot
    const { error: pErr } = await (supabase as any)
      .from('metric_aliases')
      .insert({ alias_id: alias.id, metric_id: metricId });
    if (pErr) { toast({ title: 'Error linking alias', description: pErr.message, variant: 'destructive' }); return null; }
    await fetchAll();
    return alias;
  };

  const deleteAlias = async (aliasId: string, metricAliasId: string) => {
    // Delete pivot then alias
    await (supabase as any).from('metric_aliases').delete().eq('id', metricAliasId);
    await (supabase as any).from('aliases').delete().eq('id', aliasId);
    await fetchAll();
  };

  const mergeMetrics = async (sourceId: string, targetId: string) => {
    if (!teamId || !user) return;
    // Move variants
    await (supabase as any).from('metric_variants').update({ metric_id: targetId }).eq('metric_id', sourceId);
    // Move alias pivots
    await (supabase as any).from('metric_aliases').update({ metric_id: targetId }).eq('metric_id', sourceId);
    // Mark source as merged
    await (supabase as any).from('metrics').update({
      governance_status: 'Merged',
      merged_into_metric_id: targetId,
    }).eq('id', sourceId);
    // Log decision
    await (supabase as any).from('decision_logs').insert({
      team_id: teamId,
      entity_type: 'Canonical',
      entity_id: sourceId,
      decision_type: 'Merge',
      decision_payload: { source_id: sourceId, target_id: targetId },
      decided_by_user_id: user.id,
    });
    toast({ title: 'Metrics merged successfully' });
    await fetchAll();
  };

  const bulkImportMetrics = async (rows: Array<{ canonical_name: string; business_definition?: string; domain?: string }>) => {
    if (!teamId || !user) return;
    const inserts = rows.map(r => ({
      canonical_name: r.canonical_name,
      business_definition: r.business_definition || '',
      domain: r.domain || null,
      team_id: teamId,
      created_by_user_id: user.id,
    }));
    const { error } = await (supabase as any).from('metrics').insert(inserts);
    if (error) { toast({ title: 'Import error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: `${rows.length} metrics imported` });
    await fetchAll();
  };

  const suppressMetric = async (id: string, note: string) => {
    if (!teamId || !user) return;
    const { error } = await (supabase as any).from('metrics').update({
      is_suppressed: true,
      suppression_note: note,
    }).eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    // Create feedback record
    await (supabase as any).from('metric_feedback').insert({
      metric_id: id,
      team_id: teamId,
      feedback_type: 'suppression',
      note,
      created_by_user_id: user.id,
    });
    toast({ title: 'Metric suppressed' });
    await fetchAll();
  };

  const unsuppressMetric = async (id: string) => {
    const { error } = await (supabase as any).from('metrics').update({
      is_suppressed: false,
      suppression_note: null,
    }).eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    await fetchAll();
  };

  const submitFeedback = async (metricId: string, feedbackType: string, note: string) => {
    if (!teamId || !user) return;
    const { error } = await (supabase as any).from('metric_feedback').insert({
      metric_id: metricId,
      team_id: teamId,
      feedback_type: feedbackType,
      note,
      created_by_user_id: user.id,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: 'Feedback submitted', description: 'Your request has been logged and will sync to the source system.' });
  };

  return {
    metrics,
    loading,
    teamId,
    fetchAll,
    createMetric,
    updateMetric,
    deleteMetric,
    createVariant,
    updateVariant,
    deleteVariant,
    createAlias,
    deleteAlias,
    mergeMetrics,
    bulkImportMetrics,
    suppressMetric,
    unsuppressMetric,
    submitFeedback,
  };
}
