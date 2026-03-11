import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trophy, CheckCircle, Clock, ChevronRight, PlayCircle, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAssessment } from '@/hooks/useAssessment';

const Dashboard = () => {
  const navigate = useNavigate();
  const { assessmentData, loading } = useAssessment();

  const isModuleComplete = (item: typeof assessmentData[0]) => {
    return item.existence > 0 && !!item.documentation && item.documentation.trim().length > 0;
  };

  const isModuleInProgress = (item: typeof assessmentData[0]) => {
    return (item.existence > 0 || (!!item.documentation && item.documentation.trim().length > 0)) && !isModuleComplete(item);
  };

  const completedModules = assessmentData.filter(isModuleComplete).length;
  const inProgressModules = assessmentData.filter(isModuleInProgress).length;
  const totalModules = assessmentData.length;
  const pendingModules = totalModules - completedModules - inProgressModules;
  const overallProgress = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;

  const calculateCategoryAverages = () => {
    const categories = ['objectives', 'team', 'analytics-needs', 'business-cases', 'data-structure', 'ai', 'governance'];

    return categories.map(category => {
      const categoryItems = assessmentData.filter(item => item.category === category);
      const completedItems = categoryItems.filter(isModuleComplete).length;
      const completionRate = categoryItems.length > 0 ? (completedItems / categoryItems.length) * 100 : 0;

      const ratedExistenceItems = categoryItems.filter(item => item.existence > 0);
      const ratedExecutionItems = categoryItems.filter(item => item.execution > 0);

      const avgExistence = ratedExistenceItems.length > 0
        ? ratedExistenceItems.reduce((sum, item) => sum + item.existence, 0) / ratedExistenceItems.length
        : 0;
      const avgExecution = ratedExecutionItems.length > 0
        ? ratedExecutionItems.reduce((sum, item) => sum + item.execution, 0) / ratedExecutionItems.length
        : 0;

      return {
        category,
        completed: completedItems,
        total: categoryItems.length,
        completionRate,
        avgExistence: Math.round(avgExistence * 10) / 10,
        avgExecution: Math.round(avgExecution * 10) / 10,
      };
    });
  };

  const getFirstModuleId = (category: string) => {
    const firstModuleMap: Record<string, string> = {
      'objectives': '1.1',
      'team': '2.1',
      'analytics-needs': '3.1',
      'business-cases': '4.1',
      'data-structure': '5.1',
      'ai': '6.1',
      'governance': '7.1',
    };
    return firstModuleMap[category] || '';
  };

  const handleCategoryClick = (category: string) => {
    const moduleId = getFirstModuleId(category);
    navigate(`/assessment?module=${moduleId}&category=${category}&fromDashboard=true`);
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'objectives': return 'hsl(350, 70%, 50%)';
      case 'team': return 'hsl(180, 60%, 45%)';
      case 'analytics-needs': return 'hsl(25, 70%, 50%)';
      case 'business-cases': return 'hsl(120, 60%, 45%)';
      case 'data-structure': return 'hsl(45, 70%, 50%)';
      case 'ai': return 'hsl(280, 60%, 55%)';
      case 'governance': return 'hsl(200, 70%, 50%)';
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

  const getScoreLabel = (score: number) => {
    if (score === 0) return 'Not Started';
    if (score <= 1) return 'Initial';
    if (score <= 2) return 'Developing';
    if (score <= 3) return 'Established';
    if (score <= 4) return 'Advanced';
    return 'Optimized';
  };

  const getScoreColor = (score: number) => {
    if (score === 0) return 'text-muted-foreground';
    if (score <= 2) return 'text-amber-600 dark:text-amber-400';
    if (score <= 3.5) return 'text-blue-600 dark:text-blue-400';
    return 'text-green-600 dark:text-green-400';
  };

  const getCompletionBadge = (rate: number) => {
    if (rate === 0) return { label: 'Not Started', variant: 'outline' as const };
    if (rate < 100) return { label: 'In Progress', variant: 'secondary' as const };
    return { label: 'Complete', variant: 'default' as const };
  };

  const getMotivationalMessage = () => {
    if (overallProgress === 0) return "Start your first category to build a clear picture of your analytics capabilities.";
    if (overallProgress < 25) return "Great start! Keep building momentum.";
    if (overallProgress < 50) return "Making excellent progress across your assessment.";
    if (overallProgress < 75) return "Outstanding work — you're well past the halfway mark.";
    if (overallProgress < 100) return "Almost there — just a few modules left to complete.";
    return "Assessment complete! Review your results and share with your team.";
  };

  // Find recommended starting category (first one with 0% completion)
  const categoryAverages = calculateCategoryAverages();
  const recommendedCategory = categoryAverages.find(c => c.completionRate === 0) || categoryAverages[0];

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Hero Card */}
      <Card className="border-border">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={`p-3 rounded-full ${overallProgress > 0 ? 'bg-primary/10' : 'bg-muted'}`}>
                <Trophy className={`h-7 w-7 ${overallProgress > 0 ? 'text-primary' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-0.5">Strategy Overview</p>
                <p className="text-muted-foreground text-sm">{getMotivationalMessage()}</p>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-3xl font-bold ${overallProgress > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
                {overallProgress}%
              </div>
              <p className="text-xs text-muted-foreground">{completedModules}/{totalModules} complete</p>
            </div>
          </div>

          <div className="mt-5 space-y-2">
            <Progress value={overallProgress} className="h-2" />
          </div>

          {/* CTA for empty state */}
          {overallProgress === 0 && (
            <div className="mt-5 flex items-center gap-3">
              <Button onClick={() => handleCategoryClick(recommendedCategory.category)} className="gap-2">
                <PlayCircle className="h-4 w-4" />
                Begin Assessment
              </Button>
              <span className="text-sm text-muted-foreground">
                Recommended: <strong>{getCategoryLabel(recommendedCategory.category)}</strong>
              </span>
            </div>
          )}
        </div>
      </Card>

      {/* Stat Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card
          className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-green-500"
          onClick={() => navigate('/assessment')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedModules}</div>
            <p className="text-xs text-muted-foreground">
              {completedModules === 1 ? 'module' : 'modules'} fully reviewed
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-blue-500"
          onClick={() => navigate('/assessment')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In Progress</CardTitle>
            <Loader2 className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inProgressModules}</div>
            <p className="text-xs text-muted-foreground">
              {inProgressModules === 1 ? 'module' : 'modules'} started
            </p>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer hover:shadow-md transition-shadow border-l-4 border-l-amber-500"
          onClick={() => navigate('/assessment')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending</CardTitle>
            <Clock className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingModules}</div>
            <p className="text-xs text-muted-foreground">
              {pendingModules === 1 ? 'module' : 'modules'} awaiting review
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Overview Cards */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Assessment Categories</h2>
          <Button variant="ghost" size="sm" onClick={() => navigate('/assessment')} className="text-muted-foreground">
            View All <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categoryAverages.map((cat) => {
            const badge = getCompletionBadge(cat.completionRate);
            return (
              <Card
                key={cat.category}
                className="hover:shadow-md transition-all cursor-pointer group border-l-4 p-5"
                style={{ borderLeftColor: getCategoryColor(cat.category) }}
                onClick={() => handleCategoryClick(cat.category)}
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-sm">{getCategoryLabel(cat.category)}</h4>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>

                <p className="text-xs text-muted-foreground mb-3">
                  {cat.total} {cat.total === 1 ? 'module' : 'modules'} · {cat.completed} completed
                </p>

                <div className="space-y-1.5 mb-4">
                  <div className="flex items-center justify-between text-xs">
                    <Badge variant={badge.variant} className="text-[10px] px-1.5 py-0 h-5">
                      {badge.label}
                    </Badge>
                    <span className="text-muted-foreground">{cat.completionRate.toFixed(0)}%</span>
                  </div>
                  <Progress
                    value={cat.completionRate}
                    className="h-1.5"
                  />
                </div>

                {/* Score Display */}
                <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground mb-0.5">Existence</p>
                    <p className={`text-base font-semibold ${getScoreColor(cat.avgExistence)}`}>
                      {cat.avgExistence}/5
                    </p>
                    <p className="text-[10px] text-muted-foreground">{getScoreLabel(cat.avgExistence)}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-muted-foreground mb-0.5">Execution</p>
                    <p className={`text-base font-semibold ${getScoreColor(cat.avgExecution)}`}>
                      {cat.avgExecution}/5
                    </p>
                    <p className="text-[10px] text-muted-foreground">{getScoreLabel(cat.avgExecution)}</p>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
