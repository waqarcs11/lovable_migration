import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Sparkles, ChevronDown, ChevronUp, Loader2, AlertCircle, Save, RefreshCw, Check } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/useAuth';

interface Theme {
  theme: string;
  count: number;
  percentage: number;
  examples?: string[];
}

interface AISummaryData {
  summary: string;
  themes: Theme[];
  insights: string[];
}

interface TextResponseAISummaryProps {
  questionText: string;
  responses: string[];
  questionId: string;
  surveyId: string;
  tenantId: string;
}

export function TextResponseAISummary({ questionText, responses, questionId, surveyId, tenantId }: TextResponseAISummaryProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [summaryData, setSummaryData] = useState<AISummaryData | null>(null);
  const [savedData, setSavedData] = useState<AISummaryData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { user } = useAuth();

  // Load saved summary on mount
  useEffect(() => {
    if (!surveyId || !questionId) return;

    const loadSaved = async () => {
      const { data, error: loadError } = await supabase
        .from('survey_ai_summaries')
        .select('*')
        .eq('survey_id', surveyId)
        .eq('question_id', questionId)
        .maybeSingle();

      if (loadError) {
        console.error('Failed to load saved summary:', loadError);
        return;
      }

      if (data) {
        const loaded: AISummaryData = {
          summary: data.summary,
          themes: (data.themes as unknown as Theme[]) || [],
          insights: (data.insights as unknown as string[]) || [],
        };
        setSavedData(loaded);
        setSummaryData(loaded);
      }
    };

    loadSaved();
  }, [surveyId, questionId]);

  const handleGenerateSummary = async () => {
    if (summaryData && !isLoading) {
      setIsOpen(!isOpen);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('survey-ai-summarize', {
        body: {
          question_text: questionText,
          responses: responses,
        },
      });

      if (fnError) throw new Error(fnError.message);
      if (data.error) throw new Error(data.error);

      const newData: AISummaryData = {
        summary: data.summary || '',
        themes: data.themes || [],
        insights: data.insights || [],
      };

      setSummaryData(newData);
      setHasUnsavedChanges(true);
      setIsOpen(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate summary';
      setError(message);
      toast({ title: 'AI Summary Failed', description: message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerate = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('survey-ai-summarize', {
        body: {
          question_text: questionText,
          responses: responses,
        },
      });

      if (fnError) throw new Error(fnError.message);
      if (data.error) throw new Error(data.error);

      const newData: AISummaryData = {
        summary: data.summary || '',
        themes: data.themes || [],
        insights: data.insights || [],
      };

      setSummaryData(newData);
      setHasUnsavedChanges(true);
      toast({ title: 'Summary regenerated', description: 'Review and save when ready.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to regenerate summary';
      setError(message);
      toast({ title: 'Regeneration Failed', description: message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!summaryData || !user) return;

    setIsSaving(true);
    try {
      const payload = {
        survey_id: surveyId,
        question_id: questionId,
        tenant_id: tenantId,
        summary: summaryData.summary,
        themes: summaryData.themes as any,
        insights: summaryData.insights as any,
        generated_by: user.id,
      };

      const { error: upsertError } = await supabase
        .from('survey_ai_summaries')
        .upsert(payload, { onConflict: 'survey_id,question_id' });

      if (upsertError) throw upsertError;

      setSavedData(summaryData);
      setHasUnsavedChanges(false);
      toast({ title: 'Insights saved', description: 'AI summary has been saved successfully.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save summary';
      toast({ title: 'Save Failed', description: message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  if (responses.length < 2) {
    return null;
  }

  const hasSaved = !!savedData;

  return (
    <div className="mb-4">
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <CollapsibleTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            onClick={handleGenerateSummary}
            disabled={isLoading}
            className="w-full justify-between border-dashed"
          >
            <span className="flex items-center gap-2">
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4 text-primary" />
              )}
              {isLoading
                ? 'Analyzing responses...'
                : summaryData
                  ? 'AI Summary'
                  : hasSaved
                    ? 'AI Summary (Saved)'
                    : 'Generate AI Summary'}
            </span>
            <span className="flex items-center gap-1">
              {hasSaved && !hasUnsavedChanges && (
                <Badge variant="secondary" className="text-xs">
                  <Check className="h-3 w-3 mr-1" />
                  Saved
                </Badge>
              )}
              {hasUnsavedChanges && (
                <Badge variant="outline" className="text-xs border-primary text-primary">
                  Unsaved
                </Badge>
              )}
              {summaryData && (isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />)}
            </span>
          </Button>
        </CollapsibleTrigger>

        <CollapsibleContent className="mt-3">
          {error && (
            <div className="flex items-center gap-2 p-3 bg-destructive/10 text-destructive rounded-lg text-sm">
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
              {error}
            </div>
          )}

          {summaryData && (
            <div className="space-y-4 p-4 bg-muted/50 rounded-lg border">
              {/* Action buttons */}
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleRegenerate}
                  disabled={isLoading}
                  className="gap-1"
                >
                  {isLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  Regenerate
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={isSaving || !hasUnsavedChanges}
                  className="gap-1"
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  {hasSaved ? 'Update' : 'Save'}
                </Button>
              </div>

              {/* Summary */}
              <div>
                <p className="text-sm font-medium mb-1 text-muted-foreground">Summary</p>
                <p className="text-sm">{summaryData.summary}</p>
              </div>

              {/* Themes */}
              {summaryData.themes.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2 text-muted-foreground">Key Themes</p>
                  <div className="space-y-2">
                    {summaryData.themes.map((theme, idx) => (
                      <div key={idx} className="flex items-start gap-2">
                        <Badge variant="secondary" className="shrink-0">
                          {theme.percentage.toFixed(0)}%
                        </Badge>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">{theme.theme}</p>
                          {theme.examples && theme.examples.length > 0 && (
                            <p className="text-xs text-muted-foreground mt-0.5 truncate">
                              e.g., "{theme.examples[0]}"
                            </p>
                          )}
                        </div>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {theme.count} mentions
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Insights */}
              {summaryData.insights.length > 0 && (
                <div>
                  <p className="text-sm font-medium mb-2 text-muted-foreground">Key Insights</p>
                  <ul className="space-y-1">
                    {summaryData.insights.map((insight, idx) => (
                      <li key={idx} className="text-sm flex items-start gap-2">
                        <span className="text-primary mt-1">•</span>
                        {insight}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
