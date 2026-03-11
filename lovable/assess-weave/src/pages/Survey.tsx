import { useState } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Plus, 
  ClipboardList, 
  BarChart3, 
  Loader2,
  Trash2,
  Copy,
  ExternalLink,
  CalendarDays,
  GitCompareArrows,
  CopyPlus
} from 'lucide-react';
import { useSurveys, Survey } from '@/hooks/useSurveys';
import { SurveyBuilder } from '@/components/survey/SurveyBuilder';
import { SurveyResponsesDashboard } from '@/components/survey/SurveyResponsesDashboard';
import { SurveyCreateDialog } from '@/components/survey/SurveyCreateDialog';
import { SurveyCloneDialog } from '@/components/survey/SurveyCloneDialog';
import { SurveySeriesComparison } from '@/components/survey/SurveySeriesComparison';
import { toast } from '@/hooks/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import Footer from '@/components/Footer';

type ViewMode = 'list' | 'edit' | 'responses' | 'comparison';

const SurveyPage = () => {
  const { surveys, isLoadingSurveys, createSurvey, deleteSurvey, cloneSurvey, useSurveySeries } = useSurveys();
  const [selectedSurvey, setSelectedSurvey] = useState<Survey | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [isCreating, setIsCreating] = useState(false);
  const [isCloning, setIsCloning] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Survey | null>(null);
  const [cloneTarget, setCloneTarget] = useState<Survey | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  // Fetch series for comparison view
  const { data: seriesSurveys = [] } = useSurveySeries(
    viewMode === 'comparison' && selectedSurvey ? selectedSurvey.id : null
  );

  const handleCreate = async (data: { title: string; survey_date?: string }) => {
    setIsCreating(true);
    try {
      const result = await createSurvey.mutateAsync({ 
        title: data.title,
        survey_date: data.survey_date,
      });
      setSelectedSurvey(result);
      setViewMode('edit');
      setShowCreateDialog(false);
    } finally {
      setIsCreating(false);
    }
  };

  const handleClone = async (data: { sourceId: string; title: string; surveyDate?: string }) => {
    setIsCloning(true);
    try {
      const result = await cloneSurvey.mutateAsync({
        sourceId: data.sourceId,
        title: data.title,
        surveyDate: data.surveyDate,
      });
      setCloneTarget(null);
      setSelectedSurvey(result);
      setViewMode('edit');
    } finally {
      setIsCloning(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await deleteSurvey.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const copyLink = (publicId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/s/${publicId}`);
    toast({ title: 'Link copied' });
  };

  const handleBack = () => {
    setSelectedSurvey(null);
    setViewMode('list');
  };

  const openEdit = (survey: Survey) => {
    setSelectedSurvey(survey);
    setViewMode('edit');
  };

  const openResponses = (survey: Survey) => {
    setSelectedSurvey(survey);
    setViewMode('responses');
  };

  const openComparison = (survey: Survey) => {
    setSelectedSurvey(survey);
    setViewMode('comparison');
  };

  // Check if a survey has a series (has parent or children)
  const hasSeries = (survey: Survey) => {
    if (survey.parent_survey_id) return true;
    return surveys.some(s => s.parent_survey_id === survey.id);
  };

  // Survey Builder View
  if (viewMode === 'edit' && selectedSurvey) {
    return (
      <div className="p-6">
        <SurveyBuilder 
          survey={selectedSurvey} 
          onBack={handleBack}
          onClone={() => setCloneTarget(selectedSurvey)}
        />
        {cloneTarget && (
          <SurveyCloneDialog
            open={!!cloneTarget}
            onOpenChange={(open) => !open && setCloneTarget(null)}
            survey={cloneTarget}
            onClone={handleClone}
            isLoading={isCloning}
          />
        )}
      </div>
    );
  }

  // Responses Dashboard View
  if (viewMode === 'responses' && selectedSurvey) {
    return (
      <div className="p-6">
        <SurveyResponsesDashboard 
          survey={selectedSurvey} 
          onBack={handleBack}
          onIncludeInPresentation={() => {
            window.location.href = `/present?surveyId=${selectedSurvey.id}`;
          }}
        />
      </div>
    );
  }

  // Comparison View
  if (viewMode === 'comparison' && selectedSurvey && seriesSurveys.length > 0) {
    return (
      <div className="p-6">
        <SurveySeriesComparison
          surveys={seriesSurveys}
          onBack={handleBack}
        />
      </div>
    );
  }

  // Survey List View
  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Surveys</h1>
          <p className="text-muted-foreground">
            Create and manage feedback surveys for stakeholders
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Survey
        </Button>
      </div>

      {isLoadingSurveys ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : surveys.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="py-12 text-center">
            <ClipboardList className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No surveys yet</h3>
            <p className="text-muted-foreground mb-4">
              Create your first survey to start collecting feedback
            </p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create Survey
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {surveys.map((survey) => {
            const isSeries = hasSeries(survey);
            return (
              <Card key={survey.id} className="relative group hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-lg truncate">{survey.title}</CardTitle>
                      <CardDescription className="line-clamp-2 mt-1">
                        {survey.description || 'No description'}
                      </CardDescription>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        {survey.survey_date && (
                          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                            <CalendarDays className="h-3.5 w-3.5" />
                            <span>{format(new Date(survey.survey_date), 'MMM d, yyyy')}</span>
                          </div>
                        )}
                        {isSeries && (
                          <Badge variant="outline" className="text-xs gap-1">
                            <GitCompareArrows className="h-3 w-3" />
                            Series
                          </Badge>
                        )}
                      </div>
                    </div>
                    <Badge variant={survey.is_active ? 'default' : 'secondary'} className="ml-2 shrink-0">
                      {survey.is_active ? 'Active' : 'Closed'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="pt-0 space-y-3">
                  {/* Primary Actions */}
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="default" 
                      size="sm" 
                      className="flex-1"
                      onClick={() => openEdit(survey)}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => openResponses(survey)}
                    >
                      <BarChart3 className="h-4 w-4 mr-2" />
                      Responses
                    </Button>
                  </div>
                  
                  {/* Secondary Actions */}
                  <TooltipProvider>
                    <div className="flex items-center gap-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => copyLink(survey.public_id)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Copy survey link</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            asChild
                          >
                            <a href={`/s/${survey.public_id}`} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Preview survey</TooltipContent>
                      </Tooltip>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setCloneTarget(survey)}
                          >
                            <CopyPlus className="h-4 w-4" />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>Clone survey</TooltipContent>
                      </Tooltip>
                      {isSeries && (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => openComparison(survey)}
                            >
                              <GitCompareArrows className="h-4 w-4" />
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent>Compare series</TooltipContent>
                        </Tooltip>
                      )}
                      <div className="flex-1" />
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(survey)}
                        title="Delete survey"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TooltipProvider>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Survey</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deleteTarget?.title}" and all its responses. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {cloneTarget && (
        <SurveyCloneDialog
          open={!!cloneTarget}
          onOpenChange={(open) => !open && setCloneTarget(null)}
          survey={cloneTarget}
          onClone={handleClone}
          isLoading={isCloning}
        />
      )}

      <SurveyCreateDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSubmit={handleCreate}
        isLoading={isCreating}
      />

      <Footer />
    </div>
  );
};

export default SurveyPage;
