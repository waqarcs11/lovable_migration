import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Trophy, Star, Target, Zap, Award, CheckCircle2, AlertCircle, TrendingUp } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface AssessmentData {
  id: string;
  name: string;
  category: 'objectives' | 'team' | 'analytics-needs' | 'business-cases' | 'data-structure' | 'ai' | 'governance';
  existence: number;
  execution: number;
}

interface AssessmentGameDashboardProps {
  assessmentData: AssessmentData[];
  updateAssessmentScore: (id: string, field: 'existence' | 'execution', value: number) => void;
}

export const AssessmentRadarChart: React.FC<AssessmentGameDashboardProps> = ({ 
  assessmentData, 
  updateAssessmentScore 
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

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

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'objectives': return Target;
      case 'team': return Star;
      case 'analytics-needs': return TrendingUp;
      case 'business-cases': return Trophy;
      case 'data-structure': return Zap;
      case 'ai': return Star;
      case 'governance': return Award;
      default: return CheckCircle2;
    }
  };

  // Calculate category statistics
  const categoryStats = React.useMemo(() => {
    const categories = ['objectives', 'team', 'analytics-needs', 'business-cases', 'data-structure', 'ai', 'governance'];
    
    return categories.map(category => {
      const categoryItems = assessmentData.filter(item => item.category === category);
      const totalItems = categoryItems.length;
      const completedItems = categoryItems.filter(item => item.existence > 0 && item.execution > 0).length;
      const partiallyCompleted = categoryItems.filter(item => (item.existence > 0) !== (item.execution > 0)).length;
      
      const totalScore = categoryItems.reduce((sum, item) => sum + item.existence + item.execution, 0);
      const maxPossibleScore = totalItems * 10; // 5 for existence + 5 for execution
      const completionPercentage = maxPossibleScore > 0 ? (totalScore / maxPossibleScore) * 100 : 0;
      
      const avgExistence = totalItems > 0 
        ? categoryItems.reduce((sum, item) => sum + item.existence, 0) / totalItems 
        : 0;
      const avgExecution = totalItems > 0 
        ? categoryItems.reduce((sum, item) => sum + item.execution, 0) / totalItems 
        : 0;

      // Achievement level based on completion
      let achievementLevel = 'bronze';
      let achievementText = 'Getting Started';
      if (completionPercentage >= 80) {
        achievementLevel = 'gold';
        achievementText = 'Excellence Achieved!';
      } else if (completionPercentage >= 60) {
        achievementLevel = 'silver';
        achievementText = 'Great Progress!';
      } else if (completionPercentage >= 30) {
        achievementLevel = 'bronze';
        achievementText = 'Building Momentum';
      }

      return {
        category,
        totalItems,
        completedItems,
        partiallyCompleted,
        completionPercentage,
        avgExistence: Math.round(avgExistence * 10) / 10,
        avgExecution: Math.round(avgExecution * 10) / 10,
        achievementLevel,
        achievementText,
        items: categoryItems
      };
    });
  }, [assessmentData]);

  // Overall progress
  const overallProgress = React.useMemo(() => {
    const totalPossible = assessmentData.length * 10;
    const totalScored = assessmentData.reduce((sum, item) => sum + item.existence + item.execution, 0);
    return totalPossible > 0 ? (totalScored / totalPossible) * 100 : 0;
  }, [assessmentData]);

  const getAchievementColor = (level: string) => {
    switch (level) {
      case 'gold': return 'text-yellow-500';
      case 'silver': return 'text-gray-400';
      case 'bronze': return 'text-orange-600';
      default: return 'text-muted-foreground';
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

  return (
    <TooltipProvider>
    <div className="space-y-6">
      {/* Overall Progress Header */}
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-secondary/10 border-primary/20">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold flex items-center gap-2">
                <Trophy className="h-6 w-6 text-primary" />
                Assessment Quest
              </h2>
              <p className="text-muted-foreground">Complete your analytics maturity journey</p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-primary">{Math.round(overallProgress)}%</div>
              <div className="text-sm text-muted-foreground">Overall Progress</div>
            </div>
          </div>
          <Progress value={overallProgress} className="h-3" />
          <div className="flex items-center justify-between mt-2 text-sm text-muted-foreground">
            <span>Keep going! You're building something amazing.</span>
            <span>{assessmentData.filter(item => item.existence > 0 && item.execution > 0).length}/{assessmentData.length} items complete</span>
          </div>
        </CardContent>
      </Card>

      {/* Category Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categoryStats.map((stat) => {
          const IconComponent = getCategoryIcon(stat.category);
          const isSelected = selectedCategory === stat.category;
          
          return (
            <Card 
              key={stat.category} 
              className={`cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-lg ${
                isSelected ? 'ring-2 ring-primary shadow-lg' : ''
              } ${stat.completionPercentage > 0 ? 'bg-gradient-card' : 'bg-card'}`}
              onClick={() => setSelectedCategory(isSelected ? null : stat.category)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div 
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: `${getCategoryColor(stat.category)}20` }}
                    >
                      <IconComponent 
                        className="h-5 w-5" 
                        style={{ color: getCategoryColor(stat.category) }}
                      />
                    </div>
                    <div>
                      <CardTitle className="text-sm">{getCategoryLabel(stat.category)}</CardTitle>
                      <p className="text-xs text-muted-foreground">{stat.totalItems} items</p>
                    </div>
                  </div>
                  {stat.completionPercentage >= 80 && (
                    <Trophy className={`h-5 w-5 ${getAchievementColor(stat.achievementLevel)}`} />
                  )}
                </div>
              </CardHeader>
              
              <CardContent className="space-y-4">
                {/* Main Progress Ring */}
                <div className="flex items-center justify-center">
                  <div className="relative w-24 h-24">
                    <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                      {/* Background circle */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke="hsl(var(--muted))"
                        strokeWidth="8"
                        fill="none"
                        className="opacity-20"
                      />
                      {/* Progress circle */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        stroke={getCategoryColor(stat.category)}
                        strokeWidth="8"
                        fill="none"
                        strokeDasharray={`${stat.completionPercentage * 2.51} 251`}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="text-lg font-bold">{Math.round(stat.completionPercentage)}%</span>
                    </div>
                  </div>
                </div>

                {/* Stats */}
                <div className="space-y-2">
                  <div className="flex justify-between items-center text-sm">
                    <span className="flex items-center gap-1">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      Complete
                    </span>
                    <span className="font-medium">{stat.completedItems}/{stat.totalItems}</span>
                  </div>
                  {stat.partiallyCompleted > 0 && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="flex items-center gap-1">
                        <AlertCircle className="h-3 w-3 text-orange-500" />
                        Partial
                      </span>
                      <span className="font-medium">{stat.partiallyCompleted}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t border-border/50">
                    <div className="text-xs text-muted-foreground mb-1">Avg Scores</div>
                    <div className="flex gap-2">
                      <Badge variant="outline" className="text-xs">E: {stat.avgExistence}</Badge>
                      <Badge variant="outline" className="text-xs">X: {stat.avgExecution}</Badge>
                    </div>
                  </div>
                </div>

                {/* Achievement Badge */}
                <div className="text-center">
                  <Badge 
                    variant={stat.completionPercentage >= 60 ? "default" : "secondary"}
                    className="text-xs"
                  >
                    {stat.achievementText}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Selected Category Details */}
      {selectedCategory && (
        <Card className="bg-gradient-card border-primary/20 animate-fade-in">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {React.createElement(getCategoryIcon(selectedCategory), { 
                className: "h-5 w-5",
                style: { color: getCategoryColor(selectedCategory) }
              })}
              {getCategoryLabel(selectedCategory)} - Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {categoryStats
                .find(stat => stat.category === selectedCategory)
                ?.items.map((item) => (
                  <div key={item.id} className="p-4 border border-border/50 rounded-lg bg-background/50">
                    <div className="mb-3">
                      <h4 className="font-medium text-sm">{item.name}</h4>
                      <p className="text-xs text-muted-foreground">ID: {item.id}</p>
                    </div>
                    
                    <div className="space-y-3">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs">Existence</span>
                          <span className="text-xs font-medium">{item.existence}/5</span>
                        </div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((score) => (
                            <Tooltip key={`exist-${score}`}>
                              <TooltipTrigger asChild>
                                <Button
                                  variant={item.existence >= score ? "default" : "outline"}
                                  size="sm"
                                  className="w-6 h-6 p-0 text-xs"
                                  onClick={() => updateAssessmentScore(item.id, 'existence', score)}
                                >
                                  {score}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent className="bg-popover text-popover-foreground border">
                                <p className="font-medium">Existence Level {score}</p>
                                <p className="text-sm">({getScoreTooltip(score, 'existence')})</p>
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs">Execution</span>
                          <span className="text-xs font-medium">{item.execution}/5</span>
                        </div>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((score) => (
                            <Tooltip key={`exec-${score}`}>
                              <TooltipTrigger asChild>
                                <Button
                                  variant={item.execution >= score ? "default" : "outline"}
                                  size="sm"
                                  className="w-6 h-6 p-0 text-xs"
                                  onClick={() => updateAssessmentScore(item.id, 'execution', score)}
                                >
                                  {score}
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent className="bg-popover text-popover-foreground border">
                                <p className="font-medium">Execution Level {score}</p>
                                <p className="text-sm">({getScoreTooltip(score, 'execution')})</p>
                              </TooltipContent>
                            </Tooltip>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
    </TooltipProvider>
  );
};