import React, { useState, useRef, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Slider } from '@/components/ui/slider';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { ChevronLeft, ChevronRight, ChevronDown, Info, FileText, MessageCircle, Save } from 'lucide-react';
import MDEditor from '@uiw/react-md-editor';
import { ChatWidget } from '@/components/ChatWidget';
import { useChat } from '@/contexts/ChatContext';
import { sanitizeMarkdown, validateAssessmentScore, INPUT_LIMITS } from '@/utils/inputValidation';
import { toast } from 'sonner';

interface AssessmentData {
  id: string;
  name: string;
  category: 'objectives' | 'team' | 'analytics-needs' | 'business-cases' | 'data-structure' | 'ai' | 'governance';
  existence: number;
  execution: number;
  completed: boolean;
  description?: string;
  notes?: string;
  documentation?: string;
  parentId?: string;
  isParent?: boolean;
}

interface GuidedAssessmentProps {
  assessmentData: AssessmentData[];
  updateAssessmentScore: (id: string, field: 'existence' | 'execution', value: number) => Promise<void>;
  markModuleComplete: (id: string) => Promise<void>;
  selectedItemId?: string | null;
  onClearSelection?: () => void;
  saveNotes?: (moduleId: string, notes: string) => Promise<void>;
  saveDocumentation?: (moduleId: string, documentation: string, changeNotes?: string) => Promise<void>;
  saving?: boolean;
  selectedCategory?: string | null;
}

export const GuidedAssessment = ({ 
  assessmentData, 
  updateAssessmentScore, 
  markModuleComplete,
  selectedItemId,
  onClearSelection,
  saveNotes,
  saveDocumentation,
  saving = false,
  selectedCategory
}: GuidedAssessmentProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedCategoryState, setSelectedCategoryState] = useState<string>(selectedCategory || 'all');
  const [localNotes, setLocalNotes] = useState<Record<string, string>>({});
  const [localDocumentation, setLocalDocumentation] = useState<Record<string, string>>({});
  const [scoreMode, setScoreMode] = useState<'existence' | 'execution'>('existence');
  const [hasUnsavedDocChanges, setHasUnsavedDocChanges] = useState<Record<string, boolean>>({});
  const [isSavingDoc, setIsSavingDoc] = useState(false);
  const [showChangelogDialog, setShowChangelogDialog] = useState(false);
  const [changelogNotes, setChangelogNotes] = useState('');
  const { addMessage, toggleChat } = useChat();
  const { resolvedTheme } = useTheme();
  
  // Debounce ref for notes auto-save
  const notesDebounceRef = useRef<Record<string, NodeJS.Timeout>>({});

  // Initialize local notes and documentation with data from database
  React.useEffect(() => {
    const notesFromData: Record<string, string> = {};
    const docsFromData: Record<string, string> = {};
    assessmentData.forEach(item => {
      if (item.notes) {
        notesFromData[item.id] = item.notes;
      }
      if (item.documentation) {
        docsFromData[item.id] = item.documentation;
      }
    });
    setLocalNotes(notesFromData);
    setLocalDocumentation(docsFromData);
    setHasUnsavedDocChanges({});
  }, [assessmentData]);

  // Update selected category when prop changes
  React.useEffect(() => {
    if (selectedCategory) {
      setSelectedCategoryState(selectedCategory);
      setCurrentIndex(0);
    }
  }, [selectedCategory]);

  // Handle selectedItemId from external clicks
  React.useEffect(() => {
    if (selectedItemId) {
      const itemIndex = assessmentData.findIndex(item => item.id === selectedItemId);
      if (itemIndex !== -1) {
        setSelectedCategoryState('all');
        setCurrentIndex(itemIndex);
        onClearSelection?.();
      }
    }
  }, [selectedItemId, assessmentData, onClearSelection]);

  // Filter data based on selected category
  const filteredData = selectedCategoryState === 'all' 
    ? assessmentData 
    : assessmentData.filter(item => item.category === selectedCategoryState);

  const currentItem = filteredData[currentIndex];
  
  if (!currentItem) return null;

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
      case 'objectives': return 'Objectives';
      case 'team': return 'Team';
      case 'analytics-needs': return 'Analytics Needs';
      case 'business-cases': return 'Business Cases';
      case 'data-structure': return 'Data Structure & Technology';
      case 'ai': return 'AI & Machine Learning';
      case 'governance': return 'Governance & Implementation';
      case 'all': return 'All Categories';
      default: return category;
    }
  };

  const getScoreLabel = (score: number) => {
    if (score === 0) return 'Not defined';
    if (score <= 2) return 'Basic';
    if (score <= 4) return 'Developing';
    return 'Advanced';
  };

  const handleNext = () => {
    if (currentIndex < filteredData.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const handleCategoryChange = (category: string) => {
    setSelectedCategoryState(category);
    setCurrentIndex(0);
  };

  // Notes - auto-save with debounce
  const updateNotes = useCallback((value: string | undefined) => {
    const noteValue = value || '';
    const sanitized = sanitizeMarkdown(noteValue);
    const limitedContent = sanitized.length > INPUT_LIMITS.NOTES 
      ? sanitized.slice(0, INPUT_LIMITS.NOTES)
      : sanitized;

    setLocalNotes(prev => ({
      ...prev,
      [currentItem.id]: limitedContent
    }));

    // Clear existing debounce for this module
    if (notesDebounceRef.current[currentItem.id]) {
      clearTimeout(notesDebounceRef.current[currentItem.id]);
    }

    // Auto-save notes after 1 second of no typing
    if (saveNotes) {
      notesDebounceRef.current[currentItem.id] = setTimeout(async () => {
        try {
          await saveNotes(currentItem.id, limitedContent);
        } catch (error) {
          console.error('Failed to auto-save notes:', error);
        }
      }, 1000);
    }
  }, [currentItem?.id, saveNotes]);

  // Documentation - explicit save only
  const updateDocumentation = (value: string | undefined) => {
    const docValue = value || '';
    const sanitized = sanitizeMarkdown(docValue);
    const limitedContent = sanitized.length > INPUT_LIMITS.NOTES 
      ? sanitized.slice(0, INPUT_LIMITS.NOTES)
      : sanitized;

    setLocalDocumentation(prev => ({
      ...prev,
      [currentItem.id]: limitedContent
    }));

    setHasUnsavedDocChanges(prev => ({
      ...prev,
      [currentItem.id]: true
    }));
  };

  const handleSaveDocumentation = () => {
    setShowChangelogDialog(true);
  };

  const confirmSaveDocumentation = async (skipChangelog: boolean) => {
    if (!saveDocumentation) return;
    
    setIsSavingDoc(true);
    try {
      await saveDocumentation(
        currentItem.id, 
        localDocumentation[currentItem.id] || '',
        skipChangelog ? undefined : changelogNotes
      );
      setHasUnsavedDocChanges(prev => ({
        ...prev,
        [currentItem.id]: false
      }));
      setShowChangelogDialog(false);
      setChangelogNotes('');
      toast.success('Documentation saved');
    } catch (error) {
      toast.error('Failed to save documentation');
    } finally {
      setIsSavingDoc(false);
    }
  };

  const handleChatHelp = () => {
    const currentModule = currentItem.name;
    const currentCategory = getCategoryLabel(currentItem.category);
    
    addMessage(
      `I'd like help filling in details for the "${currentModule}" module in the ${currentCategory} category. What information should I include?`,
      'user'
    );
    
    toggleChat();
  };

  const hasDocContent = localDocumentation[currentItem.id] && localDocumentation[currentItem.id].trim().length > 0;

  const getModuleDescription = (name: string) => {
    const descriptions: Record<string, string> = {
      'Strategic Business Objectives': 'Define clear business goals and objectives that analytics initiatives should support. This includes identifying key performance indicators, success metrics, and alignment with organizational strategy.',
      'Analytics ROI Framework': 'Establish a framework for measuring return on investment from analytics initiatives, including cost-benefit analysis and value realization tracking.',
      'Success Metrics Definition': 'Define specific, measurable criteria for evaluating the success of analytics projects and initiatives.',
    };
    return descriptions[name] || 'Module description would be provided here with detailed explanation of requirements and best practices.';
  };

  const getCategoryProgress = () => {
    const currentCategory = currentItem.category;
    const categoryItems = assessmentData.filter(item => item.category === currentCategory);
    const currentCategoryIndex = categoryItems.findIndex(item => item.id === currentItem.id);
    return {
      current: currentCategoryIndex + 1,
      total: categoryItems.length,
      percentage: ((currentCategoryIndex + 1) / categoryItems.length) * 100
    };
  };

  const categoryProgress = getCategoryProgress();

  return (
    <div className="space-y-4 pb-32">

      {/* Header Row: 3-column grid for proper centering */}
      <div className="grid grid-cols-3 items-center gap-4">
        {/* Left: Category Dropdown */}
        <div className="flex justify-start">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-4 rounded-full border-2 text-xs font-medium"
                style={{ 
                  borderColor: getCategoryColor(currentItem.category),
                  color: getCategoryColor(currentItem.category),
                  backgroundColor: `${getCategoryColor(currentItem.category)}15`
                }}
              >
                {getCategoryLabel(currentItem.category)}
                <ChevronDown className="h-3 w-3 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-64">
              <DropdownMenuItem onClick={() => handleCategoryChange('all')}>
                All Categories
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('objectives')}>
                Objectives
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('team')}>
                Team
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('analytics-needs')}>
                Analytics Needs
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('business-cases')}>
                Business Cases
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('data-structure')}>
                Data Structure & Technology
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('ai')}>
                AI & Machine Learning
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleCategoryChange('governance')}>
                Governance & Implementation
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Center: Navigation with Progress */}
        <div className="flex items-center justify-center gap-3">
          <Button 
            variant="outline" 
            size="icon"
            className="h-9 w-9"
            onClick={handlePrevious}
            disabled={currentIndex === 0}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          
          <div className="flex items-center gap-3">
            <Progress 
              value={categoryProgress.percentage} 
              className="h-2 w-24"
              style={{
                '--progress-background': getCategoryColor(currentItem.category)
              } as React.CSSProperties}
            />
            <span className="text-sm text-muted-foreground whitespace-nowrap">
              {categoryProgress.current} of {categoryProgress.total} • {getCategoryLabel(currentItem.category)}
            </span>
          </div>

          <Button 
            variant="default"
            size="icon"
            className="h-9 w-9 bg-primary text-primary-foreground hover:bg-primary/90"
            onClick={handleNext}
            disabled={currentIndex === filteredData.length - 1}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        {/* Right: Empty placeholder for grid balance */}
        <div />
      </div>

      {/* 3-Tile Layout */}
      <div className="grid grid-cols-12 gap-4">
        
        {/* Tile 1 — Objective Context (4 cols) */}
        <Card className="col-span-4">
          <CardContent className="p-5 space-y-3">
            {/* Module Name & Info */}
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg font-semibold leading-tight">{currentItem.name}</h2>
                {currentItem.isParent && (
                  <Badge variant="secondary" className="text-xs">
                    Parent Module
                  </Badge>
                )}
              </div>
              {currentItem.parentId && (
                <div className="text-xs text-muted-foreground">
                  Part of {assessmentData.find(item => item.id === currentItem.parentId)?.name}
                </div>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground leading-relaxed line-clamp-3">
              {getModuleDescription(currentItem.name)}
            </p>

            {/* Details Link */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="link" size="sm" className="h-auto p-0 text-sm text-primary">
                  <Info className="h-4 w-4 mr-1" />
                  View Details
                </Button>
              </SheetTrigger>
              <SheetContent className="w-96">
                <SheetHeader>
                  <SheetTitle>{currentItem.name}</SheetTitle>
                </SheetHeader>
                <div className="mt-6 space-y-4">
                  <div>
                    <h4 className="font-medium mb-2">Description</h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {getModuleDescription(currentItem.name)}
                    </p>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-2">Assessment Criteria</h4>
                    <div className="space-y-2 text-sm">
                      <div><strong>Score 1-2:</strong> Basic or informal processes</div>
                      <div><strong>Score 3-4:</strong> Developing capabilities with some structure</div>
                      <div><strong>Score 5:</strong> Advanced, well-defined processes</div>
                    </div>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </CardContent>
        </Card>

        {/* Tile 2 — Assessment Scores (4 cols) */}
        <Card className="col-span-4">
          <CardContent className="p-5 space-y-6">
            {/* Existence Score */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Existence Score</label>
                <div className="text-right">
                  <span className="text-lg font-bold">{currentItem.existence}/5</span>
                  <span className="text-xs text-muted-foreground ml-2">{getScoreLabel(currentItem.existence)}</span>
                </div>
              </div>
              <Slider
                value={[currentItem.existence]}
                onValueChange={(value) => {
                  const validation = validateAssessmentScore(value[0]);
                  if (validation.isValid) {
                    updateAssessmentScore(currentItem.id, 'existence', validation.value);
                  }
                }}
                max={5}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Not defined</span>
                <span>Developing</span>
                <span>Advanced</span>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t" />

            {/* Execution Score */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium">Execution Score</label>
                <div className="text-right">
                  <span className="text-lg font-bold">{currentItem.execution}/5</span>
                  <span className="text-xs text-muted-foreground ml-2">{getScoreLabel(currentItem.execution)}</span>
                </div>
              </div>
              <Slider
                value={[currentItem.execution]}
                onValueChange={(value) => {
                  const validation = validateAssessmentScore(value[0]);
                  if (validation.isValid) {
                    updateAssessmentScore(currentItem.id, 'execution', validation.value);
                  }
                }}
                max={5}
                step={1}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Not implemented</span>
                <span>Developing</span>
                <span>Advanced</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tile 3 — Notes (4 cols) */}
        <Card className="col-span-4">
          <CardContent className="p-5 h-full flex flex-col">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium">Notes</label>
              <span className="text-xs text-muted-foreground">Auto-saves</span>
            </div>
            <div className="flex-1 min-h-[180px]" data-color-mode={resolvedTheme === 'dark' ? 'dark' : 'light'}>
              <MDEditor
                value={localNotes[currentItem.id] || ''}
                onChange={updateNotes}
                preview="edit"
                hideToolbar={true}
                textareaProps={{
                  placeholder: 'Add your notes, observations, or action items...'
                }}
                height={180}
              />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Documentation Card - Full Width Below */}
      <Card>
        <CardContent className="pt-6">
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-medium">Documentation</h3>
                  {hasUnsavedDocChanges[currentItem.id] && (
                    <Badge variant="outline" className="text-xs">Unsaved changes</Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {hasUnsavedDocChanges[currentItem.id] && (
                    <Button
                      size="sm"
                      onClick={handleSaveDocumentation}
                      disabled={isSavingDoc}
                    >
                      <Save className="h-4 w-4 mr-2" />
                      {isSavingDoc ? 'Saving...' : 'Save'}
                    </Button>
                  )}
                </div>
              </div>
              <div data-color-mode={resolvedTheme === 'dark' ? 'dark' : 'light'}>
                <MDEditor
                  value={localDocumentation[currentItem.id] || ''}
                  onChange={updateDocumentation}
                  preview="edit"
                  hideToolbar={false}
                  textareaProps={{
                    placeholder: 'Add detailed documentation for this module. Changes require explicit save...'
                  }}
                  height={300}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Changelog Dialog */}
      <Dialog open={showChangelogDialog} onOpenChange={setShowChangelogDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Documentation</DialogTitle>
            <DialogDescription>
              Add optional notes to describe what changed. You can skip this if you prefer.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="Describe your changes (optional)..."
              value={changelogNotes}
              onChange={(e) => setChangelogNotes(e.target.value)}
              rows={3}
            />
          </div>
          <DialogFooter className="flex gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => confirmSaveDocumentation(true)}
              disabled={isSavingDoc}
            >
              Skip & Save
            </Button>
            <Button
              onClick={() => confirmSaveDocumentation(false)}
              disabled={isSavingDoc}
            >
              {isSavingDoc ? 'Saving...' : 'Save with Notes'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
};
