import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from '@/hooks/use-toast';
import { format } from 'date-fns';
import type { AssessmentData } from './useAssessment';

export interface AssessmentVersion {
  id: string;
  tenant_id: string;
  version_tag: string;
  version_number: number;
  published_by: string;
  published_at: string;
  notes: string | null;
  commit_sha: string | null;
  snapshot: {
    modules: Array<{
      id: string;
      name: string;
      category: string;
      existence: number;
      execution: number;
      completed: boolean;
      documentation?: string;
      notes?: string;
    }>;
    published_at: string;
  };
}

export const useAssessmentVersions = () => {
  const { user } = useAuth();
  const [versions, setVersions] = useState<AssessmentVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<AssessmentVersion | null>(null);

  // Fetch all published versions
  const fetchVersions = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('assessment_versions')
        .select('*')
        .order('published_at', { ascending: false });

      if (error) throw error;

      // Type assertion since Supabase types don't know about our new table yet
      setVersions((data as unknown as AssessmentVersion[]) || []);
    } catch (error) {
      console.error('Error fetching versions:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  // Generate next version tag (YYYYMMDD-NN format)
  const generateVersionTag = (): string => {
    const today = format(new Date(), 'yyyyMMdd');
    const todayVersions = versions.filter(v => v.version_tag.startsWith(today));
    const nextNumber = todayVersions.length + 1;
    return `${today}-${String(nextNumber).padStart(2, '0')}`;
  };

  // Publish a new version
  const publishVersion = async (
    assessmentData: AssessmentData[],
    notes?: string,
    syncToGithub: boolean = true
  ): Promise<{ success: boolean; version?: AssessmentVersion; error?: string }> => {
    if (!user) {
      return { success: false, error: 'Not authenticated' };
    }

    try {
      setPublishing(true);

      // Get user's profile
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();

      if (profileError) throw profileError;

      const versionTag = generateVersionTag();
      const nextVersionNumber = versions.length + 1;

      // Create snapshot of current assessment state
      const snapshot = {
        modules: assessmentData.map(item => ({
          id: item.id,
          name: item.name,
          category: item.category,
          existence: item.existence,
          execution: item.execution,
          completed: item.completed,
          documentation: item.documentation,
          notes: item.notes,
        })),
        published_at: new Date().toISOString(),
      };

      let commitSha: string | null = null;

      // Sync to GitHub if enabled
      if (syncToGithub) {
        try {
          const { data: response, error: funcError } = await supabase.functions.invoke('github-sync', {
            body: {
              action: 'publish_assessment',
              versionTag,
              snapshot,
              notes,
            },
          });

          if (funcError) {
            console.warn('GitHub sync failed:', funcError);
            // Continue without GitHub sync
          } else if (response?.commit) {
            commitSha = response.commit;
          }
        } catch (e) {
          console.warn('GitHub sync error:', e);
          // Continue without GitHub sync
        }
      }

      // Insert version record
      const { data: newVersion, error: insertError } = await supabase
        .from('assessment_versions')
        .insert({
          tenant_id: profile.tenant_id,
          version_tag: versionTag,
          version_number: nextVersionNumber,
          published_by: user.id,
          notes,
          commit_sha: commitSha,
          snapshot,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Refresh versions list
      await fetchVersions();

      toast({
        title: 'Version Published',
        description: `Assessment version ${versionTag} has been published${commitSha ? ' and synced to GitHub' : ''}.`,
      });

      return { success: true, version: newVersion as unknown as AssessmentVersion };
    } catch (error: any) {
      console.error('Error publishing version:', error);
      toast({
        title: 'Publishing Failed',
        description: error.message || 'Failed to publish version. Please try again.',
        variant: 'destructive',
      });
      return { success: false, error: error.message };
    } finally {
      setPublishing(false);
    }
  };

  // Get assessment data for a specific version
  const getVersionData = (version: AssessmentVersion): AssessmentData[] => {
    return version.snapshot.modules.map(m => ({
      id: m.id,
      name: m.name,
      category: m.category as AssessmentData['category'],
      existence: m.existence,
      execution: m.execution,
      completed: m.completed,
      documentation: m.documentation,
      notes: m.notes,
    }));
  };

  // Select a version for viewing
  const selectVersion = (version: AssessmentVersion | null) => {
    setSelectedVersion(version);
  };

  // Get version by date (finds nearest published version on or before the date)
  const getVersionByDate = (date: Date): AssessmentVersion | null => {
    const targetTime = date.getTime();
    
    // Find the most recent version published on or before the target date
    const matchingVersions = versions.filter(v => 
      new Date(v.published_at).getTime() <= targetTime
    );

    return matchingVersions.length > 0 ? matchingVersions[0] : null;
  };

  useEffect(() => {
    fetchVersions();
  }, [fetchVersions]);

  return {
    versions,
    loading,
    publishing,
    selectedVersion,
    publishVersion,
    selectVersion,
    getVersionData,
    getVersionByDate,
    refetch: fetchVersions,
    generateVersionTag,
  };
};
