import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ChevronRight, BarChart3 } from 'lucide-react';

interface AssessmentData {
  id: string;
  name: string;
  category: 'objectives' | 'team' | 'analytics-needs' | 'business-cases' | 'data-structure' | 'ai' | 'governance';
  existence: number;
  execution: number;
  completed: boolean;
  documentation?: string;
  parentId?: string;
  isParent?: boolean;
}

interface CategoryOverviewProps {
  assessmentData: AssessmentData[];
  onCategoryClick: (category: string) => void;
}

interface CategorySummary {
  category: string;
  name: string;
  moduleCount: number;
  completedCount: number;
  avgExistence: number;
  avgExecution: number;
  completionRate: number;
  color: string;
}

export const CategoryOverview = ({ assessmentData, onCategoryClick }: CategoryOverviewProps) => {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'objectives': return 'hsl(var(--objectives))';
      case 'team': return 'hsl(var(--primary))';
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
      case 'objectives': return 'Strategic Objectives';
      case 'team': return 'Team & Organization';
      case 'analytics-needs': return 'Analytics Needs';
      case 'business-cases': return 'Business Cases';
      case 'data-structure': return 'Data & Technology';
      case 'ai': return 'AI & Machine Learning';
      case 'governance': return 'Governance & Implementation';
      default: return category;
    }
  };

  const calculateCategorySummaries = (): CategorySummary[] => {
    const categories = ['objectives', 'team', 'analytics-needs', 'business-cases', 'data-structure', 'ai', 'governance'];
    
    return categories.map(category => {
      // Only count main modules (not sub-modules) for cleaner averages
      const categoryModules = assessmentData.filter(item => 
        item.category === category && !item.parentId
      );
      
      const moduleCount = categoryModules.length;
      // A module is completed if it has an existence rating (>0) AND has documentation
      const completedCount = categoryModules.filter(item => 
        item.existence > 0 && item.documentation && item.documentation.trim().length > 0
      ).length;
      
      // Only include rated items (score > 0) in averages
      const ratedExistence = categoryModules.filter(item => item.existence > 0);
      const ratedExecution = categoryModules.filter(item => item.execution > 0);
      
      const avgExistence = ratedExistence.length > 0 
        ? Math.round(ratedExistence.reduce((sum, item) => sum + item.existence, 0) / ratedExistence.length)
        : 0;
      
      const avgExecution = ratedExecution.length > 0 
        ? Math.round(ratedExecution.reduce((sum, item) => sum + item.execution, 0) / ratedExecution.length)
        : 0;
      
      const completionRate = moduleCount > 0 
        ? Math.round((completedCount / moduleCount) * 100)
        : 0;

      return {
        category,
        name: getCategoryLabel(category),
        moduleCount,
        completedCount,
        avgExistence,
        avgExecution,
        completionRate,
        color: getCategoryColor(category)
      };
    });
  };

  const categorySummaries = calculateCategorySummaries();

  const getScoreLabel = (score: number) => {
    if (score === 0) return 'Not Started';
    if (score === 1) return 'Beginning';
    if (score === 2) return 'Developing';
    if (score === 3) return 'Established';
    if (score === 4) return 'Advanced';
    return 'Optimized';
  };

  const getScoreColor = (score: number) => {
    if (score === 0) return 'text-muted-foreground';
    if (score === 1) return 'text-amber-500';
    if (score === 2) return 'text-yellow-500';
    if (score === 3) return 'text-blue-500';
    if (score === 4) return 'text-emerald-500';
    return 'text-green-500';
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 mb-6">
        <BarChart3 className="h-5 w-5" />
        <h2 className="text-xl font-semibold">Category Overview</h2>
        <Badge variant="outline">{categorySummaries.length} Categories</Badge>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categorySummaries.map((summary) => (
          <Card 
            key={summary.category}
            className="cursor-pointer hover:shadow-lg transition-all duration-200 border-l-4"
            style={{ borderLeftColor: summary.color }}
            onClick={() => onCategoryClick(summary.category)}
          >
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-semibold">
                  {summary.name}
                </CardTitle>
                <ChevronRight className="h-4 w-4 text-muted-foreground" />
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>{summary.moduleCount} modules</span>
                <span>•</span>
                <span>{summary.completedCount} completed</span>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Completion Progress */}
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Completion</span>
                  <span className="font-medium">{summary.completionRate}%</span>
                </div>
                <Progress value={summary.completionRate} className="h-2" />
              </div>

              {/* Average Scores */}
              <div className="grid grid-cols-2 gap-3">
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Existence</div>
                  <div className={`text-lg font-bold ${getScoreColor(summary.avgExistence)}`}>
                    {summary.avgExistence}/5
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {getScoreLabel(summary.avgExistence)}
                  </div>
                </div>
                
                <div className="text-center p-3 bg-muted/50 rounded-lg">
                  <div className="text-xs text-muted-foreground mb-1">Execution</div>
                  <div className={`text-lg font-bold ${getScoreColor(summary.avgExecution)}`}>
                    {summary.avgExecution}/5
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {getScoreLabel(summary.avgExecution)}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};