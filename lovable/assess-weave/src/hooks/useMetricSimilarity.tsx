import { useCallback, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import {
  batchComputeSimilarity,
  SimilarityResult,
  SuggestionInput,
  CanonicalInput,
} from '@/utils/metricSimilarity';
import type { MetricWithChildren } from '@/hooks/useMetrics';

/**
 * Hook to run the deterministic similarity engine against suggestions
 * and persist results back to the database.
 */
export function useMetricSimilarity() {
  const { user } = useAuth();
  const [processing, setProcessing] = useState(false);
  const [results, setResults] = useState<Map<string, SimilarityResult>>(new Map());

  /**
   * Convert enriched metrics from useMetrics into CanonicalInput format
   */
  const toCanonicalInputs = (metrics: MetricWithChildren[]): CanonicalInput[] =>
    metrics
      .filter(m => m.governance_status !== 'Merged')
      .map(m => ({
        id: m.id,
        canonical_name: m.canonical_name,
        business_definition: m.business_definition,
        description: m.description,
        domain: m.domain,
        confidence_score: m.confidence_score,
        variants: m.variants.map(v => ({
          system_of_record: v.system_of_record,
          logic_expression: v.logic_expression,
          logic_hash: v.logic_hash,
          grain: v.grain,
          time_scope: v.time_scope,
          date_field_name: v.date_field_name,
        })),
      }));

  /**
   * Fetch all unprocessed suggestions for a given session
   */
  const fetchSuggestions = async (sessionId: string): Promise<SuggestionInput[]> => {
    const { data, error } = await (supabase as any)
      .from('metric_suggestions')
      .select('id, suggested_name, suggested_definition, suggested_formula, suggested_grain, suggested_time_scope, suggested_date_field, source_system')
      .eq('session_id', sessionId)
      .in('status', ['New', 'Reviewed']);

    if (error) throw error;
    return (data || []) as SuggestionInput[];
  };

  /**
   * Persist similarity results back to metric_suggestions rows
   */
  const persistResults = async (
    resultMap: Map<string, SimilarityResult>
  ): Promise<void> => {
    const updates = Array.from(resultMap.entries()).map(([id, result]) => ({
      id,
      similarity_breakdown: result.similarity_breakdown,
      known_metric_candidate_ids: result.top_candidates.map(c => ({
        canonical_id: c.canonical_id,
        score: c.score,
        reasons: c.reasons,
      })),
      recommended_action: result.recommended_action,
      recommended_canonical_id: result.recommended_canonical_id,
      cluster_id: result.cluster_id,
    }));

    // Batch update in chunks of 50
    for (let i = 0; i < updates.length; i += 50) {
      const chunk = updates.slice(i, i + 50);
      for (const update of chunk) {
        const { error } = await (supabase as any)
          .from('metric_suggestions')
          .update({
            similarity_breakdown: update.similarity_breakdown,
            known_metric_candidate_ids: update.known_metric_candidate_ids,
            recommended_action: update.recommended_action,
            recommended_canonical_id: update.recommended_canonical_id,
            cluster_id: update.cluster_id,
          })
          .eq('id', update.id);
        if (error) console.error(`Failed to update suggestion ${update.id}:`, error);
      }
    }
  };

  /**
   * Run similarity engine for a specific import session against existing canonicals
   */
  const runSimilarityForSession = useCallback(async (
    sessionId: string,
    metrics: MetricWithChildren[]
  ) => {
    if (!user) return;
    setProcessing(true);
    try {
      const suggestions = await fetchSuggestions(sessionId);
      if (suggestions.length === 0) {
        toast({ title: 'No suggestions to process' });
        return;
      }

      const canonicals = toCanonicalInputs(metrics);
      const resultMap = batchComputeSimilarity(suggestions, canonicals);

      // Persist to DB
      await persistResults(resultMap);
      setResults(resultMap);

      const actions = Array.from(resultMap.values());
      const aliases = actions.filter(r => r.recommended_action === 'AliasToCanonical').length;
      const variants = actions.filter(r => r.recommended_action === 'VariantOfCanonical').length;
      const conflicts = actions.filter(r => r.recommended_action === 'Conflict').length;
      const newMetrics = actions.filter(r => r.recommended_action === 'NewCanonical').length;

      toast({
        title: `Analyzed ${suggestions.length} suggestions`,
        description: `${aliases} aliases, ${variants} variants, ${conflicts} conflicts, ${newMetrics} new`,
      });
    } catch (err: any) {
      toast({ title: 'Similarity analysis failed', description: err.message, variant: 'destructive' });
    } finally {
      setProcessing(false);
    }
  }, [user]);

  /**
   * Run similarity for a single suggestion (e.g., on manual re-check)
   */
  const runSimilarityForSuggestion = useCallback(async (
    suggestionId: string,
    metrics: MetricWithChildren[]
  ) => {
    const { data, error } = await (supabase as any)
      .from('metric_suggestions')
      .select('id, suggested_name, suggested_definition, suggested_formula, suggested_grain, suggested_time_scope, suggested_date_field, source_system')
      .eq('id', suggestionId)
      .single();
    if (error || !data) return null;

    const canonicals = toCanonicalInputs(metrics);
    const { computeSuggestionSimilarity } = await import('@/utils/metricSimilarity');
    const result = computeSuggestionSimilarity(data as SuggestionInput, canonicals);

    // Persist single result
    await (supabase as any)
      .from('metric_suggestions')
      .update({
        similarity_breakdown: result.similarity_breakdown,
        known_metric_candidate_ids: result.top_candidates.map(c => ({
          canonical_id: c.canonical_id,
          score: c.score,
          reasons: c.reasons,
        })),
        recommended_action: result.recommended_action,
        recommended_canonical_id: result.recommended_canonical_id,
        cluster_id: result.cluster_id,
      })
      .eq('id', suggestionId);

    return result;
  }, []);

  return {
    processing,
    results,
    runSimilarityForSession,
    runSimilarityForSuggestion,
  };
}
