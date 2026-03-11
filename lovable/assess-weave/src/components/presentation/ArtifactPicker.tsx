import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { Lightbulb, ClipboardList, Shield, Server, Map as MapIcon, Plus, ChevronRight } from 'lucide-react';

interface ArtifactPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (type: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap', config: Record<string, any>, referenceId?: string) => void;
}

interface SurveyOption {
  id: string;
  title: string;
  responseCount: number;
}

type Step = 'type' | 'configure';

export function ArtifactPicker({ open, onOpenChange, onAdd }: ArtifactPickerProps) {
  const [step, setStep] = useState<Step>('type');
  const [selectedType, setSelectedType] = useState<'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap' | null>(null);

  // Platform config
  const [platformLabel, setPlatformLabel] = useState('Data Platform');
  const [platformType, setPlatformType] = useState('data');
  const [platformTitle, setPlatformTitle] = useState('Modern Data Platform');
  const [platformSubtitle, setPlatformSubtitle] = useState('AI only works when your data is unified, trusted, and ready for action.');
  const [platformCategoryType, setPlatformCategoryType] = useState('data_domain');
  const [surveys, setSurveys] = useState<SurveyOption[]>([]);
  const [selectedSurveyId, setSelectedSurveyId] = useState<string | null>(null);

  // Vision config
  const [visionTitle, setVisionTitle] = useState('From Data-Driven to');
  const [visionHighlight, setVisionHighlight] = useState('AI-Augmented Decisions');
  const [visionSubtitle, setVisionSubtitle] = useState('A strategy that supports reducing losses, accelerating insights, providing executive clarity, and supporting growth.');

  // Roadmap config
  const [roadmapTitle, setRoadmapTitle] = useState('Delivering');
  const [roadmapHighlight, setRoadmapHighlight] = useState('Value');
  const [roadmapSubtitle, setRoadmapSubtitle] = useState('Experiment → Learn → Improve. Stay simple and lean while the tools mature.');
  const [roadmapCategoryType, setRoadmapCategoryType] = useState('topic');

  useEffect(() => {
    if (open) {
      fetchSurveys();
      setStep('type');
      setSelectedType(null);
    }
  }, [open]);

  const fetchSurveys = async () => {
    try {
      const { data: surveyData } = await supabase
        .from('surveys')
        .select('id, title')
        .order('created_at', { ascending: false });

      if (surveyData) {
        // Get response counts
        const surveysWithCounts: SurveyOption[] = [];
        for (const s of surveyData) {
          const { count } = await supabase
            .from('survey_responses')
            .select('*', { count: 'exact', head: true })
            .eq('survey_id', s.id);
          surveysWithCounts.push({ id: s.id, title: s.title, responseCount: count || 0 });
        }
        setSurveys(surveysWithCounts);
      }
    } catch (error) {
      console.error('Error fetching surveys:', error);
    }
  };

  const handleSelectType = (type: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap') => {
    setSelectedType(type);
    if (type === 'assessment') {
      onAdd('assessment', {});
      onOpenChange(false);
      resetState();
    } else {
      setStep('configure');
    }
  };

  const handleAddRoadmap = () => {
    onAdd('roadmap', {
      title: roadmapTitle,
      highlight: roadmapHighlight,
      subtitle: roadmapSubtitle,
      categoryType: roadmapCategoryType,
      metrics: [],
    });
    onOpenChange(false);
    resetState();
  };

  const handleAddPlatform = () => {
    onAdd('platform', {
      platformLabel,
      platformType,
      title: platformTitle,
      subtitle: platformSubtitle,
      categoryType: platformCategoryType,
    });
    onOpenChange(false);
    resetState();
  };

  const handleAddVision = () => {
    onAdd('vision', {
      title: visionTitle,
      highlight: visionHighlight,
      subtitle: visionSubtitle,
    });
    onOpenChange(false);
    resetState();
  };

  const handleAddSurvey = (surveyId: string) => {
    onAdd('survey', {}, surveyId);
    onOpenChange(false);
    resetState();
  };

  const resetState = () => {
    setStep('type');
    setSelectedType(null);
    setSelectedSurveyId(null);
    setVisionTitle('From Data-Driven to');
    setVisionHighlight('AI-Augmented Decisions');
    setVisionSubtitle('A strategy that supports reducing losses, accelerating insights, providing executive clarity, and supporting growth.');
    setPlatformLabel('Data Platform');
    setPlatformType('data');
    setPlatformTitle('Modern Data Platform');
    setPlatformSubtitle('AI only works when your data is unified, trusted, and ready for action.');
    setPlatformCategoryType('data_domain');
    setRoadmapTitle('Delivering');
    setRoadmapHighlight('Value');
    setRoadmapSubtitle('Experiment → Learn → Improve. Stay simple and lean while the tools mature.');
    setRoadmapCategoryType('topic');
  };

  const artifactTypes = [
    {
      type: 'vision' as const,
      icon: Lightbulb,
      title: 'Vision Slide',
      description: 'Strategy vision with LOB and strategic initiatives',
    },
    {
      type: 'survey' as const,
      icon: ClipboardList,
      title: 'Survey Results',
      description: 'Analytics and insights from a survey',
    },
    {
      type: 'assessment' as const,
      icon: Shield,
      title: 'Assessment Scorecard',
      description: 'Maturity scores across assessment categories',
    },
    {
      type: 'platform' as const,
      icon: Server,
      title: 'Platform Slide',
      description: 'Tech platform with challenges, target state, and domains',
    },
    {
      type: 'roadmap' as const,
      icon: MapIcon,
      title: 'Roadmap',
      description: 'Category roadmap with value delivered and success metrics',
    },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {step === 'type' ? 'Add Artifact'
              : selectedType === 'vision' ? 'Configure Vision'
              : selectedType === 'platform' ? 'Configure Platform'
              : selectedType === 'roadmap' ? 'Configure Roadmap'
              : 'Select Survey'}
          </DialogTitle>
          <DialogDescription>
            {step === 'type'
              ? 'Choose an artifact type to add to your presentation.'
              : selectedType === 'vision'
              ? 'Customize the vision slide content.'
              : selectedType === 'platform'
              ? 'Set the platform type and content.'
              : selectedType === 'roadmap'
              ? 'Configure the roadmap slide.'
              : 'Select a survey to display results from.'}
          </DialogDescription>
        </DialogHeader>

        {step === 'type' && (
          <div className="space-y-3 mt-2">
            {artifactTypes.map(({ type, icon: Icon, title, description }) => (
              <Card
                key={type}
                className="cursor-pointer hover:bg-accent/50 transition-colors"
                onClick={() => handleSelectType(type)}
              >
                <CardContent className="p-4 flex items-center gap-4">
                  <div className="p-2.5 rounded-lg bg-primary/10">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium text-sm">{title}</h4>
                    <p className="text-xs text-muted-foreground">{description}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {step === 'configure' && selectedType === 'vision' && (
          <div className="space-y-4 mt-2">
            <div>
              <Label className="text-sm">Title</Label>
              <Input value={visionTitle} onChange={e => setVisionTitle(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-sm">Highlight Text</Label>
              <Input value={visionHighlight} onChange={e => setVisionHighlight(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-sm">Subtitle</Label>
              <Textarea value={visionSubtitle} onChange={e => setVisionSubtitle(e.target.value)} className="mt-1" rows={3} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep('type')}>Back</Button>
              <Button onClick={handleAddVision}>
                <Plus className="h-4 w-4 mr-1" /> Add Vision
              </Button>
            </div>
          </div>
        )}

        {step === 'configure' && selectedType === 'survey' && (
          <div className="space-y-3 mt-2">
            {surveys.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No surveys found</p>
            ) : (
              surveys.map(survey => (
                <Card
                  key={survey.id}
                  className="cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => handleAddSurvey(survey.id)}
                >
                  <CardContent className="p-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-medium text-sm">{survey.title}</h4>
                      <p className="text-xs text-muted-foreground">{survey.responseCount} responses</p>
                    </div>
                    <Badge variant="secondary" className="text-xs">
                      <Plus className="h-3 w-3 mr-1" /> Add
                    </Badge>
                  </CardContent>
                </Card>
              ))
            )}
            <Button variant="outline" className="w-full" onClick={() => setStep('type')}>Back</Button>
          </div>
        )}

        {step === 'configure' && selectedType === 'platform' && (
          <div className="space-y-4 mt-2">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Platform Type</Label>
                <select
                  value={platformType}
                  onChange={e => {
                    setPlatformType(e.target.value);
                    const label = e.target.options[e.target.selectedIndex].text;
                    setPlatformLabel(label);
                    setPlatformTitle(`Modern ${label}`);
                  }}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="data">Data Platform</option>
                  <option value="ai">AI Platform</option>
                  <option value="bi">BI Platform</option>
                  <option value="analytics">Analytics Platform</option>
                  <option value="cloud">Cloud Platform</option>
                  <option value="infrastructure">Infrastructure</option>
                  <option value="integration">Integration Platform</option>
                  <option value="security">Security Platform</option>
                </select>
              </div>
              <div>
                <Label className="text-sm">Domain Category</Label>
                <select
                  value={platformCategoryType}
                  onChange={e => setPlatformCategoryType(e.target.value)}
                  className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                >
                  <option value="data_domain">Data Domain</option>
                  <option value="topic">Topic</option>
                  <option value="information_category">Information Category</option>
                  <option value="center_of_excellence">Center of Excellence</option>
                  <option value="line_of_business">Line of Business</option>
                </select>
              </div>
            </div>
            <div>
              <Label className="text-sm">Slide Title</Label>
              <Input value={platformTitle} onChange={e => setPlatformTitle(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-sm">Subtitle</Label>
              <Textarea value={platformSubtitle} onChange={e => setPlatformSubtitle(e.target.value)} className="mt-1" rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep('type')}>Back</Button>
              <Button onClick={handleAddPlatform}>
                <Plus className="h-4 w-4 mr-1" /> Add Platform
              </Button>
            </div>
          </div>
        )}

        {step === 'configure' && selectedType === 'roadmap' && (
          <div className="space-y-4 mt-2">
            <div>
              <Label className="text-sm">Roadmap Category</Label>
              <select
                value={roadmapCategoryType}
                onChange={e => setRoadmapCategoryType(e.target.value)}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              >
                <option value="topic">Topic</option>
                <option value="data_domain">Data Domain</option>
                <option value="information_category">Information Category</option>
                <option value="center_of_excellence">Center of Excellence</option>
                <option value="line_of_business">Line of Business</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-sm">Title</Label>
                <Input value={roadmapTitle} onChange={e => setRoadmapTitle(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label className="text-sm">Highlight</Label>
                <Input value={roadmapHighlight} onChange={e => setRoadmapHighlight(e.target.value)} className="mt-1" />
              </div>
            </div>
            <div>
              <Label className="text-sm">Subtitle</Label>
              <Textarea value={roadmapSubtitle} onChange={e => setRoadmapSubtitle(e.target.value)} className="mt-1" rows={2} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setStep('type')}>Back</Button>
              <Button onClick={handleAddRoadmap}>
                <Plus className="h-4 w-4 mr-1" /> Add Roadmap
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
