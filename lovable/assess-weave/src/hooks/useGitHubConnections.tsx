import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface GitHubConnection {
  id: string;
  connection_type: string;
  repository_owner: string;
  repository_name: string;
  default_branch: string;
  last_synced_at: string | null;
}

export const useGitHubConnections = () => {
  const [connections, setConnections] = useState<GitHubConnection[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConnections = async () => {
    try {
      // Use safe view to avoid exposing access_token
      const { data, error } = await supabase
        .from('github_connections_safe')
        .select('id, connection_type, repository_owner, repository_name, default_branch, last_synced_at');
      
      if (error) throw error;
      setConnections(data || []);
    } catch (error: any) {
      console.error('Error fetching connections:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConnections();
  }, []);

  const getConnection = (type: string) => connections.find(c => c.connection_type === type);
  const templatesConnection = getConnection('playbook_templates');
  const assessmentsConnection = getConnection('tenant_assessments');
  const hasAnyConnection = connections.length > 0;
  const connectionCount = connections.length;

  return {
    connections,
    loading,
    templatesConnection,
    assessmentsConnection,
    hasAnyConnection,
    connectionCount,
    refetch: fetchConnections,
  };
};
