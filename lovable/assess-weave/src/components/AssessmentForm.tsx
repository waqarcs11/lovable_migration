import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { ChevronLeft, ChevronRight, FileText, HelpCircle } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';

interface AssessmentFormProps {
  assessmentData: Array<{
    id: string;
    name: string;
    category: string;
    existence: number;
    execution: number;
    completed: boolean;
  }>;
  updateAssessmentScore: (id: string, field: 'existence' | 'execution', value: number) => void;
  markModuleComplete: (id: string) => void;
}

export const AssessmentForm = ({ assessmentData, updateAssessmentScore, markModuleComplete }: AssessmentFormProps) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [currentField, setCurrentField] = useState<'existence' | 'execution'>('existence');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const currentItem = assessmentData[currentIndex];
  const currentValue = currentItem ? currentItem[currentField] : 0;

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'objectives': return 'bg-objectives/20 text-objectives border-objectives/30';
      case 'team': return 'bg-team/20 text-team border-team/30';
      case 'analytics-needs': return 'bg-analytics-needs/20 text-analytics-needs border-analytics-needs/30';
      case 'business-cases': return 'bg-business-cases/20 text-business-cases border-business-cases/30';
      case 'data-structure': return 'bg-data-structure/20 text-data-structure border-data-structure/30';
      case 'ai': return 'bg-ai/20 text-ai border-ai/30';
      case 'governance': return 'bg-governance/20 text-governance border-governance/30';
      default: return 'bg-primary/20 text-primary border-primary/30';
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
      default: return category;
    }
  };

  const getScoreLabel = (score: number, type: 'existence' | 'execution') => {
    if (type === 'existence') {
      const labels = ['Not defined', 'Basic awareness', 'Partially defined', 'Well defined', 'Comprehensive', 'Best in class'];
      return labels[score] || labels[0];
    } else {
      const labels = ['Not implemented', 'Initial attempts', 'Partially implemented', 'Well executed', 'Highly effective', 'Exceptional execution'];
      return labels[score] || labels[0];
    }
  };

  const handleScoreChange = (values: number[]) => {
    if (currentItem) {
      updateAssessmentScore(currentItem.id, currentField, values[0]);
    }
  };

  const handleNext = () => {
    if (currentField === 'existence') {
      setCurrentField('execution');
    } else {
      setCurrentField('existence');
      if (currentIndex < assessmentData.length - 1) {
        setCurrentIndex(currentIndex + 1);
      }
    }
  };

  const handlePrevious = () => {
    if (currentField === 'execution') {
      setCurrentField('existence');
    } else {
      setCurrentField('execution');
      if (currentIndex > 0) {
        setCurrentIndex(currentIndex - 1);
      }
    }
  };

  const isLastStep = currentIndex === assessmentData.length - 1 && currentField === 'execution';
  const isFirstStep = currentIndex === 0 && currentField === 'existence';

  const totalSteps = assessmentData.length * 2;
  const currentStep = (currentIndex * 2) + (currentField === 'execution' ? 2 : 1);

  if (!currentItem) return null;

  return (
    <div className="space-y-6">
      {assessmentData.map((item, index) => (
        <Card key={item.id} className="p-6 hover:shadow-md transition-shadow">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="font-semibold text-lg">{item.name}</h3>
              <div className="flex gap-2">
                <Badge variant="outline" className="text-xs">
                  {getCategoryLabel(item.category)}
                </Badge>
                {item.completed && (
                  <Badge className="text-xs bg-green-500 hover:bg-green-600">
                    Completed
                  </Badge>
                )}
              </div>
            </div>
            
            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium">Existence Score</label>
                  <span className="text-sm font-mono">{item.existence}/5</span>
                </div>
                <Slider
                  value={[item.existence]}
                  onValueChange={(values) => updateAssessmentScore(item.id, 'existence', values[0])}
                  max={5}
                  step={1}
                  className="flex-1"
                />
                <p className="text-xs text-muted-foreground">
                  {getScoreLabel(item.existence, 'existence')}
                </p>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-medium">Execution Score</label>
                  <span className="text-sm font-mono">{item.execution}/5</span>
                </div>
                <Slider
                  value={[item.execution]}
                  onValueChange={(values) => updateAssessmentScore(item.id, 'execution', values[0])}
                  max={5}
                  step={1}
                  className="flex-1"
                />
                <p className="text-xs text-muted-foreground">
                  {getScoreLabel(item.execution, 'execution')}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t">
              <div className="flex justify-between items-center">
                <div className="text-sm">
                  <span className="font-medium">Progress: </span>
                  <span className="text-muted-foreground">
                    Existence: {item.existence}/5 | Execution: {item.execution}/5
                  </span>
                </div>
                <Button 
                  onClick={() => markModuleComplete(item.id)}
                  disabled={item.completed}
                  variant={item.completed ? "outline" : "default"}
                  size="sm"
                  className="min-w-[100px]"
                >
                  {item.completed ? "Completed" : "Mark Complete"}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};