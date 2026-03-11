import React, { useState, useEffect } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Trophy, Zap, Clock, Star, CheckCircle, BarChart3, FileText, Settings, TrendingUp, Radar, Grid3X3, Network, PieChart, Calendar, Loader2, Layout, Layers, Upload, Eye, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { format } from 'date-fns';
import { AssessmentTable } from './AssessmentTable';
import { GuidedAssessment } from './GuidedAssessment';
import { AssessmentFlowDiagram } from './AssessmentFlowDiagram';
import { AssessmentRadarChart } from './AssessmentRadarChart';
import { DashboardTable } from './DashboardTable';
import { RadarChart } from './RadarChart';
import { CategoryOverview } from './CategoryOverview';
import { AssessmentPublishDialog } from './AssessmentPublishDialog';
import { AssessmentVersionTimeline } from './AssessmentVersionTimeline';
import { useAssessment } from '@/hooks/useAssessment';
import { useAssessmentVersions } from '@/hooks/useAssessmentVersions';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';

interface AssessmentDashboardProps {
  selectedItemId?: string | null;
  selectedCategory?: string | null;
  fromDashboard?: boolean;
}

export const AssessmentDashboard = ({ 
  selectedItemId: initialSelectedItemId, 
  selectedCategory: initialSelectedCategory,
  fromDashboard = false 
}: AssessmentDashboardProps = {}) => {
  const { user } = useAuth();
  const { assessmentData, loading, saving, saveAssessmentResult, markModuleComplete, saveNotes, saveDocumentation } = useAssessment();
  const { 
    versions, 
    loading: versionsLoading, 
    publishing, 
    selectedVersion, 
    publishVersion, 
    selectVersion, 
    getVersionData,
    generateVersionTag 
  } = useAssessmentVersions();
  
  // When coming from dashboard, go directly to guided mode with module view
  const [currentMode, setCurrentMode] = useState<'guided' | 'expert' | 'dashboard'>(fromDashboard ? 'guided' : 'dashboard');
  const [selectedItemId, setSelectedItemId] = useState<string | null>(initialSelectedItemId || null);
  const [viewMode, setViewMode] = useState<'category' | 'module'>(fromDashboard ? 'module' : 'category');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialSelectedCategory || null);
  const [dashboardMode, setDashboardMode] = useState<'summary' | 'detail'>('summary');
  const [detailCategory, setDetailCategory] = useState<string>('all');
  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [hideViewToggle, setHideViewToggle] = useState(fromDashboard);
  const [hasGithubConnection, setHasGithubConnection] = useState(false);
  const [legendCollapsed, setLegendCollapsed] = useState(false);

  // Check if GitHub connection exists using safe view
  useEffect(() => {
    const checkGithubConnection = async () => {
      const { data } = await supabase
        .from('github_connections_safe')
        .select('id')
        .eq('connection_type', 'tenant_assessments')
        .maybeSingle();
      setHasGithubConnection(!!data);
    };
    checkGithubConnection();
  }, []);

  // Get display data - either current or historical version
  const displayData = selectedVersion ? getVersionData(selectedVersion) : assessmentData;
  const isViewingHistory = !!selectedVersion;

  // Generate version tag for publishing
  const nextVersionTag = generateVersionTag();

  // Update selectedItemId when prop changes
  useEffect(() => {
    if (initialSelectedItemId) {
      setSelectedItemId(initialSelectedItemId);
      setCurrentMode('guided'); // Switch to guided mode when a specific module is selected
      setViewMode('module'); // Ensure we're in module view when navigating to a specific module
    }
  }, [initialSelectedItemId]);

  const calculateProgress = () => {
    const data = displayData;
    const totalItems = data.length;
    // A module is completed if it has an existence rating (>0) AND has documentation
    const completedItems = data.filter(item => 
      item.existence > 0 && item.documentation && item.documentation.trim().length > 0
    ).length;
    return Math.round((completedItems / totalItems) * 100);
  };

  const handlePublish = async (notes: string, syncToGithub: boolean) => {
    await publishVersion(assessmentData, notes, syncToGithub);
  };

  const handleItemClick = (itemId: string) => {
    setSelectedItemId(itemId);
    setCurrentMode('guided');
    setViewMode('module');
    setSelectedCategory(null);
  };

  const handleCategoryClick = (category: string) => {
    setSelectedCategory(category);
    setViewMode('module');
    setCurrentMode('guided');
    setSelectedItemId(null);
  };

  const handleBackToCategories = () => {
    setViewMode('category');
    setSelectedCategory(null);
    setSelectedItemId(null);
  };

  const calculateCategoryAverages = () => {
    const categories = ['objectives', 'team', 'analytics-needs', 'business-cases', 'data-structure', 'ai', 'governance'];
    
    return categories.map(category => {
      const categoryItems = assessmentData.filter(item => item.category === category);
      // A module is completed if it has an existence rating (>0) AND has documentation
      const completedItems = categoryItems.filter(item => 
        item.existence > 0 && item.documentation && item.documentation.trim().length > 0
      ).length;
      const completionRate = categoryItems.length > 0 ? (completedItems / categoryItems.length) * 100 : 0;
      
      return {
        category,
        completed: completedItems,
        total: categoryItems.length,
        completionRate
      };
    });
  };

  const calculateCategorySummary = () => {
    const categories = ['objectives', 'team', 'analytics-needs', 'business-cases', 'data-structure', 'ai', 'governance'];
    
    return categories.map(category => {
      const categoryItems = assessmentData.filter(item => item.category === category);
      const totalItems = categoryItems.length;
      
      if (totalItems === 0) {
        return {
          category,
          avgExistence: 0,
          avgExecution: 0,
          itemCount: 0
        };
      }
      
      const avgExistence = categoryItems.reduce((sum, item) => sum + item.existence, 0) / totalItems;
      const avgExecution = categoryItems.reduce((sum, item) => sum + item.execution, 0) / totalItems;
      
      return {
        category,
        avgExistence: Math.round(avgExistence * 10) / 10,
        avgExecution: Math.round(avgExecution * 10) / 10,
        itemCount: totalItems
      };
    });
  };

  
  const progress = calculateProgress();
  const categoryAverages = calculateCategoryAverages();
  const categorySummary = calculateCategorySummary();

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'objectives': return 'hsl(var(--objectives))';
      case 'team': return 'hsl(var(--team))';
      case 'analytics-needs': return 'hsl(var(--analytics-needs))';
      case 'business-cases': return 'hsl(var(--business-cases))';
      case 'data-structure': return 'hsl(var(--data-structure))';
      case 'ai': return 'hsl(var(--ai))';
      case 'governance': return 'hsl(var(--governance))';
      default: return 'hsl(var(--primary))';
    }
  };

  const getCategoryLabel = (category: string) => {
    switch (category) {
      case 'objectives': return 'Strategic Business Objectives';
      case 'team': return 'Team';
      case 'analytics-needs': return 'Analytics ROI Framework';
      case 'business-cases': return 'Business Case Development';
      case 'data-structure': return 'Data Architecture Design';
      case 'ai': return 'AI Strategy';
      case 'governance': return 'Data Governance Framework';
      default: return category;
    }
  };

  const getMotivationalMessage = () => {
    if (progress === 0) return "Ready to begin your analytics journey! 🚀";
    if (progress < 25) return "Great start! Keep building momentum! 💪";
    if (progress < 50) return "You're making excellent progress! 🌟";
    if (progress < 75) return "Outstanding work! You're almost there! 🔥";
    if (progress < 100) return "So close to completion! Final push! 🎯";
    return "Congratulations! Assessment complete! 🎉";
  };

  const completedCount = assessmentData.filter(item => item.completed).length;

  // Filter assessment data based on detail category selection
  const getFilteredAssessmentData = () => {
    const data = displayData;
    if (dashboardMode === 'summary' || detailCategory === 'all') {
      return data;
    }
    return data.filter(item => item.category === detailCategory);
  };

  // Create read-only versions of update functions when viewing history
  const handleScoreUpdate = async (id: string, field: 'existence' | 'execution', value: number) => {
    if (isViewingHistory) return; // Don't allow edits in historical view
    await saveAssessmentResult(id, field, value);
  };

  return (
    <div className="space-y-6">

      <Tabs value={currentMode} onValueChange={(value) => setCurrentMode(value as 'guided' | 'expert' | 'dashboard')}>
        {/* Header toolbar */}
        <div className="flex items-center justify-between pb-4 mb-6 border-b border-border">
          <TabsList className="grid w-fit grid-cols-3">
            <TabsTrigger value="guided" className="flex items-center gap-2" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileText className="h-4 w-4" />}
              Guided Mode
            </TabsTrigger>
            <TabsTrigger value="expert" className="flex items-center gap-2">
              <Grid3X3 className="h-4 w-4" />
              Expert Mode
            </TabsTrigger>
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <PieChart className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
          </TabsList>
          
          {/* Version Control and Publish */}
          <div className="flex items-center gap-3">
            {isViewingHistory && (
              <Badge variant="secondary" className="gap-1 bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100">
                <Eye className="h-3 w-3" />
                Viewing Historical Version
              </Badge>
            )}
            
            <AssessmentVersionTimeline
              versions={versions}
              selectedVersion={selectedVersion}
              onSelectVersion={selectVersion}
              loading={versionsLoading}
            />
            
            <Button 
              className="flex items-center gap-2"
              onClick={() => setShowPublishDialog(true)}
              disabled={isViewingHistory || publishing}
            >
              <Upload className="h-4 w-4" />
              Publish
            </Button>
            
            {/* View Mode Toggle - visible in Guided Mode tab */}
            {currentMode === 'guided' && !hideViewToggle && (
              <div className="flex items-center gap-2 ml-2 border-l border-border pl-4">
                <Button
                  variant={viewMode === 'category' ? 'default' : 'outline'}
                  onClick={() => setViewMode('category')}
                  className="flex items-center gap-2"
                >
                  <BarChart3 className="h-4 w-4" />
                  Category View
                </Button>
                <Button
                  variant={viewMode === 'module' ? 'default' : 'outline'}
                  onClick={() => setViewMode('module')}
                  className="flex items-center gap-2"
                >
                  <FileText className="h-4 w-4" />
                  Module View
                </Button>
              </div>
            )}
          </div>
        </div>

        <TabsContent value="guided" className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading assessment data...</span>
            </div>
          ) : (
            <>
              {isViewingHistory && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm text-amber-800 dark:text-amber-200">
                    You are viewing version <strong>{selectedVersion?.version_tag}</strong>. Changes are disabled in historical view.
                  </span>
                </div>
              )}

              {/* Content based on view mode */}
              {viewMode === 'category' ? (
                <CategoryOverview 
                  assessmentData={displayData}
                  onCategoryClick={handleCategoryClick}
                />
              ) : (
                <GuidedAssessment 
                  assessmentData={displayData} 
                  updateAssessmentScore={isViewingHistory ? async () => {} : handleScoreUpdate}
                  markModuleComplete={isViewingHistory ? async () => {} : markModuleComplete}
                  selectedItemId={selectedItemId}
                  onClearSelection={() => setSelectedItemId(null)}
                  saveNotes={isViewingHistory ? async () => {} : saveNotes}
                  saveDocumentation={isViewingHistory ? async () => {} : saveDocumentation}
                  saving={saving}
                  selectedCategory={selectedCategory}
                />
              )}
            </>
          )}
        </TabsContent>

        <TabsContent value="expert" className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading assessment data...</span>
            </div>
          ) : (
            <>
              {isViewingHistory && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 dark:bg-amber-950 border border-amber-200 dark:border-amber-800 rounded-lg">
                  <AlertCircle className="h-4 w-4 text-amber-600" />
                  <span className="text-sm text-amber-800 dark:text-amber-200">
                    Viewing version <strong>{selectedVersion?.version_tag}</strong> (read-only)
                  </span>
                </div>
              )}
              <AssessmentTable 
                assessmentData={displayData}
                updateAssessmentScore={isViewingHistory ? async () => {} : handleScoreUpdate}
                onItemClick={handleItemClick}
              />
            </>
          )}
        </TabsContent>

        <TabsContent value="dashboard" className="space-y-6">
          {loading ? (
            <div className="flex items-center justify-center p-8">
              <Loader2 className="h-8 w-8 animate-spin" />
              <span className="ml-2">Loading assessment data...</span>
            </div>
          ) : (
            <>
              {/* Content based on dashboard mode */}
              {dashboardMode === 'summary' ? (
                <>
                  {/* Summary Mode - Category Averages Radar Chart with Overlay Summary */}
                  <div className="border rounded-lg bg-card overflow-hidden">
                    {/* Header */}
                    <div className="p-4 border-b flex items-start justify-between">
                      <div>
                        <h3 className="text-lg font-semibold">Assessment Summary</h3>
                        <p className="text-sm text-muted-foreground">
                          High-level overview showing average scores by category
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="default"
                          onClick={() => setDashboardMode('summary')}
                          className="flex items-center gap-2"
                          size="sm"
                        >
                          <Layout className="h-4 w-4" />
                          Summary
                        </Button>
                        <Button
                          variant="outline"
                          onClick={() => setDashboardMode('detail')}
                          className="flex items-center gap-2"
                          size="sm"
                        >
                          <Layers className="h-4 w-4" />
                          Detail
                        </Button>
                      </div>
                    </div>
                    
                    {/* Chart container */}
                    <div className="p-4 relative">
                      <RadarChart 
                        assessmentData={categorySummary.map(cat => ({
                          id: cat.category,
                          name: getCategoryLabel(cat.category),
                          category: cat.category as any,
                          existence: cat.avgExistence,
                          execution: cat.avgExecution,
                          completed: false
                        }))} 
                      />
                      
                      {/* Overlayed Summary Panel - Right Aligned */}
                      <div className={`absolute top-8 right-8 bg-background/90 backdrop-blur-sm border border-border/50 rounded-lg shadow-lg transition-all duration-200 ${legendCollapsed ? 'w-auto' : 'w-64'}`}>
                        <div className="p-3 flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-foreground">Category Scores</h4>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6"
                            onClick={() => setLegendCollapsed(!legendCollapsed)}
                          >
                            {legendCollapsed ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronUp className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                        {!legendCollapsed && (
                          <>
                            <div className="px-3 pb-3 space-y-2">
                              {categorySummary.map((cat) => (
                                <div 
                                  key={cat.category}
                                  className="flex items-center justify-between text-xs hover:bg-accent/50 rounded px-2 py-1.5 cursor-pointer transition-colors"
                                  onClick={() => {
                                    setDashboardMode('detail');
                                    setDetailCategory(cat.category);
                                  }}
                                >
                                  <div className="flex items-center gap-2">
                                    <div 
                                      className="w-2 h-2 rounded-full flex-shrink-0"
                                      style={{ backgroundColor: getCategoryColor(cat.category) }}
                                    />
                                    <span className="text-muted-foreground truncate max-w-[100px]">
                                      {getCategoryLabel(cat.category)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-foreground">
                                    <span>{cat.avgExistence}</span>
                                    <span className="text-muted-foreground">/</span>
                                    <span>{cat.avgExecution}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            <div className="px-3 pb-3 pt-2 border-t border-border/50 text-xs text-muted-foreground">
                              <span>Existence / Execution</span>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  {/* Detail Mode */}
                  <div className="border rounded-lg bg-card overflow-hidden">
                    {/* Header */}
                    <div className="p-4 border-b flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          {detailCategory !== 'all' && (
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: getCategoryColor(detailCategory) }}
                            />
                          )}
                          <h3 className="text-lg font-semibold">
                            {detailCategory === 'all' ? 'All Categories' : getCategoryLabel(detailCategory)}
                          </h3>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {detailCategory === 'all' 
                            ? 'Detailed assessment overview for all categories'
                            : `Focus view for ${getCategoryLabel(detailCategory)} category`
                          }
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          onClick={() => setDashboardMode('summary')}
                          className="flex items-center gap-2"
                          size="sm"
                        >
                          <Layout className="h-4 w-4" />
                          Summary
                        </Button>
                        <Button
                          variant="default"
                          onClick={() => setDashboardMode('detail')}
                          className="flex items-center gap-2"
                          size="sm"
                        >
                          <Layers className="h-4 w-4" />
                          Detail
                        </Button>
                        <Select value={detailCategory} onValueChange={setDetailCategory}>
                          <SelectTrigger className="w-[200px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="all">All Categories</SelectItem>
                            <SelectItem value="objectives">Strategic Business Objectives</SelectItem>
                            <SelectItem value="team">Team</SelectItem>
                            <SelectItem value="analytics-needs">Analytics ROI Framework</SelectItem>
                            <SelectItem value="business-cases">Business Case Development</SelectItem>
                            <SelectItem value="data-structure">Data Architecture Design</SelectItem>
                            <SelectItem value="ai">AI Strategy</SelectItem>
                            <SelectItem value="governance">Data Governance Framework</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    
                    {/* Chart container */}
                    <div className="p-4">
                      <RadarChart 
                        assessmentData={getFilteredAssessmentData()}
                        selectedCategory={detailCategory !== 'all' ? detailCategory : null}
                      />
                    </div>
                  </div>
                  
                  {/* Detail Table */}
                  <DashboardTable 
                    assessmentData={getFilteredAssessmentData()}
                    updateAssessmentScore={isViewingHistory ? async () => {} : handleScoreUpdate}
                    onItemClick={handleItemClick}
                  />
                  
                </>
              )}
            </>
          )}
        </TabsContent>
      </Tabs>

      {/* Publish Dialog */}
      <AssessmentPublishDialog
        open={showPublishDialog}
        onOpenChange={setShowPublishDialog}
        versionTag={nextVersionTag}
        onPublish={handlePublish}
        publishing={publishing}
        hasGithubConnection={hasGithubConnection}
      />
    </div>
  );
};