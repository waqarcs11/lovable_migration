import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface PlaybookPresentationTemplate {
  id: string;
  playbook_id: string;
  title: string;
  description: string | null;
  theme: string;
  primary_color: string;
  secondary_color: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface PlaybookPresentationTemplateArtifact {
  id: string;
  template_id: string;
  artifact_type: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap';
  artifact_reference_id: string | null;
  config: Record<string, any>;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export function usePlaybookPresentationTemplates(playbookId: string | null) {
  const [templates, setTemplates] = useState<PlaybookPresentationTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = useCallback(async () => {
    if (!playbookId) {
      setTemplates([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('playbook_presentation_templates')
        .select('*')
        .eq('playbook_id', playbookId)
        .order('sort_order');

      if (error) throw error;
      setTemplates((data || []) as PlaybookPresentationTemplate[]);
    } catch (error) {
      console.error('Error fetching presentation templates:', error);
    } finally {
      setLoading(false);
    }
  }, [playbookId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const createTemplate = useCallback(async (title: string): Promise<string | null> => {
    if (!playbookId) return null;
    try {
      const { data, error } = await supabase
        .from('playbook_presentation_templates')
        .insert({
          playbook_id: playbookId,
          title,
          theme: 'dark',
          primary_color: '#16a34a',
          secondary_color: '#059669',
          sort_order: templates.length,
        })
        .select('id')
        .single();

      if (error) throw error;
      await fetchTemplates();
      toast.success('Presentation template created');
      return data.id;
    } catch (error) {
      console.error('Error creating template:', error);
      toast.error('Failed to create template');
      return null;
    }
  }, [playbookId, templates.length, fetchTemplates]);

  const updateTemplate = useCallback(async (
    id: string,
    updates: Partial<Pick<PlaybookPresentationTemplate, 'title' | 'description' | 'theme' | 'primary_color' | 'secondary_color'>>
  ) => {
    try {
      const { error } = await supabase
        .from('playbook_presentation_templates')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      setTemplates(prev => prev.map(t => t.id === id ? { ...t, ...updates } as PlaybookPresentationTemplate : t));
      toast.success('Template updated');
    } catch (error) {
      console.error('Error updating template:', error);
      toast.error('Failed to update template');
    }
  }, []);

  const deleteTemplate = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('playbook_presentation_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success('Template deleted');
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
    }
  }, []);

  return { templates, loading, createTemplate, updateTemplate, deleteTemplate, refetch: fetchTemplates };
}

export function usePlaybookTemplateArtifacts(templateId: string | null) {
  const [artifacts, setArtifacts] = useState<PlaybookPresentationTemplateArtifact[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArtifacts = useCallback(async () => {
    if (!templateId) {
      setArtifacts([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('playbook_presentation_template_artifacts')
        .select('*')
        .eq('template_id', templateId)
        .order('sort_order');

      if (error) throw error;
      setArtifacts((data || []) as PlaybookPresentationTemplateArtifact[]);
    } catch (error) {
      console.error('Error fetching template artifacts:', error);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  useEffect(() => {
    fetchArtifacts();
  }, [fetchArtifacts]);

  const addArtifact = useCallback(async (
    artifactType: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap',
    config: Record<string, any> = {}
  ) => {
    if (!templateId) return;
    try {
      const maxOrder = artifacts.length > 0 ? Math.max(...artifacts.map(a => a.sort_order)) : -1;
      const { error } = await supabase
        .from('playbook_presentation_template_artifacts')
        .insert({
          template_id: templateId,
          artifact_type: artifactType,
          config,
          sort_order: maxOrder + 1,
        });

      if (error) throw error;
      await fetchArtifacts();
      toast.success('Slide added to template');
    } catch (error) {
      console.error('Error adding artifact:', error);
      toast.error('Failed to add slide');
    }
  }, [templateId, artifacts, fetchArtifacts]);

  const updateArtifact = useCallback(async (
    id: string,
    updates: Partial<Pick<PlaybookPresentationTemplateArtifact, 'config' | 'sort_order'>>
  ) => {
    try {
      const { error } = await supabase
        .from('playbook_presentation_template_artifacts')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      setArtifacts(prev => prev.map(a => a.id === id ? { ...a, ...updates } as PlaybookPresentationTemplateArtifact : a));
    } catch (error) {
      console.error('Error updating artifact:', error);
    }
  }, []);

  const removeArtifact = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('playbook_presentation_template_artifacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setArtifacts(prev => prev.filter(a => a.id !== id));
      toast.success('Slide removed');
    } catch (error) {
      console.error('Error removing artifact:', error);
      toast.error('Failed to remove slide');
    }
  }, []);

  return { artifacts, loading, addArtifact, updateArtifact, removeArtifact, refetch: fetchArtifacts };
}
