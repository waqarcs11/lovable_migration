import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { usePresentations, usePresentationArtifacts, type Presentation } from '@/hooks/usePresentations';
import { useInstalledPlaybooks } from '@/hooks/useInstalledPlaybooks';
import {
  usePlaybookPresentationTemplates,
  usePlaybookTemplateArtifacts,
  type PlaybookPresentationTemplate,
  type PlaybookPresentationTemplateArtifact,
} from '@/hooks/usePlaybookPresentationTemplates';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  Plus, Trash2, GripVertical, Lightbulb, ClipboardList, Shield, Server,
  Map as MapIcon, Presentation as PresentationIcon, ArrowLeft, BookOpen, ChevronRight
} from 'lucide-react';
import { VisionSlide } from '@/components/presentation/VisionSlide';
import { SurveySlide } from '@/components/presentation/SurveySlide';
import { AssessmentSlide } from '@/components/presentation/AssessmentSlide';
import { PlatformSlide } from '@/components/presentation/PlatformSlide';
import { RoadmapSlide } from '@/components/presentation/RoadmapSlide';
import { PresentationControls } from '@/components/presentation/PresentationControls';
import { ArtifactPicker } from '@/components/presentation/ArtifactPicker';

interface LOBWithInitiatives {
  id: string;
  name: string;
  description?: string;
  initiatives: Initiative[];
}

interface Initiative {
  id: string;
  title: string;
  description: string;
  businessChallengeTitle?: string;
  status: string;
  scope?: string;
  is_strategic?: boolean;
  team?: string;
}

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

const Present = () => {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const presentationIdFromUrl = searchParams.get('id');
  const surveyIdFromUrl = searchParams.get('surveyId');

  const { presentations, loading: presentationsLoading, createPresentation, deletePresentation } = usePresentations();
  const { installedPlaybooks } = useInstalledPlaybooks();

  // Active presentation state
  const [activePresentationId, setActivePresentationId] = useState<string | null>(presentationIdFromUrl);
  const activePresentation = presentations.find(p => p.id === activePresentationId) || null;
  const { artifacts, addArtifact, removeArtifact, reorderArtifacts } = usePresentationArtifacts(activePresentationId);

  // Presentation view state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showArtifactPicker, setShowArtifactPicker] = useState(false);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newPresentationTitle, setNewPresentationTitle] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [availableTemplates, setAvailableTemplates] = useState<(PlaybookPresentationTemplate & { playbookTitle: string })[]>([]);
  const [creatingFromTemplate, setCreatingFromTemplate] = useState(false);

  // Branding state (from active presentation or defaults)
  const [presentationTheme, setPresentationTheme] = useState<'light' | 'dark'>(activePresentation?.theme as 'light' | 'dark' || 'dark');
  const [primaryColor, setPrimaryColor] = useState(activePresentation?.primary_color || '#16a34a');
  const [secondaryColor, setSecondaryColor] = useState(activePresentation?.secondary_color || '#059669');

  // Data for slides
  const [lobsWithInitiatives, setLobsWithInitiatives] = useState<LOBWithInitiatives[]>([]);
  const [allStrategicInitiatives, setAllStrategicInitiatives] = useState<Initiative[]>([]);
  const [surveyDataMap, setSurveyDataMap] = useState<Record<string, SurveySlideData>>({});
  const [dataLoading, setDataLoading] = useState(true);

  // Fetch available templates from installed playbooks
  useEffect(() => {
    const fetchTemplates = async () => {
      if (installedPlaybooks.length === 0) return;
      const playbookIds = installedPlaybooks.map(ip => ip.playbook_id);
      const { data, error } = await supabase
        .from('playbook_presentation_templates')
        .select('*')
        .in('playbook_id', playbookIds)
        .order('sort_order');

      if (!error && data) {
        setAvailableTemplates(
          (data as PlaybookPresentationTemplate[]).map(t => ({
            ...t,
            playbookTitle: installedPlaybooks.find(ip => ip.playbook_id === t.playbook_id)?.playbook?.title || 'Playbook',
          }))
        );
      }
    };
    fetchTemplates();
  }, [installedPlaybooks]);

  // Sync theme/colors when active presentation changes
  useEffect(() => {
    if (activePresentation) {
      setPresentationTheme(activePresentation.theme as 'light' | 'dark');
      setPrimaryColor(activePresentation.primary_color);
      setSecondaryColor(activePresentation.secondary_color);
    }
  }, [activePresentation]);

  // Save theme/color changes back to DB
  const handleThemeChange = useCallback((theme: 'light' | 'dark') => {
    setPresentationTheme(theme);
    if (activePresentationId) {
      supabase.from('presentations').update({ theme }).eq('id', activePresentationId).then();
    }
  }, [activePresentationId]);

  const handlePrimaryColorChange = useCallback((color: string) => {
    setPrimaryColor(color);
    if (activePresentationId) {
      supabase.from('presentations').update({ primary_color: color }).eq('id', activePresentationId).then();
    }
  }, [activePresentationId]);

  const handleSecondaryColorChange = useCallback((color: string) => {
    setSecondaryColor(color);
    if (activePresentationId) {
      supabase.from('presentations').update({ secondary_color: color }).eq('id', activePresentationId).then();
    }
  }, [activePresentationId]);

  // Fetch initiative/LOB data
  useEffect(() => {
    if (user) fetchInitiativeData();
  }, [user]);

  // Legacy: if surveyId is in URL, load that survey data and create ad-hoc view
  useEffect(() => {
    if (surveyIdFromUrl) {
      fetchSurveyData(surveyIdFromUrl);
    }
  }, [surveyIdFromUrl]);

  // Fetch survey data for artifacts that reference surveys
  useEffect(() => {
    const surveyArtifacts = artifacts.filter(a => a.artifact_type === 'survey' && a.artifact_reference_id);
    surveyArtifacts.forEach(a => {
      if (a.artifact_reference_id && !surveyDataMap[a.artifact_reference_id]) {
        fetchSurveyData(a.artifact_reference_id);
      }
    });
  }, [artifacts]);

  const fetchSurveyData = async (surveyId: string) => {
    try {
      const { data: survey } = await supabase
        .from('surveys')
        .select('*')
        .eq('id', surveyId)
        .maybeSingle();

      if (!survey) return;

      const { data: questions } = await supabase
        .from('survey_questions')
        .select('*')
        .eq('survey_id', surveyId)
        .order('sort_order');

      const { data: responses } = await supabase
        .from('survey_responses')
        .select('*')
        .eq('survey_id', surveyId);

      const responseIds = (responses || []).map(r => r.id);
      let answers: any[] = [];
      if (responseIds.length > 0) {
        const { data: answerData } = await supabase
          .from('survey_answers')
          .select('*')
          .in('response_id', responseIds);
        answers = answerData || [];
      }

      // Fetch AI summaries for this survey
      const { data: aiSummaries } = await supabase
        .from('survey_ai_summaries')
        .select('*')
        .eq('survey_id', surveyId);

      // Fetch LOB names for responses
      const { data: lobs } = await supabase.from('lines_of_business').select('id, name');
      const lobMap = new Map((lobs || []).map(l => [l.id, l.name]));

      const questionAnalytics = (questions || []).map(q => {
        const questionAnswers = answers.filter(a => a.question_id === q.id);

        const base = { questionId: q.id, questionText: q.question_text, questionType: q.question_type };

        if (q.question_type === 'rating' || q.question_type === 'linear_scale') {
          const numbers = questionAnswers.map(a => a.answer_number).filter((n: any): n is number => n !== null);
          const avg = numbers.length > 0 ? numbers.reduce((a: number, b: number) => a + b, 0) / numbers.length : 0;
          const distribution: Record<string, number> = {};
          numbers.forEach((n: number) => { distribution[n.toString()] = (distribution[n.toString()] || 0) + 1; });
          return { ...base, average: avg, distribution, count: numbers.length };
        }

        if (q.question_type === 'multiple_choice' || q.question_type === 'dropdown') {
          const distribution: Record<string, number> = {};
          questionAnswers.forEach((a: any) => {
            if (a.answer_text) distribution[a.answer_text] = (distribution[a.answer_text] || 0) + 1;
          });
          return { ...base, distribution, count: questionAnswers.length };
        }

        if (q.question_type === 'checkboxes') {
          const distribution: Record<string, number> = {};
          questionAnswers.forEach((a: any) => {
            const opts = a.answer_options as string[] | null;
            if (opts) opts.forEach((opt: string) => { distribution[opt] = (distribution[opt] || 0) + 1; });
          });
          return { ...base, distribution, count: questionAnswers.length };
        }

        // Text/date responses - attach AI summary + individual responses
        const aiSummary = (aiSummaries || []).find(s => s.question_id === q.id);
        const textResponses = questionAnswers
          .filter((a: any) => a.answer_text)
          .map((a: any) => {
            const response = (responses || []).find(r => r.id === a.response_id);
            return {
              text: a.answer_text,
              respondentName: [response?.respondent_first_name, response?.respondent_last_name].filter(Boolean).join(' ') || undefined,
              lineOfBusiness: response?.respondent_line_of_business ? lobMap.get(response.respondent_line_of_business) : undefined,
            };
          });

        return {
          ...base,
          count: questionAnswers.length,
          aiSummary: aiSummary ? {
            summary: aiSummary.summary,
            themes: (aiSummary.themes as any[]) || [],
            insights: (aiSummary.insights as any[]) || [],
          } : undefined,
          textResponses,
        };
      });

      // Build responses by LOB
      const responsesByLOB: Record<string, number> = {};
      (responses || []).forEach(r => {
        if (r.respondent_line_of_business) {
          const lobName = lobMap.get(r.respondent_line_of_business) || 'Unknown';
          responsesByLOB[lobName] = (responsesByLOB[lobName] || 0) + 1;
        }
      });

      const surveySlideData: SurveySlideData = {
        id: survey.id,
        title: survey.title,
        totalResponses: responses?.length || 0,
        questionAnalytics,
        responsesByLOB: Object.keys(responsesByLOB).length > 0 ? responsesByLOB : undefined,
      };

      setSurveyDataMap(prev => ({ ...prev, [surveyId]: surveySlideData }));
    } catch (error) {
      console.error('Error fetching survey data:', error);
    }
  };

  const fetchInitiativeData = async () => {
    try {
      const { data: lobs } = await supabase.from('lines_of_business').select('*').order('name');
      const { data: initiatives } = await supabase.from('initiatives').select('*').neq('status', 'archived');
      const { data: relationships } = await supabase.from('initiative_lines_of_business').select('initiative_id, line_of_business_id');

      const lobMap = new Map<string, LOBWithInitiatives>();
      (lobs || []).forEach(lob => {
        lobMap.set(lob.id, { id: lob.id, name: lob.name, description: lob.description || '', initiatives: [] });
      });

      (relationships || []).forEach(rel => {
        const lob = lobMap.get(rel.line_of_business_id);
        const initiative = (initiatives || []).find(i => i.id === rel.initiative_id);
        if (lob && initiative) {
          lob.initiatives.push({
            id: initiative.id,
            title: initiative.title,
            description: initiative.description,
            businessChallengeTitle: initiative.business_challenge_title || '',
            status: initiative.status,
            scope: initiative.scope || 'lob',
            is_strategic: initiative.is_strategic || false,
            team: initiative.team || ''
          });
        }
      });

      setLobsWithInitiatives(Array.from(lobMap.values()));
      setAllStrategicInitiatives(
        (initiatives || [])
          .filter(i => i.is_strategic)
          .map(i => ({
            id: i.id,
            title: i.title,
            description: i.description,
            businessChallengeTitle: i.business_challenge_title || '',
            status: i.status,
            scope: i.scope || 'lob',
            is_strategic: i.is_strategic || false,
            team: i.team || ''
          }))
      );
    } catch (error) {
      console.error('Error fetching presentation data:', error);
      toast.error('Failed to load presentation data');
    } finally {
      setDataLoading(false);
    }
  };

  // Navigation
  const totalSlides = artifacts.length;
  const nextSlide = useCallback(() => setCurrentSlide(prev => Math.min(prev + 1, totalSlides - 1)), [totalSlides]);
  const prevSlide = useCallback(() => setCurrentSlide(prev => Math.max(prev - 1, 0)), []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') nextSlide();
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') prevSlide();
      else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
      else if (e.key === 'Escape' && isFullscreen) setIsFullscreen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextSlide, prevSlide, toggleFullscreen, isFullscreen]);

  useEffect(() => {
    const handleFullscreenChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Create new presentation (optionally from template)
  const handleCreatePresentation = async () => {
    if (!newPresentationTitle.trim()) return;
    setCreatingFromTemplate(true);

    try {
      const id = await createPresentation(newPresentationTitle.trim());
      if (!id) return;

      // If a template was selected, clone its artifacts and apply theme/colors
      if (selectedTemplateId) {
        const template = availableTemplates.find(t => t.id === selectedTemplateId);
        if (template) {
          // Apply template theme/colors to the presentation
          await supabase.from('presentations').update({
            theme: template.theme,
            primary_color: template.primary_color,
            secondary_color: template.secondary_color,
            source_template_id: template.id,
          }).eq('id', id);

          // Fetch template artifacts and clone them
          const { data: templateArtifacts } = await supabase
            .from('playbook_presentation_template_artifacts')
            .select('*')
            .eq('template_id', selectedTemplateId)
            .order('sort_order');

          if (templateArtifacts && templateArtifacts.length > 0) {
            const inserts = templateArtifacts.map(a => ({
              presentation_id: id,
              artifact_type: a.artifact_type,
              artifact_reference_id: a.artifact_reference_id,
              config: a.config,
              sort_order: a.sort_order,
            }));

            await supabase.from('presentation_artifacts').insert(inserts);
          }
        }
      }

      setActivePresentationId(id);
      setShowCreateDialog(false);
      setNewPresentationTitle('');
      setSelectedTemplateId(null);
    } catch (error) {
      console.error('Error creating presentation from template:', error);
      toast.error('Failed to create presentation');
    } finally {
      setCreatingFromTemplate(false);
    }
  };

  // Add artifact handler
  const handleAddArtifact = (type: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap', config: Record<string, any>, referenceId?: string) => {
    addArtifact(type, config, referenceId);
  };

  // Render artifact slide
  const renderSlide = (artifactIndex: number) => {
    const artifact = artifacts[artifactIndex];
    if (!artifact) return null;

    switch (artifact.artifact_type) {
      case 'vision':
        return (
          <VisionSlide
            lobsWithInitiatives={lobsWithInitiatives}
            allStrategicInitiatives={allStrategicInitiatives}
            primaryColor={primaryColor}
            config={artifact.config as any}
          />
        );
      case 'survey': {
        const surveyData = artifact.artifact_reference_id ? surveyDataMap[artifact.artifact_reference_id] : null;
        if (!surveyData) {
          return (
            <div className="min-h-full flex items-center justify-center text-muted-foreground">
              <p>Loading survey data...</p>
            </div>
          );
        }
        return <SurveySlide surveyData={surveyData} primaryColor={primaryColor} />;
      }
      case 'assessment':
        return <AssessmentSlide primaryColor={primaryColor} />;
      case 'platform':
        return <PlatformSlide primaryColor={primaryColor} config={artifact.config as any} />;
      case 'roadmap':
        return (
          <RoadmapSlide
            primaryColor={primaryColor}
            config={artifact.config as any}
            onUpdateConfig={(newConfig) => {
              supabase
                .from('presentation_artifacts')
                .update({ config: newConfig })
                .eq('id', artifact.id)
                .then();
            }}
          />
        );
      default:
        return null;
    }
  };

  const getArtifactIcon = (type: string) => {
    switch (type) {
      case 'vision': return <Lightbulb className="h-4 w-4" />;
      case 'survey': return <ClipboardList className="h-4 w-4" />;
      case 'assessment': return <Shield className="h-4 w-4" />;
      case 'platform': return <Server className="h-4 w-4" />;
      case 'roadmap': return <MapIcon className="h-4 w-4" />;
      default: return null;
    }
  };

  // If loading, show spinner
  if (presentationsLoading || dataLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  // If no active presentation, show the presentation list/manager
  if (!activePresentationId) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Presentations</h1>
            <p className="text-muted-foreground mt-1">Create and manage artifact-based presentations</p>
          </div>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus className="h-4 w-4 mr-2" /> New Presentation
          </Button>
        </div>

        {presentations.length === 0 ? (
          <Card>
            <CardContent className="py-16 text-center">
              <PresentationIcon className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="text-lg font-medium mb-2">No presentations yet</h3>
              <p className="text-sm text-muted-foreground mb-4">
                Create your first presentation to start assembling artifacts.
              </p>
              <Button onClick={() => setShowCreateDialog(true)}>
                <Plus className="h-4 w-4 mr-2" /> Create Presentation
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {presentations.map(pres => (
              <Card
                key={pres.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setActivePresentationId(pres.id)}
              >
                <CardContent className="p-5">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <PresentationIcon className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm">{pres.title}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {new Date(pres.updated_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation();
                        deletePresentation(pres.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                    </Button>
                  </div>
                  <div className="mt-3 flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">
                      {pres.theme}
                    </Badge>
                    <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: pres.primary_color }} />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Create Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={(open) => {
          setShowCreateDialog(open);
          if (!open) { setSelectedTemplateId(null); setNewPresentationTitle(''); }
        }}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>New Presentation</DialogTitle>
              <DialogDescription>
                Start blank or create from a playbook template with pre-configured slides.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <Input
                placeholder="e.g. Q1 Strategy Review"
                value={newPresentationTitle}
                onChange={e => setNewPresentationTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreatePresentation()}
              />

              {availableTemplates.length > 0 && (
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">From Template (optional)</label>
                  <ScrollArea className="max-h-[200px]">
                    <div className="space-y-2">
                      {/* Blank option */}
                      <div
                        className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                          !selectedTemplateId ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'
                        }`}
                        onClick={() => setSelectedTemplateId(null)}
                      >
                        <PresentationIcon className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">Blank Presentation</p>
                          <p className="text-xs text-muted-foreground">Start with an empty deck</p>
                        </div>
                      </div>

                      {/* Template options */}
                      {availableTemplates.map(template => (
                        <div
                          key={template.id}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                            selectedTemplateId === template.id ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'hover:bg-muted/50'
                          }`}
                          onClick={() => {
                            setSelectedTemplateId(template.id);
                            if (!newPresentationTitle.trim()) {
                              setNewPresentationTitle(template.title);
                            }
                          }}
                        >
                          <BookOpen className="h-4 w-4 text-primary" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{template.title}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {template.playbookTitle}
                              {template.description && ` — ${template.description}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: template.primary_color }} />
                            <Badge variant="outline" className="text-[10px] px-1.5">{template.theme}</Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
                <Button
                  onClick={handleCreatePresentation}
                  disabled={!newPresentationTitle.trim() || creatingFromTemplate}
                >
                  {creatingFromTemplate ? 'Creating...' : selectedTemplateId ? 'Create from Template' : 'Create'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // Active presentation view
  return (
    <div
      className={`h-full flex flex-col ${isFullscreen ? 'fixed inset-0 z-50' : ''}`}
      data-presentation-theme={presentationTheme}
    >
      {/* Presentation Controls */}
      <PresentationControls
        currentSlide={currentSlide}
        totalSlides={totalSlides}
        isFullscreen={isFullscreen}
        theme={presentationTheme}
        primaryColor={primaryColor}
        secondaryColor={secondaryColor}
        onPrev={prevSlide}
        onNext={nextSlide}
        onGoToSlide={setCurrentSlide}
        onToggleFullscreen={toggleFullscreen}
        onThemeChange={handleThemeChange}
        onPrimaryColorChange={handlePrimaryColorChange}
        onSecondaryColorChange={handleSecondaryColorChange}
        onAddArtifact={() => setShowArtifactPicker(true)}
      />

      {/* Back button (non-fullscreen) */}
      {!isFullscreen && (
        <div className="fixed top-4 left-4 z-50">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setActivePresentationId(null);
              setCurrentSlide(0);
            }}
            className="gap-1 bg-card/90 backdrop-blur-sm border border-border shadow-lg rounded-full"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </div>
      )}

      {/* Slide Content */}
      <div className="flex-1 overflow-auto bg-background">
        {totalSlides === 0 ? (
          <div className="min-h-full flex items-center justify-center">
            <div className="text-center">
              <PresentationIcon className="h-16 w-16 mx-auto mb-6 text-muted-foreground/30" />
              <h2 className="text-2xl font-bold mb-2 text-foreground">
                {activePresentation?.title || 'Presentation'}
              </h2>
              <p className="text-muted-foreground mb-6">Add artifacts to build your presentation</p>
              <Button onClick={() => setShowArtifactPicker(true)} size="lg">
                <Plus className="h-5 w-5 mr-2" /> Add First Artifact
              </Button>
            </div>
          </div>
        ) : (
          renderSlide(currentSlide)
        )}
      </div>

      {/* Bottom artifact strip (non-fullscreen, when there are artifacts) */}
      {!isFullscreen && totalSlides > 0 && (
        <div className="border-t border-border bg-card px-4 py-3">
          <div className="flex items-center gap-2 overflow-x-auto">
            {artifacts.map((artifact, idx) => (
              <div
                key={artifact.id}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg border cursor-pointer transition-all flex-shrink-0 ${
                  idx === currentSlide
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:bg-accent/50'
                }`}
                onClick={() => setCurrentSlide(idx)}
              >
                <GripVertical className="h-3 w-3 text-muted-foreground" />
                {getArtifactIcon(artifact.artifact_type)}
                <span className="text-xs font-medium capitalize text-foreground">{artifact.artifact_type}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-5 w-5 ml-1"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeArtifact(artifact.id);
                    if (currentSlide >= artifacts.length - 1) {
                      setCurrentSlide(Math.max(0, artifacts.length - 2));
                    }
                  }}
                >
                  <Trash2 className="h-3 w-3 text-muted-foreground" />
                </Button>
              </div>
            ))}
            <Button
              variant="outline"
              size="sm"
              className="flex-shrink-0"
              onClick={() => setShowArtifactPicker(true)}
            >
              <Plus className="h-3 w-3 mr-1" /> Add
            </Button>
          </div>
        </div>
      )}

      {/* Artifact Picker */}
      <ArtifactPicker
        open={showArtifactPicker}
        onOpenChange={setShowArtifactPicker}
        onAdd={handleAddArtifact}
      />
    </div>
  );
};

export default Present;
