import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { supabase } from '@/integrations/supabase/client';
import { Shield, TrendingUp } from 'lucide-react';

interface CategoryScore {
  category: string;
  existence: number;
  execution: number;
  moduleCount: number;
  completedCount: number;
}

interface AssessmentSlideProps {
  primaryColor: string;
}

export function AssessmentSlide({ primaryColor }: AssessmentSlideProps) {
  const [categoryScores, setCategoryScores] = useState<CategoryScore[]>([]);
  const [overallExistence, setOverallExistence] = useState(0);
  const [overallExecution, setOverallExecution] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAssessmentData();
  }, []);

  const fetchAssessmentData = async () => {
    try {
      // Fetch tenant assessment modules
      const { data: tenantModules, error: tmError } = await supabase
        .from('tenant_assessment_modules')
        .select('*, assessment_modules:base_module_id(id, name, category)')
        .eq('is_active', true)
        .order('display_order');

      if (tmError) throw tmError;

      // Fetch assessment results
      const { data: results, error: resError } = await supabase
        .from('assessment_results')
        .select('*');

      if (resError) throw resError;

      // Build category scores
      const categoryMap = new Map<string, { existence: number[]; execution: number[]; total: number; completed: number }>();

      (tenantModules || []).forEach((tm: any) => {
        const baseModule = tm.assessment_modules;
        if (!baseModule) return;

        const category = baseModule.category;
        if (!categoryMap.has(category)) {
          categoryMap.set(category, { existence: [], execution: [], total: 0, completed: 0 });
        }

        const cat = categoryMap.get(category)!;
        cat.total++;

        const result = (results || []).find((r: any) => r.module_id === baseModule.id);
        if (result) {
          cat.existence.push(result.existence_score || 0);
          cat.execution.push(result.execution_score || 0);
          if (result.completed) cat.completed++;
        }
      });

      const scores: CategoryScore[] = [];
      let totalExistence = 0, totalExecution = 0, totalModules = 0;

      categoryMap.forEach((data, category) => {
        const avgExistence = data.existence.length > 0
          ? data.existence.reduce((a, b) => a + b, 0) / data.existence.length
          : 0;
        const avgExecution = data.execution.length > 0
          ? data.execution.reduce((a, b) => a + b, 0) / data.execution.length
          : 0;

        scores.push({
          category,
          existence: avgExistence,
          execution: avgExecution,
          moduleCount: data.total,
          completedCount: data.completed,
        });

        totalExistence += avgExistence * data.total;
        totalExecution += avgExecution * data.total;
        totalModules += data.total;
      });

      setCategoryScores(scores);
      setOverallExistence(totalModules > 0 ? totalExistence / totalModules : 0);
      setOverallExecution(totalModules > 0 ? totalExecution / totalModules : 0);
    } catch (error) {
      console.error('Error fetching assessment data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full p-8 md:p-12 lg:p-16 flex items-center justify-center">
        <p className="text-muted-foreground">Loading assessment data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full p-8 md:p-12 lg:p-16">
      <Badge
        className="mb-6 text-sm font-semibold px-4 py-1.5"
        style={{
          backgroundColor: `${primaryColor}20`,
          color: primaryColor,
          borderColor: primaryColor
        }}
        variant="outline"
      >
        <Shield className="h-3 w-3 mr-1" />
        STRATEGY ASSESSMENT
      </Badge>

      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight text-foreground">
        Maturity <span style={{ color: primaryColor }}>Scorecard</span>
      </h1>

      <p className="text-lg md:text-xl max-w-4xl mb-10 text-muted-foreground">
        Assessment across {categoryScores.length} categories covering {categoryScores.reduce((s, c) => s + c.moduleCount, 0)} modules.
      </p>

      {/* Overall Scores */}
      <div className="grid grid-cols-2 gap-6 mb-10 max-w-md">
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-4xl font-bold text-card-foreground" style={{ color: primaryColor }}>
              {overallExistence.toFixed(1)}
            </div>
            <div className="text-sm text-muted-foreground mt-1">Avg Existence</div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <div className="text-4xl font-bold text-card-foreground" style={{ color: primaryColor }}>
              {overallExecution.toFixed(1)}
            </div>
            <div className="text-sm text-muted-foreground mt-1">Avg Execution</div>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categoryScores.map((cat, idx) => (
          <Card
            key={cat.category}
            style={{ borderTopColor: primaryColor, borderTopWidth: '3px' }}
          >
            <CardContent className="p-5">
              <div className="flex items-start gap-3 mb-4">
                <div
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                >
                  <TrendingUp className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-sm text-card-foreground">{cat.category}</h3>
                  <p className="text-xs text-muted-foreground">
                    {cat.completedCount}/{cat.moduleCount} modules assessed
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-muted-foreground">Existence</span>
                    <span className="text-xs font-medium text-card-foreground">{cat.existence.toFixed(1)}/5</span>
                  </div>
                  <Progress
                    value={(cat.existence / 5) * 100}
                    className="h-2"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-xs text-muted-foreground">Execution</span>
                    <span className="text-xs font-medium text-card-foreground">{cat.execution.toFixed(1)}/5</span>
                  </div>
                  <Progress
                    value={(cat.execution / 5) * 100}
                    className="h-2"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
