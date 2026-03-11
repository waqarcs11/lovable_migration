import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export interface Presentation {
  id: string;
  tenant_id: string;
  title: string;
  description: string | null;
  theme: 'light' | 'dark';
  primary_color: string;
  secondary_color: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface PresentationArtifact {
  id: string;
  presentation_id: string;
  artifact_type: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap';
  artifact_reference_id: string | null;
  config: Record<string, any>;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ArtifactConfig {
  // Vision
  title?: string;
  highlight?: string;
  subtitle?: string;
  filterMode?: 'lob' | 'strategic';
  viewMode?: 'initiative' | 'challenge' | 'solution';
  // Survey - uses artifact_reference_id
  // Assessment - uses artifact_reference_id (optional, for specific version)
}

export function usePresentations() {
  const { user } = useAuth();
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch tenant ID from profile
  useEffect(() => {
    const fetchTenantId = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data) setTenantId(data.tenant_id);
    };
    fetchTenantId();
  }, [user]);

  const fetchPresentations = useCallback(async () => {
    if (!tenantId) return;
    try {
      const { data, error } = await supabase
        .from('presentations')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setPresentations((data || []) as Presentation[]);
    } catch (error) {
      console.error('Error fetching presentations:', error);
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    fetchPresentations();
  }, [fetchPresentations]);

  const createPresentation = useCallback(async (title: string): Promise<string | null> => {
    if (!tenantId || !user) return null;
    try {
      const { data, error } = await supabase
        .from('presentations')
        .insert({
          tenant_id: tenantId,
          title,
          created_by: user.id,
          theme: 'dark',
          primary_color: '#16a34a',
          secondary_color: '#059669',
        })
        .select('id')
        .single();

      if (error) throw error;
      await fetchPresentations();
      toast.success('Presentation created');
      return data.id;
    } catch (error) {
      console.error('Error creating presentation:', error);
      toast.error('Failed to create presentation');
      return null;
    }
  }, [tenantId, user, fetchPresentations]);

  const updatePresentation = useCallback(async (
    id: string,
    updates: Partial<Pick<Presentation, 'title' | 'description' | 'theme' | 'primary_color' | 'secondary_color'>>
  ) => {
    try {
      const { error } = await supabase
        .from('presentations')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      setPresentations(prev =>
        prev.map(p => p.id === id ? { ...p, ...updates } as Presentation : p)
      );
    } catch (error) {
      console.error('Error updating presentation:', error);
      toast.error('Failed to update presentation');
    }
  }, []);

  const deletePresentation = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('presentations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setPresentations(prev => prev.filter(p => p.id !== id));
      toast.success('Presentation deleted');
    } catch (error) {
      console.error('Error deleting presentation:', error);
      toast.error('Failed to delete presentation');
    }
  }, []);

  return {
    presentations,
    loading,
    createPresentation,
    updatePresentation,
    deletePresentation,
    refetch: fetchPresentations,
  };
}

export function usePresentationArtifacts(presentationId: string | null) {
  const [artifacts, setArtifacts] = useState<PresentationArtifact[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchArtifacts = useCallback(async () => {
    if (!presentationId) {
      setArtifacts([]);
      setLoading(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('presentation_artifacts')
        .select('*')
        .eq('presentation_id', presentationId)
        .order('sort_order');

      if (error) throw error;
      setArtifacts((data || []) as PresentationArtifact[]);
    } catch (error) {
      console.error('Error fetching artifacts:', error);
    } finally {
      setLoading(false);
    }
  }, [presentationId]);

  useEffect(() => {
    fetchArtifacts();
  }, [fetchArtifacts]);

  const addArtifact = useCallback(async (
    artifactType: 'vision' | 'survey' | 'assessment' | 'platform' | 'roadmap',
    config: Record<string, any> = {},
    artifactReferenceId?: string
  ) => {
    if (!presentationId) return;
    try {
      const maxOrder = artifacts.length > 0
        ? Math.max(...artifacts.map(a => a.sort_order))
        : -1;

      const { error } = await supabase
        .from('presentation_artifacts')
        .insert({
          presentation_id: presentationId,
          artifact_type: artifactType,
          artifact_reference_id: artifactReferenceId || null,
          config,
          sort_order: maxOrder + 1,
        });

      if (error) throw error;
      await fetchArtifacts();
      toast.success('Artifact added');
    } catch (error) {
      console.error('Error adding artifact:', error);
      toast.error('Failed to add artifact');
    }
  }, [presentationId, artifacts, fetchArtifacts]);

  const updateArtifact = useCallback(async (
    id: string,
    updates: Partial<Pick<PresentationArtifact, 'config' | 'sort_order'>>
  ) => {
    try {
      const { error } = await supabase
        .from('presentation_artifacts')
        .update(updates)
        .eq('id', id);

      if (error) throw error;
      setArtifacts(prev =>
        prev.map(a => a.id === id ? { ...a, ...updates } as PresentationArtifact : a)
      );
    } catch (error) {
      console.error('Error updating artifact:', error);
    }
  }, []);

  const removeArtifact = useCallback(async (id: string) => {
    try {
      const { error } = await supabase
        .from('presentation_artifacts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setArtifacts(prev => prev.filter(a => a.id !== id));
      toast.success('Artifact removed');
    } catch (error) {
      console.error('Error removing artifact:', error);
      toast.error('Failed to remove artifact');
    }
  }, []);

  const reorderArtifacts = useCallback(async (reordered: PresentationArtifact[]) => {
    setArtifacts(reordered);
    try {
      const updates = reordered.map((a, i) => ({
        id: a.id,
        sort_order: i,
        presentation_id: a.presentation_id,
        artifact_type: a.artifact_type,
        config: a.config,
      }));

      for (const update of updates) {
        await supabase
          .from('presentation_artifacts')
          .update({ sort_order: update.sort_order })
          .eq('id', update.id);
      }
    } catch (error) {
      console.error('Error reordering artifacts:', error);
      await fetchArtifacts();
    }
  }, [fetchArtifacts]);

  return {
    artifacts,
    loading,
    addArtifact,
    updateArtifact,
    removeArtifact,
    reorderArtifacts,
    refetch: fetchArtifacts,
  };
}
