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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  TrendingUp,
  Columns,
  Loader2,
  Users,
} from 'lucide-react';
import { Survey, SurveyQuestion, useSurveys } from '@/hooks/useSurveys';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { Label } from '@/components/ui/label';
import ReactApexChart from 'react-apexcharts';
import { ApexOptions } from 'apexcharts';

interface SurveySeriesComparisonProps {
  surveys: Survey[];
  onBack: () => void;
}

interface SeriesSurveyData {
  survey: Survey;
  questions: SurveyQuestion[];
  responseCount: number;
  questionAverages: Record<string, number>;
  questionDistributions: Record<string, Record<string, number>>;
}

export function SurveySeriesComparison({ surveys, onBack }: SurveySeriesComparisonProps) {
  const [selectedPair, setSelectedPair] = useState<[string, string]>(() => {
    if (surveys.length >= 2) {
      return [surveys[0].id, surveys[surveys.length - 1].id];
    }
    return [surveys[0]?.id || '', surveys[1]?.id || ''];
  });

  // Fetch data for all surveys in the series
  const { data: seriesData = [], isLoading } = useQuery({
    queryKey: ['survey_series_data', surveys.map(s => s.id).join(',')],
    queryFn: async () => {
      const results: SeriesSurveyData[] = [];

      for (const survey of surveys) {
        // Fetch questions
        const { data: questions } = await supabase
          .from('survey_questions')
          .select('*')
          .eq('survey_id', survey.id)
          .order('sort_order');

        // Fetch responses with answers
        const { data: responses } = await supabase
          .from('survey_responses')
          .select('id')
          .eq('survey_id', survey.id);

        const responseIds = (responses || []).map(r => r.id);
        let answers: any[] = [];
        if (responseIds.length > 0) {
          const { data: answerData } = await supabase
            .from('survey_answers')
            .select('*')
            .in('response_id', responseIds);
          answers = answerData || [];
        }

        // Calculate averages for numeric questions
        const questionAverages: Record<string, number> = {};
        const questionDistributions: Record<string, Record<string, number>> = {};

        (questions || []).forEach(q => {
          const qAnswers = answers.filter(a => a.question_id === q.id);
          
          if (q.question_type === 'rating' || q.question_type === 'linear_scale') {
            const numbers = qAnswers.map((a: any) => a.answer_number).filter((n: any): n is number => n !== null);
            if (numbers.length > 0) {
              questionAverages[q.id] = numbers.reduce((a: number, b: number) => a + b, 0) / numbers.length;
            }
          }

          if (q.question_type === 'multiple_choice' || q.question_type === 'dropdown' || q.question_type === 'checkboxes') {
            const dist: Record<string, number> = {};
            qAnswers.forEach((a: any) => {
              if (q.question_type === 'checkboxes' && a.answer_options) {
                (a.answer_options as string[]).forEach(opt => {
                  dist[opt] = (dist[opt] || 0) + 1;
                });
              } else if (a.answer_text) {
                dist[a.answer_text] = (dist[a.answer_text] || 0) + 1;
              }
            });
            questionDistributions[q.id] = dist;
          }
        });

        results.push({
          survey,
          questions: (questions || []) as SurveyQuestion[],
          responseCount: responseIds.length,
          questionAverages,
          questionDistributions,
        });
      }

      return results;
    },
    enabled: surveys.length > 0,
  });

  // Build trend chart data for numeric questions
  const trendChartData = useMemo(() => {
    if (seriesData.length < 2) return null;

    // Find common numeric questions across surveys
    const firstSurvey = seriesData[0];
    const numericQuestions = firstSurvey.questions.filter(
      q => q.question_type === 'rating' || q.question_type === 'linear_scale'
    );

    if (numericQuestions.length === 0) return null;

    const categories = seriesData.map(sd =>
      sd.survey.survey_date
        ? format(new Date(sd.survey.survey_date), 'MMM yyyy')
        : format(new Date(sd.survey.created_at), 'MMM yyyy')
    );

    const series = numericQuestions.map(q => ({
      name: q.question_text.length > 40 ? q.question_text.slice(0, 40) + '…' : q.question_text,
      data: seriesData.map(sd => {
        // Match question by text since IDs differ across clones
        const matchingQ = sd.questions.find(sq => sq.question_text === q.question_text);
        if (matchingQ && sd.questionAverages[matchingQ.id] !== undefined) {
          return parseFloat(sd.questionAverages[matchingQ.id].toFixed(2));
        }
        return null;
      }),
    }));

    return { categories, series };
  }, [seriesData]);

  // Side-by-side comparison data
  const comparisonData = useMemo(() => {
    if (!selectedPair[0] || !selectedPair[1]) return null;

    const left = seriesData.find(sd => sd.survey.id === selectedPair[0]);
    const right = seriesData.find(sd => sd.survey.id === selectedPair[1]);

    if (!left || !right) return null;

    // Match questions by text
    const matchedQuestions = left.questions.map(lq => {
      const rq = right.questions.find(rq => rq.question_text === lq.question_text);
      return {
        text: lq.question_text,
        type: lq.question_type,
        leftId: lq.id,
        rightId: rq?.id,
        leftAvg: lq.id ? left.questionAverages[lq.id] : undefined,
        rightAvg: rq?.id ? right.questionAverages[rq.id] : undefined,
        leftDist: lq.id ? left.questionDistributions[lq.id] : undefined,
        rightDist: rq?.id ? right.questionDistributions[rq.id] : undefined,
      };
    });

    return { left, right, matchedQuestions };
  }, [selectedPair, seriesData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const trendChartOptions: ApexOptions = {
    chart: { type: 'line', toolbar: { show: false } },
    stroke: { curve: 'smooth', width: 2 },
    xaxis: { categories: trendChartData?.categories || [] },
    yaxis: { labels: { formatter: (v) => v?.toFixed(1) || '' } },
    grid: { strokeDashArray: 4 },
    dataLabels: { enabled: true, formatter: (v) => typeof v === 'number' ? v.toFixed(1) : '' },
    legend: { position: 'bottom', fontSize: '12px' },
    tooltip: { shared: true },
  };

  const responseCountChartOptions: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false } },
    xaxis: {
      categories: seriesData.map(sd =>
        sd.survey.survey_date
          ? format(new Date(sd.survey.survey_date), 'MMM yyyy')
          : format(new Date(sd.survey.created_at), 'MMM yyyy')
      ),
    },
    colors: ['hsl(var(--primary))'],
    dataLabels: { enabled: true },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '60%' } },
  };

  const surveyLabel = (s: Survey) =>
    s.survey_date
      ? `${s.title} (${format(new Date(s.survey_date), 'MMM yyyy')})`
      : s.title;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" onClick={onBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <div>
          <h2 className="text-xl font-semibold">Survey Series Comparison</h2>
          <p className="text-sm text-muted-foreground">
            {surveys.length} survey{surveys.length !== 1 ? 's' : ''} in this series
          </p>
        </div>
      </div>

      {/* Series overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {seriesData.map(sd => (
          <Card key={sd.survey.id} className="border">
            <CardContent className="pt-4 pb-3">
              <p className="font-medium text-sm truncate">{sd.survey.title}</p>
              <div className="flex items-center gap-2 mt-1">
                {sd.survey.survey_date && (
                  <Badge variant="outline" className="text-xs">
                    {format(new Date(sd.survey.survey_date), 'MMM d, yyyy')}
                  </Badge>
                )}
                <Badge variant={sd.survey.is_active ? 'default' : 'secondary'} className="text-xs">
                  {sd.survey.is_active ? 'Active' : 'Closed'}
                </Badge>
              </div>
              <div className="flex items-center gap-1 mt-2 text-muted-foreground">
                <Users className="h-3.5 w-3.5" />
                <span className="text-xs">{sd.responseCount} responses</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="trends">
        <TabsList>
          <TabsTrigger value="trends">
            <TrendingUp className="h-4 w-4 mr-2" />
            Trends
          </TabsTrigger>
          <TabsTrigger value="compare">
            <Columns className="h-4 w-4 mr-2" />
            Side-by-Side
          </TabsTrigger>
        </TabsList>

        <TabsContent value="trends" className="space-y-4 mt-4">
          {/* Response count over time */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Response Count Over Time</CardTitle>
              <CardDescription>How many responses each survey iteration received</CardDescription>
            </CardHeader>
            <CardContent>
              <ReactApexChart
                type="bar"
                height={250}
                options={responseCountChartOptions}
                series={[{ name: 'Responses', data: seriesData.map(sd => sd.responseCount) }]}
              />
            </CardContent>
          </Card>

          {/* Rating trends */}
          {trendChartData && trendChartData.series.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Rating Trends</CardTitle>
                <CardDescription>
                  Average scores for numeric questions across survey iterations
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ReactApexChart
                  type="line"
                  height={300}
                  options={trendChartOptions}
                  series={trendChartData.series}
                />
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-8 text-center text-muted-foreground">
                No numeric questions found to show trends. Trends work with Rating and Scale questions.
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="compare" className="space-y-4 mt-4">
          {/* Selector */}
          <Card>
            <CardContent className="pt-4">
              <div className="flex items-center gap-4 flex-wrap">
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs text-muted-foreground mb-1 block">Left Survey</Label>
                  <Select value={selectedPair[0]} onValueChange={(v) => setSelectedPair([v, selectedPair[1]])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {surveys.map(s => (
                        <SelectItem key={s.id} value={s.id}>{surveyLabel(s)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <span className="text-muted-foreground font-medium pt-4">vs</span>
                <div className="flex-1 min-w-[200px]">
                  <Label className="text-xs text-muted-foreground mb-1 block">Right Survey</Label>
                  <Select value={selectedPair[1]} onValueChange={(v) => setSelectedPair([selectedPair[0], v])}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {surveys.map(s => (
                        <SelectItem key={s.id} value={s.id}>{surveyLabel(s)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Comparison table */}
          {comparisonData ? (
            <Card>
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[40%]">Question</TableHead>
                      <TableHead className="text-center">
                        {surveyLabel(comparisonData.left.survey)}
                        <div className="text-xs font-normal text-muted-foreground">
                          {comparisonData.left.responseCount} responses
                        </div>
                      </TableHead>
                      <TableHead className="text-center">
                        {surveyLabel(comparisonData.right.survey)}
                        <div className="text-xs font-normal text-muted-foreground">
                          {comparisonData.right.responseCount} responses
                        </div>
                      </TableHead>
                      <TableHead className="text-center w-[100px]">Change</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {comparisonData.matchedQuestions.map((mq, idx) => {
                      const hasNumeric = mq.leftAvg !== undefined || mq.rightAvg !== undefined;
                      const change = (mq.leftAvg !== undefined && mq.rightAvg !== undefined)
                        ? mq.rightAvg - mq.leftAvg
                        : null;

                      return (
                        <TableRow key={idx}>
                          <TableCell className="font-medium text-sm">
                            <div>
                              {mq.text}
                              <Badge variant="outline" className="ml-2 text-xs">{mq.type}</Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-center">
                            {hasNumeric ? (
                              <span className="text-lg font-bold">
                                {mq.leftAvg?.toFixed(1) ?? '—'}
                              </span>
                            ) : mq.leftDist ? (
                              <div className="text-xs space-y-0.5">
                                {Object.entries(mq.leftDist).slice(0, 3).map(([k, v]) => (
                                  <div key={k}>{k}: {v}</div>
                                ))}
                                {Object.keys(mq.leftDist).length > 3 && (
                                  <div className="text-muted-foreground">+{Object.keys(mq.leftDist).length - 3} more</div>
                                )}
                              </div>
                            ) : '—'}
                          </TableCell>
                          <TableCell className="text-center">
                            {hasNumeric ? (
                              <span className="text-lg font-bold">
                                {mq.rightAvg?.toFixed(1) ?? '—'}
                              </span>
                            ) : mq.rightDist ? (
                              <div className="text-xs space-y-0.5">
                                {Object.entries(mq.rightDist).slice(0, 3).map(([k, v]) => (
                                  <div key={k}>{k}: {v}</div>
                                ))}
                                {Object.keys(mq.rightDist).length > 3 && (
                                  <div className="text-muted-foreground">+{Object.keys(mq.rightDist).length - 3} more</div>
                                )}
                              </div>
                            ) : '—'}
                          </TableCell>
                          <TableCell className="text-center">
                            {change !== null ? (
                              <span className={`font-bold ${change > 0 ? 'text-green-600' : change < 0 ? 'text-red-600' : 'text-muted-foreground'}`}>
                                {change > 0 ? '+' : ''}{change.toFixed(1)}
                              </span>
                            ) : '—'}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed">
              <CardContent className="py-8 text-center text-muted-foreground">
                Select two surveys above to compare their results
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
