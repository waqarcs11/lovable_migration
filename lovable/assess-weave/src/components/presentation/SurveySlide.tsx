import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ClipboardList, BarChart3, Target, MessageSquare, ChevronLeft, Info, Users } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface SurveySlideData {
  id: string;
  title: string;
  totalResponses: number;
  questionAnalytics: {
    questionId: string;
    questionText: string;
    questionType: string;
    average?: number;
    distribution?: Record<string, number>;
    count: number;
    aiSummary?: {
      summary: string;
      themes: { theme: string; count: number; percentage: number }[];
      insights: string[];
    };
    textResponses?: {
      text: string;
      respondentName?: string;
      lineOfBusiness?: string;
    }[];
  }[];
  responsesByLOB?: Record<string, number>;
}

interface SurveySlideProps {
  surveyData: SurveySlideData;
  primaryColor: string;
}

function ResponsesByLOBCard({ responsesByLOB, primaryColor, totalResponses }: { responsesByLOB: Record<string, number>; primaryColor: string; totalResponses: number }) {
  const sorted = Object.entries(responsesByLOB).sort(([, a], [, b]) => b - a);
  return (
    <Card style={{ borderTopColor: primaryColor, borderTopWidth: '3px' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2 text-card-foreground">
          <Users className="h-4 w-4" style={{ color: primaryColor }} />
          Responses by Line of Business
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {sorted.map(([lob, count]) => {
            const pct = Math.round((count / totalResponses) * 100);
            return (
              <div key={lob}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs truncate max-w-[60%] text-card-foreground">{lob}</span>
                  <span className="text-xs text-muted-foreground">{count} ({pct}%)</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${primaryColor}20` }}>
                  <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: primaryColor }} />
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function TextQuestionCard({ qa, idx, primaryColor }: { qa: SurveySlideData['questionAnalytics'][0]; idx: number; primaryColor: string }) {
  const [showResponses, setShowResponses] = useState(false);

  return (
    <Card style={{ borderTopColor: primaryColor, borderTopWidth: '3px' }}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium line-clamp-2 text-card-foreground">
          Q{idx + 1}. {qa.questionText}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {showResponses ? (
          <div>
            <button
              onClick={() => setShowResponses(false)}
              className="flex items-center gap-1 text-xs mb-3 hover:underline"
              style={{ color: primaryColor }}
            >
              <ChevronLeft className="h-3 w-3" />
              Back to themes
            </button>
            <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
              {(qa.textResponses || []).map((r, rIdx) => (
                <div key={rIdx} className="border-l-2 pl-3 py-1" style={{ borderColor: primaryColor }}>
                  <p className="text-xs text-card-foreground leading-relaxed line-clamp-2">"{r.text}"</p>
                  <div className="flex items-center gap-2 mt-1">
                    {r.respondentName && (
                      <span className="text-[10px] text-muted-foreground font-medium">{r.respondentName}</span>
                    )}
                    {r.lineOfBusiness && (
                      <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4" style={{ borderColor: `${primaryColor}60`, color: primaryColor }}>
                        {r.lineOfBusiness}
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
              {(!qa.textResponses || qa.textResponses.length === 0) && (
                <p className="text-xs text-muted-foreground italic">No text responses</p>
              )}
            </div>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowResponses(true)}
                  className="shrink-0 rounded p-1 hover:bg-muted/50 transition-colors"
                  title="View individual responses"
                >
                  <MessageSquare className="h-4 w-4" style={{ color: primaryColor }} />
                </button>
                {qa.aiSummary?.insights && qa.aiSummary.insights.length > 0 && (
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button className="shrink-0 rounded p-1 hover:bg-muted/50 transition-colors">
                          <Info className="h-4 w-4" style={{ color: primaryColor }} />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-xs">
                        <p className="font-semibold text-xs mb-1">Key Insights</p>
                        <ul className="text-xs space-y-1 list-disc pl-3">
                          {qa.aiSummary.insights.map((insight, i) => (
                            <li key={i}>{insight}</li>
                          ))}
                        </ul>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                )}
              </div>
              <span className="text-xs text-muted-foreground">{qa.count} responses</span>
            </div>
            {qa.aiSummary && qa.aiSummary.themes.length > 0 ? (
              <div className="space-y-2">
                {qa.aiSummary.themes.slice(0, 3).map((theme, tIdx) => (
                  <div key={tIdx}>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-medium text-card-foreground truncate max-w-[60%]">{theme.theme}</span>
                      <span className="text-xs text-muted-foreground">{Math.round(theme.percentage)}%</span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${primaryColor}20` }}>
                      <div className="h-full rounded-full" style={{ width: `${theme.percentage}%`, backgroundColor: primaryColor }} />
                    </div>
                  </div>
                ))}
                {qa.aiSummary.themes.length > 3 && (
                  <div>
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs text-muted-foreground italic">Other</span>
                      <span className="text-xs text-muted-foreground">
                        {Math.round(qa.aiSummary.themes.slice(3).reduce((sum, t) => sum + t.percentage, 0))}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${primaryColor}20` }}>
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${qa.aiSummary.themes.slice(3).reduce((sum, t) => sum + t.percentage, 0)}%`,
                          backgroundColor: `${primaryColor}80`
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground italic text-center py-2">AI summary not yet generated</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function SurveySlide({ surveyData, primaryColor }: SurveySlideProps) {
  return (
    <div className="min-h-full p-8 md:p-12 lg:p-16">
      <Badge
        className="mb-6 text-sm font-semibold px-4 py-1.5"
        style={{
          backgroundColor: `${primaryColor}20`,
          color: primaryColor,
          borderColor: primaryColor
        }}
        variant="outline"
      >
        <ClipboardList className="h-3 w-3 mr-1" />
        SURVEY RESULTS
      </Badge>

      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight text-foreground">
        {surveyData.title}
      </h1>

      <div className="flex items-center gap-6 mb-10">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5" style={{ color: primaryColor }} />
          <span className="text-xl font-semibold text-foreground">{surveyData.totalResponses}</span>
          <span className="text-muted-foreground">responses</span>
        </div>
        <div className="flex items-center gap-2">
          <Target className="h-5 w-5" style={{ color: primaryColor }} />
          <span className="text-xl font-semibold text-foreground">{surveyData.questionAnalytics.length}</span>
          <span className="text-muted-foreground">questions</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Responses by LOB tile */}
        {surveyData.responsesByLOB && Object.keys(surveyData.responsesByLOB).length > 0 && (
          <ResponsesByLOBCard
            responsesByLOB={surveyData.responsesByLOB}
            primaryColor={primaryColor}
            totalResponses={surveyData.totalResponses}
          />
        )}

        {surveyData.questionAnalytics.slice(0, 6).map((qa, idx) => {
          // Text questions get their own component
          if (qa.questionType === 'short_answer' || qa.questionType === 'long_answer') {
            return <TextQuestionCard key={idx} qa={qa} idx={idx} primaryColor={primaryColor} />;
          }

          return (
            <Card key={idx} style={{ borderTopColor: primaryColor, borderTopWidth: '3px' }}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium line-clamp-2 text-card-foreground">
                  Q{idx + 1}. {qa.questionText}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {/* Rating / Linear Scale */}
                {(qa.questionType === 'rating' || qa.questionType === 'linear_scale') && qa.average !== undefined && (
                  <div className="text-center">
                    <div className="text-4xl font-bold" style={{ color: primaryColor }}>
                      {qa.average.toFixed(1)}
                    </div>
                    <div className="text-sm text-muted-foreground">Average rating</div>
                    {qa.distribution && (
                      <div className="flex items-end justify-center gap-1 h-12 mt-4">
                        {Object.entries(qa.distribution).sort(([a], [b]) => Number(a) - Number(b)).map(([value, count]) => {
                          const maxCount = Math.max(...Object.values(qa.distribution!));
                          const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                          return (
                            <div key={value} className="flex flex-col items-center gap-1 w-8">
                              <div
                                className="w-full rounded-t"
                                style={{
                                  height: `${height}%`,
                                  minHeight: count > 0 ? '4px' : '0',
                                  backgroundColor: primaryColor
                                }}
                              />
                              <span className="text-xs text-muted-foreground">{value}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Multiple Choice / Dropdown / Checkboxes */}
                {(qa.questionType === 'multiple_choice' || qa.questionType === 'dropdown' || qa.questionType === 'checkboxes') && qa.distribution && (
                  <div className="space-y-2">
                    {Object.entries(qa.distribution).sort(([, a], [, b]) => b - a).slice(0, 4).map(([option, count]) => {
                      const total = qa.count || 1;
                      const pct = Math.round((count / total) * 100);
                      return (
                        <div key={option}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-xs truncate max-w-[60%] text-card-foreground">{option}</span>
                            <span className="text-xs text-muted-foreground">{pct}%</span>
                          </div>
                          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: `${primaryColor}20` }}>
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: primaryColor }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Date responses */}
                {qa.questionType === 'date' && (
                  <div className="text-center py-4">
                    <div className="text-2xl font-bold" style={{ color: primaryColor }}>{qa.count}</div>
                    <div className="text-sm text-muted-foreground">date responses</div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {surveyData.questionAnalytics.length > 6 && (
        <p className="text-center mt-6 text-muted-foreground">
          +{surveyData.questionAnalytics.length - 6} more questions
        </p>
      )}
    </div>
  );
}
