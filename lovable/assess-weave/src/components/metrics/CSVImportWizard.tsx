import { useState, useMemo, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  FileSpreadsheet, Upload, ChevronDown, ChevronRight, CheckCircle2,
  AlertTriangle, Plus, ShieldAlert, Link2, ArrowRight, ArrowLeft,
  FileUp, Tag, GitBranch, Loader2,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { MetricWithChildren } from '@/hooks/useMetrics';
import {
  computeSuggestionSimilarity,
  type SuggestionInput,
  type CanonicalInput,
  type SimilarityResult,
  type RecommendedAction,
} from '@/utils/metricSimilarity';

// ── Types ──

interface CSVRow {
  name: string;
  definition: string;
  domain: string;
  formula: string;
  grain: string;
  time_scope: string;
  source_system: string;
}

interface MappedSuggestion {
  row: CSVRow;
  similarity: SimilarityResult;
  decision: 'accept' | 'skip' | null;
}

type WizardStep = 'upload' | 'map' | 'review' | 'importing' | 'done';

interface ColumnMapping {
  name: string;
  definition: string;
  domain: string;
  formula: string;
  grain: string;
  time_scope: string;
  source_system: string;
}

const DEFAULT_MAPPING: ColumnMapping = {
  name: '',
  definition: '',
  domain: '',
  formula: '',
  grain: '',
  time_scope: '',
  source_system: '',
};

const MAPPING_FIELDS: { key: keyof ColumnMapping; label: string; required: boolean }[] = [
  { key: 'name', label: 'Metric Name', required: true },
  { key: 'definition', label: 'Business Definition', required: false },
  { key: 'domain', label: 'Domain', required: false },
  { key: 'formula', label: 'Formula / Logic', required: false },
  { key: 'grain', label: 'Grain', required: false },
  { key: 'time_scope', label: 'Time Scope', required: false },
  { key: 'source_system', label: 'Source System', required: false },
];

const ACTION_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  AliasToCanonical: { label: 'Alias', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400', icon: Tag },
  VariantOfCanonical: { label: 'Variant', color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400', icon: GitBranch },
  NewCanonical: { label: 'New', color: 'bg-primary/10 text-primary', icon: Plus },
  Conflict: { label: 'Conflict', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400', icon: AlertTriangle },
  Defer: { label: 'Deferred', color: 'bg-muted text-muted-foreground', icon: ShieldAlert },
};

// ── CSV Parser ──

function parseCSV(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current.trim());
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map(parseLine).filter(r => r.some(c => c.length > 0));
  return { headers, rows };
}

function autoMapColumns(headers: string[]): ColumnMapping {
  const mapping = { ...DEFAULT_MAPPING };
  const lower = headers.map(h => h.toLowerCase().replace(/[^a-z0-9_]/g, '_'));

  const findMatch = (patterns: string[]): string => {
    for (const p of patterns) {
      const idx = lower.findIndex(h => h.includes(p));
      if (idx >= 0) return headers[idx];
    }
    return '';
  };

  mapping.name = findMatch(['metric_name', 'canonical_name', 'name', 'metric', 'kpi']);
  mapping.definition = findMatch(['definition', 'business_def', 'description', 'meaning']);
  mapping.domain = findMatch(['domain', 'business_domain', 'category', 'area']);
  mapping.formula = findMatch(['formula', 'logic', 'expression', 'calculation', 'sql']);
  mapping.grain = findMatch(['grain', 'granularity', 'level']);
  mapping.time_scope = findMatch(['time_scope', 'time', 'period', 'frequency', 'cadence']);
  mapping.source_system = findMatch(['source_system', 'source', 'system', 'tool', 'platform']);

  return mapping;
}

// ── Main Component ──

interface CSVImportWizardProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  existingMetrics: MetricWithChildren[];
  teamId: string | null;
  onComplete: () => void;
}

export function CSVImportWizard({
  open, onOpenChange, existingMetrics, teamId, onComplete,
}: CSVImportWizardProps) {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<WizardStep>('upload');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>(DEFAULT_MAPPING);
  const [suggestions, setSuggestions] = useState<MappedSuggestion[]>([]);
  const [importProgress, setImportProgress] = useState(0);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [importStats, setImportStats] = useState({ created: 0, total: 0 });
  const [fileName, setFileName] = useState('');

  // ── Step 1: Upload ──

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.csv') && !file.name.endsWith('.tsv') && !file.name.endsWith('.txt')) {
      toast({ title: 'Invalid file', description: 'Please upload a CSV file.', variant: 'destructive' });
      return;
    }

    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      const { headers: h, rows: r } = parseCSV(text);
      if (h.length === 0 || r.length === 0) {
        toast({ title: 'Empty file', description: 'No data rows found.', variant: 'destructive' });
        return;
      }
      setHeaders(h);
      setRawRows(r);
      const autoMap = autoMapColumns(h);
      setMapping(autoMap);
      setStep('map');
    };
    reader.readAsText(file);
  }, []);

  // ── Step 2: Map columns → Step 3: Run similarity ──

  const handleMapAndAnalyze = useCallback(() => {
    if (!mapping.name) {
      toast({ title: 'Name column required', description: 'Please map at least the Metric Name column.', variant: 'destructive' });
      return;
    }

    const nameIdx = headers.indexOf(mapping.name);
    const defIdx = mapping.definition ? headers.indexOf(mapping.definition) : -1;
    const domIdx = mapping.domain ? headers.indexOf(mapping.domain) : -1;
    const formulaIdx = mapping.formula ? headers.indexOf(mapping.formula) : -1;
    const grainIdx = mapping.grain ? headers.indexOf(mapping.grain) : -1;
    const tsIdx = mapping.time_scope ? headers.indexOf(mapping.time_scope) : -1;
    const sysIdx = mapping.source_system ? headers.indexOf(mapping.source_system) : -1;

    const parsed: CSVRow[] = rawRows
      .map(row => ({
        name: (row[nameIdx] || '').trim(),
        definition: defIdx >= 0 ? (row[defIdx] || '').trim() : '',
        domain: domIdx >= 0 ? (row[domIdx] || '').trim() : '',
        formula: formulaIdx >= 0 ? (row[formulaIdx] || '').trim() : '',
        grain: grainIdx >= 0 ? (row[grainIdx] || '').trim() : '',
        time_scope: tsIdx >= 0 ? (row[tsIdx] || '').trim() : '',
        source_system: sysIdx >= 0 ? (row[sysIdx] || '').trim() : 'CSV Import',
      }))
      .filter(r => r.name.length > 0);

    if (parsed.length === 0) {
      toast({ title: 'No valid rows', description: 'No rows had a valid metric name.', variant: 'destructive' });
      return;
    }

    // Build canonical inputs for similarity engine
    const canonicals: CanonicalInput[] = existingMetrics.map(m => ({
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

    // Run similarity for each row
    const results: MappedSuggestion[] = parsed.map((row, i) => {
      const input: SuggestionInput = {
        id: `csv-${i}`,
        suggested_name: row.name,
        suggested_definition: row.definition,
        suggested_formula: row.formula || null,
        suggested_grain: row.grain || null,
        suggested_time_scope: row.time_scope || null,
        suggested_date_field: null,
        source_system: row.source_system,
      };

      const similarity = computeSuggestionSimilarity(input, canonicals);

      return {
        row,
        similarity,
        decision: similarity.recommended_action === 'NewCanonical' ? 'accept' : null,
      };
    });

    setSuggestions(results);
    setStep('review');
  }, [headers, rawRows, mapping, existingMetrics]);

  // ── Step 4: Import ──

  const handleImport = useCallback(async () => {
    if (!teamId || !user) return;

    const toImport = suggestions.filter(s =>
      s.decision === 'accept' ||
      (s.similarity.recommended_action === 'NewCanonical' && s.decision !== 'skip')
    );

    if (toImport.length === 0) {
      toast({ title: 'Nothing to import', variant: 'destructive' });
      return;
    }

    setStep('importing');
    setImportProgress(0);

    try {
      // 1. Create import session
      const { data: session, error: sessErr } = await (supabase as any)
        .from('metric_import_sessions')
        .insert({
          team_id: teamId,
          created_by_user_id: user.id,
          tool_context: `CSV Import: ${fileName}`,
          status: 'Running',
        })
        .select()
        .single();

      if (sessErr) throw sessErr;
      setSessionId(session.id);

      // 2. Create suggestion rows for ALL parsed metrics (not just accepted)
      const allSuggestionInserts = suggestions.map(s => ({
        session_id: session.id,
        source_system: s.row.source_system || 'CSV Import',
        source_object_type: 'csv_row',
        suggested_name: s.row.name,
        suggested_definition: s.row.definition || '',
        suggested_formula: s.row.formula || null,
        suggested_grain: s.row.grain || null,
        suggested_time_scope: s.row.time_scope || null,
        suggested_topic: s.row.domain || null,
        similarity_breakdown: s.similarity.similarity_breakdown,
        recommended_action: s.similarity.recommended_action,
        recommended_canonical_id: s.similarity.recommended_canonical_id,
        cluster_id: s.similarity.cluster_id,
        status: s.decision === 'skip' ? 'Dismissed' : 
                s.decision === 'accept' ? 'Accepted' : 'New',
        ignore: s.decision === 'skip',
        known_metric_candidate_ids: s.similarity.top_candidates.length > 0
          ? s.similarity.top_candidates.map(c => c.canonical_id)
          : null,
      }));

      setImportProgress(20);

      // Insert in batches of 50
      const BATCH_SIZE = 50;
      for (let i = 0; i < allSuggestionInserts.length; i += BATCH_SIZE) {
        const batch = allSuggestionInserts.slice(i, i + BATCH_SIZE);
        const { error: sugErr } = await (supabase as any)
          .from('metric_suggestions')
          .insert(batch);
        if (sugErr) throw sugErr;

        const progress = 20 + Math.round(((i + batch.length) / allSuggestionInserts.length) * 60);
        setImportProgress(progress);
      }

      setImportProgress(80);

      // 3. Mark session as completed
      await (supabase as any)
        .from('metric_import_sessions')
        .update({ status: 'Completed' })
        .eq('id', session.id);

      setImportProgress(100);
      setImportStats({ created: allSuggestionInserts.length, total: suggestions.length });
      setStep('done');

    } catch (err: any) {
      console.error('CSV import error:', err);
      toast({ title: 'Import failed', description: err.message, variant: 'destructive' });

      // Mark session as failed
      if (sessionId) {
        await (supabase as any)
          .from('metric_import_sessions')
          .update({ status: 'Failed' })
          .eq('id', sessionId);
      }
      setStep('review');
    }
  }, [suggestions, teamId, user, fileName, sessionId]);

  // ── Categorized suggestions ──

  const categorized = useMemo(() => {
    const newMetrics: (MappedSuggestion & { index: number })[] = [];
    const matches: (MappedSuggestion & { index: number })[] = [];
    const conflicts: (MappedSuggestion & { index: number })[] = [];

    suggestions.forEach((s, i) => {
      const item = { ...s, index: i };
      if (s.similarity.recommended_action === 'NewCanonical') newMetrics.push(item);
      else if (s.similarity.recommended_action === 'Conflict') conflicts.push(item);
      else matches.push(item);
    });

    return { newMetrics, matches, conflicts };
  }, [suggestions]);

  const acceptedCount = suggestions.filter(s => s.decision === 'accept').length;
  const skippedCount = suggestions.filter(s => s.decision === 'skip').length;
  const unresolvedCount = suggestions.filter(s => 
    s.decision === null && s.similarity.recommended_action !== 'NewCanonical'
  ).length;

  // ── Handlers ──

  const setDecision = (index: number, decision: 'accept' | 'skip') => {
    setSuggestions(prev => prev.map((s, i) =>
      i === index ? { ...s, decision: s.decision === decision ? null : decision } : s
    ));
  };

  const handleClose = () => {
    if (step === 'done') onComplete();
    setStep('upload');
    setHeaders([]);
    setRawRows([]);
    setMapping(DEFAULT_MAPPING);
    setSuggestions([]);
    setImportProgress(0);
    setSessionId(null);
    setFileName('');
    onOpenChange(false);
  };

  // ── Render ──

  return (
    <Dialog open={open} onOpenChange={step === 'importing' ? undefined : handleClose}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            CSV Import Wizard
          </DialogTitle>
          <DialogDescription>
            {step === 'upload' && 'Upload a CSV file with metric data.'}
            {step === 'map' && 'Map your CSV columns to metric fields.'}
            {step === 'review' && 'Review similarity matches and decide what to import.'}
            {step === 'importing' && 'Creating import session and suggestions…'}
            {step === 'done' && 'Import complete!'}
          </DialogDescription>
        </DialogHeader>

        {/* Step indicator */}
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          {['Upload', 'Map Columns', 'Review & Reconcile', 'Done'].map((label, i) => {
            const stepIdx = ['upload', 'map', 'review', 'done'].indexOf(step);
            const isActive = i <= (step === 'importing' ? 2 : stepIdx);
            return (
              <div key={label} className="flex items-center gap-1">
                {i > 0 && <div className={cn('w-6 h-px', isActive ? 'bg-primary' : 'bg-border')} />}
                <div className={cn(
                  'flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium',
                  isActive ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'
                )}>
                  {i + 1}. {label}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Upload Step ── */}
        {step === 'upload' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-8">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.tsv,.txt"
              onChange={handleFileSelect}
              className="hidden"
            />
            <div
              className="border-2 border-dashed rounded-xl p-12 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors w-full"
              onClick={() => fileInputRef.current?.click()}
            >
              <FileUp className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="font-medium text-foreground">Drop your CSV file here or click to browse</p>
              <p className="text-sm text-muted-foreground mt-1">
                Supports .csv files with metric names, definitions, domains, formulas
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              Expected columns: <code className="bg-muted px-1 rounded">name, definition, domain, formula, grain, time_scope, source_system</code>
            </p>
          </div>
        )}

        {/* ── Map Columns Step ── */}
        {step === 'map' && (
          <div className="space-y-4 flex-1 min-h-0 overflow-auto">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">{rawRows.length}</strong> rows found in <strong className="text-foreground">{fileName}</strong>
              </p>
              <Badge variant="outline">{headers.length} columns</Badge>
            </div>

            <div className="grid gap-3">
              {MAPPING_FIELDS.map(field => (
                <div key={field.key} className="flex items-center gap-3">
                  <label className="text-sm font-medium w-36 shrink-0">
                    {field.label}
                    {field.required && <span className="text-destructive ml-0.5">*</span>}
                  </label>
                  <Select
                    value={mapping[field.key] || '__none__'}
                    onValueChange={v => setMapping(prev => ({ ...prev, [field.key]: v === '__none__' ? '' : v }))}
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="— Not mapped —" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="__none__">— Not mapped —</SelectItem>
                      {headers.map(h => (
                        <SelectItem key={h} value={h}>{h}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
            </div>

            {/* Preview */}
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-1">Preview (first 3 rows)</p>
              <ScrollArea className="h-32 border rounded-md">
                <Table>
                  <TableHeader>
                    <TableRow>
                      {headers.map(h => (
                        <TableHead key={h} className="text-xs whitespace-nowrap">{h}</TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rawRows.slice(0, 3).map((row, i) => (
                      <TableRow key={i}>
                        {row.map((cell, j) => (
                          <TableCell key={j} className="text-xs py-1 max-w-32 truncate">{cell || '—'}</TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </div>
          </div>
        )}

        {/* ── Review Step ── */}
        {step === 'review' && (
          <div className="space-y-3 flex-1 min-h-0 flex flex-col">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Analyzed <strong className="text-foreground">{suggestions.length}</strong> metrics against{' '}
                <strong className="text-foreground">{existingMetrics.length}</strong> existing canonicals.
              </p>
              <div className="flex items-center gap-2">
                {unresolvedCount > 0 && (
                  <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-300">
                    {unresolvedCount} need review
                  </Badge>
                )}
                <Badge variant="outline">{acceptedCount} to create</Badge>
              </div>
            </div>

            <ScrollArea className="flex-1 min-h-0">
              <div className="space-y-3 pr-2">
                {/* New metrics */}
                <CategorySection
                  title="New Metrics"
                  icon={<Plus className="h-4 w-4 text-primary" />}
                  count={categorized.newMetrics.length}
                  description="No existing match — will be created as new canonicals."
                  bgClass="bg-primary/5 border-primary/20"
                  defaultOpen
                >
                  {categorized.newMetrics.map(s => (
                    <SuggestionRow
                      key={s.index}
                      suggestion={s}
                      onAccept={() => setDecision(s.index, 'accept')}
                      onSkip={() => setDecision(s.index, 'skip')}
                      showMatch={false}
                    />
                  ))}
                </CategorySection>

                {/* Potential matches */}
                {categorized.matches.length > 0 && (
                  <CategorySection
                    title="Potential Matches"
                    icon={<ShieldAlert className="h-4 w-4 text-amber-600 dark:text-amber-400" />}
                    count={categorized.matches.length}
                    description="Similar to existing metrics — review in Suggestions Inbox after import."
                    bgClass="bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-800"
                    defaultOpen
                  >
                    {categorized.matches.map(s => (
                      <SuggestionRow
                        key={s.index}
                        suggestion={s}
                        onAccept={() => setDecision(s.index, 'accept')}
                        onSkip={() => setDecision(s.index, 'skip')}
                        showMatch
                        existingMetrics={existingMetrics}
                      />
                    ))}
                  </CategorySection>
                )}

                {/* Conflicts */}
                {categorized.conflicts.length > 0 && (
                  <CategorySection
                    title="Conflicts"
                    icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
                    count={categorized.conflicts.length}
                    description="Name matches but meaning differs — needs review."
                    bgClass="bg-destructive/5 border-destructive/20"
                    defaultOpen={false}
                  >
                    {categorized.conflicts.map(s => (
                      <SuggestionRow
                        key={s.index}
                        suggestion={s}
                        onAccept={() => setDecision(s.index, 'accept')}
                        onSkip={() => setDecision(s.index, 'skip')}
                        showMatch
                        existingMetrics={existingMetrics}
                      />
                    ))}
                  </CategorySection>
                )}
              </div>
            </ScrollArea>
          </div>
        )}

        {/* ── Importing Step ── */}
        {step === 'importing' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-8">
            <Loader2 className="h-8 w-8 text-primary animate-spin" />
            <p className="font-medium text-foreground">Creating import session…</p>
            <Progress value={importProgress} className="w-64" />
            <p className="text-xs text-muted-foreground">{importProgress}% complete</p>
          </div>
        )}

        {/* ── Done Step ── */}
        {step === 'done' && (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 py-8">
            <CheckCircle2 className="h-12 w-12 text-primary" />
            <div className="text-center">
              <p className="font-bold text-lg text-foreground">Import Complete!</p>
              <p className="text-sm text-muted-foreground mt-1">
                Created <strong>{importStats.created}</strong> suggestions from <strong>{importStats.total}</strong> rows.
              </p>
            </div>
            <p className="text-xs text-muted-foreground text-center max-w-sm">
              Head to the <strong>Suggestions</strong> tab to review matches and reconcile metrics.
              New canonicals with no matches have been auto-accepted.
            </p>
          </div>
        )}

        {/* ── Footer ── */}
        <DialogFooter>
          {step === 'upload' && (
            <Button variant="outline" onClick={handleClose}>Cancel</Button>
          )}
          {step === 'map' && (
            <>
              <Button variant="outline" onClick={() => setStep('upload')}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />Back
              </Button>
              <Button onClick={handleMapAndAnalyze} disabled={!mapping.name}>
                Analyze & Match
                <ArrowRight className="h-4 w-4 ml-1.5" />
              </Button>
            </>
          )}
          {step === 'review' && (
            <>
              <Button variant="outline" onClick={() => setStep('map')}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />Back
              </Button>
              <Button onClick={handleImport}>
                <Upload className="h-4 w-4 mr-1.5" />
                Import {suggestions.length} as Suggestions
              </Button>
            </>
          )}
          {step === 'done' && (
            <Button onClick={handleClose}>
              Close & Review Suggestions
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Sub-components ──

function CategorySection({
  title, icon, count, description, bgClass, defaultOpen, children,
}: {
  title: string; icon: React.ReactNode; count: number;
  description: string; bgClass: string; defaultOpen: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (count === 0) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button className={cn(
          'w-full flex items-center gap-2 p-3 rounded-lg border transition-colors text-left',
          bgClass, 'hover:opacity-90'
        )}>
          {open ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
          {icon}
          <span className="font-medium text-sm">{title}</span>
          <Badge variant="secondary" className="text-[10px]">{count}</Badge>
          <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">{description}</span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-1">
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Metric Name</TableHead>
                <TableHead>Definition</TableHead>
                <TableHead>Recommendation</TableHead>
                <TableHead className="w-32">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>{children}</TableBody>
          </Table>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function SuggestionRow({
  suggestion, onAccept, onSkip, showMatch, existingMetrics,
}: {
  suggestion: MappedSuggestion & { index: number };
  onAccept: () => void;
  onSkip: () => void;
  showMatch: boolean;
  existingMetrics?: MetricWithChildren[];
}) {
  const { row, similarity, decision } = suggestion;
  const action = ACTION_CONFIG[similarity.recommended_action] || ACTION_CONFIG.Defer;
  const ActionIcon = action.icon;

  const matchedCanonical = showMatch && similarity.recommended_canonical_id && existingMetrics
    ? existingMetrics.find(m => m.id === similarity.recommended_canonical_id)
    : null;

  return (
    <TableRow className={cn(decision === 'skip' && 'opacity-50')}>
      <TableCell>
        <div>
          <span className="text-sm font-medium">{row.name}</span>
          {row.domain && <span className="text-[10px] text-muted-foreground ml-2">{row.domain}</span>}
        </div>
      </TableCell>
      <TableCell className="text-xs max-w-40 truncate text-muted-foreground">
        {row.definition || '—'}
      </TableCell>
      <TableCell>
        <div className="space-y-1">
          <Badge variant="secondary" className={cn('text-[10px] gap-1', action.color)}>
            <ActionIcon className="h-3 w-3" />
            {action.label}
          </Badge>
          {matchedCanonical && (
            <div className="flex items-center gap-1">
              <Link2 className="h-3 w-3 text-muted-foreground" />
              <span className="text-[10px] text-muted-foreground">{matchedCanonical.canonical_name}</span>
              <Badge variant="outline" className="text-[9px]">{similarity.similarity_score}%</Badge>
            </div>
          )}
          {!matchedCanonical && similarity.top_candidates.length > 0 && similarity.similarity_score > 0 && (
            <span className="text-[10px] text-muted-foreground">Score: {similarity.similarity_score}%</span>
          )}
        </div>
      </TableCell>
      <TableCell>
        <div className="flex gap-1">
          <Button
            variant={decision === 'accept' ? 'default' : 'outline'}
            size="sm"
            className="h-6 text-[10px] px-2"
            onClick={onAccept}
          >
            <CheckCircle2 className="h-3 w-3 mr-0.5" />
            Accept
          </Button>
          <Button
            variant={decision === 'skip' ? 'secondary' : 'ghost'}
            size="sm"
            className="h-6 text-[10px] px-2"
            onClick={onSkip}
          >
            Skip
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}
