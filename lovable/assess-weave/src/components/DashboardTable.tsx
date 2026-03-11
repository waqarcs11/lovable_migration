import React, { useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Download, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Slider } from '@/components/ui/slider';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

interface AssessmentData {
  id: string;
  name: string;
  category: 'objectives' | 'team' | 'analytics-needs' | 'business-cases' | 'data-structure' | 'ai' | 'governance';
  existence: number;
  execution: number;
  parentId?: string;
  isParent?: boolean;
}

interface DashboardTableProps {
  assessmentData: AssessmentData[];
  updateAssessmentScore: (id: string, field: 'existence' | 'execution', value: number) => void;
  onItemClick?: (itemId: string) => void;
}

const existenceLabels = [
  'Not defined',
  'Basic awareness', 
  'Partially defined',
  'Well defined',
  'Comprehensive',
  'Best in class'
];

const executionLabels = [
  'Not implemented',
  'Initial attempts',
  'Partially implemented', 
  'Well executed',
  'Highly effective',
  'Exceptional execution'
];

export const DashboardTable: React.FC<DashboardTableProps> = ({
  assessmentData,
  updateAssessmentScore,
  onItemClick
}) => {
  // Debounce ref to prevent rapid save calls
  const debounceTimers = useRef<Record<string, NodeJS.Timeout>>({});

  const debouncedUpdateScore = useCallback((id: string, field: 'existence' | 'execution', value: number) => {
    const key = `${id}-${field}`;
    if (debounceTimers.current[key]) {
      clearTimeout(debounceTimers.current[key]);
    }
    debounceTimers.current[key] = setTimeout(() => {
      updateAssessmentScore(id, field, value);
    }, 300);
  }, [updateAssessmentScore]);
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

  const getScoreTooltip = (score: number, type: 'existence' | 'execution') => {
    return type === 'existence' ? existenceLabels[score] : executionLabels[score];
  };

  return (
    <TooltipProvider>
    <div className="space-y-4">
      {/* Assessment Table */}
      <Card className="overflow-hidden bg-gradient-card border-border/50">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Dashboard Overview</h2>
              <Badge variant="secondary" className="text-xs">
                {assessmentData.length} Items
              </Badge>
            </div>
            <Button variant="outline" size="sm">
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>

           <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-background/95 backdrop-blur-sm">
                <tr className="border-b border-border/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">ID</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Category</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground min-w-[300px]">Name</th>
                  <th className="text-center py-3 px-4 font-medium text-existence">
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Existence</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-muted-foreground hover:text-existence cursor-help transition-colors" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs p-3">
                          <p className="font-medium mb-2">Level of Existence</p>
                          <div className="space-y-1 text-xs">
                            {existenceLabels.map((label, i) => (
                              <div key={i}><span className="font-mono bg-accent px-1 rounded mr-1">{i}</span>{label}</div>
                            ))}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                  <th className="text-center py-3 px-4 font-medium text-execution">
                    <div className="flex items-center justify-center gap-1.5">
                      <span>Execution</span>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Info className="h-4 w-4 text-muted-foreground hover:text-execution cursor-help transition-colors" />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="max-w-xs p-3">
                          <p className="font-medium mb-2">Level of Execution</p>
                          <div className="space-y-1 text-xs">
                            {executionLabels.map((label, i) => (
                              <div key={i}><span className="font-mono bg-accent px-1 rounded mr-1">{i}</span>{label}</div>
                            ))}
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {assessmentData.map((item, index) => (
                  <tr 
                    key={item.id} 
                    className="border-b border-border/30 hover:bg-accent/50 transition-colors"
                  >
                    <td className="py-4 px-4">
                      <span className="text-muted-foreground font-mono text-sm">{item.id}</span>
                    </td>
                    <td className="py-4 px-4">
                      <Badge 
                        variant="outline" 
                        className={`text-xs ${getCategoryColor(item.category)}`}
                      >
                        {getCategoryLabel(item.category)}
                      </Badge>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        {item.parentId && <span className="text-muted-foreground text-sm">→</span>}
                        <span 
                          className={`font-medium cursor-pointer hover:text-primary transition-colors duration-200 hover:underline ${item.parentId ? 'ml-4' : ''}`}
                          onClick={() => onItemClick?.(item.id)}
                        >
                          {item.name}
                        </span>
                        {item.isParent && (
                          <Badge variant="secondary" className="text-xs">Parent</Badge>
                        )}
                      </div>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="h-8 w-10 font-mono text-sm border-existence/30 hover:border-existence hover:bg-existence/10 transition-all"
                          >
                            {item.existence}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-6">
                          <div className="space-y-4">
                            <div>
                              <h3 className="font-semibold text-lg">Update Existence</h3>
                              <p className="text-sm text-muted-foreground">Existence Level: {item.existence}</p>
                            </div>
                            <div className="space-y-2">
                              <Slider
                                value={[item.existence]}
                                onValueChange={(value) => debouncedUpdateScore(item.id, 'existence', value[0])}
                                max={5}
                                min={0}
                                step={1}
                                className="w-full"
                              />
                              <p className="text-sm text-muted-foreground">
                                {getScoreTooltip(item.existence, 'existence')}
                              </p>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </td>
                    <td className="py-4 px-4 text-center">
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button 
                            variant="outline" 
                            size="sm"
                            className="h-8 w-10 font-mono text-sm border-execution/30 hover:border-execution hover:bg-execution/10 transition-all"
                          >
                            {item.execution}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-80 p-6">
                          <div className="space-y-4">
                            <div>
                              <h3 className="font-semibold text-lg">Update Execution</h3>
                              <p className="text-sm text-muted-foreground">Execution Level: {item.execution}</p>
                            </div>
                            <div className="space-y-2">
                              <Slider
                                value={[item.execution]}
                                onValueChange={(value) => debouncedUpdateScore(item.id, 'execution', value[0])}
                                max={5}
                                min={0}
                                step={1}
                                className="w-full"
                              />
                              <p className="text-sm text-muted-foreground">
                                {getScoreTooltip(item.execution, 'execution')}
                              </p>
                            </div>
                          </div>
                        </PopoverContent>
                      </Popover>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
    </div>
    </TooltipProvider>
  );
};
