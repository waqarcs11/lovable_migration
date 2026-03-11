import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { InstalledPlaybook, PlaybookLobMapping, PlaybookTopicMapping } from '@/hooks/usePlaybooks';

export interface InstalledPlaybookWithDetails extends InstalledPlaybook {
  playbook?: {
    id: string;
    title: string;
    description: string;
    category: string;
    playbook_type: string;
    pricing_tier: string;
    price_cents: number;
  };
  lob_mappings?: PlaybookLobMapping[];
  topic_mappings?: PlaybookTopicMapping[];
}

export const useInstalledPlaybooks = () => {
  const { user } = useAuth();
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [installedPlaybooks, setInstalledPlaybooks] = useState<InstalledPlaybookWithDetails[]>([]);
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

  const fetchInstalledPlaybooks = async () => {
    if (!user || !tenantId) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('installed_playbooks')
        .select(`
          *,
          playbook:playbooks(id, title, description, category, playbook_type, pricing_tier, price_cents)
        `)
        .eq('tenant_id', tenantId)
        .order('installed_at', { ascending: false });

      if (error) throw error;
      
      // Fetch mappings for each installed playbook
      const playbooksWithMappings = await Promise.all(
        (data || []).map(async (ip) => {
          const [lobResult, topicResult] = await Promise.all([
            supabase
              .from('playbook_lob_mappings')
              .select('*')
              .eq('installed_playbook_id', ip.id),
            supabase
              .from('playbook_topic_mappings')
              .select('*')
              .eq('installed_playbook_id', ip.id)
          ]);

          return {
            ...ip,
            lob_mappings: lobResult.data || [],
            topic_mappings: topicResult.data || [],
          } as InstalledPlaybookWithDetails;
        })
      );
      
      setInstalledPlaybooks(playbooksWithMappings);
    } catch (error) {
      console.error('Error fetching installed playbooks:', error);
      toast.error('Failed to load installed playbooks');
    } finally {
      setLoading(false);
    }
  };

  const uninstallPlaybook = async (installedPlaybookId: string) => {
    try {
      // Mappings will be deleted via CASCADE
      const { error } = await supabase
        .from('installed_playbooks')
        .delete()
        .eq('id', installedPlaybookId);

      if (error) throw error;
      
      setInstalledPlaybooks(prev => prev.filter(p => p.id !== installedPlaybookId));
      toast.success('Playbook uninstalled');
    } catch (error) {
      console.error('Error uninstalling playbook:', error);
      toast.error('Failed to uninstall playbook');
    }
  };

  const isPlaybookInstalled = (playbookId: string): boolean => {
    return installedPlaybooks.some(ip => ip.playbook_id === playbookId);
  };

  useEffect(() => {
    fetchInstalledPlaybooks();
  }, [user, tenantId]);

  return {
    installedPlaybooks,
    loading,
    fetchInstalledPlaybooks,
    uninstallPlaybook,
    isPlaybookInstalled,
  };
};
