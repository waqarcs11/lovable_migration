import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { 
  ArrowLeft, 
  Plus, 
  Sparkles, 
  Save, 
  Eye, 
  Copy, 
  ExternalLink,
  Loader2,
  Settings,
  FileText,
  CheckCircle2,
  AlertTriangle,
  X,
  CalendarIcon,
  Mail,
  Wand2,
  PartyPopper,
  CopyPlus
} from 'lucide-react';
import { Survey, SurveyQuestion, useSurveys } from '@/hooks/useSurveys';
import { SurveyQuestionEditor } from './SurveyQuestionEditor';
import { toast } from '@/hooks/use-toast';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { CelebrationEffectPreview, CelebrationEffect } from '@/components/CelebrationEffects';

interface SurveyBuilderProps {
  survey: Survey;
  onBack: () => void;
  onClone?: () => void;
}

export function SurveyBuilder({ survey, onBack, onClone }: SurveyBuilderProps) {
  const { user } = useAuth();
  const { useSurveyQuestions, updateSurvey, saveQuestions, generateQuestions, generateSurveyContent, isGenerating } = useSurveys();
  const { data: existingQuestions = [], isLoading: isLoadingQuestions } = useSurveyQuestions(survey.id);
  
  const [title, setTitle] = useState(survey.title);
  const [description, setDescription] = useState(survey.description || '');
  const [isActive, setIsActive] = useState(survey.is_active);
  const [collectEmail, setCollectEmail] = useState(survey.collect_email);
  const [collectFirstName, setCollectFirstName] = useState(survey.collect_first_name);
  const [collectLastName, setCollectLastName] = useState(survey.collect_last_name);
  const [collectLOB, setCollectLOB] = useState(survey.collect_line_of_business);
  const [initiativeId, setInitiativeId] = useState<string | null>(survey.initiative_id || null);
  const [surveyDate, setSurveyDate] = useState<Date | undefined>(
    survey.survey_date ? new Date(survey.survey_date) : undefined
  );
  const [celebrationEffect, setCelebrationEffect] = useState<CelebrationEffect>(
    (survey.celebration_effect as CelebrationEffect) || 'confetti'
  );
  const [questions, setQuestions] = useState<SurveyQuestion[]>([]);
  const [aiInput, setAiInput] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  
  // AI state
  const [showAiInput, setShowAiInput] = useState(false);
  const [previewQuestions, setPreviewQuestions] = useState<SurveyQuestion[] | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [isGeneratingDescription, setIsGeneratingDescription] = useState(false);
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [generatedEmail, setGeneratedEmail] = useState<string | null>(null);
  const [showEmailDialog, setShowEmailDialog] = useState(false);

  // Fetch initiatives for linking
  const { data: initiatives = [] } = useQuery({
    queryKey: ['initiatives', survey.tenant_id],
    queryFn: async () => {
      if (!survey.tenant_id) return [];
      const { data, error } = await supabase
        .from('initiatives')
        .select('id, title')
        .eq('tenant_id', survey.tenant_id)
        .order('title');
      if (error) throw error;
      return data;
    },
    enabled: !!survey.tenant_id,
  });

  // Load existing questions when they're fetched
  useEffect(() => {
    if (existingQuestions.length > 0) {
      setQuestions(existingQuestions.map(q => ({
        ...q,
        options: Array.isArray(q.options) ? q.options : [],
      })));
    }
  }, [existingQuestions]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSurvey.mutateAsync({
        id: survey.id,
        title,
        description: description || null,
        is_active: isActive,
        collect_email: collectEmail,
        collect_first_name: collectFirstName,
        collect_last_name: collectLastName,
        collect_line_of_business: collectLOB,
        initiative_id: initiativeId,
        survey_date: surveyDate ? format(surveyDate, 'yyyy-MM-dd') : null,
        celebration_effect: celebrationEffect,
      });

      await saveQuestions.mutateAsync({
        surveyId: survey.id,
        questions,
      });

      toast({ title: 'Survey saved successfully' });
    } catch (error) {
      // Errors handled by mutations
    } finally {
      setIsSaving(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiInput.trim()) {
      toast({ title: 'Please enter some questions to generate', variant: 'destructive' });
      return;
    }

    try {
      const generated = await generateQuestions(aiInput);
      // Show preview instead of adding directly
      setPreviewQuestions(generated);
      setShowPreview(true);
    } catch (error) {
      toast({ 
        title: 'Error generating questions', 
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive' 
      });
    }
  };

  const handleAcceptPreview = () => {
    if (previewQuestions) {
      setQuestions(prev => [...prev, ...previewQuestions]);
      setPreviewQuestions(null);
      setShowPreview(false);
      setAiInput('');
      toast({ title: `Added ${previewQuestions.length} questions` });
    }
  };

  const handleDiscardPreview = () => {
    setPreviewQuestions(null);
    setShowPreview(false);
    setShowAiInput(false);
    setAiInput('');
  };

  const handleUpdatePreviewQuestion = (index: number, updated: SurveyQuestion) => {
    if (previewQuestions) {
      setPreviewQuestions(previewQuestions.map((q, i) => (i === index ? updated : q)));
    }
  };

  const handleRemovePreviewQuestion = (index: number) => {
    if (previewQuestions) {
      setPreviewQuestions(previewQuestions.filter((_, i) => i !== index));
    }
  };

  const addEmptyQuestion = () => {
    setQuestions(prev => [
      ...prev,
      {
        question_text: '',
        question_type: 'short_answer',
        is_required: false,
        options: [],
        sort_order: prev.length,
      },
    ]);
  };

  const updateQuestion = (index: number, updated: SurveyQuestion) => {
    setQuestions(prev => prev.map((q, i) => (i === index ? updated : q)));
  };

  const deleteQuestion = (index: number) => {
    setQuestions(prev => prev.filter((_, i) => i !== index));
  };

  const publicUrl = `${window.location.origin}/s/${survey.public_id}`;

  const copyPublicUrl = () => {
    navigator.clipboard.writeText(publicUrl);
    toast({ title: 'Link copied to clipboard' });
  };

  const handleGenerateDescription = async () => {
    setIsGeneratingDescription(true);
    try {
      const generated = await generateSurveyContent('description', title, questions, publicUrl);
      setDescription(generated);
      toast({ title: 'Description generated' });
    } catch (error) {
      toast({ 
        title: 'Error generating description', 
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive' 
      });
    } finally {
      setIsGeneratingDescription(false);
    }
  };

  const handleGenerateEmail = async () => {
    setIsGeneratingEmail(true);
    try {
      const generated = await generateSurveyContent('email', title, questions, publicUrl);
      setGeneratedEmail(generated);
      setShowEmailDialog(true);
    } catch (error) {
      toast({ 
        title: 'Error generating email', 
        description: error instanceof Error ? error.message : 'Unknown error',
        variant: 'destructive' 
      });
    } finally {
      setIsGeneratingEmail(false);
    }
  };

  const copyEmail = () => {
    if (generatedEmail) {
      navigator.clipboard.writeText(generatedEmail);
      toast({ title: 'Email copied to clipboard' });
    }
  };
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h2 className="text-xl font-semibold">{title || 'Untitled Survey'}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={isActive ? 'default' : 'secondary'}>
                {isActive ? 'Active' : 'Inactive'}
              </Badge>
              {survey.initiative_id && (
                <Badge variant="outline">Linked to Initiative</Badge>
              )}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {onClone && (
            <Button variant="outline" size="sm" onClick={onClone}>
              <CopyPlus className="h-4 w-4 mr-2" />
              Clone
            </Button>
          )}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleGenerateEmail}
            disabled={isGeneratingEmail || questions.length === 0}
          >
            {isGeneratingEmail ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Mail className="h-4 w-4 mr-2" />
            )}
            Email Draft
          </Button>
          <Button variant="outline" size="sm" onClick={copyPublicUrl}>
            <Copy className="h-4 w-4 mr-2" />
            Copy Link
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={publicUrl} target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              Preview
            </a>
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save
          </Button>
        </div>
      </div>

      <Tabs defaultValue="questions" className="space-y-4">
        <TabsList>
          <TabsTrigger value="questions">
            <FileText className="h-4 w-4 mr-2" />
            Questions
          </TabsTrigger>
          <TabsTrigger value="settings">
            <Settings className="h-4 w-4 mr-2" />
            Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="questions" className="space-y-4">
          {/* AI Generator - collapsible */}
          {!showAiInput && !showPreview && (
            <Button 
              variant="outline" 
              onClick={() => setShowAiInput(true)}
              className="w-full border-dashed"
            >
              <Sparkles className="h-4 w-4 mr-2" />
              Create with AI
            </Button>
          )}
          
          {showAiInput && !showPreview && (
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10 mt-0.5">
                      <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <CardTitle className="text-base">Import Questions with AI</CardTitle>
                      <CardDescription className="mt-1">
                        Paste questions from a document or email. AI will detect question types and answer options.
                      </CardDescription>
                    </div>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={() => { setShowAiInput(false); setAiInput(''); }}
                    title="Close"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Textarea
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder={`Paste questions here. Example:

1. How satisfied are you with our service?
☐ Very satisfied
☐ Satisfied  
☐ Neutral
☐ Dissatisfied

2. What improvements would you suggest?
(One sentence.)

3. Rate your overall experience (1-10)`}
                  rows={8}
                  className="font-mono text-sm"
                  autoFocus
                />
                <div className="flex items-center justify-between">
                  <Button onClick={handleAIGenerate} disabled={isGenerating || !aiInput.trim()}>
                    {isGenerating ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4 mr-2" />
                    )}
                    {isGenerating ? 'Interpreting...' : 'Interpret & Preview'}
                  </Button>
                  <p className="text-xs text-muted-foreground max-w-xs text-right">
                    You'll review results before adding
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Preview Panel - Redesigned for clarity */}
          {showPreview && previewQuestions && (() => {
            const questionsWithNotes = previewQuestions.filter(q => q.placeholder_note);
            const hasNotes = questionsWithNotes.length > 0;
            
            return (
              <Card className="border-2 border-primary bg-primary/5">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary/10">
                        <Eye className="h-4 w-4 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-base">Review Interpreted Questions</CardTitle>
                        <p className="text-sm text-muted-foreground mt-0.5">
                          AI structured your input into {previewQuestions.length} questions. Edit before adding.
                        </p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={handleDiscardPreview} title="Discard all">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </CardHeader>
                
                <CardContent className="space-y-4">
                  {/* Summary bar - shows exactly what's inside */}
                  <div className="flex items-center gap-4 p-3 bg-background rounded-lg border">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">{previewQuestions.length} questions ready</span>
                    </div>
                    {hasNotes && (
                      <div className="flex items-center gap-2 text-amber-600">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-sm">{questionsWithNotes.length} need review</span>
                      </div>
                    )}
                  </div>

                  {/* Questions list - all visible with clear numbering */}
                  <div className="space-y-3">
                    {previewQuestions.map((question, index) => (
                      <div key={`preview-${index}`} className="relative">
                        {/* Question number badge on left edge */}
                        <div className="absolute -left-3 top-4 z-10">
                          <div className={`flex items-center justify-center h-6 w-6 rounded-full text-xs font-bold ${
                            question.placeholder_note 
                              ? 'bg-amber-500 text-white' 
                              : 'bg-primary text-primary-foreground'
                          }`}>
                            {index + 1}
                          </div>
                        </div>
                        <SurveyQuestionEditor
                          question={question}
                          index={index}
                          onUpdate={(updated) => handleUpdatePreviewQuestion(index, updated)}
                          onDelete={() => handleRemovePreviewQuestion(index)}
                          isPreview={true}
                        />
                      </div>
                    ))}
                  </div>
                  
                  {/* Action bar */}
                  <div className="flex items-center justify-between pt-3 border-t">
                    <p className="text-xs text-muted-foreground">
                      Questions will be added at the end of your survey
                    </p>
                    <div className="flex items-center gap-2">
                      <Button variant="outline" onClick={handleDiscardPreview}>
                        Discard All
                      </Button>
                      <Button onClick={handleAcceptPreview} disabled={previewQuestions.length === 0}>
                        <CheckCircle2 className="h-4 w-4 mr-2" />
                        Add {previewQuestions.length} to Survey
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })()}

          {/* Questions List */}
          <div className="space-y-4">
            {isLoadingQuestions ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : questions.length === 0 ? (
              <Card className="border-dashed">
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground mb-4">
                    No questions yet. Use AI to generate or add manually.
                  </p>
                  <Button variant="outline" onClick={addEmptyQuestion}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Question
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <>
                {questions.map((question, index) => (
                  <SurveyQuestionEditor
                    key={question.id || index}
                    question={question}
                    index={index}
                    onUpdate={(updated) => updateQuestion(index, updated)}
                    onDelete={() => deleteQuestion(index)}
                  />
                ))}
                <Button variant="outline" onClick={addEmptyQuestion} className="w-full">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Question
                </Button>
              </>
            )}
          </div>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Survey Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label>Survey Title</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter survey title"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Description (optional)</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleGenerateDescription}
                    disabled={isGeneratingDescription || questions.length === 0}
                    className="h-7 text-xs"
                  >
                    {isGeneratingDescription ? (
                      <Loader2 className="h-3 w-3 mr-1.5 animate-spin" />
                    ) : (
                      <Wand2 className="h-3 w-3 mr-1.5" />
                    )}
                    AI Generate
                  </Button>
                </div>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description for respondents"
                  rows={2}
                />
                {questions.length === 0 && (
                  <p className="text-xs text-muted-foreground">Add questions first to generate with AI</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Link to Initiative (optional)</Label>
                <Select
                  value={initiativeId || 'none'}
                  onValueChange={(value) => setInitiativeId(value === 'none' ? null : value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select an initiative" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No initiative</SelectItem>
                    {initiatives.map((init) => (
                      <SelectItem key={init.id} value={init.id}>
                        {init.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Survey Date (optional)</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !surveyDate && 'text-muted-foreground'
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {surveyDate ? format(surveyDate, 'PPP') : 'Pick a date'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={surveyDate}
                      onSelect={setSurveyDate}
                      initialFocus
                      className="pointer-events-auto"
                    />
                  </PopoverContent>
                </Popover>
                <p className="text-xs text-muted-foreground">
                  When should this survey be conducted?
                </p>
              </div>

              <div className="flex items-center justify-between py-2">
                <div>
                  <Label>Survey Active</Label>
                  <p className="text-sm text-muted-foreground">Allow new responses</p>
                </div>
                <Switch checked={isActive} onCheckedChange={setIsActive} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Respondent Information</CardTitle>
              <CardDescription>
                Choose what information to collect from respondents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Collect First Name</Label>
                <Switch checked={collectFirstName} onCheckedChange={setCollectFirstName} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Collect Last Name</Label>
                <Switch checked={collectLastName} onCheckedChange={setCollectLastName} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Collect Email</Label>
                <Switch checked={collectEmail} onCheckedChange={setCollectEmail} />
              </div>
              <div className="flex items-center justify-between">
                <Label>Collect Line of Business</Label>
                <Switch checked={collectLOB} onCheckedChange={setCollectLOB} />
              </div>
            </CardContent>
          </Card>

          {/* Celebration Effect Selector */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <PartyPopper className="h-5 w-5 text-primary" />
                <div>
                  <CardTitle>Celebration Effect</CardTitle>
                  <CardDescription>
                    Choose an animation to delight respondents after submission
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {(['confetti', 'fireworks', 'sparkles', 'hearts', 'stars', 'none'] as CelebrationEffect[]).map((effect) => (
                  <CelebrationEffectPreview
                    key={effect}
                    effect={effect}
                    isSelected={celebrationEffect === effect}
                    onSelect={() => setCelebrationEffect(effect)}
                  />
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Email Draft Dialog */}
      <Dialog open={showEmailDialog} onOpenChange={setShowEmailDialog}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5" />
              Email Draft
            </DialogTitle>
            <DialogDescription>
              Copy this email to invite respondents to your survey. Replace [SENDER_NAME] with your name.
            </DialogDescription>
          </DialogHeader>
          {generatedEmail && (
            <div className="space-y-4">
              <pre className="whitespace-pre-wrap font-mono text-sm bg-muted p-4 rounded-lg border">
                {generatedEmail}
              </pre>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Survey link:</span>
                <code className="bg-muted px-2 py-0.5 rounded text-xs">{publicUrl}</code>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEmailDialog(false)}>
              Close
            </Button>
            <Button onClick={copyEmail}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Email
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
