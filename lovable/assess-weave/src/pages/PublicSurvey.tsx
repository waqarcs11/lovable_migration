import { useState, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { useTheme } from 'next-themes';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2, CheckCircle2, Star } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/TurnstileWidget';
import { toast } from '@/hooks/use-toast';
import { CelebrationEffects, CelebrationEffect } from '@/components/CelebrationEffects';

interface SurveyData {
  id: string;
  title: string;
  description: string | null;
  collect_email: boolean;
  collect_first_name: boolean;
  collect_last_name: boolean;
  collect_line_of_business: boolean;
  tenant_id: string;
  celebration_effect?: string | null;
}

interface QuestionData {
  id: string;
  question_text: string;
  question_type: string;
  is_required: boolean;
  options: string[];
  min_value: number | null;
  max_value: number | null;
  min_label: string | null;
  max_label: string | null;
  sort_order: number;
}

interface LOBData {
  id: string;
  name: string;
}

export default function PublicSurvey() {
  const { publicId } = useParams<{ publicId: string }>();
  const turnstileRef = useRef<TurnstileWidgetRef>(null);
  const previousThemeRef = useRef<string | undefined>(undefined);
  const { theme, setTheme } = useTheme();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [survey, setSurvey] = useState<SurveyData | null>(null);
  const [questions, setQuestions] = useState<QuestionData[]>([]);
  const [lobs, setLobs] = useState<LOBData[]>([]);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [selectedLOB, setSelectedLOB] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, any>>({});

  // Force light mode for public surveys
  useEffect(() => {
    // Store the current theme before switching
    previousThemeRef.current = theme;
    setTheme('light');
    
    return () => {
      // Restore previous theme when leaving the page
      if (previousThemeRef.current && previousThemeRef.current !== 'light') {
        setTheme(previousThemeRef.current);
      }
    };
  }, [setTheme]);

  useEffect(() => {
    async function loadSurvey() {
      if (!publicId) return;

      try {
        const { data: surveyData, error: surveyError } = await supabase
          .rpc('get_public_survey', { p_public_id: publicId });

        if (surveyError || !surveyData || surveyData.length === 0) {
          setSurvey(null);
          setLoading(false);
          return;
        }

        const s = surveyData[0];
        setSurvey(s);

        const { data: questionsData } = await supabase
          .rpc('get_public_survey_questions', { p_survey_id: s.id });
        setQuestions((questionsData || []).map((q: any) => ({
          ...q,
          options: Array.isArray(q.options) ? q.options : [],
        })));

        if (s.collect_line_of_business) {
          const { data: lobsData } = await supabase
            .rpc('get_public_lines_of_business', { p_tenant_id: s.tenant_id });
          setLobs(lobsData || []);
        }
      } catch (e) {
        console.error('Error loading survey:', e);
      } finally {
        setLoading(false);
      }
    }

    loadSurvey();
  }, [publicId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!turnstileToken) {
      toast({ title: 'Please complete the verification', variant: 'destructive' });
      return;
    }

    if (!survey) return;

    // Validate required fields
    for (const q of questions) {
      if (q.is_required && !answers[q.id]) {
        toast({ title: `Please answer: ${q.question_text}`, variant: 'destructive' });
        return;
      }
    }

    setSubmitting(true);

    try {
      const response = await fetch(
        'https://nmmnaotxlfyenvvycncg.supabase.co/functions/v1/survey-submit',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            public_id: publicId,
            turnstile_token: turnstileToken,
            respondent_email: email || null,
            respondent_first_name: firstName || null,
            respondent_last_name: lastName || null,
            respondent_line_of_business: selectedLOB || null,
            answers: Object.entries(answers).map(([question_id, value]) => {
              const q = questions.find(q => q.id === question_id);
              if (!q) return null;

              return {
                question_id,
                answer_text: typeof value === 'string' ? value : null,
                answer_options: Array.isArray(value) ? value : null,
                answer_number: typeof value === 'number' ? value : null,
                answer_date: value instanceof Date ? format(value, 'yyyy-MM-dd') : null,
              };
            }).filter(Boolean),
          }),
        }
      );

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to submit');
      }

      setSubmitted(true);
      // Trigger celebration effect after a tiny delay for smooth transition
      setTimeout(() => setShowCelebration(true), 100);
    } catch (error) {
      toast({
        title: 'Error submitting survey',
        description: error instanceof Error ? error.message : 'Please try again',
        variant: 'destructive',
      });
      turnstileRef.current?.reset();
      setTurnstileToken(null);
    } finally {
      setSubmitting(false);
    }
  };

  const renderQuestion = (q: QuestionData) => {
    const value = answers[q.id];
    const setValue = (v: any) => setAnswers(prev => ({ ...prev, [q.id]: v }));

    switch (q.question_type) {
      case 'rating':
        return (
          <div className="flex gap-2">
            {[1, 2, 3, 4, 5].map(n => (
              <button
                key={n}
                type="button"
                onClick={() => setValue(n)}
                className={cn(
                  'p-2 rounded-md transition-colors',
                  value === n ? 'text-yellow-500' : 'text-muted-foreground hover:text-yellow-400'
                )}
              >
                <Star className={cn('h-8 w-8', value >= n && 'fill-current')} />
              </button>
            ))}
          </div>
        );

      case 'linear_scale':
        const min = q.min_value ?? 1;
        const max = q.max_value ?? 10;
        return (
          <div className="space-y-3">
            <Slider
              value={[value ?? min]}
              onValueChange={([v]) => setValue(v)}
              min={min}
              max={max}
              step={1}
            />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{q.min_label || min}</span>
              <span className="font-medium">{value ?? '-'}</span>
              <span>{q.max_label || max}</span>
            </div>
          </div>
        );

      case 'dropdown':
        return (
          <Select value={value || ''} onValueChange={setValue}>
            <SelectTrigger>
              <SelectValue placeholder="Select an option" />
            </SelectTrigger>
            <SelectContent>
              {q.options.map((opt, i) => (
                <SelectItem key={i} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'multiple_choice':
        return (
          <RadioGroup value={value || ''} onValueChange={setValue}>
            {q.options.map((opt, i) => (
              <div key={i} className="flex items-center space-x-2">
                <RadioGroupItem value={opt} id={`${q.id}-${i}`} />
                <Label htmlFor={`${q.id}-${i}`}>{opt}</Label>
              </div>
            ))}
          </RadioGroup>
        );

      case 'checkboxes':
        const selected = Array.isArray(value) ? value : [];
        return (
          <div className="space-y-2">
            {q.options.map((opt, i) => (
              <div key={i} className="flex items-center space-x-2">
                <Checkbox
                  id={`${q.id}-${i}`}
                  checked={selected.includes(opt)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setValue([...selected, opt]);
                    } else {
                      setValue(selected.filter((s: string) => s !== opt));
                    }
                  }}
                />
                <Label htmlFor={`${q.id}-${i}`}>{opt}</Label>
              </div>
            ))}
          </div>
        );

      case 'short_answer':
        return (
          <Input
            value={value || ''}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Your answer"
            maxLength={500}
          />
        );

      case 'long_answer':
        return (
          <Textarea
            value={value || ''}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Your answer"
            rows={4}
            maxLength={2000}
          />
        );

      case 'date':
        return (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" className={cn('w-full justify-start text-left font-normal', !value && 'text-muted-foreground')}>
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value ? format(value, 'PPP') : 'Pick a date'}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar mode="single" selected={value} onSelect={setValue} className="pointer-events-auto" />
            </PopoverContent>
          </Popover>
        );

      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!survey) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Card className="max-w-md w-full mx-4">
          <CardContent className="py-12 text-center">
            <h2 className="text-xl font-semibold mb-2">Survey Not Found</h2>
            <p className="text-muted-foreground">This survey doesn't exist or is no longer available.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (submitted) {
    const celebrationEffect = (survey?.celebration_effect || 'confetti') as CelebrationEffect;
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <CelebrationEffects 
          effect={celebrationEffect} 
          isActive={showCelebration} 
          duration={5000} 
        />
        <Card className="max-w-md w-full mx-4 animate-fade-in">
          <CardContent className="py-12 text-center">
            <CheckCircle2 className="h-16 w-16 mx-auto text-primary mb-4" />
            <h2 className="text-2xl font-semibold mb-2">Thank You!</h2>
            <p className="text-muted-foreground">Your response has been submitted successfully.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30 py-8 px-4">
      <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">{survey.title}</CardTitle>
            {survey.description && <CardDescription>{survey.description}</CardDescription>}
          </CardHeader>
        </Card>

        {/* Respondent Info */}
        {(survey.collect_first_name || survey.collect_last_name || survey.collect_email || survey.collect_line_of_business) && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Your Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {survey.collect_first_name && (
                <div className="space-y-2">
                  <Label>First Name</Label>
                  <Input value={firstName} onChange={(e) => setFirstName(e.target.value)} maxLength={100} />
                </div>
              )}
              {survey.collect_last_name && (
                <div className="space-y-2">
                  <Label>Last Name</Label>
                  <Input value={lastName} onChange={(e) => setLastName(e.target.value)} maxLength={100} />
                </div>
              )}
              {survey.collect_email && (
                <div className="space-y-2">
                  <Label>Email</Label>
                  <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={255} />
                </div>
              )}
              {survey.collect_line_of_business && lobs.length > 0 && (
                <div className="space-y-2">
                  <Label>Line of Business</Label>
                  <Select value={selectedLOB || ''} onValueChange={setSelectedLOB}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      {lobs.map(lob => (
                        <SelectItem key={lob.id} value={lob.id}>{lob.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Questions */}
        {questions.map((q, idx) => (
          <Card key={q.id}>
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-medium">
                {idx + 1}. {q.question_text}
                {q.is_required && <span className="text-destructive ml-1">*</span>}
              </CardTitle>
            </CardHeader>
            <CardContent>{renderQuestion(q)}</CardContent>
          </Card>
        ))}

        {/* Turnstile & Submit */}
        <Card>
          <CardContent className="pt-6 space-y-4">
            <TurnstileWidget
              ref={turnstileRef}
              onVerify={setTurnstileToken}
              onExpire={() => setTurnstileToken(null)}
            />
            <Button type="submit" className="w-full" disabled={submitting || !turnstileToken}>
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              Submit
            </Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
