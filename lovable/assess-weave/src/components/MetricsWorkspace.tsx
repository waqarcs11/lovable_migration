import { useState, useMemo } from 'react';
import { useMetrics, MetricWithChildren, MetricVariant, Alias } from '@/hooks/useMetrics';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Plus, Search, ChevronRight, ChevronDown, GitBranch, Tag, Trash2,
  Upload, Edit2, Merge, Filter, MoreHorizontal, FileText, Shield,
  Sparkles, Database, HelpCircle, Inbox, AlertTriangle, EyeOff, Eye,
  Flag, MessageSquareWarning, RefreshCw, Send,
} from 'lucide-react';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import {
  Pagination, PaginationContent, PaginationItem, PaginationLink,
  PaginationNext, PaginationPrevious,
} from '@/components/ui/pagination';
import SuggestionsInbox from '@/components/SuggestionsInbox';
import OverlapReviewQueue from '@/components/OverlapReviewQueue';
import { SmartImportDialog } from '@/components/metrics/SmartImportDialog';
import { DataToolsProImportDialog } from '@/components/metrics/DataToolsProImportDialog';
import { MetricsWalkthrough, useMetricsWalkthrough } from '@/components/metrics/MetricsWalkthrough';
import { CSVImportWizard } from '@/components/metrics/CSVImportWizard';

const GOV_STATUS_COLORS: Record<string, string> = {
  Draft: 'bg-muted text-muted-foreground',
  Active: 'bg-primary/10 text-primary',
  UnderReview: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  Contested: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  Merged: 'bg-accent text-accent-foreground',
  Deprecated: 'bg-destructive/10 text-destructive',
};

const PAGE_SIZE = 25;

// ── Canonical form dialog ──
function MetricFormDialog({
  open, onOpenChange, initial, onSave, title,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  initial?: Partial<MetricWithChildren>; onSave: (d: any) => void; title: string;
}) {
  const [canonicalName, setCanonicalName] = useState(initial?.canonical_name || '');
  const [businessDef, setBusinessDef] = useState(initial?.business_definition || '');
  const [description, setDescription] = useState(initial?.description || '');
  const [domain, setDomain] = useState(initial?.domain || '');
  const [status, setStatus] = useState(initial?.governance_status || 'Draft');
  const [confidenceScore, setConfidenceScore] = useState(initial?.confidence_score ?? 50);

  const handleSave = () => {
    if (!canonicalName.trim()) { toast({ title: 'Name is required', variant: 'destructive' }); return; }
    onSave({
      canonical_name: canonicalName.trim(),
      business_definition: businessDef.trim(),
      description: description.trim() || null,
      domain: domain.trim() || null,
      governance_status: status,
      confidence_score: confidenceScore,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Canonical Name *</label>
            <Input value={canonicalName} onChange={e => setCanonicalName(e.target.value)} placeholder="e.g. Customer Lifetime Value" />
          </div>
          <div>
            <label className="text-sm font-medium">Business Definition</label>
            <Textarea value={businessDef} onChange={e => setBusinessDef(e.target.value)} placeholder="What does this metric mean to the business?" rows={3} />
          </div>
          <div>
            <label className="text-sm font-medium">Description</label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Additional context" rows={2} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Domain</label>
              <Input value={domain} onChange={e => setDomain(e.target.value)} placeholder="e.g. Finance" />
            </div>
            <div>
              <label className="text-sm font-medium">Confidence Score</label>
              <Input type="number" min={0} max={100} value={confidenceScore} onChange={e => setConfidenceScore(Number(e.target.value))} />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Governance Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Draft">Draft</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="UnderReview">Under Review</SelectItem>
                <SelectItem value="Contested">Contested</SelectItem>
                <SelectItem value="Deprecated">Deprecated</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Variant form dialog ──
function VariantFormDialog({
  open, onOpenChange, metricId, initial, onSave,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  metricId: string; initial?: Partial<MetricVariant>; onSave: (d: any) => void;
}) {
  const [variantName, setVariantName] = useState(initial?.variant_name || '');
  const [systemOfRecord, setSystemOfRecord] = useState(initial?.system_of_record || '');
  const [sourceType, setSourceType] = useState(initial?.source_type || 'manual');
  const [grain, setGrain] = useState(initial?.grain || '');
  const [timeScope, setTimeScope] = useState(initial?.time_scope || '');
  const [logicExpression, setLogicExpression] = useState(initial?.logic_expression || '');
  const [logicSummary, setLogicSummary] = useState(initial?.logic_summary || '');

  const handleSave = () => {
    if (!systemOfRecord.trim()) { toast({ title: 'System of record is required', variant: 'destructive' }); return; }
    onSave({
      metric_id: metricId,
      variant_name: variantName.trim() || null,
      system_of_record: systemOfRecord.trim(),
      source_type: sourceType,
      grain: grain.trim() || null,
      time_scope: timeScope.trim() || null,
      logic_expression: logicExpression.trim() || null,
      logic_summary: logicSummary.trim() || null,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader><DialogTitle>{initial ? 'Edit Variant' : 'Add Variant'}</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Variant Name</label>
            <Input value={variantName} onChange={e => setVariantName(e.target.value)} placeholder="e.g. CLV – 12mo Rolling" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">System of Record *</label>
              <Input value={systemOfRecord} onChange={e => setSystemOfRecord(e.target.value)} placeholder="e.g. Snowflake" />
            </div>
            <div>
              <label className="text-sm font-medium">Source Type</label>
              <Select value={sourceType} onValueChange={setSourceType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['manual','import','input','api_metric','ga4','tableau','snowflake'].map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Grain</label>
              <Input value={grain} onChange={e => setGrain(e.target.value)} placeholder="e.g. Opportunity" />
            </div>
            <div>
              <label className="text-sm font-medium">Time Scope</label>
              <Input value={timeScope} onChange={e => setTimeScope(e.target.value)} placeholder="e.g. Monthly" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium">Logic / Formula</label>
            <Textarea value={logicExpression} onChange={e => setLogicExpression(e.target.value)} rows={3} className="font-mono text-xs" />
          </div>
          <div>
            <label className="text-sm font-medium">Logic Summary</label>
            <Textarea value={logicSummary} onChange={e => setLogicSummary(e.target.value)} rows={2} placeholder="Plain-language explanation" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Alias form dialog ──
function AliasFormDialog({
  open, onOpenChange, metricId, onSave,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  metricId: string; onSave: (aliasData: Partial<Alias>, metricId: string) => void;
}) {
  const [aliasName, setAliasName] = useState('');
  const [aliasType, setAliasType] = useState('Synonym');
  const [system, setSystem] = useState('');

  const handleSave = () => {
    if (!aliasName.trim()) { toast({ title: 'Alias name is required', variant: 'destructive' }); return; }
    onSave({
      alias_name: aliasName.trim(),
      alias_type: aliasType,
      system: system.trim() || null,
    }, metricId);
    setAliasName(''); setSystem('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Add Alias</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Alias Name *</label>
            <Input value={aliasName} onChange={e => setAliasName(e.target.value)} placeholder="e.g. LTV" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Type</label>
              <Select value={aliasType} onValueChange={setAliasType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {['Legacy','BI_Label','CRM_Field','External_Label','Synonym'].map(t => (
                    <SelectItem key={t} value={t}>{t}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium">System</label>
              <Input value={system} onChange={e => setSystem(e.target.value)} placeholder="e.g. Tableau" />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleSave}>Add Alias</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── CSV Import dialog ──
function CSVImportDialog({
  open, onOpenChange, onImport,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  onImport: (rows: Array<{ canonical_name: string; business_definition?: string; domain?: string }>) => void;
}) {
  const [csvText, setCsvText] = useState('');
  const [preview, setPreview] = useState<Array<Record<string, string>>>([]);

  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n');
    if (lines.length < 2) return [];
    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[^a-z_]/g, '_'));
    return lines.slice(1).map(line => {
      const vals = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const row: Record<string, string> = {};
      headers.forEach((h, i) => { row[h] = vals[i] || ''; });
      return row;
    }).filter(r => r.name || r.canonical_name || r.metric_name || r.metric);
  };

  const handleParse = () => setPreview(parseCSV(csvText));

  const handleImport = () => {
    const mapped = preview.map(r => ({
      canonical_name: r.canonical_name || r.name || r.metric_name || r.metric || '',
      business_definition: r.business_definition || r.definition || r.description || undefined,
      domain: r.domain || r.business_domain || r.category || undefined,
    })).filter(r => r.canonical_name);
    onImport(mapped);
    setCsvText(''); setPreview([]);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[80vh]">
        <DialogHeader><DialogTitle>Import Metrics from CSV</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Paste CSV with headers: <code className="text-xs bg-muted px-1 rounded">canonical_name, business_definition, domain</code>
          </p>
          <Textarea value={csvText} onChange={e => setCsvText(e.target.value)} rows={6} className="font-mono text-xs" />
          <Button variant="outline" onClick={handleParse} disabled={!csvText.trim()}>Parse & Preview</Button>
          {preview.length > 0 && (
            <ScrollArea className="h-48 border rounded-md">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Definition</TableHead>
                    <TableHead>Domain</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.slice(0, 50).map((r, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium">{r.canonical_name || r.name || r.metric_name || r.metric}</TableCell>
                      <TableCell className="text-xs max-w-48 truncate">{r.business_definition || r.definition || '—'}</TableCell>
                      <TableCell className="text-xs">{r.domain || r.business_domain || '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </ScrollArea>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handleImport} disabled={preview.length === 0}>Import {preview.length} Metrics</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Merge dialog ──
function MergeDialog({
  open, onOpenChange, source, targets, onMerge,
}: {
  open: boolean; onOpenChange: (o: boolean) => void;
  source: MetricWithChildren | null; targets: MetricWithChildren[];
  onMerge: (sourceId: string, targetId: string) => void;
}) {
  const [targetId, setTargetId] = useState('');
  if (!source) return null;
  const available = targets.filter(t => t.id !== source.id && t.governance_status !== 'Merged');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>Merge "{source.canonical_name}" Into…</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            All variants ({source.variants.length}) and aliases ({source.aliases.length}) will transfer. Source becomes Merged.
          </p>
          <Select value={targetId} onValueChange={setTargetId}>
            <SelectTrigger><SelectValue placeholder="Select target canonical" /></SelectTrigger>
            <SelectContent>
              {available.map(t => <SelectItem key={t.id} value={t.id}>{t.canonical_name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={() => { onMerge(source.id, targetId); onOpenChange(false); }} disabled={!targetId}>Merge</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Canonical row ──
function MetricRow({
  metric, onEdit, onDelete, onAddVariant, onEditVariant, onDeleteVariant,
  onAddAlias, onDeleteAlias, onMerge, onSuppress, onUnsuppress, onRequestUpdate,
}: {
  metric: MetricWithChildren;
  onEdit: () => void; onDelete: () => void;
  onAddVariant: () => void; onEditVariant: (v: MetricVariant) => void; onDeleteVariant: (id: string) => void;
  onAddAlias: () => void; onDeleteAlias: (aliasId: string, pivotId: string) => void;
  onMerge: () => void;
  onSuppress: () => void; onUnsuppress: () => void; onRequestUpdate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const childCount = metric.variants.length + metric.aliases.length;
  const isImported = !!metric.origin_system;
  const isSuppressed = metric.is_suppressed;

  return (
    <Collapsible open={expanded} onOpenChange={setExpanded}>
      <TableRow className={cn('group', metric.governance_status === 'Merged' && 'opacity-50', isSuppressed && 'opacity-40')}>
        <TableCell className="w-8">
          {childCount > 0 ? (
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </Button>
            </CollapsibleTrigger>
          ) : <div className="h-6 w-6" />}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-2">
            <span className="font-medium">{metric.canonical_name}</span>
            <Badge variant="secondary" className={cn('text-[10px] px-1.5', GOV_STATUS_COLORS[metric.governance_status])}>
              {metric.governance_status}
            </Badge>
            {isImported && (
              <Badge variant="outline" className="text-[10px] gap-0.5 border-accent text-accent-foreground">
                <Database className="h-2.5 w-2.5" />{metric.origin_system}
              </Badge>
            )}
            {isSuppressed && (
              <Badge variant="outline" className="text-[10px] gap-0.5 text-muted-foreground">
                <EyeOff className="h-2.5 w-2.5" />Suppressed
              </Badge>
            )}
            {metric.confidence_score < 50 && (
              <Badge variant="outline" className="text-[10px] text-amber-600 dark:text-amber-400">⚠ {metric.confidence_score}%</Badge>
            )}
          </div>
          {metric.business_definition && (
            <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{metric.business_definition}</p>
          )}
        </TableCell>
        <TableCell className="text-sm">{metric.domain || '—'}</TableCell>
        <TableCell className="text-center">
          <div className="flex items-center justify-center gap-1.5">
            <Tooltip>
              <TooltipTrigger>
                <Badge variant="outline" className="text-[10px] gap-1">
                  <GitBranch className="h-3 w-3" />{metric.variants.length}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>Variants</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger>
                <Badge variant="outline" className="text-[10px] gap-1">
                  <Tag className="h-3 w-3" />{metric.aliases.length}
                </Badge>
              </TooltipTrigger>
              <TooltipContent>Aliases</TooltipContent>
            </Tooltip>
          </div>
        </TableCell>
        <TableCell>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={onEdit}><Edit2 className="h-3.5 w-3.5 mr-2" />Edit</DropdownMenuItem>
              <DropdownMenuItem onClick={onAddVariant}><GitBranch className="h-3.5 w-3.5 mr-2" />Add Variant</DropdownMenuItem>
              <DropdownMenuItem onClick={onAddAlias}><Tag className="h-3.5 w-3.5 mr-2" />Add Alias</DropdownMenuItem>
              {metric.governance_status !== 'Merged' && (
                <DropdownMenuItem onClick={onMerge}><Merge className="h-3.5 w-3.5 mr-2" />Merge Into…</DropdownMenuItem>
              )}
              {isImported && (
                <>
                  <DropdownMenuItem onClick={onRequestUpdate}>
                    <RefreshCw className="h-3.5 w-3.5 mr-2" />Request Update
                  </DropdownMenuItem>
                  {isSuppressed ? (
                    <DropdownMenuItem onClick={onUnsuppress}>
                      <Eye className="h-3.5 w-3.5 mr-2" />Unsuppress
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem onClick={onSuppress} className="text-amber-600 dark:text-amber-400">
                      <EyeOff className="h-3.5 w-3.5 mr-2" />Suppress & Flag
                    </DropdownMenuItem>
                  )}
                </>
              )}
              {!isImported && (
                <DropdownMenuItem onClick={onDelete} className="text-destructive"><Trash2 className="h-3.5 w-3.5 mr-2" />Delete</DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </TableCell>
      </TableRow>

      <CollapsibleContent asChild>
        <>
          {metric.variants.map(v => (
            <TableRow key={v.id} className="bg-muted/30">
              <TableCell />
              <TableCell colSpan={2} className="pl-10">
                <div className="flex items-center gap-2 flex-wrap">
                  <GitBranch className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm font-medium">{v.variant_name || v.system_of_record}</span>
                  <Badge variant="outline" className="text-[10px]">{v.system_of_record}</Badge>
                  {v.source_type && <Badge variant="outline" className="text-[10px]">{v.source_type}</Badge>}
                  {v.grain && <Badge variant="outline" className="text-[10px]">{v.grain}</Badge>}
                  {v.time_scope && <Badge variant="outline" className="text-[10px]">{v.time_scope}</Badge>}
                </div>
                {v.logic_expression && (
                  <p className="text-xs text-muted-foreground mt-1 font-mono bg-muted/50 px-2 py-1 rounded line-clamp-2">{v.logic_expression}</p>
                )}
                {v.logic_summary && (
                  <p className="text-xs text-muted-foreground mt-1 italic">{v.logic_summary}</p>
                )}
              </TableCell>
              <TableCell />
              <TableCell>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={() => onEditVariant(v)}>
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive" onClick={() => onDeleteVariant(v.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
          {metric.aliases.map(ma => (
            <TableRow key={ma.id} className="bg-muted/20">
              <TableCell />
              <TableCell colSpan={2} className="pl-10">
                <div className="flex items-center gap-2">
                  <Tag className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="text-sm italic">{ma.alias.alias_name}</span>
                  <Badge variant="outline" className="text-[10px]">{ma.alias.alias_type}</Badge>
                  {ma.alias.system && <span className="text-xs text-muted-foreground">— {ma.alias.system}</span>}
                  {ma.is_primary && <Badge className="text-[10px] bg-primary/10 text-primary">Primary</Badge>}
                </div>
              </TableCell>
              <TableCell />
              <TableCell>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive" onClick={() => onDeleteAlias(ma.alias_id, ma.id)}>
                  <Trash2 className="h-3 w-3" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </>
      </CollapsibleContent>
    </Collapsible>
  );
}

// ── Main workspace ──
export function MetricsWorkspace() {
  const {
    metrics, loading, teamId, fetchAll, createMetric, updateMetric, deleteMetric,
    createVariant, updateVariant, deleteVariant, createAlias, deleteAlias,
    mergeMetrics, bulkImportMetrics, suppressMetric, unsuppressMetric, submitFeedback,
  } = useMetrics();

  const [activeTab, setActiveTab] = useState('glossary');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [domainFilter, setDomainFilter] = useState<string>('all');
  const [page, setPage] = useState(1);

  const [metricDialog, setMetricDialog] = useState<{ open: boolean; initial?: MetricWithChildren }>({ open: false });
  const [variantDialog, setVariantDialog] = useState<{ open: boolean; metricId: string; initial?: MetricVariant }>({ open: false, metricId: '' });
  const [aliasDialog, setAliasDialog] = useState<{ open: boolean; metricId: string }>({ open: false, metricId: '' });
  const [smartImportDialog, setSmartImportDialog] = useState(false);
  const [dtpDialog, setDtpDialog] = useState(false);
  const [csvWizard, setCsvWizard] = useState(false);
  const [mergeDialog, setMergeDialog] = useState<{ open: boolean; source: MetricWithChildren | null }>({ open: false, source: null });
  const [feedbackDialog, setFeedbackDialog] = useState<{ open: boolean; metricId: string; metricName: string; type: string }>({ open: false, metricId: '', metricName: '', type: 'update_request' });
  const [feedbackNote, setFeedbackNote] = useState('');
  const [dtpApiKey, setDtpApiKey] = useState(() => {
    try { return localStorage.getItem('dtp_api_key') || ''; } catch { return ''; }
  });

  const walkthrough = useMetricsWalkthrough();

  const domains = useMemo(() => {
    const set = new Set<string>();
    metrics.forEach(m => { if (m.domain) set.add(m.domain); });
    return Array.from(set).sort();
  }, [metrics]);

  const filtered = useMemo(() => {
    let list = metrics;
    if (statusFilter !== 'all') list = list.filter(m => m.governance_status === statusFilter);
    if (domainFilter !== 'all') list = list.filter(m => m.domain === domainFilter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(m =>
        m.canonical_name.toLowerCase().includes(q) ||
        m.business_definition?.toLowerCase().includes(q) ||
        m.variants.some(v => (v.variant_name || '').toLowerCase().includes(q)) ||
        m.aliases.some(a => a.alias.alias_name.toLowerCase().includes(q))
      );
    }
    return list;
  }, [metrics, statusFilter, domainFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const stats = useMemo(() => ({
    total: metrics.length,
    active: metrics.filter(m => m.governance_status === 'Active').length,
    variants: metrics.reduce((s, m) => s + m.variants.length, 0),
    aliases: metrics.reduce((s, m) => s + m.aliases.length, 0),
  }), [metrics]);

  if (loading) {
    return (
      <div className="p-6 space-y-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-[400px] w-full" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-[1600px] mx-auto">
      <MetricsWalkthrough open={walkthrough.open} onDismiss={walkthrough.dismiss} />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h2 className="text-xl font-bold text-foreground">Metrics Glossary</h2>
            <p className="text-sm text-muted-foreground">Reconcile and govern metrics across every source system.</p>
          </div>
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-muted-foreground" onClick={walkthrough.reopen}>
            <HelpCircle className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Upload className="h-4 w-4 mr-1.5" />Import
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setSmartImportDialog(true)}>
                <Sparkles className="h-4 w-4 mr-2" />Smart Import (AI)
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setCsvWizard(true)}>
                <FileText className="h-4 w-4 mr-2" />CSV Import Wizard
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setDtpDialog(true)}>
                <Database className="h-4 w-4 mr-2" />From DataTools Pro
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Button size="sm" onClick={() => setMetricDialog({ open: true })}>
            <Plus className="h-4 w-4 mr-1.5" />New Metric
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="glossary" className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5" />
            Glossary
          </TabsTrigger>
          <TabsTrigger value="suggestions" className="flex items-center gap-1.5">
            <Inbox className="h-3.5 w-3.5" />
            Suggestions
          </TabsTrigger>
          <TabsTrigger value="overlaps" className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" />
            Overlaps
          </TabsTrigger>
        </TabsList>

        <TabsContent value="glossary" className="space-y-4 mt-4">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-muted-foreground">
            <span><strong className="text-foreground">{stats.total}</strong> canonicals</span>
            <span><strong className="text-foreground">{stats.active}</strong> active</span>
            <span><strong className="text-foreground">{stats.variants}</strong> variants</span>
            <span><strong className="text-foreground">{stats.aliases}</strong> aliases</span>
          </div>

          <Card>
            <div className="flex flex-wrap items-center gap-3 p-4 border-b">
              <div className="relative flex-1 min-w-48 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search metrics, variants, aliases…" className="pl-9" />
              </div>
              <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1); }}>
                <SelectTrigger className="w-40"><Filter className="h-3.5 w-3.5 mr-1.5" /><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="Draft">Draft</SelectItem>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="UnderReview">Under Review</SelectItem>
                  <SelectItem value="Contested">Contested</SelectItem>
                  <SelectItem value="Merged">Merged</SelectItem>
                  <SelectItem value="Deprecated">Deprecated</SelectItem>
                </SelectContent>
              </Select>
              {domains.length > 0 && (
                <Select value={domainFilter} onValueChange={v => { setDomainFilter(v); setPage(1); }}>
                  <SelectTrigger className="w-40"><SelectValue placeholder="All Domains" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Domains</SelectItem>
                    {domains.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              )}
              <span className="text-xs text-muted-foreground ml-auto">{filtered.length} metrics</span>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8" />
                  <TableHead className="w-[45%]">Canonical Metric</TableHead>
                  <TableHead className="w-[20%]">Domain</TableHead>
                  <TableHead className="w-[15%] text-center">Children</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {paged.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                      {metrics.length === 0 ? 'No metrics yet. Use Smart Import or create one manually.' : 'No metrics match your filters.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  paged.map(m => (
                    <MetricRow
                      key={m.id}
                      metric={m}
                      onEdit={() => setMetricDialog({ open: true, initial: m })}
                      onDelete={() => deleteMetric(m.id)}
                      onAddVariant={() => setVariantDialog({ open: true, metricId: m.id })}
                      onEditVariant={(v) => setVariantDialog({ open: true, metricId: m.id, initial: v })}
                      onDeleteVariant={deleteVariant}
                      onAddAlias={() => setAliasDialog({ open: true, metricId: m.id })}
                      onDeleteAlias={deleteAlias}
                      onMerge={() => setMergeDialog({ open: true, source: m })}
                      onSuppress={() => setFeedbackDialog({ open: true, metricId: m.id, metricName: m.canonical_name, type: 'suppression' })}
                      onUnsuppress={() => unsuppressMetric(m.id)}
                      onRequestUpdate={() => setFeedbackDialog({ open: true, metricId: m.id, metricName: m.canonical_name, type: 'update_request' })}
                    />
                  ))
                )}
              </TableBody>
            </Table>
          </Card>

          {totalPages > 1 && (
            <Pagination>
              <PaginationContent>
                <PaginationItem><PaginationPrevious onClick={() => setPage(p => Math.max(1, p - 1))} /></PaginationItem>
                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => i + 1).map(p => (
                  <PaginationItem key={p}><PaginationLink isActive={p === page} onClick={() => setPage(p)}>{p}</PaginationLink></PaginationItem>
                ))}
                <PaginationItem><PaginationNext onClick={() => setPage(p => Math.min(totalPages, p + 1))} /></PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </TabsContent>

        <TabsContent value="suggestions" className="mt-4">
          <SuggestionsInbox />
        </TabsContent>

        <TabsContent value="overlaps" className="mt-4">
          <OverlapReviewQueue />
        </TabsContent>
      </Tabs>

      <MetricFormDialog
        open={metricDialog.open}
        onOpenChange={o => setMetricDialog(prev => ({ ...prev, open: o }))}
        initial={metricDialog.initial}
        title={metricDialog.initial ? 'Edit Canonical Metric' : 'New Canonical Metric'}
        onSave={d => { metricDialog.initial ? updateMetric(metricDialog.initial.id, d) : createMetric(d); }}
      />
      <VariantFormDialog
        open={variantDialog.open}
        onOpenChange={o => setVariantDialog(prev => ({ ...prev, open: o }))}
        metricId={variantDialog.metricId}
        initial={variantDialog.initial}
        onSave={d => { variantDialog.initial ? updateVariant(variantDialog.initial.id, d) : createVariant(d); }}
      />
      <AliasFormDialog
        open={aliasDialog.open}
        onOpenChange={o => setAliasDialog(prev => ({ ...prev, open: o }))}
        metricId={aliasDialog.metricId}
        onSave={createAlias}
      />
      <SmartImportDialog
        open={smartImportDialog}
        onOpenChange={setSmartImportDialog}
        existingMetrics={metrics}
        onImport={bulkImportMetrics}
        onAddVariant={(metricId, data) => createVariant(data)}
        onAddAlias={(aliasData, metricId) => createAlias(aliasData, metricId)}
      />
      <DataToolsProImportDialog
        open={dtpDialog}
        onOpenChange={setDtpDialog}
        hasApiKey={!!dtpApiKey}
        onApiKeySaved={setDtpApiKey}
        onImportFromDTP={() => toast({ title: 'DataTools Pro sync', description: 'Import from DataTools Pro coming soon.' })}
      />
      <MergeDialog
        open={mergeDialog.open}
        onOpenChange={o => setMergeDialog(prev => ({ ...prev, open: o }))}
        source={mergeDialog.source}
        targets={metrics}
        onMerge={mergeMetrics}
      />
      <CSVImportWizard
        open={csvWizard}
        onOpenChange={setCsvWizard}
        existingMetrics={metrics}
        teamId={teamId}
        onComplete={() => { fetchAll(); setActiveTab('suggestions'); }}
      />

      {/* Feedback / Suppress Dialog */}
      <Dialog open={feedbackDialog.open} onOpenChange={o => { setFeedbackDialog(prev => ({ ...prev, open: o })); if (!o) setFeedbackNote(''); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {feedbackDialog.type === 'suppression' ? (
                <><EyeOff className="h-4 w-4 text-amber-600 dark:text-amber-400" />Suppress Metric</>
              ) : feedbackDialog.type === 'incorrect_flag' ? (
                <><Flag className="h-4 w-4 text-destructive" />Flag as Incorrect</>
              ) : (
                <><RefreshCw className="h-4 w-4 text-primary" />Request Update</>
              )}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              {feedbackDialog.type === 'suppression'
                ? `This will suppress "${feedbackDialog.metricName}" from your view and send feedback to the source system.`
                : `Your note will be sent to the DataTools Pro team for "${feedbackDialog.metricName}".`}
            </p>
            <Textarea
              value={feedbackNote}
              onChange={e => setFeedbackNote(e.target.value)}
              placeholder={feedbackDialog.type === 'suppression'
                ? 'Why is this metric incorrect or irrelevant?'
                : 'What needs to be updated?'}
              rows={3}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setFeedbackDialog(prev => ({ ...prev, open: false })); setFeedbackNote(''); }}>Cancel</Button>
            <Button
              onClick={async () => {
                if (feedbackDialog.type === 'suppression') {
                  await suppressMetric(feedbackDialog.metricId, feedbackNote);
                } else {
                  await submitFeedback(feedbackDialog.metricId, feedbackDialog.type, feedbackNote);
                }
                setFeedbackDialog(prev => ({ ...prev, open: false }));
                setFeedbackNote('');
              }}
              disabled={!feedbackNote.trim()}
            >
              <Send className="h-3.5 w-3.5 mr-1.5" />
              {feedbackDialog.type === 'suppression' ? 'Suppress & Send' : 'Submit'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
