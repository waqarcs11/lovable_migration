import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import {
  Collapsible, CollapsibleContent, CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
  Sparkles, Upload, Clipboard, AlertTriangle, CheckCircle2, Link2, Plus,
  ChevronDown, ChevronRight, GitBranch, Tag, ShieldAlert, ArrowRight,
} from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import type { MetricWithChildren } from '@/hooks/useMetrics';
import {
  nameSimilarity,
  definitionSimilarity,
} from '@/utils/metricSimilarity';

interface ParsedMetric {
  name: string;
  definition: string;
  domain: string;
  formula: string | null;
  confidence: 'high' | 'medium' | 'low';
}

interface MatchResult {
  parsed: ParsedMetric;
  category: 'new' | 'potential_match' | 'exists';
  bestMatch: {
    metric: MetricWithChildren;
    nameScore: number;
    defScore: number;
    overallScore: number;
    reasons: string[];
  } | null;
  selected: boolean;
  /** For potential matches: user decision */
  decision: 'import_new' | 'add_variant' | 'add_alias' | 'skip' | null;
}

interface SmartImportDialogProps {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  existingMetrics: MetricWithChildren[];
  onImport: (rows: Array<{ canonical_name: string; business_definition?: string; domain?: string }>) => void;
  onAddVariant?: (metricId: string, data: any) => void;
  onAddAlias?: (aliasData: any, metricId: string) => void;
}

/** Lightweight similarity check for import matching */
function matchAgainstExisting(
  parsed: ParsedMetric,
  existing: MetricWithChildren[]
): MatchResult['bestMatch'] {
  if (existing.length === 0) return null;

  let bestMatch: MatchResult['bestMatch'] = null;

  for (const metric of existing) {
    const nScore = nameSimilarity(parsed.name, metric.canonical_name);
    const dScore = definitionSimilarity(
      parsed.definition,
      [metric.business_definition, metric.description].filter(Boolean).join(' ')
    );
    // Also check aliases
    let aliasNameBoost = 0;
    for (const ma of metric.aliases) {
      const aliasScore = nameSimilarity(parsed.name, ma.alias.alias_name);
      if (aliasScore > aliasNameBoost) aliasNameBoost = aliasScore;
    }
    const effectiveNameScore = Math.max(nScore, aliasNameBoost);
    const overallScore = Math.round(effectiveNameScore * 0.5 + dScore * 0.5);

    if (!bestMatch || overallScore > bestMatch.overallScore) {
      const reasons: string[] = [];
      if (effectiveNameScore >= 80) reasons.push(`Name closely matches "${metric.canonical_name}"`);
      else if (effectiveNameScore >= 50) reasons.push(`Name partially matches "${metric.canonical_name}"`);
      if (aliasNameBoost > nScore && aliasNameBoost >= 50) reasons.push('Matches an existing alias');
      if (dScore >= 60) reasons.push('Definitions are similar');

      bestMatch = {
        metric,
        nameScore: effectiveNameScore,
        defScore: dScore,
        overallScore,
        reasons,
      };
    }
  }

  return bestMatch;
}

function categorize(match: MatchResult['bestMatch']): MatchResult['category'] {
  if (!match || match.overallScore < 30) return 'new';
  if (match.overallScore >= 75) return 'exists';
  return 'potential_match';
}

const CONFIDENCE_COLORS: Record<string, string> = {
  high: 'bg-primary/10 text-primary',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  low: 'bg-destructive/10 text-destructive',
};

const CATEGORY_CONFIG = {
  new: {
    label: 'New Metrics',
    icon: Plus,
    color: 'text-primary',
    bgColor: 'bg-primary/5',
    borderColor: 'border-primary/20',
    description: 'No existing match found — ready to import as new canonicals.',
  },
  potential_match: {
    label: 'Potential Matches',
    icon: ShieldAlert,
    color: 'text-amber-600 dark:text-amber-400',
    bgColor: 'bg-amber-50 dark:bg-amber-900/10',
    borderColor: 'border-amber-200 dark:border-amber-800',
    description: 'Similar to existing metrics — decide how to handle each one.',
  },
  exists: {
    label: 'Already Exists',
    icon: CheckCircle2,
    color: 'text-muted-foreground',
    bgColor: 'bg-muted/30',
    borderColor: 'border-muted',
    description: 'High match to existing canonicals — likely duplicates.',
  },
} as const;

function MatchCategorySection({
  category,
  results,
  onToggle,
  onDecision,
}: {
  category: 'new' | 'potential_match' | 'exists';
  results: (MatchResult & { index: number })[];
  onToggle: (index: number) => void;
  onDecision: (index: number, decision: MatchResult['decision']) => void;
}) {
  const [open, setOpen] = useState(category !== 'exists');
  const config = CATEGORY_CONFIG[category];
  const Icon = config.icon;

  if (results.length === 0) return null;

  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <button className={cn(
          'w-full flex items-center gap-2 p-3 rounded-lg border transition-colors text-left',
          config.bgColor, config.borderColor, 'hover:opacity-90'
        )}>
          {open ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />}
          <Icon className={cn('h-4 w-4 shrink-0', config.color)} />
          <span className={cn('font-medium text-sm', config.color)}>{config.label}</span>
          <Badge variant="secondary" className="ml-1 text-[10px]">{results.length}</Badge>
          <span className="text-xs text-muted-foreground ml-2 hidden sm:inline">{config.description}</span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent className="mt-1">
        <div className="border rounded-md overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                {category !== 'potential_match' && <TableHead className="w-10" />}
                <TableHead>Metric Name</TableHead>
                <TableHead>Definition</TableHead>
                {category !== 'new' && <TableHead>Existing Match</TableHead>}
                {category === 'potential_match' && <TableHead>Action</TableHead>}
                <TableHead className="w-20">Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map(r => (
                <MatchRow
                  key={r.index}
                  result={r}
                  category={category}
                  onToggle={() => onToggle(r.index)}
                  onDecision={(d) => onDecision(r.index, d)}
                />
              ))}
            </TableBody>
          </Table>
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}

function MatchRow({
  result, category, onToggle, onDecision,
}: {
  result: MatchResult & { index: number };
  category: 'new' | 'potential_match' | 'exists';
  onToggle: () => void;
  onDecision: (d: MatchResult['decision']) => void;
}) {
  const { parsed, bestMatch, selected, decision } = result;

  return (
    <TableRow className={cn(
      category === 'exists' && 'opacity-60',
      category === 'new' && !selected && 'opacity-50',
    )}>
      {category !== 'potential_match' && (
        <TableCell>
          <Checkbox
            checked={category === 'new' ? selected : false}
            onCheckedChange={onToggle}
            disabled={category === 'exists'}
          />
        </TableCell>
      )}
      <TableCell>
        <span className="font-medium text-sm">{parsed.name}</span>
        {parsed.domain && (
          <span className="text-[10px] text-muted-foreground ml-2">{parsed.domain}</span>
        )}
      </TableCell>
      <TableCell className="text-xs max-w-40 truncate text-muted-foreground">
        {parsed.definition || '—'}
      </TableCell>
      {category !== 'new' && (
        <TableCell>
          {bestMatch && (
            <div className="space-y-1">
              <div className="flex items-center gap-1.5">
                <Link2 className="h-3 w-3 text-muted-foreground shrink-0" />
                <span className="text-xs font-medium">{bestMatch.metric.canonical_name}</span>
                <Badge variant="outline" className="text-[9px]">{bestMatch.overallScore}%</Badge>
              </div>
              {bestMatch.reasons.length > 0 && (
                <p className="text-[10px] text-muted-foreground leading-tight">
                  {bestMatch.reasons[0]}
                </p>
              )}
            </div>
          )}
        </TableCell>
      )}
      {category === 'potential_match' && (
        <TableCell>
          <div className="flex flex-wrap gap-1">
            <Button
              variant={decision === 'import_new' ? 'default' : 'outline'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onDecision('import_new')}
            >
              <Plus className="h-3 w-3 mr-0.5" />New
            </Button>
            <Button
              variant={decision === 'add_variant' ? 'default' : 'outline'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onDecision('add_variant')}
            >
              <GitBranch className="h-3 w-3 mr-0.5" />Variant
            </Button>
            <Button
              variant={decision === 'add_alias' ? 'default' : 'outline'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onDecision('add_alias')}
            >
              <Tag className="h-3 w-3 mr-0.5" />Alias
            </Button>
            <Button
              variant={decision === 'skip' ? 'secondary' : 'ghost'}
              size="sm"
              className="h-6 text-[10px] px-2"
              onClick={() => onDecision('skip')}
            >
              Skip
            </Button>
          </div>
        </TableCell>
      )}
      <TableCell>
        <Badge className={CONFIDENCE_COLORS[parsed.confidence]} variant="secondary">
          {parsed.confidence}
        </Badge>
      </TableCell>
    </TableRow>
  );
}

export function SmartImportDialog({
  open, onOpenChange, existingMetrics, onImport, onAddVariant, onAddAlias,
}: SmartImportDialogProps) {
  const [rawText, setRawText] = useState('');
  const [matchResults, setMatchResults] = useState<MatchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'input' | 'review'>('input');

  const handleAnalyze = async () => {
    if (!rawText.trim()) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('metrics-ai-parse', {
        body: { text: rawText },
      });

      if (error) throw error;

      const metrics: ParsedMetric[] = (data?.metrics || []).map((m: any) => ({
        name: m.name || '',
        definition: m.definition || '',
        domain: m.domain || '',
        formula: m.formula || null,
        confidence: m.confidence || 'medium',
      }));

      if (metrics.length === 0) {
        toast({ title: 'No metrics found', description: 'AI could not identify any metrics in the provided text.', variant: 'destructive' });
        setLoading(false);
        return;
      }

      // Run similarity matching against existing metrics
      const results: MatchResult[] = metrics.map(parsed => {
        const bestMatch = matchAgainstExisting(parsed, existingMetrics);
        const cat = categorize(bestMatch);
        return {
          parsed,
          category: cat,
          bestMatch: (cat === 'new') ? null : bestMatch,
          selected: cat === 'new',
          decision: cat === 'exists' ? 'skip' : null,
        };
      });

      setMatchResults(results);
      setStep('review');
    } catch (err: any) {
      console.error('AI parse error:', err);
      toast({ title: 'AI analysis failed', description: err.message || 'Could not parse metrics from text.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const toggleMetric = (index: number) => {
    setMatchResults(prev => prev.map((r, i) =>
      i === index ? { ...r, selected: !r.selected } : r
    ));
  };

  const setDecision = (index: number, decision: MatchResult['decision']) => {
    setMatchResults(prev => prev.map((r, i) =>
      i === index ? { ...r, decision: r.decision === decision ? null : decision } : r
    ));
  };

  const categorized = useMemo(() => {
    const newMetrics: (MatchResult & { index: number })[] = [];
    const potentialMatches: (MatchResult & { index: number })[] = [];
    const alreadyExists: (MatchResult & { index: number })[] = [];

    matchResults.forEach((r, i) => {
      const item = { ...r, index: i };
      if (r.category === 'new') newMetrics.push(item);
      else if (r.category === 'potential_match') potentialMatches.push(item);
      else alreadyExists.push(item);
    });

    return { newMetrics, potentialMatches, alreadyExists };
  }, [matchResults]);

  const handleImportAll = () => {
    // 1. Import new selected metrics
    const newToImport = matchResults
      .filter(r => r.category === 'new' && r.selected)
      .map(r => ({
        canonical_name: r.parsed.name,
        business_definition: r.parsed.definition || undefined,
        domain: r.parsed.domain || undefined,
      }));

    // 2. Handle potential matches with decisions
    const importAsNew = matchResults
      .filter(r => r.category === 'potential_match' && r.decision === 'import_new')
      .map(r => ({
        canonical_name: r.parsed.name,
        business_definition: r.parsed.definition || undefined,
        domain: r.parsed.domain || undefined,
      }));

    const allNewImports = [...newToImport, ...importAsNew];
    if (allNewImports.length > 0) {
      onImport(allNewImports);
    }

    // 3. Handle variant additions
    const variantAdds = matchResults.filter(
      r => r.category === 'potential_match' && r.decision === 'add_variant' && r.bestMatch
    );
    for (const r of variantAdds) {
      if (onAddVariant && r.bestMatch) {
        onAddVariant(r.bestMatch.metric.id, {
          metric_id: r.bestMatch.metric.id,
          variant_name: r.parsed.name,
          system_of_record: 'Smart Import',
          source_type: 'import',
          logic_expression: r.parsed.formula || null,
          logic_summary: r.parsed.definition || null,
        });
      }
    }

    // 4. Handle alias additions
    const aliasAdds = matchResults.filter(
      r => r.category === 'potential_match' && r.decision === 'add_alias' && r.bestMatch
    );
    for (const r of aliasAdds) {
      if (onAddAlias && r.bestMatch) {
        onAddAlias({
          alias_name: r.parsed.name,
          alias_type: 'Synonym',
        }, r.bestMatch.metric.id);
      }
    }

    const total = allNewImports.length + variantAdds.length + aliasAdds.length;
    const skipped = matchResults.filter(r =>
      r.category === 'exists' ||
      (r.category === 'potential_match' && (r.decision === 'skip' || !r.decision)) ||
      (r.category === 'new' && !r.selected)
    ).length;

    if (total > 0) {
      toast({
        title: `Imported ${total} items`,
        description: `${allNewImports.length} new, ${variantAdds.length} variants, ${aliasAdds.length} aliases${skipped > 0 ? `, ${skipped} skipped` : ''}.`,
      });
    } else {
      toast({ title: 'Nothing to import', description: 'Select items or choose actions for potential matches.', variant: 'destructive' });
      return;
    }

    handleClose();
  };

  const handleClose = () => {
    setRawText('');
    setMatchResults([]);
    setStep('input');
    setLoading(false);
    onOpenChange(false);
  };

  const actionableCount = useMemo(() => {
    const newSelected = matchResults.filter(r => r.category === 'new' && r.selected).length;
    const matchDecided = matchResults.filter(r => r.category === 'potential_match' && r.decision && r.decision !== 'skip').length;
    return newSelected + matchDecided;
  }, [matchResults]);

  const unresolvedMatches = categorized.potentialMatches.filter(r => !r.decision).length;

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-3xl max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" />
            Smart Import
          </DialogTitle>
          <DialogDescription>
            Paste any text — meeting notes, spreadsheet data, documentation — and AI will extract metrics, detect duplicates, and help you reconcile.
          </DialogDescription>
        </DialogHeader>

        {step === 'input' && (
          <div className="space-y-4 flex-1">
            <Textarea
              value={rawText}
              onChange={e => setRawText(e.target.value)}
              placeholder={`Paste anything here...\n\nExamples:\n• "We track Customer Lifetime Value (CLV) as total revenue per customer over 12 months"\n• "KPIs: Conversion Rate, Avg Order Value, Churn Rate, NPS"\n• Spreadsheet columns with metric names and definitions\n• Meeting notes mentioning metrics`}
              rows={12}
              className="font-mono text-sm"
            />
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clipboard className="h-3.5 w-3.5" />
              <span>Supports: metric lists, spreadsheet paste, meeting notes, documentation excerpts, formulas</span>
            </div>
            {existingMetrics.length > 0 && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-primary" />
                <span>Will check against <strong className="text-foreground">{existingMetrics.length}</strong> existing metrics for duplicates.</span>
              </div>
            )}
          </div>
        )}

        {step === 'review' && (
          <div className="space-y-3 flex-1 min-h-0 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                AI found <strong className="text-foreground">{matchResults.length}</strong> metrics.
                {existingMetrics.length > 0 && ' Matched against your glossary.'}
              </p>
              <div className="flex items-center gap-2">
                {unresolvedMatches > 0 && (
                  <Badge variant="outline" className="text-amber-600 dark:text-amber-400 border-amber-300">
                    {unresolvedMatches} need review
                  </Badge>
                )}
                <Badge variant="outline">{actionableCount} to import</Badge>
              </div>
            </div>

            <ScrollArea className="flex-1 min-h-0">
              <div className="space-y-3 pr-2">
                <MatchCategorySection
                  category="new"
                  results={categorized.newMetrics}
                  onToggle={toggleMetric}
                  onDecision={setDecision}
                />
                <MatchCategorySection
                  category="potential_match"
                  results={categorized.potentialMatches}
                  onToggle={toggleMetric}
                  onDecision={setDecision}
                />
                <MatchCategorySection
                  category="exists"
                  results={categorized.alreadyExists}
                  onToggle={toggleMetric}
                  onDecision={setDecision}
                />
              </div>
            </ScrollArea>
          </div>
        )}

        <DialogFooter>
          {step === 'input' ? (
            <>
              <Button variant="outline" onClick={handleClose}>Cancel</Button>
              <Button onClick={handleAnalyze} disabled={!rawText.trim() || loading}>
                {loading ? (
                  <>
                    <Sparkles className="h-4 w-4 mr-1.5 animate-spin" />
                    Analyzing…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 mr-1.5" />
                    Analyze with AI
                  </>
                )}
              </Button>
            </>
          ) : (
            <>
              <Button variant="outline" onClick={() => setStep('input')}>Back</Button>
              <Button onClick={handleImportAll} disabled={actionableCount === 0}>
                <ArrowRight className="h-4 w-4 mr-1.5" />
                Apply {actionableCount} Changes
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
