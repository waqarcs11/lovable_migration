import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export interface PlaybookModule {
  id: string;
  playbook_id: string;
  module_id: string;
  category: string;
  module_name: string;
  description: string | null;
  outcome: string | null;
  documentation: string | null;
  example_output: string | null;
  sort_order: number;
}

export interface Playbook {
  id: string;
  title: string;
  description: string;
  category: string;
  status: string;
  estimated_time: string | null;
  content: string | null;
  industry: string;
  industries: string[];
  is_template: boolean;
  sort_order: number;
  logo_url: string | null;
  linked_module_id: string | null;
  // Ownership and marketplace fields
  owner_id: string | null;
  owner_tenant_id: string | null;
  playbook_type: 'strategy' | 'initiative';
  cloned_from_id: string | null;
  marketplace_status: 'draft' | 'pending_review' | 'approved' | 'rejected' | 'published';
  marketplace_submitted_at: string | null;
  marketplace_reviewed_at: string | null;
  marketplace_reviewed_by: string | null;
  marketplace_rejection_reason: string | null;
  // Pricing fields
  pricing_tier: 'free' | 'premium';
  price_cents: number;
  modules?: PlaybookModule[];
}

export interface PlaybookLobTemplate {
  id: string;
  playbook_id: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface PlaybookTopicTemplate {
  id: string;
  playbook_id: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface InstalledPlaybook {
  id: string;
  tenant_id: string;
  playbook_id: string;
  installed_by: string;
  installed_at: string;
  license_tier: 'simple' | 'advanced';
}

export interface PlaybookModuleConnection {
  id: string;
  source_module_id: string;
  target_module_id: string;
  connection_type: 'related' | 'depends_on' | 'extends';
  tenant_id: string | null;
  created_by: string | null;
  created_at: string;
}

export interface TenantModuleCustomization {
  id: string;
  installed_playbook_id: string;
  module_id: string;
  custom_name: string | null;
  custom_description: string | null;
  custom_documentation: string | null;
  is_hidden: boolean;
  sort_order_override: number | null;
  custom_metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface PlaybookLobMapping {
  id: string;
  installed_playbook_id: string;
  playbook_lob_template_id: string;
  tenant_lob_id: string | null;
}

export interface PlaybookTopicMapping {
  id: string;
  installed_playbook_id: string;
  playbook_topic_template_id: string;
  tenant_topic_id: string | null;
}

export const usePlaybooks = () => {
  const { user } = useAuth();
  const [playbooks, setPlaybooks] = useState<Playbook[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchPlaybooks = async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('playbooks')
        .select('*')
        .order('sort_order');

      if (error) throw error;
      
      // Type assertion for all fields
      const typedData = (data || []).map(p => ({
        ...p,
        industry: p.industry || 'general',
        industries: p.industries || [p.industry || 'general'],
        is_template: p.is_template || false,
        logo_url: p.logo_url || null,
        linked_module_id: p.linked_module_id || null,
        owner_id: p.owner_id || null,
        owner_tenant_id: p.owner_tenant_id || null,
        playbook_type: (p.playbook_type || 'strategy') as 'strategy' | 'initiative',
        cloned_from_id: p.cloned_from_id || null,
        marketplace_status: (p.marketplace_status || 'draft') as Playbook['marketplace_status'],
        marketplace_submitted_at: p.marketplace_submitted_at || null,
        marketplace_reviewed_at: p.marketplace_reviewed_at || null,
        marketplace_reviewed_by: p.marketplace_reviewed_by || null,
        marketplace_rejection_reason: p.marketplace_rejection_reason || null,
        pricing_tier: (p.pricing_tier || 'free') as 'free' | 'premium',
        price_cents: p.price_cents || 0
      })) as Playbook[];
      
      setPlaybooks(typedData);
    } catch (error) {
      console.error('Error fetching playbooks:', error);
      toast.error('Failed to load playbooks');
    } finally {
      setLoading(false);
    }
  };

  const fetchPlaybookModules = async (playbookId: string): Promise<PlaybookModule[]> => {
    try {
      const { data, error } = await supabase
        .from('playbook_modules')
        .select('*')
        .eq('playbook_id', playbookId)
        .order('sort_order');

      if (error) throw error;
      return (data || []) as PlaybookModule[];
    } catch (error) {
      console.error('Error fetching playbook modules:', error);
      toast.error('Failed to load playbook modules');
      return [];
    }
  };

  const updatePlaybook = async (id: string, updates: Partial<Playbook>) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('playbooks')
        .update(updates as any)
        .eq('id', id);

      if (error) throw error;
      
      setPlaybooks(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
      toast.success('Playbook updated');
    } catch (error) {
      console.error('Error updating playbook:', error);
      toast.error('Failed to update playbook');
    } finally {
      setSaving(false);
    }
  };

  const updatePlaybookModule = async (id: string, updates: Partial<PlaybookModule>) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('playbook_modules')
        .update(updates as any)
        .eq('id', id);

      if (error) throw error;
      toast.success('Module updated');
      return true;
    } catch (error) {
      console.error('Error updating module:', error);
      toast.error('Failed to update module');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const createPlaybook = async (playbook: Omit<Playbook, 'id' | 'modules'>) => {
    if (!user) return null;
    
    try {
      setSaving(true);
      
      // Set owner_id to current user if not provided
      const playbookWithOwner = {
        ...playbook,
        owner_id: playbook.owner_id || user.id,
      };
      
      const { data, error } = await supabase
        .from('playbooks')
        .insert(playbookWithOwner as any)
        .select()
        .single();

      if (error) throw error;
      
      const newPlaybook = {
        ...data,
        industry: data.industry || 'general',
        industries: data.industries || [data.industry || 'general'],
        is_template: data.is_template || false,
        logo_url: data.logo_url || null,
        linked_module_id: data.linked_module_id || null,
        owner_id: data.owner_id || null,
        owner_tenant_id: data.owner_tenant_id || null,
        playbook_type: (data.playbook_type || 'strategy') as 'strategy' | 'initiative',
        cloned_from_id: data.cloned_from_id || null,
        marketplace_status: (data.marketplace_status || 'draft') as Playbook['marketplace_status'],
        marketplace_submitted_at: data.marketplace_submitted_at || null,
        marketplace_reviewed_at: data.marketplace_reviewed_at || null,
        marketplace_reviewed_by: data.marketplace_reviewed_by || null,
        marketplace_rejection_reason: data.marketplace_rejection_reason || null,
        pricing_tier: (data.pricing_tier || 'free') as 'free' | 'premium',
        price_cents: data.price_cents || 0
      } as Playbook;
      
      setPlaybooks(prev => [...prev, newPlaybook]);
      toast.success('Playbook created');
      return newPlaybook;
    } catch (error) {
      console.error('Error creating playbook:', error);
      toast.error('Failed to create playbook');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const deletePlaybook = async (id: string) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('playbooks')
        .delete()
        .eq('id', id);

      if (error) throw error;
      
      setPlaybooks(prev => prev.filter(p => p.id !== id));
      toast.success('Playbook deleted');
    } catch (error) {
      console.error('Error deleting playbook:', error);
      toast.error('Failed to delete playbook');
    } finally {
      setSaving(false);
    }
  };

  const addModuleToPlaybook = async (playbookId: string, module: Omit<PlaybookModule, 'id' | 'playbook_id'>) => {
    try {
      setSaving(true);
      const { data, error } = await supabase
        .from('playbook_modules')
        .insert({ ...module, playbook_id: playbookId } as any)
        .select()
        .single();

      if (error) throw error;
      toast.success('Module added');
      return data as PlaybookModule;
    } catch (error) {
      console.error('Error adding module:', error);
      toast.error('Failed to add module');
      return null;
    } finally {
      setSaving(false);
    }
  };

  const deleteModuleFromPlaybook = async (moduleId: string) => {
    try {
      setSaving(true);
      const { error } = await supabase
        .from('playbook_modules')
        .delete()
        .eq('id', moduleId);

      if (error) throw error;
      toast.success('Module removed');
      return true;
    } catch (error) {
      console.error('Error removing module:', error);
      toast.error('Failed to remove module');
      return false;
    } finally {
      setSaving(false);
    }
  };

  useEffect(() => {
    fetchPlaybooks();
  }, [user]);

  return {
    playbooks,
    loading,
    saving,
    fetchPlaybooks,
    fetchPlaybookModules,
    updatePlaybook,
    updatePlaybookModule,
    createPlaybook,
    deletePlaybook,
    addModuleToPlaybook,
    deleteModuleFromPlaybook
  };
};
