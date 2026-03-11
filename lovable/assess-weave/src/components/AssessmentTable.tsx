import React from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Filter, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { validateTextInput, INPUT_LIMITS, validateAssessmentScore } from '@/utils/inputValidation';

interface AssessmentData {
  id: string;
  name: string;
  category: 'objectives' | 'team' | 'analytics-needs' | 'business-cases' | 'data-structure' | 'ai' | 'governance';
  existence: number;
  execution: number;
  parentId?: string;
  isParent?: boolean;
}

interface AssessmentTableProps {
  assessmentData: AssessmentData[];
  updateAssessmentScore: (id: string, field: 'existence' | 'execution', value: number) => void;
  onItemClick?: (itemId: string) => void;
}

export const AssessmentTable: React.FC<AssessmentTableProps> = ({
  assessmentData,
  updateAssessmentScore,
  onItemClick
}) => {
  const [scoreMode, setScoreMode] = React.useState<'existence' | 'execution'>('existence');
  const [searchTerm, setSearchTerm] = React.useState('');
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

  const handleScoreUpdate = (id: string, field: 'existence' | 'execution', score: number) => {
    const validation = validateAssessmentScore(score);
    if (validation.isValid) {
      updateAssessmentScore(id, field, validation.value);
    }
  };

  const getScoreTooltip = (score: number, type: 'existence' | 'execution') => {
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
    
    return type === 'existence' ? existenceLabels[score] : executionLabels[score];
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const validation = validateTextInput(e.target.value, INPUT_LIMITS.SEARCH);
    setSearchTerm(validation.sanitized);
  };

  return (
    <TooltipProvider>
    <div className="space-y-4">
      {/* Assessment Table */}
      <Card className="overflow-hidden bg-gradient-card border-border/50">
        <div className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <h2 className="text-xl font-semibold">Assessment Review</h2>
              <Badge variant="secondary" className="text-xs">
                {assessmentData.length} Items
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Mode:</span>
                <div className="flex bg-accent/50 rounded-lg p-1">
                  <Button
                    variant={scoreMode === 'existence' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setScoreMode('existence')}
                    className="text-xs"
                  >
                    Existence
                  </Button>
                  <Button
                    variant={scoreMode === 'execution' ? 'default' : 'ghost'}
                    size="sm"
                    onClick={() => setScoreMode('execution')}
                    className="text-xs"
                  >
                    Execution
                  </Button>
                </div>
              </div>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>

           <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-background/95 backdrop-blur-sm">
                <tr className="border-b border-border/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Category</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground min-w-[300px]">Name</th>
                  <th className="text-center py-3 px-4 font-medium text-muted-foreground w-48">
                    Level of {scoreMode === 'existence' ? 'Existence' : 'Execution'}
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
                         <Badge 
                           variant="outline" 
                           className={`text-xs ${getCategoryColor(item.category)}`}
                         >
                           {getCategoryLabel(item.category)}
                         </Badge>
                       </td>
                       <td className="py-4 px-4">
                         <div className="flex items-center gap-3">
                           <span className="text-muted-foreground font-mono text-sm">{item.id}</span>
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
                         </div>
                       </td>
                       <td className="py-4 px-4 text-center">
                         <div className="flex items-center justify-center gap-1">
                           {[0, 1, 2, 3, 4, 5].map((score) => (
                             <Tooltip key={score}>
                               <TooltipTrigger asChild>
                                  <Button
                                    variant={item[scoreMode] === score ? 'default' : 'outline'}
                                    size="sm"
                                    onClick={() => handleScoreUpdate(item.id, scoreMode, score)}
                                    className="w-8 h-8 p-0 text-xs"
                                  >
                                    {score}
                                  </Button>
                               </TooltipTrigger>
                               <TooltipContent className="bg-popover text-popover-foreground border">
                                 <p className="font-medium">{scoreMode === 'existence' ? 'Existence' : 'Execution'} Level {score}</p>
                                 <p className="text-sm">({getScoreTooltip(score, scoreMode)})</p>
                               </TooltipContent>
                             </Tooltip>
                           ))}
                         </div>
                       </td>
                     </tr>
                   ))}
               </tbody>
            </table>
          </div>
        </div>
      </Card>

      {/* Score Legend */}
      <Card className="p-4 bg-gradient-card border-border/50">
        <h3 className="font-medium mb-3">Scoring Guide</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <h4 className="font-medium text-muted-foreground mb-2">Level of Existence</h4>
            <div className="space-y-1 text-xs">
              <div><span className="font-mono bg-accent px-1 rounded">0</span> Not defined</div>
              <div><span className="font-mono bg-accent px-1 rounded">1</span> Basic awareness</div>
              <div><span className="font-mono bg-accent px-1 rounded">2</span> Partially defined</div>
              <div><span className="font-mono bg-accent px-1 rounded">3</span> Well defined</div>
              <div><span className="font-mono bg-accent px-1 rounded">4</span> Comprehensive</div>
              <div><span className="font-mono bg-accent px-1 rounded">5</span> Best in class</div>
            </div>
          </div>
          <div>
            <h4 className="font-medium text-muted-foreground mb-2">Level of Execution</h4>
            <div className="space-y-1 text-xs">
              <div><span className="font-mono bg-accent px-1 rounded">0</span> Not implemented</div>
              <div><span className="font-mono bg-accent px-1 rounded">1</span> Initial attempts</div>
              <div><span className="font-mono bg-accent px-1 rounded">2</span> Partially implemented</div>
              <div><span className="font-mono bg-accent px-1 rounded">3</span> Well executed</div>
              <div><span className="font-mono bg-accent px-1 rounded">4</span> Highly effective</div>
              <div><span className="font-mono bg-accent px-1 rounded">5</span> Exceptional execution</div>
            </div>
          </div>
        </div>
      </Card>
    </div>
    </TooltipProvider>
  );
};