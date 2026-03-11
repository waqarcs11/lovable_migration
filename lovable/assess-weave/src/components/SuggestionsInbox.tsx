import { useState, useMemo, useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useMetrics, MetricWithChildren } from '@/hooks/useMetrics';
import { useMetricSimilarity } from '@/hooks/useMetricSimilarity';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Tooltip, TooltipContent, TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink,
  PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import {
  Search, Filter, List, Layers, ChevronLeft, ChevronRight,
  Check, X, Tag, GitBranch, Plus, Undo2, Sparkles, Zap,
  AlertTriangle, ArrowRight, MoreHorizontal, Edit2, Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CandidateMatch, RecommendedAction } from '@/utils/metricSimilarity';

// ── Types ──

interface Suggestion {
  id: string;
  session_id: string;
  source_system: string;
  source_object_type: string;
  source_object_ids: any;
  suggested_name: string;
  suggested_definition: string;
  suggested_formula: string | null;
  suggested_topic: string | null;
  suggested_grain: string | null;
  suggested_time_scope: string | null;
  suggested_date_field: string | null;
  known_metric_candidate_ids: any;
  similarity_breakdown: any;
  recommended_action: string;
  recommended_canonical_id: string | null;
  ignore: boolean;
  status: string;
  cluster_id: string | null;
  created_at: string;
}

const PAGE_SIZE = 20;

// ── Action badges ──

const ACTION_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  AliasToCanonical: { label: 'Alias', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', icon: Tag },
  VariantOfCanonical: { label: 'Variant', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: GitBranch },
  NewCanonical: { label: 'New Metric', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400', icon: Plus },
  Conflict: { label: 'Conflict', color: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400', icon: AlertTriangle },
  Defer: { label: 'Deferred', color: 'bg-muted text-muted-foreground', icon: MoreHorizontal },
};

const STATUS_CONFIG: Record<string, string> = {
  New: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Reviewed: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Accepted: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Dismissed: 'bg-muted text-muted-foreground line-through',
  Deferred: 'bg-muted text-muted-foreground',
};

// ── Candidate Score Bar ──

function ScoreBar({ score, label }: { score: number; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-16 text-muted-foreground truncate">{label}</span>
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            score >= 75 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : score >= 25 ? 'bg-orange-400' : 'bg-muted-foreground/30'
          )}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="w-8 text-right font-mono">{score}</span>
    </div>
  );
}

// ── Candidate Card ──

function CandidateCard({
  candidate, canonicals, rank,
}: {
  candidate: { canonical_id: string; score: number; reasons: string[] };
  canonicals: MetricWithChildren[];
  rank: number;
}) {
  const canonical = canonicals.find(c => c.id === candidate.canonical_id);
  if (!canonical) return null;

  return (
    <div className="border rounded-lg p-3 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Badge variant="outline" className="text-[10px] shrink-0">#{rank}</Badge>
          <span className="text-sm font-medium truncate">{canonical.canonical_name}</span>
        </div>
        <Badge
          variant="secondary"
          className={cn(
            'text-xs shrink-0',
            candidate.score >= 75 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
            candidate.score >= 50 ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
            'bg-muted text-muted-foreground'
          )}
        >
          {candidate.score}%
        </Badge>
      </div>
      {canonical.business_definition && (
        <p className="text-xs text-muted-foreground line-clamp-2">{canonical.business_definition}</p>
      )}
      {candidate.reasons.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {candidate.reasons.slice(0, 3).map((r, i) => (
            <span key={i} className="text-[10px] px-1.5 py-0.5 bg-muted rounded text-muted-foreground">{r}</span>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Suggestion Card ──

function SuggestionCard({
  suggestion, canonicals, onAccept, onDismiss, onRestore, onEditDef,
  selected, onToggleSelect,
}: {
  suggestion: Suggestion;
  canonicals: MetricWithChildren[];
  onAccept: (s: Suggestion, action: string, canonicalId?: string) => void;
  onDismiss: (id: string) => void;
  onRestore: (id: string) => void;
  onEditDef: (s: Suggestion) => void;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}) {
  const isDismissed = suggestion.status === 'Dismissed';
  const isAccepted = suggestion.status === 'Accepted';
  const actionConf = ACTION_CONFIG[suggestion.recommended_action] || ACTION_CONFIG.Defer;
  const ActionIcon = actionConf.icon;
  const [overrideAction, setOverrideAction] = useState<string | null>(null);
  const [overrideCanonical, setOverrideCanonical] = useState<string | null>(null);

  const candidates: { canonical_id: string; score: number; reasons: string[] }[] =
    Array.isArray(suggestion.known_metric_candidate_ids)
      ? suggestion.known_metric_candidate_ids.slice(0, 3)
      : [];

  const breakdown = suggestion.similarity_breakdown as Record<string, number> | null;

  const effectiveAction = overrideAction || suggestion.recommended_action;
  const effectiveCanonical = overrideAction
    ? (overrideCanonical || suggestion.recommended_canonical_id)
    : suggestion.recommended_canonical_id;
  const effectiveConf = ACTION_CONFIG[effectiveAction] || ACTION_CONFIG.Defer;
  const EffectiveIcon = effectiveConf.icon;

  const needsCanonicalTarget = effectiveAction === 'AliasToCanonical' || effectiveAction === 'VariantOfCanonical' || effectiveAction === 'Conflict';

  return (
    <Card className={cn('transition-all', isDismissed && 'opacity-50', selected && 'ring-2 ring-primary')}>
      <CardContent className="p-4 space-y-3">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 flex items-start gap-2">
            {onToggleSelect && (
              <button
                type="button"
                className={cn(
                  'mt-0.5 h-4 w-4 shrink-0 rounded border flex items-center justify-center text-[10px]',
                  selected ? 'bg-primary border-primary text-primary-foreground' : 'border-muted-foreground/30'
                )}
                onClick={() => onToggleSelect(suggestion.id)}
              >
                {selected && <Check className="h-3 w-3" />}
              </button>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold truncate">{suggestion.suggested_name}</h3>
                <Badge variant="secondary" className={cn('text-[10px]', STATUS_CONFIG[suggestion.status])}>
                  {suggestion.status}
                </Badge>
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <Badge variant="outline" className="text-[10px]">{suggestion.source_system}</Badge>
                <Badge variant="outline" className="text-[10px]">{suggestion.source_object_type}</Badge>
                {suggestion.suggested_grain && (
                  <span className="text-[10px] text-muted-foreground">grain: {suggestion.suggested_grain}</span>
                )}
                {suggestion.suggested_time_scope && (
                  <span className="text-[10px] text-muted-foreground">scope: {suggestion.suggested_time_scope}</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge className={cn('text-[10px] gap-1', actionConf.color)}>
                  <ActionIcon className="h-3 w-3" />
                  {actionConf.label}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>Recommended action</TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Definition */}
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground leading-relaxed">{suggestion.suggested_definition || 'No definition provided'}</p>
          {suggestion.suggested_formula && (
            <pre className="text-[11px] font-mono bg-muted/50 px-2 py-1.5 rounded border text-muted-foreground overflow-x-auto whitespace-pre-wrap">
              {suggestion.suggested_formula}
            </pre>
          )}
        </div>

        {/* Similarity Breakdown */}
        {breakdown && (
          <div className="space-y-1 bg-muted/30 rounded-lg p-2.5">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1">Similarity Breakdown</p>
            <ScoreBar score={breakdown.name || 0} label="Name" />
            <ScoreBar score={breakdown.definition || 0} label="Definition" />
            <ScoreBar score={breakdown.logic || 0} label="Logic" />
            <ScoreBar score={breakdown.grain || 0} label="Grain" />
            <ScoreBar score={breakdown.time_scope || 0} label="Time Scope" />
            <ScoreBar score={breakdown.domain || 0} label="Domain" />
            <ScoreBar score={breakdown.system || 0} label="System" />
          </div>
        )}

        {/* Candidates */}
        {candidates.length > 0 && (
          <div className="space-y-2">
            <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider">Top Candidates</p>
            {candidates.map((c, i) => (
              <CandidateCard key={c.canonical_id} candidate={c} canonicals={canonicals} rank={i + 1} />
            ))}
          </div>
        )}

        {/* Actions */}
        {!isAccepted && (
          <div className="space-y-2 pt-1 border-t">
            {isDismissed ? (
              <Button variant="outline" size="sm" className="text-xs" onClick={() => onRestore(suggestion.id)}>
                <Undo2 className="h-3 w-3 mr-1" />Restore
              </Button>
            ) : (
              <>
                {/* Action override row */}
                <div className="flex items-center gap-2 flex-wrap">
                  <Select value={overrideAction || 'recommended'} onValueChange={v => setOverrideAction(v === 'recommended' ? null : v)}>
                    <SelectTrigger className="h-7 w-40 text-xs">
                      <SelectValue placeholder="Action" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="recommended">Recommended ({actionConf.label})</SelectItem>
                      <SelectItem value="AliasToCanonical">Alias of Canonical</SelectItem>
                      <SelectItem value="VariantOfCanonical">Variant of Canonical</SelectItem>
                      <SelectItem value="NewCanonical">New Canonical</SelectItem>
                      <SelectItem value="Conflict">Conflict</SelectItem>
                      <SelectItem value="Defer">Defer</SelectItem>
                    </SelectContent>
                  </Select>
                  {needsCanonicalTarget && (
                    <Select value={overrideCanonical || suggestion.recommended_canonical_id || ''} onValueChange={setOverrideCanonical}>
                      <SelectTrigger className="h-7 flex-1 min-w-32 text-xs">
                        <SelectValue placeholder="Select canonical…" />
                      </SelectTrigger>
                      <SelectContent>
                        {canonicals.filter(c => c.governance_status !== 'Merged').map(c => (
                          <SelectItem key={c.id} value={c.id}>{c.canonical_name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    className="text-xs"
                    onClick={() => onAccept(suggestion, effectiveAction, effectiveCanonical || undefined)}
                    disabled={needsCanonicalTarget && !effectiveCanonical}
                  >
                    <Check className="h-3 w-3 mr-1" />Accept as {effectiveConf.label}
                  </Button>
                  <Button variant="outline" size="sm" className="text-xs" onClick={() => onEditDef(suggestion)}>
                    <Edit2 className="h-3 w-3 mr-1" />Edit
                  </Button>
                  <Button variant="ghost" size="sm" className="text-xs text-destructive ml-auto" onClick={() => onDismiss(suggestion.id)}>
                    <X className="h-3 w-3 mr-1" />Dismiss
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ── Cluster Review View ──

function ClusterReview({
  clusters, canonicals, onAccept, onDismiss, onRestore, onEditDef, onApplyToAll,
}: {
  clusters: Map<string, Suggestion[]>;
  canonicals: MetricWithChildren[];
  onAccept: (s: Suggestion, action: string, canonicalId?: string) => void;
  onDismiss: (id: string) => void;
  onRestore: (id: string) => void;
  onEditDef: (s: Suggestion) => void;
  onApplyToAll: (cluster: Suggestion[], action: string, canonicalId?: string) => void;
}) {
  const clusterEntries = Array.from(clusters.entries()).filter(([, items]) => items.length > 0);
  const [currentIndex, setCurrentIndex] = useState(0);

  if (clusterEntries.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No clusters to review.
      </div>
    );
  }

  const [clusterId, clusterItems] = clusterEntries[Math.min(currentIndex, clusterEntries.length - 1)];
  const representative = clusterItems[0];
  const actionConf = ACTION_CONFIG[representative.recommended_action] || ACTION_CONFIG.Defer;
  const ActionIcon = actionConf.icon;

  // Parse cluster ID for display
  const clusterLabel = clusterId.startsWith('canonical:')
    ? canonicals.find(c => c.id === clusterId.replace('canonical:', ''))?.canonical_name || 'Unknown Canonical'
    : clusterId.startsWith('logic:')
    ? 'Shared Logic Group'
    : clusterId.startsWith('name:')
    ? `Name Group: ${clusterId.replace('name:', '').replace(/_/g, ' ')}`
    : 'Unclustered';

  return (
    <div className="space-y-4">
      {/* Cluster Navigation */}
      <div className="flex items-center justify-between bg-muted/30 rounded-lg px-4 py-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentIndex(i => Math.max(0, i - 1))}
          disabled={currentIndex === 0}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <div className="text-center">
          <p className="text-sm font-medium">{clusterLabel}</p>
          <p className="text-xs text-muted-foreground">
            Cluster {currentIndex + 1} of {clusterEntries.length} · {clusterItems.length} suggestions
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setCurrentIndex(i => Math.min(clusterEntries.length - 1, i + 1))}
          disabled={currentIndex >= clusterEntries.length - 1}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Recommended Decision */}
      <Card className="border-primary/20">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">Recommended Decision</span>
              <Badge className={cn('text-xs gap-1', actionConf.color)}>
                <ActionIcon className="h-3 w-3" />
                {actionConf.label}
              </Badge>
            </div>
            <Button
              size="sm"
              onClick={() => onApplyToAll(clusterItems, representative.recommended_action, representative.recommended_canonical_id || undefined)}
            >
              <Zap className="h-3.5 w-3.5 mr-1.5" />
              Apply to All ({clusterItems.length})
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Representative */}
      <div>
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">Representative Suggestion</p>
        <SuggestionCard
          suggestion={representative}
          canonicals={canonicals}
          onAccept={onAccept}
          onDismiss={onDismiss}
          onRestore={onRestore}
          onEditDef={onEditDef}
        />
      </div>

      {/* Cluster Members */}
      {clusterItems.length > 1 && (
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
            Other Members ({clusterItems.length - 1})
          </p>
          <div className="space-y-3">
            {clusterItems.slice(1).map(s => (
              <SuggestionCard
                key={s.id}
                suggestion={s}
                canonicals={canonicals}
                onAccept={onAccept}
                onDismiss={onDismiss}
                onRestore={onRestore}
                onEditDef={onEditDef}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Edit Definition Dialog ──

function EditDefinitionDialog({
  open, onOpenChange, suggestion, onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  suggestion: Suggestion | null;
  onSave: (id: string, definition: string) => void;
}) {
  const [definition, setDefinition] = useState('');

  useEffect(() => {
    if (suggestion) setDefinition(suggestion.suggested_definition);
  }, [suggestion]);

  if (!suggestion) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Definition — {suggestion.suggested_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Textarea
            value={definition}
            onChange={e => setDefinition(e.target.value)}
            rows={4}
            placeholder="Business definition..."
          />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onSave(suggestion.id, definition); onOpenChange(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Component ──

export default function SuggestionsInbox() {
  const { user } = useAuth();
  const { metrics, teamId, createMetric, createVariant, createAlias } = useMetrics();
  const { processing, runSimilarityForSession } = useMetricSimilarity();
  const [searchParams] = useSearchParams();
  const sessionId = searchParams.get('session_id');

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [actionFilter, setActionFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'list' | 'cluster'>('list');
  const [page, setPage] = useState(1);
  const [editDialog, setEditDialog] = useState<{ open: boolean; suggestion: Suggestion | null }>({ open: false, suggestion: null });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkAction, setBulkAction] = useState<string>('');
  const [bulkCanonical, setBulkCanonical] = useState<string>('');

  // Fetch suggestions
  const fetchSuggestions = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    try {
      let query = (supabase as any)
        .from('metric_suggestions')
        .select('*, metric_import_sessions!inner(team_id)')
        .eq('metric_import_sessions.team_id', teamId)
        .order('created_at', { ascending: false });

      if (sessionId) query = query.eq('session_id', sessionId);

      const { data, error } = await query;
      if (error) throw error;
      setSuggestions((data || []) as Suggestion[]);
    } catch (err: any) {
      toast({ title: 'Error loading suggestions', description: err.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [teamId, sessionId]);

  useEffect(() => { fetchSuggestions(); }, [fetchSuggestions]);

  // Filter & search
  const filtered = useMemo(() => {
    let list = suggestions;
    if (statusFilter !== 'all') list = list.filter(s => s.status === statusFilter);
    if (actionFilter !== 'all') list = list.filter(s => s.recommended_action === actionFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(s =>
        s.suggested_name.toLowerCase().includes(q) ||
        s.suggested_definition?.toLowerCase().includes(q) ||
        s.source_system.toLowerCase().includes(q)
      );
    }
    return list;
  }, [suggestions, statusFilter, actionFilter, search]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Clusters
  const clusters = useMemo(() => {
    const map = new Map<string, Suggestion[]>();
    filtered.forEach(s => {
      const key = s.cluster_id || `unclustered:${s.id}`;
      const list = map.get(key) || [];
      list.push(s);
      map.set(key, list);
    });
    return map;
  }, [filtered]);

  // Stats
  const stats = useMemo(() => ({
    total: suggestions.length,
    new: suggestions.filter(s => s.status === 'New').length,
    accepted: suggestions.filter(s => s.status === 'Accepted').length,
    dismissed: suggestions.filter(s => s.status === 'Dismissed').length,
    clusters: new Set(suggestions.map(s => s.cluster_id).filter(Boolean)).size,
  }), [suggestions]);

  // Actions
  const updateSuggestion = async (id: string, data: Record<string, any>) => {
    const { error } = await (supabase as any).from('metric_suggestions').update(data).eq('id', id);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    setSuggestions(prev => prev.map(s => s.id === id ? { ...s, ...data } : s));
  };

  const handleAccept = async (suggestion: Suggestion, action: string, canonicalId?: string) => {
    try {
      if (action === 'NewCanonical') {
        await createMetric({
          canonical_name: suggestion.suggested_name,
          business_definition: suggestion.suggested_definition,
          domain: suggestion.suggested_topic || null,
        });
      } else if (action === 'AliasToCanonical' && canonicalId) {
        // Alias: no logic, just a name alias
        await createAlias(
          { alias_name: suggestion.suggested_name, alias_type: 'Synonym' },
          canonicalId
        );
      } else if (action === 'VariantOfCanonical' && canonicalId) {
        // Variant: stores logic/time/grain/system
        await createVariant({
          metric_id: canonicalId,
          variant_name: suggestion.suggested_name,
          system_of_record: suggestion.source_system,
          source_type: 'import',
          grain: suggestion.suggested_grain || null,
          time_scope: suggestion.suggested_time_scope || null,
          date_field_name: suggestion.suggested_date_field || null,
          logic_expression: suggestion.suggested_formula || null,
        });
      } else if (action === 'Conflict' && canonicalId) {
        // Conflict: create as new canonical but log the conflict relationship
        const created = await createMetric({
          canonical_name: suggestion.suggested_name,
          business_definition: suggestion.suggested_definition,
          domain: suggestion.suggested_topic || null,
        });
        if (created && teamId && user) {
          await (supabase as any).from('decision_logs').insert({
            team_id: teamId, entity_type: 'Canonical', entity_id: created.id,
            decision_type: 'ConflictIdentified',
            decision_payload: { conflicting_canonical_id: canonicalId, source_suggestion_id: suggestion.id },
            decided_by_user_id: user.id,
          });
        }
      } else if (action === 'Defer') {
        // Defer: just mark status, no entity creation
        await updateSuggestion(suggestion.id, { status: 'Deferred', recommended_action: 'Defer' });
        toast({ title: 'Suggestion deferred' });
        return;
      }
      await updateSuggestion(suggestion.id, { status: 'Accepted' });
      toast({ title: `Accepted as ${ACTION_CONFIG[action]?.label || action}` });
    } catch (err: any) {
      toast({ title: 'Accept failed', description: err.message, variant: 'destructive' });
    }
  };

  const handleDismiss = (id: string) => updateSuggestion(id, { status: 'Dismissed' });
  const handleRestore = (id: string) => updateSuggestion(id, { status: 'New' });

  const handleEditDef = (suggestion: Suggestion) => {
    setEditDialog({ open: true, suggestion });
  };

  const handleSaveDef = (id: string, definition: string) => {
    updateSuggestion(id, { suggested_definition: definition });
  };

  const handleApplyToAll = async (cluster: Suggestion[], action: string, canonicalId?: string) => {
    for (const s of cluster) {
      if (s.status === 'Accepted' || s.status === 'Dismissed') continue;
      await handleAccept(s, action, canonicalId);
    }
    toast({ title: `Applied to ${cluster.length} suggestions` });
  };

  const handleRunSimilarity = async () => {
    if (!sessionId) {
      toast({ title: 'No session selected', variant: 'destructive' });
      return;
    }
    await runSimilarityForSession(sessionId, metrics);
    await fetchSuggestions();
  };

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-48 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-foreground">Suggestions Inbox</h2>
          <p className="text-sm text-muted-foreground">
            Review, classify, and accept metric suggestions from imports.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {sessionId && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleRunSimilarity}
              disabled={processing}
            >
              <Sparkles className="h-4 w-4 mr-1.5" />
              {processing ? 'Analyzing…' : 'Run Similarity'}
            </Button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Total', value: stats.total },
          { label: 'New', value: stats.new },
          { label: 'Accepted', value: stats.accepted },
          { label: 'Dismissed', value: stats.dismissed },
          { label: 'Clusters', value: stats.clusters },
        ].map(s => (
          <Card key={s.label} className="px-4 py-3">
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </Card>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search suggestions…"
            className="pl-9"
          />
        </div>
        <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
          <SelectTrigger className="w-36"><Filter className="h-3.5 w-3.5 mr-1.5" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="New">New</SelectItem>
            <SelectItem value="Reviewed">Reviewed</SelectItem>
            <SelectItem value="Accepted">Accepted</SelectItem>
            <SelectItem value="Dismissed">Dismissed</SelectItem>
            <SelectItem value="Deferred">Deferred</SelectItem>
          </SelectContent>
        </Select>
        <Select value={actionFilter} onValueChange={v => { setActionFilter(v); setPage(1); }}>
          <SelectTrigger className="w-40"><SelectValue placeholder="All Actions" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Actions</SelectItem>
            <SelectItem value="AliasToCanonical">Alias</SelectItem>
            <SelectItem value="VariantOfCanonical">Variant</SelectItem>
            <SelectItem value="NewCanonical">New Metric</SelectItem>
            <SelectItem value="Conflict">Conflict</SelectItem>
            <SelectItem value="Defer">Deferred</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-1 border rounded-md p-0.5 ml-auto">
          <Button
            variant={viewMode === 'list' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setViewMode('list')}
          >
            <List className="h-3.5 w-3.5 mr-1" />List
          </Button>
          <Button
            variant={viewMode === 'cluster' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-7 px-2"
            onClick={() => setViewMode('cluster')}
          >
            <Layers className="h-3.5 w-3.5 mr-1" />Clusters
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">{filtered.length} suggestions</span>
      </div>

      {/* AI Reconciliation Plan */}
      {suggestions.length > 0 && (
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <Sparkles className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div className="flex-1 space-y-1">
                <h4 className="text-sm font-semibold">AI Reconciliation Plan</h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  Of {stats.total} suggestions: {suggestions.filter(s => s.recommended_action === 'AliasToCanonical').length} recommended as aliases (no logic change),{' '}
                  {suggestions.filter(s => s.recommended_action === 'VariantOfCanonical').length} as variants (different logic/grain/scope),{' '}
                  {suggestions.filter(s => s.recommended_action === 'NewCanonical').length} as new canonicals,{' '}
                  {suggestions.filter(s => s.recommended_action === 'Conflict').length} conflicts requiring review,{' '}
                  and {suggestions.filter(s => s.recommended_action === 'Defer').length} deferred.
                  {stats.clusters > 0 && ` Grouped into ${stats.clusters} clusters for efficient review.`}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Bulk action bar */}
      {selectedIds.size > 0 && (
        <Card className="sticky top-0 z-10 border-primary/30 bg-background shadow-sm">
          <CardContent className="p-3 flex items-center gap-3 flex-wrap">
            <span className="text-sm font-medium">{selectedIds.size} selected</span>
            <Select value={bulkAction} onValueChange={setBulkAction}>
              <SelectTrigger className="h-8 w-44 text-xs">
                <SelectValue placeholder="Bulk action…" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AliasToCanonical">Accept as Alias</SelectItem>
                <SelectItem value="VariantOfCanonical">Accept as Variant</SelectItem>
                <SelectItem value="NewCanonical">Accept as New Canonical</SelectItem>
                <SelectItem value="Conflict">Mark Conflict</SelectItem>
                <SelectItem value="Defer">Defer</SelectItem>
                <SelectItem value="Dismiss">Dismiss</SelectItem>
              </SelectContent>
            </Select>
            {(bulkAction === 'AliasToCanonical' || bulkAction === 'VariantOfCanonical' || bulkAction === 'Conflict') && (
              <Select value={bulkCanonical} onValueChange={setBulkCanonical}>
                <SelectTrigger className="h-8 flex-1 min-w-40 text-xs">
                  <SelectValue placeholder="Target canonical…" />
                </SelectTrigger>
                <SelectContent>
                  {metrics.filter(c => c.governance_status !== 'Merged').map(c => (
                    <SelectItem key={c.id} value={c.id}>{c.canonical_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <Button
              size="sm"
              className="text-xs"
              disabled={!bulkAction || ((bulkAction === 'AliasToCanonical' || bulkAction === 'VariantOfCanonical' || bulkAction === 'Conflict') && !bulkCanonical)}
              onClick={async () => {
                const selected = suggestions.filter(s => selectedIds.has(s.id));
                for (const s of selected) {
                  if (bulkAction === 'Dismiss') {
                    await handleDismiss(s.id);
                  } else {
                    await handleAccept(s, bulkAction, bulkCanonical || undefined);
                  }
                }
                setSelectedIds(new Set());
                setBulkAction('');
                setBulkCanonical('');
                toast({ title: `Applied ${bulkAction} to ${selected.length} suggestions` });
              }}
            >
              <Zap className="h-3.5 w-3.5 mr-1" />Apply
            </Button>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => setSelectedIds(new Set())}>
              Clear
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Content */}
      {viewMode === 'list' ? (
        <>
          {paged.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              {suggestions.length === 0
                ? 'No suggestions yet. Run an import to generate suggestions.'
                : 'No suggestions match your filters.'}
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {paged.map(s => (
                <SuggestionCard
                  key={s.id}
                  suggestion={s}
                  canonicals={metrics}
                  onAccept={handleAccept}
                  onDismiss={handleDismiss}
                  onRestore={handleRestore}
                  onEditDef={handleEditDef}
                  selected={selectedIds.has(s.id)}
                  onToggleSelect={(id) => setSelectedIds(prev => {
                    const next = new Set(prev);
                    next.has(id) ? next.delete(id) : next.add(id);
                    return next;
                  })}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious onClick={() => setPage(p => Math.max(1, p - 1))} />
                </PaginationItem>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(p => (
                  <PaginationItem key={p}>
                    <PaginationLink isActive={p === page} onClick={() => setPage(p)}>{p}</PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext onClick={() => setPage(p => Math.min(totalPages, p + 1))} />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      ) : (
        <ClusterReview
          clusters={clusters}
          canonicals={metrics}
          onAccept={handleAccept}
          onDismiss={handleDismiss}
          onRestore={handleRestore}
          onEditDef={handleEditDef}
          onApplyToAll={handleApplyToAll}
        />
      )}

      {/* Edit Dialog */}
      <EditDefinitionDialog
        open={editDialog.open}
        onOpenChange={o => setEditDialog(prev => ({ ...prev, open: o }))}
        suggestion={editDialog.suggestion}
        onSave={handleSaveDef}
      />
    </div>
  );
}
