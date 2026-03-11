import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useMetrics, MetricWithChildren, MetricVariant, Alias, MetricAlias } from '@/hooks/useMetrics';
import { useMetricPermissions, MetricPermissions } from '@/hooks/useMetricPermissions';
import { toast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Tooltip, TooltipContent, TooltipTrigger,
} from '@/components/ui/tooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ArrowLeft, Edit2, Save, X, Plus, Trash2, GitBranch, Tag,
  Merge, Eye, Columns, MessageSquare, History, Rocket, Shield,
  ChevronRight, AlertTriangle, Check, Clock, Send, Split, Ban, Info,
  EyeOff, RefreshCw, Flag, Database as DatabaseIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ── Types ──

interface Overlap {
  id: string;
  metric_id_a: string;
  metric_id_b: string;
  similarity_score: number;
  similarity_breakdown: any;
  status: string;
  resolution: string | null;
  created_at: string;
}

interface DecisionLog {
  id: string;
  entity_type: string;
  entity_id: string;
  decision_type: string;
  decision_payload: any;
  decided_by_user_id: string;
  created_at: string;
}

interface DiscussionThread {
  id: string;
  entity_type: string;
  entity_id: string;
  created_by_user_id: string;
  created_at: string;
}

interface DiscussionMessage {
  id: string;
  thread_id: string;
  user_id: string;
  message: string;
  created_at: string;
}

interface AuditLog {
  id: string;
  entity_type: string;
  entity_id: string;
  field_name: string;
  old_value: string | null;
  new_value: string | null;
  changed_by_user_id: string;
  created_at: string;
}

const GOVERNANCE_STATUSES = ['Draft', 'Active', 'UnderReview', 'Contested', 'Merged', 'Deprecated'];
const VARIANT_SOURCE_TYPES = ['api_metric', 'import', 'input', 'manual', 'ga4', 'tableau', 'snowflake'];
const ALIAS_TYPES = ['Legacy', 'BI_Label', 'CRM_Field', 'External_Label', 'Synonym'];

const STATUS_COLORS: Record<string, string> = {
  Draft: 'bg-muted text-muted-foreground',
  Active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  UnderReview: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Contested: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Merged: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Deprecated: 'bg-destructive/10 text-destructive',
};

// ── Score Bar ──

function ScoreBar({ score, label }: { score: number; label: string }) {
  return (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-20 text-muted-foreground truncate">{label}</span>
      <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={cn(
            'h-full rounded-full transition-all',
            score >= 75 ? 'bg-emerald-500' : score >= 50 ? 'bg-amber-500' : 'bg-muted-foreground/30'
          )}
          style={{ width: `${score}%` }}
        />
      </div>
      <span className="w-8 text-right font-mono">{score}</span>
    </div>
  );
}

// ══════════════════════════════════════════
// TAB 1: Meaning
// ══════════════════════════════════════════

function MeaningTab({
  metric, onUpdate, canEdit, teamId,
}: {
  metric: MetricWithChildren;
  onUpdate: (data: Record<string, any>) => void;
  canEdit: boolean;
  teamId: string | null;
}) {
  const [editing, setEditing] = useState(false);
  const [teamMembers, setTeamMembers] = useState<{ user_id: string; role: string | null }[]>([]);
  const [form, setForm] = useState({
    canonical_name: metric.canonical_name,
    business_definition: metric.business_definition,
    description: metric.description || '',
    domain: metric.domain || '',
    governance_status: metric.governance_status,
    confidence_score: metric.confidence_score,
    steward_user_id: metric.steward_user_id || '',
  });

  useEffect(() => {
    setForm({
      canonical_name: metric.canonical_name,
      business_definition: metric.business_definition,
      description: metric.description || '',
      domain: metric.domain || '',
      governance_status: metric.governance_status,
      confidence_score: metric.confidence_score,
      steward_user_id: metric.steward_user_id || '',
    });
  }, [metric]);

  useEffect(() => {
    if (!teamId) return;
    (supabase as any).from('organization_memberships').select('user_id, role')
      .eq('tenant_id', teamId).eq('is_active', true)
      .then(({ data }: any) => { if (data) setTeamMembers(data); });
  }, [teamId]);

  const handleSave = () => {
    onUpdate({
      ...form,
      steward_user_id: form.steward_user_id || null,
    });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Canonical Identity</h3>
        {canEdit && (
          <Button
            variant={editing ? 'default' : 'outline'}
            size="sm"
            onClick={editing ? handleSave : () => setEditing(true)}
          >
            {editing ? <><Save className="h-3.5 w-3.5 mr-1.5" />Save</> : <><Edit2 className="h-3.5 w-3.5 mr-1.5" />Edit</>}
          </Button>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-2">
          <Label>Canonical Name</Label>
          {editing ? (
            <Input value={form.canonical_name} onChange={e => setForm(p => ({ ...p, canonical_name: e.target.value }))} />
          ) : (
            <p className="text-sm font-medium">{metric.canonical_name}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Domain</Label>
          {editing ? (
            <Input value={form.domain} onChange={e => setForm(p => ({ ...p, domain: e.target.value }))} placeholder="e.g., Sales, Finance" />
          ) : (
            <p className="text-sm">{metric.domain || <span className="text-muted-foreground italic">Not set</span>}</p>
          )}
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label>Business Definition</Label>
          {editing ? (
            <Textarea value={form.business_definition} onChange={e => setForm(p => ({ ...p, business_definition: e.target.value }))} rows={3} />
          ) : (
            <p className="text-sm leading-relaxed">{metric.business_definition || <span className="text-muted-foreground italic">No definition</span>}</p>
          )}
        </div>

        <div className="space-y-2 md:col-span-2">
          <Label>Description</Label>
          {editing ? (
            <Textarea value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} rows={2} placeholder="Additional notes…" />
          ) : (
            <p className="text-sm text-muted-foreground">{metric.description || 'None'}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Governance Status</Label>
          {editing ? (
            <Select value={form.governance_status} onValueChange={v => setForm(p => ({ ...p, governance_status: v }))}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {GOVERNANCE_STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          ) : (
            <Badge className={cn('text-xs', STATUS_COLORS[metric.governance_status])}>{metric.governance_status}</Badge>
          )}
        </div>

        <div className="space-y-2">
          <Label>Confidence Score</Label>
          {editing ? (
            <Input type="number" min={0} max={100} value={form.confidence_score} onChange={e => setForm(p => ({ ...p, confidence_score: Number(e.target.value) }))} />
          ) : (
            <div className="flex items-center gap-2">
              <div className="flex-1 max-w-32 h-2 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${metric.confidence_score}%` }} />
              </div>
              <span className="text-sm font-mono">{metric.confidence_score}</span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>Steward</Label>
          {editing ? (
            <Select value={form.steward_user_id || '__none__'} onValueChange={v => setForm(p => ({ ...p, steward_user_id: v === '__none__' ? '' : v }))}>
              <SelectTrigger><SelectValue placeholder="Assign a steward…" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">Unassigned</SelectItem>
                {teamMembers.map(m => (
                  <SelectItem key={m.user_id} value={m.user_id}>
                    {m.user_id.slice(0, 8)}… {m.role ? `(${m.role})` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <p className="text-sm text-muted-foreground">
              {metric.steward_user_id
                ? (teamMembers.find(m => m.user_id === metric.steward_user_id)
                    ? `${metric.steward_user_id.slice(0, 8)}… ${teamMembers.find(m => m.user_id === metric.steward_user_id)?.role ? `(${teamMembers.find(m => m.user_id === metric.steward_user_id)?.role})` : ''}`
                    : metric.steward_user_id.slice(0, 8) + '…')
                : 'Unassigned'}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label>Created</Label>
          <p className="text-sm text-muted-foreground">{new Date(metric.created_at).toLocaleDateString()}</p>
        </div>
      </div>
    </div>
  );
}

// ══════════════════════════════════════════
// TAB 2: Variants
// ══════════════════════════════════════════

function VariantsTab({
  metric, onCreateVariant, onUpdateVariant, onDeleteVariant, onCreateMetric, teamId,
}: {
  metric: MetricWithChildren;
  onCreateVariant: (data: Partial<MetricVariant>) => void;
  onUpdateVariant: (id: string, data: Partial<MetricVariant>) => void;
  onDeleteVariant: (id: string) => void;
  onCreateMetric: (data: Partial<any>) => Promise<any>;
  teamId: string | null;
}) {
  const [adding, setAdding] = useState(false);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [showDiff, setShowDiff] = useState(false);
  const [newVariant, setNewVariant] = useState({
    variant_name: '', system_of_record: '', source_type: 'manual',
    grain: '', time_scope: '', date_field_name: '', logic_expression: '',
  });

  const handleAdd = () => {
    onCreateVariant({
      metric_id: metric.id,
      variant_name: newVariant.variant_name || null,
      system_of_record: newVariant.system_of_record,
      source_type: newVariant.source_type,
      grain: newVariant.grain || null,
      time_scope: newVariant.time_scope || null,
      date_field_name: newVariant.date_field_name || null,
      logic_expression: newVariant.logic_expression || null,
    });
    setAdding(false);
    setNewVariant({ variant_name: '', system_of_record: '', source_type: 'manual', grain: '', time_scope: '', date_field_name: '', logic_expression: '' });
  };

  const toggleCompare = (id: string) => {
    setCompareIds(prev =>
      prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 2 ? [...prev, id] : [prev[1], id]
    );
  };

  const diffVariants = compareIds.length === 2
    ? metric.variants.filter(v => compareIds.includes(v.id))
    : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Variants ({metric.variants.length})</h3>
        <div className="flex gap-2">
          {compareIds.length === 2 && (
            <Button variant="outline" size="sm" onClick={() => setShowDiff(true)}>
              <Columns className="h-3.5 w-3.5 mr-1.5" />Compare
            </Button>
          )}
          <Button size="sm" onClick={() => setAdding(true)}>
            <Plus className="h-3.5 w-3.5 mr-1.5" />Add Variant
          </Button>
        </div>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10"></TableHead>
              <TableHead>Name</TableHead>
              <TableHead>System</TableHead>
              <TableHead>Grain</TableHead>
              <TableHead>Time Scope</TableHead>
              <TableHead>Trust</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-16"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metric.variants.length === 0 ? (
              <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-8">No variants yet</TableCell></TableRow>
            ) : (
              metric.variants.map(v => (
                <TableRow key={v.id}>
                  <TableCell>
                    <Checkbox
                      checked={compareIds.includes(v.id)}
                      onCheckedChange={() => toggleCompare(v.id)}
                    />
                  </TableCell>
                  <TableCell className="font-medium text-sm">{v.variant_name || '—'}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{v.system_of_record}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{v.grain || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{v.time_scope || '—'}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-1.5">
                      <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary rounded-full" style={{ width: `${v.trust_score}%` }} />
                      </div>
                      <span className="text-xs font-mono">{v.trust_score}</span>
                    </div>
                  </TableCell>
                  <TableCell><Badge variant="secondary" className="text-[10px]">{v.status}</Badge></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onDeleteVariant(v.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Add Variant Dialog */}
      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader><DialogTitle>Add Variant</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label>Variant Name</Label>
              <Input value={newVariant.variant_name} onChange={e => setNewVariant(p => ({ ...p, variant_name: e.target.value }))} placeholder="e.g., Servicing Snapshot" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>System of Record</Label>
                <Input value={newVariant.system_of_record} onChange={e => setNewVariant(p => ({ ...p, system_of_record: e.target.value }))} placeholder="Salesforce, Snowflake…" />
              </div>
              <div className="space-y-2">
                <Label>Source Type</Label>
                <Select value={newVariant.source_type} onValueChange={v => setNewVariant(p => ({ ...p, source_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{VARIANT_SOURCE_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Grain</Label>
                <Input value={newVariant.grain} onChange={e => setNewVariant(p => ({ ...p, grain: e.target.value }))} placeholder="Opportunity, Account…" />
              </div>
              <div className="space-y-2">
                <Label>Time Scope</Label>
                <Input value={newVariant.time_scope} onChange={e => setNewVariant(p => ({ ...p, time_scope: e.target.value }))} placeholder="Monthly, Quarterly…" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Logic Expression</Label>
              <Textarea value={newVariant.logic_expression} onChange={e => setNewVariant(p => ({ ...p, logic_expression: e.target.value }))} rows={3} placeholder="SQL, formula, or description…" className="font-mono text-xs" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!newVariant.system_of_record}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Enhanced Diff Dialog */}
      <VariantDiffDialog
        open={showDiff}
        onOpenChange={setShowDiff}
        variants={diffVariants}
        metric={metric}
        onCreateMetric={onCreateMetric}
        onUpdateVariant={onUpdateVariant}
        onDeleteVariant={onDeleteVariant}
        teamId={teamId}
      />
    </div>
  );
}

// ── Diff helpers ──

function diffLines(a: string, b: string) {
  const linesA = a.split('\n');
  const linesB = b.split('\n');
  const maxLen = Math.max(linesA.length, linesB.length);
  const result: { lineA: string; lineB: string; changed: boolean }[] = [];
  for (let i = 0; i < maxLen; i++) {
    const la = linesA[i] ?? '';
    const lb = linesB[i] ?? '';
    result.push({ lineA: la, lineB: lb, changed: la.trim() !== lb.trim() });
  }
  return result;
}

function generateDiffExplanation(a: MetricVariant, b: MetricVariant): string {
  const diffs: string[] = [];
  if (a.system_of_record !== b.system_of_record) diffs.push(`system differs (${a.system_of_record} vs ${b.system_of_record})`);
  if ((a.grain || '') !== (b.grain || '')) diffs.push(`grain differs (${a.grain || 'none'} vs ${b.grain || 'none'})`);
  if ((a.time_scope || '') !== (b.time_scope || '')) diffs.push(`time_scope differs (${a.time_scope || 'none'} vs ${b.time_scope || 'none'})`);
  if ((a.date_field_name || '') !== (b.date_field_name || '')) diffs.push(`date field differs (${a.date_field_name || 'none'} vs ${b.date_field_name || 'none'})`);
  if ((a.logic_expression || '').trim() !== (b.logic_expression || '').trim()) diffs.push('logic filters differ');
  if ((a.logic_summary || '') !== (b.logic_summary || '')) diffs.push('logic summary differs');
  if (diffs.length === 0) return 'No meaningful differences detected.';
  return `Main differences: ${diffs.join('; ')}.`;
}

function DiffField({ label, valA, valB }: { label: string; valA: string; valB: string }) {
  const differs = valA !== valB;
  return (
    <div className="grid grid-cols-[120px_1fr_1fr] gap-2 items-start text-sm">
      <span className="text-muted-foreground text-xs font-medium pt-0.5">{label}</span>
      <span className={cn('px-2 py-1 rounded text-xs', differs ? 'bg-destructive/10 text-destructive font-medium' : 'text-foreground')}>{valA || '—'}</span>
      <span className={cn('px-2 py-1 rounded text-xs', differs ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-medium' : 'text-foreground')}>{valB || '—'}</span>
    </div>
  );
}

function VariantDiffDialog({
  open, onOpenChange, variants, metric, onCreateMetric, onUpdateVariant, onDeleteVariant, teamId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  variants: MetricVariant[];
  metric: MetricWithChildren;
  onCreateMetric: (data: Partial<any>) => Promise<any>;
  onUpdateVariant: (id: string, data: Partial<MetricVariant>) => void;
  onDeleteVariant: (id: string) => void;
  teamId: string | null;
}) {
  const { user } = useAuth();
  if (variants.length !== 2) return null;
  const [a, b] = variants;

  const explanation = generateDiffExplanation(a, b);
  const logicDiff = diffLines(a.logic_expression || '', b.logic_expression || '');
  const hasLogic = (a.logic_expression || b.logic_expression);

  const handleSplit = async (variantToSplit: MetricVariant) => {
    if (!user || !teamId) return;
    const created = await onCreateMetric({
      canonical_name: variantToSplit.variant_name || `${metric.canonical_name} (split)`,
      business_definition: metric.business_definition,
      domain: metric.domain,
    });
    if (created) {
      await (supabase as any).from('metric_variants').update({ metric_id: created.id }).eq('id', variantToSplit.id);
      await (supabase as any).from('decision_logs').insert({
        team_id: teamId, entity_type: 'Canonical', entity_id: metric.id,
        decision_type: 'Split', decision_payload: { split_variant_id: variantToSplit.id, new_metric_id: created.id },
        decided_by_user_id: user.id,
      });
      toast({ title: 'Variant split into new canonical' });
      onOpenChange(false);
    }
  };

  const handleMarkCompeting = async () => {
    if (!user || !teamId) return;
    await (supabase as any).from('decision_logs').insert({
      team_id: teamId, entity_type: 'Canonical', entity_id: metric.id,
      decision_type: 'CompetingInterpretation',
      decision_payload: { variant_ids: [a.id, b.id] },
      decided_by_user_id: user.id,
    });
    toast({ title: 'Marked as competing interpretations' });
  };

  const handleDeprecate = async (variantId: string) => {
    onUpdateVariant(variantId, { status: 'Deprecated' });
    toast({ title: 'Variant deprecated' });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Columns className="h-4 w-4" />Compare Variants
          </DialogTitle>
        </DialogHeader>

        {/* Header row */}
        <div className="grid grid-cols-[120px_1fr_1fr] gap-2 text-xs font-semibold text-muted-foreground border-b pb-2">
          <span>Field</span>
          <span>{a.variant_name || 'Variant A'}</span>
          <span>{b.variant_name || 'Variant B'}</span>
        </div>

        {/* Field diffs */}
        <div className="space-y-1.5">
          <DiffField label="System" valA={a.system_of_record} valB={b.system_of_record} />
          <DiffField label="Grain" valA={a.grain || ''} valB={b.grain || ''} />
          <DiffField label="Time Scope" valA={a.time_scope || ''} valB={b.time_scope || ''} />
          <DiffField label="Date Field" valA={a.date_field_name || ''} valB={b.date_field_name || ''} />
          <DiffField label="Logic Summary" valA={a.logic_summary || ''} valB={b.logic_summary || ''} />
          <DiffField label="Trust Score" valA={String(a.trust_score)} valB={String(b.trust_score)} />
          <DiffField label="Status" valA={a.status} valB={b.status} />
        </div>

        {/* Logic expression diff */}
        {hasLogic && (
          <div className="space-y-2 mt-2">
            <Label className="text-xs font-semibold text-muted-foreground">Logic Expression</Label>
            <div className="grid grid-cols-2 gap-2 border rounded-lg overflow-hidden">
              <ScrollArea className="max-h-48 p-2 bg-muted/20">
                <pre className="text-[11px] font-mono whitespace-pre-wrap">
                  {logicDiff.map((l, i) => (
                    <div key={i} className={cn(l.changed && 'bg-destructive/10 text-destructive rounded px-0.5')}>{l.lineA || ' '}</div>
                  ))}
                </pre>
              </ScrollArea>
              <ScrollArea className="max-h-48 p-2 bg-muted/20">
                <pre className="text-[11px] font-mono whitespace-pre-wrap">
                  {logicDiff.map((l, i) => (
                    <div key={i} className={cn(l.changed && 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded px-0.5')}>{l.lineB || ' '}</div>
                  ))}
                </pre>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* Auto-generated explanation */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="p-3 flex items-start gap-2">
            <Info className="h-4 w-4 text-primary mt-0.5 shrink-0" />
            <p className="text-xs leading-relaxed text-foreground">{explanation}</p>
          </CardContent>
        </Card>

        <Separator />

        {/* Action Buttons */}
        <div className="space-y-2">
          <Label className="text-xs font-semibold text-muted-foreground">Actions</Label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button variant="outline" size="sm" className="justify-start text-xs" onClick={() => handleSplit(a)}>
              <Split className="h-3.5 w-3.5 mr-1.5" />Split "{a.variant_name || 'Variant A'}" to new canonical
            </Button>
            <Button variant="outline" size="sm" className="justify-start text-xs" onClick={() => handleSplit(b)}>
              <Split className="h-3.5 w-3.5 mr-1.5" />Split "{b.variant_name || 'Variant B'}" to new canonical
            </Button>
            <Button variant="outline" size="sm" className="justify-start text-xs" onClick={handleMarkCompeting}>
              <AlertTriangle className="h-3.5 w-3.5 mr-1.5" />Mark as competing interpretations
            </Button>
            <Button variant="outline" size="sm" className="justify-start text-xs text-destructive hover:text-destructive" onClick={() => handleDeprecate(a.id)}>
              <Ban className="h-3.5 w-3.5 mr-1.5" />Deprecate "{a.variant_name || 'Variant A'}"
            </Button>
            <Button variant="outline" size="sm" className="justify-start text-xs text-destructive hover:text-destructive" onClick={() => handleDeprecate(b.id)}>
              <Ban className="h-3.5 w-3.5 mr-1.5" />Deprecate "{b.variant_name || 'Variant B'}"
            </Button>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ══════════════════════════════════════════
// TAB 3: Aliases
// ══════════════════════════════════════════

function AliasesTab({
  metric, onCreateAlias, onDeleteAlias,
}: {
  metric: MetricWithChildren;
  onCreateAlias: (data: Partial<Alias>, metricId: string) => void;
  onDeleteAlias: (aliasId: string, metricAliasId: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [newAlias, setNewAlias] = useState({ alias_name: '', alias_type: 'Synonym', system: '' });

  const handleAdd = () => {
    onCreateAlias({
      alias_name: newAlias.alias_name,
      alias_type: newAlias.alias_type,
      system: newAlias.system || null,
    }, metric.id);
    setAdding(false);
    setNewAlias({ alias_name: '', alias_type: 'Synonym', system: '' });
  };

  const handleSetPrimary = async (metricAliasId: string) => {
    // Unset all primaries first, then set the chosen one
    for (const ma of metric.aliases) {
      if (ma.is_primary) {
        await (supabase as any).from('metric_aliases').update({ is_primary: false }).eq('id', ma.id);
      }
    }
    await (supabase as any).from('metric_aliases').update({ is_primary: true }).eq('id', metricAliasId);
    toast({ title: 'Primary label updated' });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Aliases ({metric.aliases.length})</h3>
        <Button size="sm" onClick={() => setAdding(true)}>
          <Plus className="h-3.5 w-3.5 mr-1.5" />Add Alias
        </Button>
      </div>

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>System</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Primary</TableHead>
              <TableHead className="w-16"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {metric.aliases.length === 0 ? (
              <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-8">No aliases</TableCell></TableRow>
            ) : (
              metric.aliases.map(ma => (
                <TableRow key={ma.id}>
                  <TableCell className="font-medium text-sm">{ma.alias.alias_name}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{ma.alias.alias_type}</Badge></TableCell>
                  <TableCell className="text-sm text-muted-foreground">{ma.alias.system || '—'}</TableCell>
                  <TableCell><Badge variant="secondary" className="text-[10px]">{ma.alias.status}</Badge></TableCell>
                  <TableCell>
                    <Button
                      variant={ma.is_primary ? 'default' : 'ghost'}
                      size="sm"
                      className="h-6 px-2 text-[10px]"
                      onClick={() => handleSetPrimary(ma.id)}
                    >
                      {ma.is_primary ? 'Primary' : 'Set'}
                    </Button>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onDeleteAlias(ma.alias.id, ma.id)}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader><DialogTitle>Add Alias</DialogTitle></DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-2">
              <Label>Alias Name</Label>
              <Input value={newAlias.alias_name} onChange={e => setNewAlias(p => ({ ...p, alias_name: e.target.value }))} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={newAlias.alias_type} onValueChange={v => setNewAlias(p => ({ ...p, alias_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ALIAS_TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>System</Label>
                <Input value={newAlias.system} onChange={e => setNewAlias(p => ({ ...p, system: e.target.value }))} placeholder="Optional" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdding(false)}>Cancel</Button>
            <Button onClick={handleAdd} disabled={!newAlias.alias_name}>Add</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ══════════════════════════════════════════
// TAB 4: Overlaps
// ══════════════════════════════════════════

function OverlapsTab({
  metricId, teamId, allMetrics, canReconcile, canResolve,
}: {
  metricId: string;
  teamId: string | null;
  allMetrics: MetricWithChildren[];
  canReconcile: boolean;
  canResolve: boolean;
}) {
  const { user } = useAuth();
  const [overlaps, setOverlaps] = useState<Overlap[]>([]);
  const [decisions, setDecisions] = useState<DecisionLog[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOverlaps = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    const [oRes, dRes] = await Promise.all([
      (supabase as any).from('metric_overlaps').select('*').eq('team_id', teamId)
        .or(`metric_id_a.eq.${metricId},metric_id_b.eq.${metricId}`)
        .order('similarity_score', { ascending: false }),
      (supabase as any).from('decision_logs').select('*').eq('team_id', teamId)
        .eq('entity_type', 'Overlap').order('created_at', { ascending: false }).limit(50),
    ]);
    setOverlaps(oRes.data || []);
    setDecisions(dRes.data || []);
    setLoading(false);
  }, [metricId, teamId]);

  useEffect(() => { fetchOverlaps(); }, [fetchOverlaps]);

  const resolveOverlap = async (overlapId: string, resolution: string) => {
    if (!user || !teamId) return;
    await (supabase as any).from('metric_overlaps').update({ status: 'Resolved', resolution }).eq('id', overlapId);
    await (supabase as any).from('decision_logs').insert({
      team_id: teamId, entity_type: 'Overlap', entity_id: overlapId,
      decision_type: resolution, decision_payload: {}, decided_by_user_id: user.id,
    });
    toast({ title: `Marked as ${resolution}` });
    fetchOverlaps();
  };

  const getName = (id: string) => allMetrics.find(m => m.id === id)?.canonical_name || id.slice(0, 8);

  if (loading) return <Skeleton className="h-48 w-full" />;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Overlaps ({overlaps.length})</h3>
      {overlaps.length === 0 ? (
        <p className="text-sm text-muted-foreground py-8 text-center">No overlaps detected for this metric.</p>
      ) : (
        <div className="space-y-3">
          {overlaps.map(o => {
            const otherId = o.metric_id_a === metricId ? o.metric_id_b : o.metric_id_a;
            const bd = o.similarity_breakdown as Record<string, number> | null;
            return (
              <Card key={o.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{getName(otherId)}</span>
                      <Badge variant="secondary" className={cn('text-[10px]', o.similarity_score >= 75 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400')}>
                        {o.similarity_score}%
                      </Badge>
                      <Badge variant="outline" className="text-[10px]">{o.status}</Badge>
                      {o.resolution && <Badge className="text-[10px]">{o.resolution}</Badge>}
                    </div>
                  </div>
                  {bd && (
                    <div className="bg-muted/30 rounded-lg p-2.5 space-y-1">
                      {Object.entries(bd).map(([k, v]) => <ScoreBar key={k} label={k} score={v as number} />)}
                    </div>
                  )}
                  {o.status !== 'Resolved' && (canReconcile || canResolve) && (
                    <div className="flex gap-2 pt-1 border-t">
                      {canResolve && <Button size="sm" variant="outline" className="text-xs" onClick={() => resolveOverlap(o.id, 'Merged')}><Merge className="h-3 w-3 mr-1" />Merge</Button>}
                      {canReconcile && <Button size="sm" variant="outline" className="text-xs" onClick={() => resolveOverlap(o.id, 'Distinct')}><Check className="h-3 w-3 mr-1" />Distinct</Button>}
                      {canResolve && <Button size="sm" variant="outline" className="text-xs" onClick={() => resolveOverlap(o.id, 'Competing')}><AlertTriangle className="h-3 w-3 mr-1" />Competing</Button>}
                      {canReconcile && <Button size="sm" variant="ghost" className="text-xs" onClick={() => resolveOverlap(o.id, 'Deferred')}><Clock className="h-3 w-3 mr-1" />Defer</Button>}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {decisions.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold text-muted-foreground">Decision History</h4>
          {decisions.map(d => (
            <div key={d.id} className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3 w-3" />
              <span>{new Date(d.created_at).toLocaleDateString()}</span>
              <Badge variant="outline" className="text-[10px]">{d.decision_type}</Badge>
              <span>{d.entity_id.slice(0, 8)}…</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════
// TAB 5: Discussion
// ══════════════════════════════════════════

function DiscussionTab({
  metricId, teamId,
}: {
  metricId: string;
  teamId: string | null;
}) {
  const { user } = useAuth();
  const [thread, setThread] = useState<DiscussionThread | null>(null);
  const [messages, setMessages] = useState<DiscussionMessage[]>([]);
  const [decisions, setDecisions] = useState<DecisionLog[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchThread = useCallback(async () => {
    if (!teamId) return;
    setLoading(true);
    const { data: threads } = await (supabase as any)
      .from('discussion_threads').select('*')
      .eq('team_id', teamId).eq('entity_type', 'Canonical').eq('entity_id', metricId)
      .limit(1);
    const t = threads?.[0] || null;
    setThread(t);

    if (t) {
      const { data: msgs } = await (supabase as any)
        .from('discussion_messages').select('*')
        .eq('thread_id', t.id).order('created_at', { ascending: true });
      setMessages(msgs || []);
    }

    const { data: decs } = await (supabase as any)
      .from('decision_logs').select('*')
      .eq('team_id', teamId).eq('entity_type', 'Canonical').eq('entity_id', metricId)
      .order('created_at', { ascending: false });
    setDecisions(decs || []);
    setLoading(false);
  }, [metricId, teamId]);

  useEffect(() => { fetchThread(); }, [fetchThread]);

  const handleSend = async () => {
    if (!newMessage.trim() || !user || !teamId) return;
    let threadId = thread?.id;
    if (!threadId) {
      const { data: newThread } = await (supabase as any)
        .from('discussion_threads')
        .insert({ team_id: teamId, entity_type: 'Canonical', entity_id: metricId, created_by_user_id: user.id })
        .select().single();
      threadId = newThread?.id;
      setThread(newThread);
    }
    if (!threadId) return;
    await (supabase as any).from('discussion_messages').insert({ thread_id: threadId, user_id: user.id, message: newMessage.trim() });
    setNewMessage('');
    fetchThread();
  };

  if (loading) return <Skeleton className="h-48 w-full" />;

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Discussion</h3>

      <div className="border rounded-lg">
        <ScrollArea className="h-72 p-4">
          {messages.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No messages yet. Start the conversation.</p>
          ) : (
            <div className="space-y-3">
              {messages.map(m => (
                <div key={m.id} className={cn('flex flex-col gap-0.5', m.user_id === user?.id ? 'items-end' : 'items-start')}>
                  <div className={cn('max-w-[80%] rounded-lg px-3 py-2 text-sm', m.user_id === user?.id ? 'bg-primary text-primary-foreground' : 'bg-muted')}>
                    {m.message}
                  </div>
                  <span className="text-[10px] text-muted-foreground">{new Date(m.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
        <div className="border-t p-3 flex gap-2">
          <Input
            value={newMessage}
            onChange={e => setNewMessage(e.target.value)}
            placeholder="Type a message…"
            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleSend()}
          />
          <Button size="sm" onClick={handleSend} disabled={!newMessage.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {decisions.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Decision Log</h4>
          <div className="space-y-2">
            {decisions.map(d => (
              <Card key={d.id} className="px-4 py-3">
                <div className="flex items-center gap-2 text-sm">
                  <Shield className="h-3.5 w-3.5 text-primary" />
                  <Badge variant="secondary" className="text-[10px]">{d.decision_type}</Badge>
                  <span className="text-muted-foreground">{new Date(d.created_at).toLocaleDateString()}</span>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════
// TAB 6: Publish
// ══════════════════════════════════════════

function PublishTab({
  metric, teamId, canPublish,
}: {
  metric: MetricWithChildren;
  teamId: string | null;
  canPublish: boolean;
}) {
  const { user } = useAuth();
  const [targetSystems, setTargetSystems] = useState<string[]>([]);
  const [variantMapping, setVariantMapping] = useState<Record<string, string>>({});
  const [versionNote, setVersionNote] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [lastPublish, setLastPublish] = useState<any>(null);

  const systems = useMemo(() => {
    const s = new Set(metric.variants.map(v => v.system_of_record));
    return Array.from(s);
  }, [metric.variants]);

  useEffect(() => {
    // Fetch last decision log of type Publish
    if (!teamId) return;
    (supabase as any).from('decision_logs').select('*')
      .eq('team_id', teamId).eq('entity_type', 'Canonical').eq('entity_id', metric.id)
      .eq('decision_type', 'Publish').order('created_at', { ascending: false }).limit(1)
      .then(({ data }: any) => { if (data?.[0]) setLastPublish(data[0]); });
  }, [metric.id, teamId]);

  const handlePublish = async () => {
    if (!user || !teamId) return;
    setPublishing(true);
    const snapshot = {
      canonical: { id: metric.id, canonical_name: metric.canonical_name, business_definition: metric.business_definition, domain: metric.domain, governance_status: metric.governance_status, confidence_score: metric.confidence_score },
      target_systems: targetSystems,
      variant_mapping: variantMapping,
      variants: metric.variants.filter(v => Object.values(variantMapping).includes(v.id)),
      aliases: metric.aliases.map(a => ({ alias_name: a.alias.alias_name, alias_type: a.alias.alias_type, system: a.alias.system, is_primary: a.is_primary })),
      published_at: new Date().toISOString(),
    };

    await (supabase as any).from('decision_logs').insert({
      team_id: teamId, entity_type: 'Canonical', entity_id: metric.id,
      decision_type: 'Publish', decision_payload: { snapshot, version_note: versionNote },
      decided_by_user_id: user.id,
    });

    toast({ title: 'Published successfully' });
    setPublishing(false);
    setVersionNote('');
    // Refresh last publish
    const { data } = await (supabase as any).from('decision_logs').select('*')
      .eq('team_id', teamId).eq('entity_type', 'Canonical').eq('entity_id', metric.id)
      .eq('decision_type', 'Publish').order('created_at', { ascending: false }).limit(1);
    if (data?.[0]) setLastPublish(data[0]);
  };

  const toggleSystem = (sys: string) => {
    setTargetSystems(prev => prev.includes(sys) ? prev.filter(s => s !== sys) : [...prev, sys]);
  };

  return (
    <div className="space-y-6">
      <h3 className="text-lg font-semibold">Publish</h3>

      {lastPublish && (
        <Card className="border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm">
              <Rocket className="h-4 w-4 text-primary" />
              <span className="font-medium">Last Published:</span>
              <span className="text-muted-foreground">{new Date(lastPublish.created_at).toLocaleString()}</span>
            </div>
            {lastPublish.decision_payload?.version_note && (
              <p className="text-xs text-muted-foreground mt-1">{lastPublish.decision_payload.version_note}</p>
            )}
          </CardContent>
        </Card>
      )}

      <div className="space-y-3">
        <Label>Target Systems</Label>
        <div className="flex flex-wrap gap-2">
          {systems.map(sys => (
            <Button
              key={sys}
              variant={targetSystems.includes(sys) ? 'default' : 'outline'}
              size="sm"
              className="text-xs"
              onClick={() => toggleSystem(sys)}
            >
              {sys}
            </Button>
          ))}
          {systems.length === 0 && <p className="text-sm text-muted-foreground">Add variants first to select target systems.</p>}
        </div>
      </div>

      {targetSystems.length > 0 && (
        <div className="space-y-3">
          <Label>Variant per Target</Label>
          {targetSystems.map(sys => {
            const sysVariants = metric.variants.filter(v => v.system_of_record === sys);
            return (
              <div key={sys} className="flex items-center gap-3">
                <span className="text-sm w-32 font-medium">{sys}</span>
                <Select value={variantMapping[sys] || ''} onValueChange={v => setVariantMapping(p => ({ ...p, [sys]: v }))}>
                  <SelectTrigger className="flex-1"><SelectValue placeholder="Select variant…" /></SelectTrigger>
                  <SelectContent>
                    {sysVariants.map(v => <SelectItem key={v.id} value={v.id}>{v.variant_name || v.id.slice(0, 8)}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>
      )}

      <div className="space-y-2">
        <Label>Version Note</Label>
        <Textarea value={versionNote} onChange={e => setVersionNote(e.target.value)} rows={2} placeholder="What changed in this publish…" />
      </div>

      <Button onClick={handlePublish} disabled={publishing || targetSystems.length === 0 || !canPublish}>
        <Rocket className="h-4 w-4 mr-1.5" />{!canPublish ? 'No publish permission' : publishing ? 'Publishing…' : 'Publish Snapshot'}
      </Button>
    </div>
  );
}

// ══════════════════════════════════════════
// TAB 7: History
// ══════════════════════════════════════════

function HistoryTab({
  metricId, teamId,
}: {
  metricId: string;
  teamId: string | null;
}) {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId) return;
    (supabase as any).from('audit_logs').select('*')
      .eq('team_id', teamId).eq('entity_id', metricId)
      .order('created_at', { ascending: false }).limit(100)
      .then(({ data, error }: any) => {
        setLogs(data || []);
        setLoading(false);
      });
  }, [metricId, teamId]);

  if (loading) return <Skeleton className="h-48 w-full" />;

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold">Audit History</h3>
      {logs.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">No audit records yet.</p>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Entity</TableHead>
                <TableHead>Field</TableHead>
                <TableHead>Old Value</TableHead>
                <TableHead>New Value</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {logs.map(l => (
                <TableRow key={l.id}>
                  <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{new Date(l.created_at).toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{l.entity_type}</Badge></TableCell>
                  <TableCell className="text-sm font-mono">{l.field_name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-32 truncate">{l.old_value || '—'}</TableCell>
                  <TableCell className="text-xs max-w-32 truncate">{l.new_value || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

// ══════════════════════════════════════════
// MAIN COMPONENT
// ══════════════════════════════════════════

export default function MetricDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const {
    metrics, loading, teamId, fetchAll,
    updateMetric, createMetric, createVariant, updateVariant, deleteVariant,
    createAlias, deleteAlias, suppressMetric, unsuppressMetric, submitFeedback,
  } = useMetrics();
  const perms = useMetricPermissions();

  const metric = useMemo(() => metrics.find(m => m.id === id), [metrics, id]);
  const [feedbackNote, setFeedbackNote] = useState('');
  const [feedbackType, setFeedbackType] = useState<'update_request' | 'incorrect_flag' | 'suppression'>('update_request');
  const [showFeedback, setShowFeedback] = useState(false);

  if (loading || perms.loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!metric) {
    return (
      <div className="p-6 text-center space-y-4">
        <p className="text-muted-foreground">Metric not found.</p>
        <Button variant="outline" onClick={() => navigate('/metrics')}>
          <ArrowLeft className="h-4 w-4 mr-1.5" />Back to Metrics
        </Button>
      </div>
    );
  }

  const handleUpdateMetric = (data: Record<string, any>) => {
    updateMetric(metric.id, data);
  };

  const isImported = !!metric.origin_system;
  const isSuppressed = metric.is_suppressed;

  return (
    <div className="p-6 max-w-[1400px] mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/metrics')}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-xl font-bold text-foreground truncate">{metric.canonical_name}</h2>
            <Badge className={cn('text-xs', STATUS_COLORS[metric.governance_status])}>{metric.governance_status}</Badge>
            {isImported && (
              <Badge variant="outline" className="text-[10px] gap-0.5 border-accent text-accent-foreground">
                <DatabaseIcon className="h-2.5 w-2.5" />{metric.origin_system}
              </Badge>
            )}
            {isSuppressed && (
              <Badge variant="outline" className="text-[10px] gap-0.5 text-muted-foreground">
                <EyeOff className="h-2.5 w-2.5" />Suppressed
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground truncate">{metric.domain || 'No domain'} · Confidence: {metric.confidence_score}</p>
        </div>
        {isImported && (
          <div className="flex gap-1.5 shrink-0">
            <Button variant="outline" size="sm" onClick={() => { setFeedbackType('update_request'); setShowFeedback(true); }}>
              <RefreshCw className="h-3.5 w-3.5 mr-1.5" />Request Update
            </Button>
            <Button variant="outline" size="sm" onClick={() => { setFeedbackType('incorrect_flag'); setShowFeedback(true); }}>
              <Flag className="h-3.5 w-3.5 mr-1.5" />Flag Incorrect
            </Button>
            {isSuppressed ? (
              <Button variant="outline" size="sm" onClick={() => unsuppressMetric(metric.id)}>
                <Eye className="h-3.5 w-3.5 mr-1.5" />Unsuppress
              </Button>
            ) : (
              <Button variant="outline" size="sm" onClick={() => { setFeedbackType('suppression'); setShowFeedback(true); }}>
                <EyeOff className="h-3.5 w-3.5 mr-1.5" />Suppress
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Feedback panel */}
      {showFeedback && (
        <Card className="border-primary/30">
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                {feedbackType === 'update_request' && '📤 Request Update from Source'}
                {feedbackType === 'incorrect_flag' && '🚩 Flag as Incorrect'}
                {feedbackType === 'suppression' && '🔕 Suppress Metric'}
              </p>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => { setShowFeedback(false); setFeedbackNote(''); }}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              {feedbackType === 'suppression'
                ? 'This metric will be hidden from your glossary view. Your note will be sent to the source system for review.'
                : `Your feedback will be logged and synced back to ${metric.origin_system || 'the source system'}.`}
            </p>
            <Textarea
              value={feedbackNote}
              onChange={e => setFeedbackNote(e.target.value)}
              placeholder={feedbackType === 'suppression' ? 'Why should this be suppressed?' : feedbackType === 'incorrect_flag' ? 'What is incorrect about this metric?' : 'What needs to be updated?'}
              rows={2}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => { setShowFeedback(false); setFeedbackNote(''); }}>Cancel</Button>
              <Button
                size="sm"
                disabled={!feedbackNote.trim()}
                onClick={async () => {
                  if (feedbackType === 'suppression') {
                    await suppressMetric(metric.id, feedbackNote);
                  } else {
                    await submitFeedback(metric.id, feedbackType, feedbackNote);
                  }
                  setShowFeedback(false);
                  setFeedbackNote('');
                }}
              >
                <Send className="h-3.5 w-3.5 mr-1.5" />
                {feedbackType === 'suppression' ? 'Suppress & Send' : 'Submit Feedback'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs defaultValue="meaning" className="w-full">
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1 bg-transparent p-0 border-b rounded-none">
          {[
            { value: 'meaning', label: 'Meaning', icon: Eye },
            { value: 'variants', label: 'Variants', icon: GitBranch },
            { value: 'aliases', label: 'Aliases', icon: Tag },
            { value: 'overlaps', label: 'Overlaps', icon: Merge },
            { value: 'discussion', label: 'Discussion', icon: MessageSquare },
            { value: 'publish', label: 'Publish', icon: Rocket },
            { value: 'history', label: 'History', icon: History },
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none gap-1.5 text-xs"
              >
                <Icon className="h-3.5 w-3.5" />{tab.label}
              </TabsTrigger>
            );
          })}
        </TabsList>

        <div className="mt-6">
          <TabsContent value="meaning">
            <MeaningTab metric={metric} onUpdate={handleUpdateMetric} canEdit={perms.canEditMetrics || perms.isAdmin} teamId={teamId} />
          </TabsContent>

          <TabsContent value="variants">
            <VariantsTab
              metric={metric}
              onCreateVariant={createVariant}
              onUpdateVariant={updateVariant}
              onDeleteVariant={deleteVariant}
              onCreateMetric={createMetric}
              teamId={teamId}
            />
          </TabsContent>

          <TabsContent value="aliases">
            <AliasesTab metric={metric} onCreateAlias={createAlias} onDeleteAlias={deleteAlias} />
          </TabsContent>

          <TabsContent value="overlaps">
            <OverlapsTab metricId={metric.id} teamId={teamId} allMetrics={metrics} canReconcile={perms.canReconcileMetrics || perms.isAdmin} canResolve={perms.canResolveOverlaps || perms.isAdmin} />
          </TabsContent>

          <TabsContent value="discussion">
            <DiscussionTab metricId={metric.id} teamId={teamId} />
          </TabsContent>

          <TabsContent value="publish">
            <PublishTab metric={metric} teamId={teamId} canPublish={perms.canPublishMetrics || perms.isAdmin} />
          </TabsContent>

          <TabsContent value="history">
            <HistoryTab metricId={metric.id} teamId={teamId} />
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
