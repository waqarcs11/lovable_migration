import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useMetrics, MetricWithChildren } from '@/hooks/useMetrics';
import { useMetricPermissions } from '@/hooks/useMetricPermissions';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Merge, Check, AlertTriangle, Clock, Eye, Search, Filter,
  ArrowRight, Shield, X, ChevronDown, ChevronUp,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Types ──

interface Overlap {
  id: string;
  metric_id_a: string;
  metric_id_b: string;
  similarity_score: number;
  similarity_breakdown: Record<string, number> | null;
  status: string;
  resolution: string | null;
  created_at: string;
  updated_at: string;
}

const STATUS_OPTIONS = ['Suggested', 'UnderReview', 'Resolved', 'Ignored'];

const STATUS_COLORS: Record<string, string> = {
  Suggested: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  UnderReview: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Resolved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  Ignored: 'bg-muted text-muted-foreground',
};

function ScoreBar({ score, label }: { score: number; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 text-muted-foreground truncate">{label}</span>
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            score >= 75 ? 'bg-primary' : score >= 50 ? 'bg-accent-foreground/50' : 'bg-muted-foreground/30'
          )}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="w-8 text-right font-mono">{score}</span>
    </div>
  );
}

function getTopReasons(breakdown: Record<string, number> | null): string[] {
  if (!breakdown) return [];
  return Object.entries(breakdown)
    .filter(([, v]) => v >= 60)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v}%`);
}

// ══════════════════════════════════════════
// MERGE CONFIRMATION MODAL
// ══════════════════════════════════════════

function MergeDialog({
  open,
  onOpenChange,
  overlap,
  metricA,
  metricB,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  overlap: Overlap;
  metricA: MetricWithChildren | undefined;
  metricB: MetricWithChildren | undefined;
  onConfirm: (targetId: string, sourceId: string, unifiedDefinition: string) => void;
}) {
  const [targetId, setTargetId] = useState(overlap.metric_id_a);
  const [unifiedDef, setUnifiedDef] = useState('');
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (open && metricA) {
      setTargetId(overlap.metric_id_a);
      setUnifiedDef(metricA.business_definition || '');
    }
  }, [open, metricA, overlap.metric_id_a]);

  const sourceId = targetId === overlap.metric_id_a ? overlap.metric_id_b : overlap.metric_id_a;
  const targetMetric = targetId === overlap.metric_id_a ? metricA : metricB;
  const sourceMetric = sourceId === overlap.metric_id_a ? metricA : metricB;

  const handleConfirm = async () => {
    setConfirming(true);
    await onConfirm(targetId, sourceId, unifiedDef);
    setConfirming(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Merge className="h-4 w-4" />Merge Canonicals
          </DialogTitle>
          <DialogDescription>
            The source canonical will be marked as "Merged" and point to the target. All variants and aliases will be moved.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Keep as target (surviving canonical)</Label>
            <Select value={targetId} onValueChange={setTargetId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {metricA && <SelectItem value={metricA.id}>{metricA.canonical_name}</SelectItem>}
                {metricB && <SelectItem value={metricB.id}>{metricB.canonical_name}</SelectItem>}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <Card className={cn('border-2', targetId === metricA?.id ? 'border-primary' : 'border-destructive/30')}>
              <CardContent className="p-3 space-y-1">
                <Badge variant="secondary" className="text-[10px] mb-1">
                  {targetId === metricA?.id ? 'TARGET' : 'SOURCE (will merge)'}
                </Badge>
                <p className="font-medium">{metricA?.canonical_name}</p>
                <p className="text-muted-foreground line-clamp-2">{metricA?.business_definition}</p>
                <p className="text-muted-foreground">{metricA?.variants.length || 0} variants · {metricA?.aliases.length || 0} aliases</p>
              </CardContent>
            </Card>
            <Card className={cn('border-2', targetId === metricB?.id ? 'border-primary' : 'border-destructive/30')}>
              <CardContent className="p-3 space-y-1">
                <Badge variant="secondary" className="text-[10px] mb-1">
                  {targetId === metricB?.id ? 'TARGET' : 'SOURCE (will merge)'}
                </Badge>
                <p className="font-medium">{metricB?.canonical_name}</p>
                <p className="text-muted-foreground line-clamp-2">{metricB?.business_definition}</p>
                <p className="text-muted-foreground">{metricB?.variants.length || 0} variants · {metricB?.aliases.length || 0} aliases</p>
              </CardContent>
            </Card>
          </div>

          <div className="space-y-2">
            <Label>Unified Business Definition</Label>
            <Textarea
              value={unifiedDef}
              onChange={e => setUnifiedDef(e.target.value)}
              rows={4}
              placeholder="Write the merged business definition..."
            />
          </div>

          <Card className="border-primary/20 bg-primary/5">
            <CardContent className="p-3 text-xs space-y-1">
              <p className="font-semibold">What will happen:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                <li>"{sourceMetric?.canonical_name}" status → Merged</li>
                <li>merged_into_metric_id → "{targetMetric?.canonical_name}"</li>
                <li>{sourceMetric?.variants.length || 0} variants moved to target</li>
                <li>{sourceMetric?.aliases.length || 0} alias links moved to target</li>
                <li>Decision log recorded</li>
                <li>Both original records preserved</li>
              </ul>
            </CardContent>
          </Card>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleConfirm} disabled={confirming || !unifiedDef.trim()}>
            <Merge className="h-3.5 w-3.5 mr-1.5" />{confirming ? 'Merging…' : 'Confirm Merge'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════
// DEFER DIALOG
// ══════════════════════════════════════════

function DeferDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onConfirm: (notes: string) => void;
}) {
  const [notes, setNotes] = useState('');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Clock className="h-4 w-4" />Defer Overlap</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-2">
            <Label>Notes / Reason</Label>
            <Textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              rows={3}
              placeholder="Why is this being deferred? Assign to which steward?"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onConfirm(notes); setNotes(''); onOpenChange(false); }} disabled={!notes.trim()}>
            <Clock className="h-3.5 w-3.5 mr-1.5" />Defer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════
// COMPARISON DETAIL PANEL
// ══════════════════════════════════════════

function ComparisonPanel({
  overlap,
  metricA,
  metricB,
  onClose,
}: {
  overlap: Overlap;
  metricA: MetricWithChildren | undefined;
  metricB: MetricWithChildren | undefined;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const bd = overlap.similarity_breakdown;

  return (
    <Card className="border-2 border-primary/20">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h4 className="font-semibold text-sm">Detailed Comparison</h4>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {[metricA, metricB].map((m, i) => (
            <div key={i} className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-foreground">{m?.canonical_name || '—'}</span>
                <Button variant="ghost" size="sm" className="text-xs h-6" onClick={() => m && navigate(`/metrics/${m.id}`)}>
                  Open <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              </div>
              <div className="space-y-1.5 text-xs">
                <div><span className="text-muted-foreground">Domain:</span> {m?.domain || '—'}</div>
                <div><span className="text-muted-foreground">Status:</span> <Badge variant="outline" className="text-[10px]">{m?.governance_status}</Badge></div>
                <div><span className="text-muted-foreground">Definition:</span></div>
                <p className="text-muted-foreground bg-muted/40 rounded p-2 text-[11px] leading-relaxed">{m?.business_definition || 'None'}</p>
                <div><span className="text-muted-foreground">Variants:</span> {m?.variants.length || 0}</div>
                <div><span className="text-muted-foreground">Aliases:</span> {m?.aliases.length || 0}</div>
              </div>
            </div>
          ))}
        </div>

        {bd && (
          <div className="bg-muted/30 rounded-lg p-3 space-y-1">
            <Label className="text-xs font-semibold text-muted-foreground">Similarity Breakdown</Label>
            {Object.entries(bd).map(([k, v]) => (
              <ScoreBar key={k} label={k} score={v as number} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ══════════════════════════════════════════
// MAIN: OVERLAP REVIEW QUEUE
// ══════════════════════════════════════════

export default function OverlapReviewQueue() {
  const { user } = useAuth();
  const { metrics, loading: metricsLoading, teamId, mergeMetrics, updateMetric, fetchAll } = useMetrics();
  const perms = useMetricPermissions();
  const [overlaps, setOverlaps] = useState<Overlap[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [mergeOverlap, setMergeOverlap] = useState<Overlap | null>(null);
  const [deferOverlap, setDeferOverlap] = useState<Overlap | null>(null);

  const metricsMap = useMemo(() => {
    const m = new Map<string, MetricWithChildren>();
    metrics.forEach(met => m.set(met.id, met));
    return m;
  }, [metrics]);

  const fetchOverlaps = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    const { data, error } = await (supabase as any)
      .from('metric_overlaps')
      .select('*')
      .eq('team_id', teamId)
      .order('similarity_score', { ascending: false });
    if (error) {
      toast({ title: 'Error loading overlaps', description: error.message, variant: 'destructive' });
    }
    setOverlaps(data || []);
    setLoading(false);
  }, [teamId]);

  useEffect(() => { fetchOverlaps(); }, [fetchOverlaps]);

  const filtered = useMemo(() => {
    return overlaps.filter(o => {
      if (statusFilter !== 'all' && o.status !== statusFilter) return false;
      if (search) {
        const a = metricsMap.get(o.metric_id_a);
        const b = metricsMap.get(o.metric_id_b);
        const q = search.toLowerCase();
        const nameMatch = (a?.canonical_name || '').toLowerCase().includes(q) ||
          (b?.canonical_name || '').toLowerCase().includes(q);
        if (!nameMatch) return false;
      }
      return true;
    });
  }, [overlaps, statusFilter, search, metricsMap]);

  // ── Actions ──

  const resolveOverlap = async (overlapId: string, resolution: string, status = 'Resolved') => {
    if (!user || !teamId) return;
    await (supabase as any).from('metric_overlaps').update({ status, resolution }).eq('id', overlapId);
    await (supabase as any).from('decision_logs').insert({
      team_id: teamId, entity_type: 'Overlap', entity_id: overlapId,
      decision_type: resolution,
      decision_payload: { resolution, decided_at: new Date().toISOString() },
      decided_by_user_id: user.id,
    });
    toast({ title: `Marked as ${resolution}` });
    fetchOverlaps();
  };

  const handleMerge = async (targetId: string, sourceId: string, unifiedDefinition: string) => {
    if (!user || !teamId) return;
    // Use the existing mergeMetrics which moves variants + aliases + logs decision
    await mergeMetrics(sourceId, targetId);
    // Update the target's definition to the unified one
    await updateMetric(targetId, { business_definition: unifiedDefinition });
    // Resolve the overlap
    if (mergeOverlap) {
      await (supabase as any).from('metric_overlaps').update({ status: 'Resolved', resolution: 'Merged' }).eq('id', mergeOverlap.id);
    }
    await fetchAll();
    await fetchOverlaps();
    setMergeOverlap(null);
  };

  const handleDefer = async (notes: string) => {
    if (!deferOverlap || !user || !teamId) return;
    await (supabase as any).from('metric_overlaps').update({ status: 'UnderReview' }).eq('id', deferOverlap.id);
    await (supabase as any).from('decision_logs').insert({
      team_id: teamId, entity_type: 'Overlap', entity_id: deferOverlap.id,
      decision_type: 'Deferred',
      decision_payload: { notes, deferred_at: new Date().toISOString() },
      decided_by_user_id: user.id,
    });
    toast({ title: 'Overlap deferred' });
    setDeferOverlap(null);
    fetchOverlaps();
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: overlaps.length };
    overlaps.forEach(o => { c[o.status] = (c[o.status] || 0) + 1; });
    return c;
  }, [overlaps]);

  if (metricsLoading || loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by canonical name…"
            className="pl-9"
          />
        </div>

        <div className="flex gap-1.5">
          {['all', ...STATUS_OPTIONS].map(s => (
            <Button
              key={s}
              variant={statusFilter === s ? 'default' : 'outline'}
              size="sm"
              className="text-xs h-8"
              onClick={() => setStatusFilter(s)}
            >
              {s === 'all' ? 'All' : s}
              <Badge variant="secondary" className="ml-1.5 text-[10px] h-4 px-1">
                {counts[s] || 0}
              </Badge>
            </Button>
          ))}
        </div>
      </div>

      {/* Queue */}
      {filtered.length === 0 ? (
        <div className="text-center py-16">
          <Shield className="h-10 w-10 mx-auto text-muted-foreground/40 mb-3" />
          <p className="text-muted-foreground text-sm">No overlaps match your filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(o => {
            const a = metricsMap.get(o.metric_id_a);
            const b = metricsMap.get(o.metric_id_b);
            const reasons = getTopReasons(o.similarity_breakdown);
            const isExpanded = expandedId === o.id;
            const isResolved = o.status === 'Resolved' || o.status === 'Ignored';

            return (
              <div key={o.id} className="space-y-0">
                <Card className={cn('transition-all', isExpanded && 'border-primary/30 rounded-b-none')}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-4">
                      {/* Names */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold truncate">{a?.canonical_name || o.metric_id_a.slice(0, 8)}</span>
                          <span className="text-xs text-muted-foreground">vs</span>
                          <span className="text-sm font-semibold truncate">{b?.canonical_name || o.metric_id_b.slice(0, 8)}</span>
                        </div>
                        {reasons.length > 0 && (
                          <div className="flex gap-1.5 mt-1 flex-wrap">
                            {reasons.map(r => (
                              <Badge key={r} variant="outline" className="text-[10px] font-mono">{r}</Badge>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Score */}
                      <div className="flex items-center gap-2">
                        <div className="w-12 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className={cn(
                              'h-full rounded-full',
                              o.similarity_score >= 75 ? 'bg-primary' : o.similarity_score >= 50 ? 'bg-accent-foreground/50' : 'bg-muted-foreground/30'
                            )}
                            style={{ width: `${o.similarity_score}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono font-semibold w-8 text-right">{o.similarity_score}</span>
                      </div>

                      {/* Status */}
                      <Badge className={cn('text-[10px] shrink-0', STATUS_COLORS[o.status] || '')}>
                        {o.status}
                        {o.resolution && ` · ${o.resolution}`}
                      </Badge>

                      {/* Actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost" size="sm" className="h-7 w-7 p-0"
                          onClick={() => setExpandedId(isExpanded ? null : o.id)}
                        >
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </Button>

                        {!isResolved && (
                          <>
                            {(perms.canReconcileMetrics || perms.isAdmin) && (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => resolveOverlap(o.id, 'Distinct')}>
                                <Check className="h-3 w-3 mr-1" />Distinct
                              </Button>
                            )}
                            {(perms.canResolveOverlaps || perms.isAdmin) && (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => resolveOverlap(o.id, 'Competing')}>
                                <AlertTriangle className="h-3 w-3 mr-1" />Competing
                              </Button>
                            )}
                            {(perms.canResolveOverlaps || perms.isAdmin) && (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setMergeOverlap(o)}>
                                <Merge className="h-3 w-3 mr-1" />Merge
                              </Button>
                            )}
                            {(perms.canReconcileMetrics || perms.isAdmin) && (
                              <Button variant="ghost" size="sm" className="h-7 px-2 text-xs" onClick={() => setDeferOverlap(o)}>
                                <Clock className="h-3 w-3 mr-1" />Defer
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Expanded comparison */}
                {isExpanded && (
                  <ComparisonPanel
                    overlap={o}
                    metricA={a}
                    metricB={b}
                    onClose={() => setExpandedId(null)}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Merge Dialog */}
      {mergeOverlap && (
        <MergeDialog
          open={!!mergeOverlap}
          onOpenChange={v => { if (!v) setMergeOverlap(null); }}
          overlap={mergeOverlap}
          metricA={metricsMap.get(mergeOverlap.metric_id_a)}
          metricB={metricsMap.get(mergeOverlap.metric_id_b)}
          onConfirm={handleMerge}
        />
      )}

      {/* Defer Dialog */}
      {deferOverlap && (
        <DeferDialog
          open={!!deferOverlap}
          onOpenChange={v => { if (!v) setDeferOverlap(null); }}
          onConfirm={handleDefer}
        />
      )}
    </div>
  );
}
