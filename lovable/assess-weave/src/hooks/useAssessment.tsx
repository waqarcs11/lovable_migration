import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';

export interface AssessmentModule {
  id: string;
  name: string;
  category: string;
  description?: string;
  sort_order?: number;
}

export interface AssessmentResult {
  id?: string;
  module_id: string;
  existence_score: number;
  execution_score: number;
  completed: boolean;
  notes?: string;
  documentation?: string;
}

export interface AssessmentData {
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

export const useAssessment = () => {
  const { user } = useAuth();
  const [assessmentData, setAssessmentData] = useState<AssessmentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Fetch assessment modules and existing results
  const fetchAssessmentData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      // First get user's profile to get tenant_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      // Fetch assessment modules
      const { data: modules, error: modulesError } = await supabase
        .from('assessment_modules')
        .select('*')
        .order('sort_order', { ascending: true });

      if (modulesError) throw modulesError;

      // Fetch existing assessment results for current user
      const { data: results, error: resultsError } = await supabase
        .from('assessment_results')
        .select('*')
        .eq('user_id', user.id)
        .eq('tenant_id', profile.tenant_id);

      if (resultsError) throw resultsError;

      // Combine modules with results and add hierarchy properties
      const combinedData: AssessmentData[] = modules?.map(module => {
        const result = results?.find(r => r.module_id === module.id);
        
        // Determine hierarchy properties based on ID pattern
        const isParent = module.id.includes('.') && !module.id.includes('.', module.id.indexOf('.') + 1);
        const parentId = module.id.includes('.') && module.id.includes('.', module.id.indexOf('.') + 1) 
          ? module.id.substring(0, module.id.lastIndexOf('.'))
          : undefined;
        
        return {
          id: module.id,
          name: module.name,
          category: module.category as AssessmentData['category'],
          existence: result?.existence_score || 0,
          execution: result?.execution_score || 0,
          completed: result?.completed || false,
          description: module.description,
          notes: result?.notes,
          documentation: (result as any)?.documentation,
          parentId,
          isParent
        };
      }) || [];

      setAssessmentData(combinedData);
    } catch (error) {
      console.error('Error fetching assessment data:', error);
      toast({
        title: "Error loading assessment",
        description: "Failed to load assessment data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Save or update assessment result
  const saveAssessmentResult = async (moduleId: string, field: 'existence' | 'execution', value: number) => {
    if (!user) return;

    try {
      setSaving(true);

      // Get user's tenant_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      const fieldName = field === 'existence' ? 'existence_score' : 'execution_score';
      
      // First check if a record exists to preserve existing scores
      const { data: existingResult } = await supabase
        .from('assessment_results')
        .select('existence_score, execution_score, completed')
        .eq('module_id', moduleId)
        .eq('user_id', user.id)
        .eq('tenant_id', profile.tenant_id)
        .maybeSingle();
      
      // Use upsert but preserve existing values for other fields
      const { error } = await supabase
        .from('assessment_results')
        .upsert({
          module_id: moduleId,
          user_id: user.id,
          tenant_id: profile.tenant_id,
          existence_score: field === 'existence' ? value : (existingResult?.existence_score ?? 0),
          execution_score: field === 'execution' ? value : (existingResult?.execution_score ?? 0),
          completed: existingResult?.completed ?? false
        }, {
          onConflict: 'user_id,module_id',
          ignoreDuplicates: false
        });

      if (error) throw error;

      // Update local state
      setAssessmentData(prev => 
        prev.map(item => 
          item.id === moduleId ? { ...item, [field]: value } : item
        )
      );

    } catch (error: any) {
      console.error('Error saving assessment result:', error);
      console.error('Details:', { moduleId, field, value, errorMessage: error?.message, errorCode: error?.code });
      toast({
        title: "Error saving",
        description: error?.message || "Failed to save assessment result. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Mark module as complete
  const markModuleComplete = async (moduleId: string) => {
    if (!user) return;

    try {
      setSaving(true);

      // Get user's tenant_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      // Preserve existing scores when marking complete
      const { data: existingResult } = await supabase
        .from('assessment_results')
        .select('existence_score, execution_score')
        .eq('module_id', moduleId)
        .eq('user_id', user.id)
        .eq('tenant_id', profile.tenant_id)
        .maybeSingle();

      // Use upsert to handle race conditions
      const { error } = await supabase
        .from('assessment_results')
        .upsert({
          module_id: moduleId,
          user_id: user.id,
          tenant_id: profile.tenant_id,
          existence_score: existingResult?.existence_score ?? 0,
          execution_score: existingResult?.execution_score ?? 0,
          completed: true,
        }, {
          onConflict: 'user_id,module_id',
          ignoreDuplicates: false,
        });

      if (error) throw error;

      // Update local state
      setAssessmentData(prev =>
        prev.map(item =>
          item.id === moduleId ? { ...item, completed: true } : item
        )
      );

      toast({
        title: "Module completed",
        description: "Assessment module marked as complete.",
      });

    } catch (error) {
      console.error('Error marking module complete:', error);
      toast({
        title: "Error saving",
        description: "Failed to mark module as complete. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Save notes for a module
  const saveNotes = async (moduleId: string, notes: string) => {
    if (!user) return;

    try {
      setSaving(true);

      // Get user's tenant_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      // Preserve existing scores/completion when saving notes
      const { data: existingResult } = await supabase
        .from('assessment_results')
        .select('existence_score, execution_score, completed')
        .eq('module_id', moduleId)
        .eq('user_id', user.id)
        .eq('tenant_id', profile.tenant_id)
        .maybeSingle();

      // Use upsert to handle race conditions
      const { error } = await supabase
        .from('assessment_results')
        .upsert({
          module_id: moduleId,
          user_id: user.id,
          tenant_id: profile.tenant_id,
          existence_score: existingResult?.existence_score ?? 0,
          execution_score: existingResult?.execution_score ?? 0,
          completed: existingResult?.completed ?? false,
          notes,
        }, {
          onConflict: 'user_id,module_id',
          ignoreDuplicates: false,
        });

      if (error) throw error;

      // Update local state
      setAssessmentData(prev =>
        prev.map(item =>
          item.id === moduleId ? { ...item, notes } : item
        )
      );

    } catch (error) {
      console.error('Error saving notes:', error);
      toast({
        title: "Error saving notes",
        description: "Failed to save notes. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  // Save documentation for a module with optional changelog
  const saveDocumentation = async (moduleId: string, documentation: string, changeNotes?: string) => {
    if (!user) return;

    try {
      setSaving(true);

      // Get user's tenant_id
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      // Preserve existing scores/completion/notes when saving documentation
      const { data: existingResult } = await supabase
        .from('assessment_results')
        .select('id, existence_score, execution_score, completed, notes')
        .eq('module_id', moduleId)
        .eq('user_id', user.id)
        .eq('tenant_id', profile.tenant_id)
        .maybeSingle();

      // Use upsert to handle race conditions
      const { data: upsertedResult, error } = await supabase
        .from('assessment_results')
        .upsert({
          module_id: moduleId,
          user_id: user.id,
          tenant_id: profile.tenant_id,
          existence_score: existingResult?.existence_score ?? 0,
          execution_score: existingResult?.execution_score ?? 0,
          completed: existingResult?.completed ?? false,
          notes: existingResult?.notes ?? '',
          documentation,
        }, {
          onConflict: 'user_id,module_id',
          ignoreDuplicates: false,
        })
        .select('id')
        .single();

      if (error) throw error;

      // Insert changelog entry
      const resultId = upsertedResult?.id || existingResult?.id;
      if (resultId) {
        await supabase
          .from('documentation_changelog')
          .insert({
            assessment_result_id: resultId,
            user_id: user.id,
            tenant_id: profile.tenant_id,
            module_id: moduleId,
            change_notes: changeNotes || null,
            documentation_snapshot: documentation,
          });
      }

      // Update local state
      setAssessmentData(prev =>
        prev.map(item =>
          item.id === moduleId ? { ...item, documentation } : item
        )
      );

    } catch (error) {
      console.error('Error saving documentation:', error);
      toast({
        title: "Error saving documentation",
        description: "Failed to save documentation. Please try again.",
        variant: "destructive",
      });
      throw error;
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchAssessmentData();
  }, [user]);

  return {
    assessmentData,
    loading,
    saving,
    saveAssessmentResult,
    markModuleComplete,
    saveNotes,
    saveDocumentation,
    refetch: fetchAssessmentData
  };
};