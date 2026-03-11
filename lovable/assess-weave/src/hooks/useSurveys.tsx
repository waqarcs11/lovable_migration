import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';

export type QuestionType = 
  | 'rating'
  | 'linear_scale'
  | 'dropdown'
  | 'multiple_choice'
  | 'checkboxes'
  | 'short_answer'
  | 'long_answer'
  | 'date';

export interface SurveyQuestion {
  id?: string;
  survey_id?: string;
  question_text: string;
  question_type: QuestionType;
  is_required: boolean;
  options: string[];
  min_value?: number | null;
  max_value?: number | null;
  min_label?: string | null;
  max_label?: string | null;
  sort_order: number;
  placeholder_note?: string | null; // AI interpretation note
}

export interface Survey {
  id: string;
  tenant_id: string;
  public_id: string;
  title: string;
  description?: string | null;
  initiative_id?: string | null;
  is_active: boolean;
  collect_email: boolean;
  collect_first_name: boolean;
  collect_last_name: boolean;
  collect_line_of_business: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
  survey_date?: string | null;
  celebration_effect?: string | null;
  parent_survey_id?: string | null;
}

export interface SurveyResponse {
  id: string;
  survey_id: string;
  respondent_email?: string | null;
  respondent_first_name?: string | null;
  respondent_last_name?: string | null;
  respondent_line_of_business?: string | null;
  ip_hash?: string | null;
  user_agent_hash?: string | null;
  turnstile_verified: boolean;
  submitted_at: string;
}

export interface SurveyAnswer {
  id: string;
  response_id: string;
  question_id: string;
  answer_text?: string | null;
  answer_options?: string[] | null;
  answer_number?: number | null;
  answer_date?: string | null;
}

export function useSurveys() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isGenerating, setIsGenerating] = useState(false);

  // Fetch tenant_id from profiles
  const { data: tenantId } = useQuery({
    queryKey: ['user_tenant', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .maybeSingle();
      return data?.tenant_id || null;
    },
    enabled: !!user?.id,
  });

  // Fetch all surveys for the tenant
  const { data: surveys = [], isLoading: isLoadingSurveys, refetch: refetchSurveys } = useQuery({
    queryKey: ['surveys', tenantId],
    queryFn: async () => {
      if (!tenantId) return [];
      
      const { data, error } = await supabase
        .from('surveys')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Survey[];
    },
    enabled: !!tenantId,
  });

  // Fetch questions for a specific survey
  const useSurveyQuestions = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey_questions', surveyId],
      queryFn: async () => {
        if (!surveyId) return [];
        
        const { data, error } = await supabase
          .from('survey_questions')
          .select('*')
          .eq('survey_id', surveyId)
          .order('sort_order', { ascending: true });
        
        if (error) throw error;
        return data as SurveyQuestion[];
      },
      enabled: !!surveyId,
    });
  };

  // Fetch responses for a specific survey
  const useSurveyResponses = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey_responses', surveyId],
      queryFn: async () => {
        if (!surveyId) return [];
        
        const { data, error } = await supabase
          .from('survey_responses')
          .select('*')
          .eq('survey_id', surveyId)
          .order('submitted_at', { ascending: false });
        
        if (error) throw error;
        return data as SurveyResponse[];
      },
      enabled: !!surveyId,
    });
  };

  // Fetch answers for a specific response
  const useSurveyAnswers = (responseId: string | null) => {
    return useQuery({
      queryKey: ['survey_answers', responseId],
      queryFn: async () => {
        if (!responseId) return [];
        
        const { data, error } = await supabase
          .from('survey_answers')
          .select('*')
          .eq('response_id', responseId);
        
        if (error) throw error;
        return data as SurveyAnswer[];
      },
      enabled: !!responseId,
    });
  };

  // Create a new survey
  const createSurvey = useMutation({
    mutationFn: async (surveyData: Partial<Survey>) => {
      if (!tenantId || !user?.id) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase
        .from('surveys')
        .insert({
          tenant_id: tenantId,
          created_by: user.id,
          title: surveyData.title || 'Untitled Survey',
          description: surveyData.description,
          initiative_id: surveyData.initiative_id,
          is_active: surveyData.is_active ?? true,
          collect_email: surveyData.collect_email ?? true,
          collect_first_name: surveyData.collect_first_name ?? true,
          collect_last_name: surveyData.collect_last_name ?? true,
          collect_line_of_business: surveyData.collect_line_of_business ?? true,
          survey_date: surveyData.survey_date,
        })
        .select()
        .single();

      if (error) throw error;
      return data as Survey;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      toast({ title: 'Survey created successfully' });
    },
    onError: (error) => {
      toast({ title: 'Error creating survey', description: error.message, variant: 'destructive' });
    },
  });

  // Update a survey
  const updateSurvey = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Survey> & { id: string }) => {
      const { data, error } = await supabase
        .from('surveys')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;
      return data as Survey;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
    },
  });

  // Delete a survey
  const deleteSurvey = useMutation({
    mutationFn: async (surveyId: string) => {
      const { error } = await supabase
        .from('surveys')
        .delete()
        .eq('id', surveyId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      toast({ title: 'Survey deleted' });
    },
    onError: (error) => {
      toast({ title: 'Error deleting survey', description: error.message, variant: 'destructive' });
    },
  });

  // Save questions for a survey (upsert pattern to preserve question IDs and linked answers)
  const saveQuestions = useMutation({
    mutationFn: async ({ surveyId, questions }: { surveyId: string; questions: SurveyQuestion[] }) => {
      // Get existing question IDs for this survey
      const { data: existingQuestions } = await supabase
        .from('survey_questions')
        .select('id')
        .eq('survey_id', surveyId);

      const existingIds = new Set((existingQuestions || []).map(q => q.id));
      const newQuestionIds = new Set(questions.filter(q => q.id).map(q => q.id));

      // Find questions to delete (exist in DB but not in new list)
      const idsToDelete = [...existingIds].filter(id => !newQuestionIds.has(id));

      // Delete removed questions (this will cascade delete their answers)
      if (idsToDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from('survey_questions')
          .delete()
          .in('id', idsToDelete);
        if (deleteError) throw deleteError;
      }

      // Upsert questions (update existing, insert new)
      if (questions.length > 0) {
        for (let idx = 0; idx < questions.length; idx++) {
          const q = questions[idx];
          const questionData = {
            survey_id: surveyId,
            question_text: q.question_text,
            question_type: q.question_type,
            is_required: q.is_required,
            options: q.options || [],
            min_value: q.min_value,
            max_value: q.max_value,
            min_label: q.min_label,
            max_label: q.max_label,
            sort_order: idx,
          };

          if (q.id && existingIds.has(q.id)) {
            // Update existing question
            const { error } = await supabase
              .from('survey_questions')
              .update(questionData)
              .eq('id', q.id);
            if (error) throw error;
          } else {
            // Insert new question
            const { error } = await supabase
              .from('survey_questions')
              .insert(questionData);
            if (error) throw error;
          }
        }
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['survey_questions', variables.surveyId] });
      toast({ title: 'Questions saved' });
    },
    onError: (error) => {
      toast({ title: 'Error saving questions', description: error.message, variant: 'destructive' });
    },
  });

  // AI generate questions
  const generateQuestions = useCallback(async (questionsText: string): Promise<SurveyQuestion[]> => {
    setIsGenerating(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData?.session?.access_token;

      if (!token) {
        throw new Error('Not authenticated');
      }

      const response = await fetch(
        'https://nmmnaotxlfyenvvycncg.supabase.co/functions/v1/survey-ai-generate',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`,
          },
          body: JSON.stringify({ questions_text: questionsText }),
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to generate questions');
      }

      const data = await response.json();
      return (data.questions || []).map((q: SurveyQuestion, idx: number) => ({
        ...q,
        options: q.options || [],
        sort_order: idx,
      }));
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // AI generate description or email template
  const generateSurveyContent = useCallback(async (
    type: 'description' | 'email',
    surveyTitle: string,
    questions: SurveyQuestion[],
    publicUrl?: string
  ): Promise<string> => {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;

    if (!token) {
      throw new Error('Not authenticated');
    }

    const response = await fetch(
      'https://nmmnaotxlfyenvvycncg.supabase.co/functions/v1/survey-ai-content',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          type,
          survey_title: surveyTitle,
          survey_questions: questions.map(q => ({
            question_text: q.question_text,
            question_type: q.question_type,
          })),
          public_url: publicUrl,
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'Failed to generate content');
    }

    const data = await response.json();
    return data.content || '';
  }, []);

  // Delete a survey response (and its answers via cascade)
  const deleteResponse = useMutation({
    mutationFn: async (responseId: string) => {
      // First delete answers (even though cascade should handle it)
      await supabase
        .from('survey_answers')
        .delete()
        .eq('response_id', responseId);

      // Then delete the response
      const { error } = await supabase
        .from('survey_responses')
        .delete()
        .eq('id', responseId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['survey_responses'] });
      queryClient.invalidateQueries({ queryKey: ['survey_responses_with_answers'] });
      toast({ title: 'Response deleted' });
    },
    onError: (error) => {
      toast({ title: 'Error deleting response', description: error.message, variant: 'destructive' });
    },
  });

  // Clone a survey (creates linked copy with same questions)
  const cloneSurvey = useMutation({
    mutationFn: async ({ sourceId, title, surveyDate }: { sourceId: string; title: string; surveyDate?: string }) => {
      const { data, error } = await supabase
        .rpc('clone_survey', {
          p_source_survey_id: sourceId,
          p_new_title: title,
          p_new_survey_date: surveyDate || null,
        });

      if (error) throw error;
      
      // Fetch the new survey to return it
      const { data: newSurvey, error: fetchError } = await supabase
        .from('surveys')
        .select('*')
        .eq('id', data)
        .single();
      
      if (fetchError) throw fetchError;
      return newSurvey as Survey;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['surveys'] });
      toast({ title: 'Survey cloned successfully' });
    },
    onError: (error) => {
      toast({ title: 'Error cloning survey', description: error.message, variant: 'destructive' });
    },
  });

  // Fetch surveys in the same series (linked by parent_survey_id)
  const useSurveySeries = (surveyId: string | null) => {
    return useQuery({
      queryKey: ['survey_series', surveyId],
      queryFn: async () => {
        if (!surveyId || !tenantId) return [];

        // Get the current survey to find parent
        const { data: currentSurvey } = await supabase
          .from('surveys')
          .select('id, parent_survey_id')
          .eq('id', surveyId)
          .single();

        if (!currentSurvey) return [];

        // The root is either the parent or the survey itself
        const rootId = currentSurvey.parent_survey_id || currentSurvey.id;

        // Get all surveys in the series: the root + all children
        const { data, error } = await supabase
          .from('surveys')
          .select('*')
          .eq('tenant_id', tenantId)
          .or(`id.eq.${rootId},parent_survey_id.eq.${rootId}`)
          .order('survey_date', { ascending: true, nullsFirst: false });

        if (error) throw error;
        return data as Survey[];
      },
      enabled: !!surveyId && !!tenantId,
    });
  };

  return {
    surveys,
    isLoadingSurveys,
    refetchSurveys,
    useSurveyQuestions,
    useSurveyResponses,
    useSurveyAnswers,
    createSurvey,
    updateSurvey,
    deleteSurvey,
    deleteResponse,
    cloneSurvey,
    useSurveySeries,
    saveQuestions,
    generateQuestions,
    generateSurveyContent,
    isGenerating,
  };
}
