import { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { 
  ArrowLeft, 
  BarChart3, 
  Users, 
  Download,
  Eye,
  Loader2,
  TrendingUp,
  ListChecks,
  Presentation,
  Trash2,
  Calendar,
  ClipboardList
} from 'lucide-react';
import { Survey, SurveyQuestion, SurveyResponse, SurveyAnswer, useSurveys } from '@/hooks/useSurveys';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import ReactApexChart from 'react-apexcharts';
import { ApexOptions } from 'apexcharts';
import { TextResponseAISummary } from './TextResponseAISummary';
import { TextResponseCard } from './TextResponseCard';

interface SurveyResponsesDashboardProps {
  survey: Survey;
  onBack: () => void;
  onIncludeInPresentation?: () => void;
}

interface ResponseWithAnswers extends SurveyResponse {
  answers: SurveyAnswer[];
  lobName?: string;
}

export function SurveyResponsesDashboard({ survey, onBack, onIncludeInPresentation }: SurveyResponsesDashboardProps) {
  const [selectedResponse, setSelectedResponse] = useState<ResponseWithAnswers | null>(null);
  const [questionFilter, setQuestionFilter] = useState<string>('all');
  const { deleteResponse } = useSurveys();
  const queryClient = useQueryClient();

  // Fetch questions
  const { data: questions = [], isLoading: loadingQuestions } = useQuery({
    queryKey: ['survey_questions', survey.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('survey_questions')
        .select('*')
        .eq('survey_id', survey.id)
        .order('sort_order');
      if (error) throw error;
      return data as SurveyQuestion[];
    },
  });

  // Fetch responses with answers and LOB names
  const { data: responses = [], isLoading: loadingResponses } = useQuery({
    queryKey: ['survey_responses_with_answers', survey.id],
    queryFn: async () => {
      // Get responses
      const { data: responseData, error: responseError } = await supabase
        .from('survey_responses')
        .select('*')
        .eq('survey_id', survey.id)
        .order('submitted_at', { ascending: false });
      
      if (responseError) throw responseError;
      if (!responseData?.length) return [];

      // Get all answers for these responses
      const responseIds = responseData.map(r => r.id);
      const { data: answerData, error: answerError } = await supabase
        .from('survey_answers')
        .select('*')
        .in('response_id', responseIds);
      
      if (answerError) throw answerError;

      // Get LOB names
      const lobIds = responseData.filter(r => r.respondent_line_of_business).map(r => r.respondent_line_of_business);
      let lobMap: Record<string, string> = {};
      if (lobIds.length > 0) {
        const { data: lobData } = await supabase
          .from('lines_of_business')
          .select('id, name')
          .in('id', lobIds);
        if (lobData) {
          lobMap = Object.fromEntries(lobData.map(l => [l.id, l.name]));
        }
      }

      // Combine responses with their answers
      return responseData.map(response => ({
        ...response,
        answers: (answerData || []).filter(a => a.response_id === response.id),
        lobName: response.respondent_line_of_business ? lobMap[response.respondent_line_of_business] : undefined,
      })) as ResponseWithAnswers[];
    },
  });

  // Analytics calculations
  const analytics = useMemo(() => {
    if (!responses.length || !questions.length) return null;

    const totalResponses = responses.length;
    const verifiedResponses = responses.filter(r => r.turnstile_verified).length;
    
    // Calculate completion rate (responses with all required questions answered)
    const requiredQuestionIds = questions.filter(q => q.is_required).map(q => q.id);
    const completeResponses = responses.filter(r => {
      const answeredIds = r.answers.map(a => a.question_id);
      return requiredQuestionIds.every(id => answeredIds.includes(id));
    }).length;
    const completionRate = totalResponses > 0 ? Math.round((completeResponses / totalResponses) * 100) : 0;

    // Response timeline (last 7 days)
    const now = new Date();
    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date(now);
      date.setDate(date.getDate() - (6 - i));
      return format(date, 'MMM dd');
    });
    
    const responsesByDay = last7Days.map(day => {
      return responses.filter(r => format(new Date(r.submitted_at), 'MMM dd') === day).length;
    });

    // Question-level analytics
    const questionAnalytics = questions.map(question => {
      const questionAnswers = responses.flatMap(r => 
        r.answers.filter(a => a.question_id === question.id)
      );

      if (question.question_type === 'rating' || question.question_type === 'linear_scale') {
        const numbers = questionAnswers.map(a => a.answer_number).filter((n): n is number => n !== null);
        const avg = numbers.length > 0 ? numbers.reduce((a, b) => a + b, 0) / numbers.length : 0;
        const distribution: Record<number, number> = {};
        numbers.forEach(n => { distribution[n] = (distribution[n] || 0) + 1; });
        return { question, type: 'numeric' as const, average: avg, distribution, count: numbers.length };
      }

      if (question.question_type === 'multiple_choice' || question.question_type === 'dropdown') {
        const distribution: Record<string, number> = {};
        questionAnswers.forEach(a => {
          if (a.answer_text) {
            distribution[a.answer_text] = (distribution[a.answer_text] || 0) + 1;
          }
        });
        return { question, type: 'choice' as const, distribution, count: questionAnswers.length };
      }

      if (question.question_type === 'checkboxes') {
        const distribution: Record<string, number> = {};
        questionAnswers.forEach(a => {
          const opts = a.answer_options as string[] | null;
          if (opts) {
            opts.forEach(opt => {
              distribution[opt] = (distribution[opt] || 0) + 1;
            });
          }
        });
        return { question, type: 'multi' as const, distribution, count: questionAnswers.length };
      }

      // Text answers
      const texts = questionAnswers.map(a => a.answer_text).filter((t): t is string => !!t);
      return { question, type: 'text' as const, responses: texts, count: texts.length };
    });

    return {
      totalResponses,
      verifiedResponses,
      completionRate,
      timeline: { labels: last7Days, data: responsesByDay },
      questionAnalytics,
    };
  }, [responses, questions]);

  const exportToCSV = () => {
    if (!responses.length || !questions.length) return;

    const headers = [
      'Submitted At',
      'Email',
      'First Name',
      'Last Name',
      'Line of Business',
      'Verified',
      ...questions.map(q => q.question_text)
    ];

    const rows = responses.map(r => {
      const answerMap = Object.fromEntries(r.answers.map(a => [a.question_id, a]));
      return [
        format(new Date(r.submitted_at), 'yyyy-MM-dd HH:mm'),
        r.respondent_email || '',
        r.respondent_first_name || '',
        r.respondent_last_name || '',
        r.lobName || '',
        r.turnstile_verified ? 'Yes' : 'No',
        ...questions.map(q => {
          const answer = answerMap[q.id];
          if (!answer) return '';
          if (answer.answer_text) return answer.answer_text;
          if (answer.answer_number !== null) return answer.answer_number.toString();
          if (answer.answer_options) return (answer.answer_options as string[]).join(', ');
          if (answer.answer_date) return answer.answer_date;
          return '';
        })
      ];
    });

    const csv = [headers, ...rows].map(row => 
      row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    ).join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${survey.title.replace(/[^a-z0-9]/gi, '_')}_responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: 'Responses exported' });
  };

  const isLoading = loadingQuestions || loadingResponses;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Chart options
  const timelineChartOptions: ApexOptions = {
    chart: { type: 'area', toolbar: { show: false }, sparkline: { enabled: false } },
    stroke: { curve: 'smooth', width: 2 },
    fill: { type: 'gradient', gradient: { opacityFrom: 0.4, opacityTo: 0 } },
    xaxis: { categories: analytics?.timeline.labels || [], labels: { style: { fontSize: '11px' } } },
    yaxis: { min: 0, labels: { formatter: (v) => Math.floor(v).toString() } },
    colors: ['hsl(var(--primary))'],
    grid: { strokeDashArray: 4 },
    dataLabels: { enabled: false },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">{survey.title}</h1>
            <p className="text-muted-foreground">Response Analytics</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onIncludeInPresentation && (
            <Button variant="outline" onClick={onIncludeInPresentation}>
              <Presentation className="h-4 w-4 mr-2" />
              Add to Presentation
            </Button>
          )}
          <Button variant="outline" onClick={exportToCSV} disabled={!responses.length}>
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {responses.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <BarChart3 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No responses yet</h3>
            <p className="text-muted-foreground">
              Share your survey link to start collecting feedback
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            {/* Survey Info Tile */}
            <Card className="border-t-4 border-t-primary md:row-span-1">
              <CardContent className="pt-6">
                <div className="flex items-center gap-2 mb-3">
                  <ClipboardList className="h-5 w-5 text-primary" />
                  <p className="text-sm font-semibold">Survey Info</p>
                </div>
                <div className="space-y-2">
                  <div>
                    <p className="text-xs text-muted-foreground">Total Responses</p>
                    <p className="text-2xl font-bold">{analytics?.totalResponses}</p>
                  </div>
                  {survey.survey_date && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>Survey: {format(new Date(survey.survey_date), 'MMM dd, yyyy')}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>Created: {format(new Date(survey.created_at), 'MMM dd, yyyy')}</span>
                  </div>
                  {responses.length > 0 && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>Latest: {format(new Date(responses[0].submitted_at), 'MMM dd, yyyy')}</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Responses</p>
                    <p className="text-3xl font-bold">{analytics?.totalResponses}</p>
                  </div>
                  <Users className="h-8 w-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Verified</p>
                    <p className="text-3xl font-bold">{analytics?.verifiedResponses}</p>
                  </div>
                  <ListChecks className="h-8 w-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Completion Rate</p>
                    <p className="text-3xl font-bold">{analytics?.completionRate}%</p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Questions</p>
                    <p className="text-3xl font-bold">{questions.length}</p>
                  </div>
                  <BarChart3 className="h-8 w-8 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Timeline Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Response Timeline</CardTitle>
              <CardDescription>Responses over the last 7 days</CardDescription>
            </CardHeader>
            <CardContent>
              <ReactApexChart 
                type="area" 
                height={200}
                options={timelineChartOptions}
                series={[{ name: 'Responses', data: analytics?.timeline.data || [] }]}
              />
            </CardContent>
          </Card>

          {/* Tabs for Question Analytics and Response List */}
          <Tabs defaultValue="analytics">
            <TabsList>
              <TabsTrigger value="analytics">Question Analytics</TabsTrigger>
              <TabsTrigger value="responses">All Responses</TabsTrigger>
            </TabsList>

            <TabsContent value="analytics" className="space-y-6 mt-4">
              {/* Text Response Cards Grid */}
              {analytics?.questionAnalytics.some(qa => qa.type === 'text') && (
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                    Text Responses
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {analytics.questionAnalytics
                      .map((qa, idx) => ({ qa, idx }))
                      .filter(({ qa }) => qa.type === 'text')
                      .map(({ qa, idx }) => (
                        <TextResponseCard
                          key={qa.question.id}
                          questionText={qa.question.question_text}
                          questionNumber={idx + 1}
                          responses={qa.type === 'text' ? qa.responses : []}
                          questionId={qa.question.id || ''}
                          surveyId={survey.id}
                          tenantId={survey.tenant_id}
                        />
                      ))}
                  </div>
                </div>
              )}

              {/* Non-text question analytics */}
              {analytics?.questionAnalytics
                .filter(qa => qa.type !== 'text')
                .map((qa) => {
                  const idx = analytics.questionAnalytics.indexOf(qa);
                  return (
                    <Card key={qa.question.id}>
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div>
                            <CardTitle className="text-base">
                              Q{idx + 1}. {qa.question.question_text}
                            </CardTitle>
                            <CardDescription className="mt-1">
                              <Badge variant="outline" className="mr-2">{qa.question.question_type}</Badge>
                              {qa.count} response{qa.count !== 1 ? 's' : ''}
                            </CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        {qa.type === 'numeric' && (
                          <div className="space-y-4">
                            <div className="flex items-center gap-4">
                              <div className="text-4xl font-bold">{qa.average.toFixed(1)}</div>
                              <div className="text-muted-foreground">Average rating</div>
                            </div>
                            <div className="flex items-end gap-1 h-16">
                              {Object.entries(qa.distribution).sort(([a], [b]) => Number(a) - Number(b)).map(([value, count]) => {
                                const maxCount = Math.max(...Object.values(qa.distribution));
                                const height = maxCount > 0 ? (count / maxCount) * 100 : 0;
                                return (
                                  <div key={value} className="flex-1 flex flex-col items-center gap-1">
                                    <div 
                                      className="w-full bg-primary rounded-t"
                                      style={{ height: `${height}%`, minHeight: count > 0 ? '4px' : '0' }}
                                    />
                                    <span className="text-xs text-muted-foreground">{value}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {(qa.type === 'choice' || qa.type === 'multi') && (
                          <div className="space-y-2">
                            {Object.entries(qa.distribution).sort(([, a], [, b]) => b - a).map(([option, count]) => {
                              const total = qa.count || 1;
                              const pct = Math.round((count / total) * 100);
                              return (
                                <div key={option} className="flex items-center gap-3">
                                  <div className="flex-1">
                                    <div className="flex items-center justify-between mb-1">
                                      <span className="text-sm">{option}</span>
                                      <span className="text-sm text-muted-foreground">{count} ({pct}%)</span>
                                    </div>
                                    <div className="h-2 bg-muted rounded-full overflow-hidden">
                                      <div 
                                        className="h-full bg-primary rounded-full transition-all"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
            </TabsContent>

            <TabsContent value="responses" className="mt-4">
              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Submitted</TableHead>
                        {survey.collect_email && <TableHead>Email</TableHead>}
                        {survey.collect_first_name && <TableHead>Name</TableHead>}
                        {survey.collect_line_of_business && <TableHead>LOB</TableHead>}
                        <TableHead>Verified</TableHead>
                        <TableHead>Answers</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {responses.map(response => (
                        <TableRow key={response.id}>
                          <TableCell className="whitespace-nowrap">
                            {format(new Date(response.submitted_at), 'MMM dd, yyyy HH:mm')}
                          </TableCell>
                          {survey.collect_email && (
                            <TableCell>{response.respondent_email || '—'}</TableCell>
                          )}
                          {survey.collect_first_name && (
                            <TableCell>
                              {[response.respondent_first_name, response.respondent_last_name].filter(Boolean).join(' ') || '—'}
                            </TableCell>
                          )}
                          {survey.collect_line_of_business && (
                            <TableCell>{response.lobName || '—'}</TableCell>
                          )}
                          <TableCell>
                            <Badge variant={response.turnstile_verified ? 'default' : 'secondary'}>
                              {response.turnstile_verified ? 'Yes' : 'No'}
                            </Badge>
                          </TableCell>
                          <TableCell>{response.answers.length}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setSelectedResponse(response)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Response</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      This will permanently delete this response and all its answers. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                      onClick={() => {
                                        deleteResponse.mutate(response.id, {
                                          onSuccess: () => {
                                            queryClient.invalidateQueries({ queryKey: ['survey_responses_with_answers', survey.id] });
                                          }
                                        });
                                      }}
                                    >
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Response Detail Modal */}
          {selectedResponse && (
            <div 
              className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setSelectedResponse(null)}
            >
              <Card 
                className="w-full max-w-2xl max-h-[80vh] overflow-y-auto"
                onClick={e => e.stopPropagation()}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Response Details</CardTitle>
                      <CardDescription>
                        Submitted {format(new Date(selectedResponse.submitted_at), 'PPpp')}
                      </CardDescription>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedResponse(null)}>
                      Close
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Respondent Info */}
                  <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                    {selectedResponse.respondent_email && (
                      <div>
                        <p className="text-xs text-muted-foreground">Email</p>
                        <p className="font-medium">{selectedResponse.respondent_email}</p>
                      </div>
                    )}
                    {(selectedResponse.respondent_first_name || selectedResponse.respondent_last_name) && (
                      <div>
                        <p className="text-xs text-muted-foreground">Name</p>
                        <p className="font-medium">
                          {[selectedResponse.respondent_first_name, selectedResponse.respondent_last_name].filter(Boolean).join(' ')}
                        </p>
                      </div>
                    )}
                    {selectedResponse.lobName && (
                      <div>
                        <p className="text-xs text-muted-foreground">Line of Business</p>
                        <p className="font-medium">{selectedResponse.lobName}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-muted-foreground">Verified</p>
                      <Badge variant={selectedResponse.turnstile_verified ? 'default' : 'secondary'}>
                        {selectedResponse.turnstile_verified ? 'Yes' : 'No'}
                      </Badge>
                    </div>
                  </div>

                  {/* Answers */}
                  <div className="space-y-4">
                    {questions.map((q, idx) => {
                      const answer = selectedResponse.answers.find(a => a.question_id === q.id);
                      let displayValue = '—';
                      if (answer) {
                        if (answer.answer_text) displayValue = answer.answer_text;
                        else if (answer.answer_number !== null) displayValue = answer.answer_number.toString();
                        else if (answer.answer_options) displayValue = (answer.answer_options as string[]).join(', ');
                        else if (answer.answer_date) displayValue = answer.answer_date;
                      }
                      return (
                        <div key={q.id} className="border-b pb-3">
                          <p className="text-sm font-medium mb-1">Q{idx + 1}. {q.question_text}</p>
                          <p className="text-sm text-muted-foreground">{displayValue}</p>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </>
      )}
    </div>
  );
}
