import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Sparkles, ChevronRight, ChevronLeft, Loader2, RefreshCw, Save, Check, MessageSquareText } from 'lucide-react';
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

interface TextResponseCardProps {
  questionText: string;
  questionNumber: number;
  responses: string[];
  questionId: string;
  surveyId: string;
  tenantId: string;
}

export function TextResponseCard({
  questionText,
  questionNumber,
  responses,
  questionId,
  surveyId,
  tenantId,
}: TextResponseCardProps) {
  const [showInsights, setShowInsights] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [summaryData, setSummaryData] = useState<AISummaryData | null>(null);
  const [savedData, setSavedData] = useState<AISummaryData | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const { user } = useAuth();

  // Load saved summary on mount
  useEffect(() => {
    if (!surveyId || !questionId) return;

    const loadSaved = async () => {
      const { data, error } = await supabase
        .from('survey_ai_summaries')
        .select('*')
        .eq('survey_id', surveyId)
        .eq('question_id', questionId)
        .maybeSingle();

      if (error) {
        console.error('Failed to load saved summary:', error);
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

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('survey-ai-summarize', {
        body: { question_text: questionText, responses },
      });

      if (error) throw new Error(error.message);
      if (data.error) throw new Error(data.error);

      const newData: AISummaryData = {
        summary: data.summary || '',
        themes: data.themes || [],
        insights: data.insights || [],
      };

      setSummaryData(newData);
      setHasUnsavedChanges(true);
      setShowInsights(true);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate summary';
      toast({ title: 'AI Summary Failed', description: message, variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (!summaryData || !user) return;
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('survey_ai_summaries')
        .upsert({
          survey_id: surveyId,
          question_id: questionId,
          tenant_id: tenantId,
          summary: summaryData.summary,
          themes: summaryData.themes as any,
          insights: summaryData.insights as any,
          generated_by: user.id,
        }, { onConflict: 'survey_id,question_id' });

      if (error) throw error;
      setSavedData(summaryData);
      setHasUnsavedChanges(false);
      toast({ title: 'Insights saved' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to save';
      toast({ title: 'Save Failed', description: message, variant: 'destructive' });
    } finally {
      setIsSaving(false);
    }
  };

  const hasSaved = !!savedData;

  return (
    <Card className="relative overflow-hidden border-t-4 border-t-primary min-h-[220px] flex flex-col">
      <div className="relative flex-1 flex flex-col">
        {/* Front: Stats view */}
        <div
          className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${
            showInsights ? 'opacity-0 absolute inset-0 pointer-events-none -translate-x-4' : 'opacity-100 translate-x-0'
          }`}
        >
          <div className="p-5 flex-1 flex flex-col">
            <p className="text-sm font-semibold leading-snug mb-auto">
              Q{questionNumber}. {questionText}
            </p>
            <div className="text-center mt-4">
              <p className="text-3xl font-bold text-primary">{responses.length}</p>
              <p className="text-sm text-muted-foreground">text responses</p>
            </div>
          </div>

          {/* Footer actions */}
          <div className="border-t px-3 py-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1.5 text-xs"
              onClick={handleGenerate}
              disabled={isLoading || responses.length < 2}
            >
              {isLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isLoading ? 'Analyzing...' : hasSaved ? 'Regenerate' : 'AI Insights'}
            </Button>

            {hasSaved && (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-xs"
                onClick={() => setShowInsights(true)}
              >
                View Insights
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>

        {/* Back: Insights view */}
        <div
          className={`flex-1 flex flex-col transition-all duration-300 ease-in-out ${
            showInsights ? 'opacity-100 translate-x-0' : 'opacity-0 absolute inset-0 pointer-events-none translate-x-4'
          }`}
        >
          <div className="p-4 flex-1 overflow-y-auto max-h-[260px]">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">AI Insights</span>
              {hasSaved && !hasUnsavedChanges && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                  <Check className="h-2.5 w-2.5 mr-0.5" />
                  Saved
                </Badge>
              )}
              {hasUnsavedChanges && (
                <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-primary text-primary">
                  Unsaved
                </Badge>
              )}
            </div>

            {summaryData ? (
              <div className="space-y-3">
                {/* Summary */}
                <p className="text-xs text-muted-foreground leading-relaxed">{summaryData.summary}</p>

                {/* Key themes as compact list */}
                {summaryData.themes.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Themes</p>
                    {summaryData.themes.slice(0, 4).map((theme, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-xs">
                        <Badge variant="secondary" className="text-[10px] px-1.5 py-0 shrink-0">
                          {theme.percentage.toFixed(0)}%
                        </Badge>
                        <span className="truncate">{theme.theme}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Insights as bullets */}
                {summaryData.insights.length > 0 && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Key Takeaways</p>
                    <ul className="space-y-1">
                      {summaryData.insights.slice(0, 3).map((insight, idx) => (
                        <li key={idx} className="text-xs flex items-start gap-1.5">
                          <span className="text-primary mt-0.5 shrink-0">•</span>
                          <span className="line-clamp-2">{insight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                <MessageSquareText className="h-8 w-8 mb-2" />
                <p className="text-xs">No insights generated yet</p>
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="border-t px-3 py-2 flex items-center justify-between">
            <Button
              variant="ghost"
              size="sm"
              className="gap-1 text-xs"
              onClick={() => setShowInsights(false)}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Stats
            </Button>

            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-xs"
                onClick={handleGenerate}
                disabled={isLoading}
              >
                {isLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                Regen
              </Button>
              {summaryData && hasUnsavedChanges && (
                <Button
                  size="sm"
                  className="gap-1 text-xs"
                  onClick={handleSave}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Save className="h-3.5 w-3.5" />
                  )}
                  Save
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}
