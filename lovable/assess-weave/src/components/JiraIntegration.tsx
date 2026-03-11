import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import { Link, Settings, RefreshCw, ExternalLink } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

interface JiraConnection {
  id: string;
  site_name: string;
  site_url: string;
  created_at: string;
}

interface JiraProject {
  id: string;
  jira_project_id: string;
  jira_project_key: string;
  project_name: string;
  project_type: string;
  is_selected: boolean;
}

interface JiraEpic {
  id: string;
  jira_epic_id: string;
  epic_key: string;
  epic_name: string;
  epic_summary?: string;
  epic_status?: string;
  epic_assignee?: string;
  initiative_id?: string;
}

interface Initiative {
  id: string;
  title: string;
}

interface JiraIntegrationProps {
  initiatives: Initiative[];
  onEpicLinked?: () => void;
  compact?: boolean;
}

export default function JiraIntegration({ initiatives, onEpicLinked, compact = false }: JiraIntegrationProps) {
  const [connection, setConnection] = useState<JiraConnection | null>(null);
  const [projects, setProjects] = useState<JiraProject[]>([]);
  const [epics, setEpics] = useState<JiraEpic[]>([]);
  const [loading, setLoading] = useState(false);
  const [showProjectDialog, setShowProjectDialog] = useState(false);
  const [showEpicDialog, setShowEpicDialog] = useState(false);

  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    try {
      // Use secure function that excludes sensitive token data
      const { data, error } = await supabase
        .rpc('get_user_jira_connection_safe');

      if (error) {
        console.error('Error checking connection:', error);
        return;
      }

      if (data && data.length > 0) {
        const connectionData = data[0];
        setConnection(connectionData);
        await loadProjects();
        
        // Check if token needs refresh
        const expiresAt = new Date(connectionData.expires_at);
        const now = new Date();
        const oneHourFromNow = new Date(now.getTime() + 60 * 60 * 1000);

        if (expiresAt < oneHourFromNow) {
          await refreshTokenIfNeeded(connectionData.id);
        }
      }
    } catch (error) {
      console.error('Error checking Jira connection:', error);
    }
  };

  const refreshTokenIfNeeded = async (connectionId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('jira-token-refresh', {
        body: { action: 'refresh_token', connection_id: connectionId }
      });

      if (error) {
        // Token refresh failed silently - will retry on next request
      }
    } catch (error) {
      console.warn('Token refresh error:', error);
    }
  };

  const connectToJira = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('jira-oauth', {
        body: { action: 'initiate' }
      });

      if (error) throw error;

      if (data?.authUrl) {
        window.location.href = data.authUrl;
      }
    } catch (error) {
      console.error('Error connecting to Jira:', error);
      toast.error('Failed to connect to Jira');
    } finally {
      setLoading(false);
    }
  };

  const loadProjects = async () => {
    if (!connection) return;

    try {
      const { data, error } = await supabase
        .from('jira_projects')
        .select('*')
        .eq('connection_id', connection.id);

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      console.error('Error loading projects:', error);
    }
  };

  const syncProjects = async () => {
    if (!connection) return;

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('jira-sync', {
        body: { action: 'sync_projects', connection_id: connection.id }
      });

      if (error) throw error;
      
      await loadProjects();
      toast.success('Projects synced successfully');
    } catch (error) {
      console.error('Error syncing projects:', error);
      toast.error('Failed to sync projects');
    } finally {
      setLoading(false);
    }
  };

  const toggleProjectSelection = async (projectId: string, isSelected: boolean) => {
    try {
      const { error } = await supabase
        .from('jira_projects')
        .update({ is_selected: isSelected })
        .eq('id', projectId);

      if (error) throw error;

      setProjects(prev => 
        prev.map(p => p.id === projectId ? { ...p, is_selected: isSelected } : p)
      );

      if (isSelected) {
        await syncEpicsForProject(projectId);
      }
    } catch (error) {
      console.error('Error updating project selection:', error);
      toast.error('Failed to update project selection');
    }
  };

  const syncEpicsForProject = async (projectId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('jira-sync', {
        body: { action: 'sync_epics', project_id: projectId }
      });

      if (error) throw error;
      toast.success('Epics synced for selected project');
    } catch (error) {
      console.error('Error syncing epics:', error);
      toast.error('Failed to sync epics');
    }
  };

  const loadEpics = async () => {
    const selectedProjects = projects.filter(p => p.is_selected);
    if (selectedProjects.length === 0) return;

    try {
      const { data, error } = await supabase
        .from('jira_epics')
        .select('*')
        .in('project_id', selectedProjects.map(p => p.id));

      if (error) throw error;
      setEpics(data || []);
    } catch (error) {
      console.error('Error loading epics:', error);
    }
  };

  const linkEpicToInitiative = async (epicId: string, initiativeId: string) => {
    try {
      const { error } = await supabase
        .from('jira_epics')
        .update({ initiative_id: initiativeId })
        .eq('id', epicId);

      if (error) throw error;

      setEpics(prev => 
        prev.map(e => e.id === epicId ? { ...e, initiative_id: initiativeId } : e)
      );

      toast.success('Epic linked to initiative');
      onEpicLinked?.();
    } catch (error) {
      console.error('Error linking epic:', error);
      toast.error('Failed to link epic');
    }
  };

  useEffect(() => {
    if (showEpicDialog && projects.some(p => p.is_selected)) {
      loadEpics();
    }
  }, [showEpicDialog, projects]);

  if (!connection) {
    if (compact) {
      return (
        <Button variant="outline" onClick={connectToJira} disabled={loading}>
          {loading ? (
            <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
          ) : (
            <Link className="h-4 w-4 mr-2" />
          )}
          Import from Jira
        </Button>
      );
    }

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link className="h-5 w-5" />
            Jira Integration
          </CardTitle>
          <CardDescription>
            Connect to Jira to sync epics with your initiatives
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={connectToJira} disabled={loading}>
            {loading ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Link className="h-4 w-4 mr-2" />
            )}
            Connect to Jira
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (compact) {
    return (
      <Dialog open={showEpicDialog} onOpenChange={setShowEpicDialog}>
        <DialogTrigger asChild>
          <Button variant="outline" size="sm">
            <Link className="h-4 w-4 mr-2" />
            Import from Jira
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[700px]">
          <DialogHeader>
            <DialogTitle>Link Jira Epics to Initiatives</DialogTitle>
            <DialogDescription>
              Connect your Jira epics with initiatives to track progress
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 max-h-96 overflow-y-auto">
            {epics.map(epic => (
              <div key={epic.id} className="flex items-center justify-between p-3 border rounded-lg">
                <div className="flex-1">
                  <div className="font-medium">{epic.epic_name}</div>
                  <div className="text-sm text-muted-foreground">
                    {epic.epic_key} • {epic.epic_status}
                  </div>
                  {epic.epic_summary && (
                    <div className="text-xs text-muted-foreground mt-1">
                      {epic.epic_summary}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {epic.initiative_id ? (
                    <Badge variant="default">
                      Linked to {initiatives.find(i => i.id === epic.initiative_id)?.title || 'Unknown'}
                    </Badge>
                  ) : (
                    <Select onValueChange={(value) => linkEpicToInitiative(epic.id, value)}>
                      <SelectTrigger className="w-48">
                        <SelectValue placeholder="Link to initiative" />
                      </SelectTrigger>
                      <SelectContent>
                        {initiatives.map(initiative => (
                          <SelectItem key={initiative.id} value={initiative.id}>
                            {initiative.title}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            ))}
            {epics.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                No epics found. Make sure you have selected projects and synced them.
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Link className="h-5 w-5" />
            Jira Integration
          </div>
          <Badge variant="default" className="bg-green-600">Connected</Badge>
        </CardTitle>
        <CardDescription>
          Connected to {connection.site_name}
          <a 
            href={connection.site_url} 
            target="_blank" 
            rel="noopener noreferrer"
            className="ml-2 inline-flex items-center gap-1 text-primary hover:underline"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Dialog open={showProjectDialog} onOpenChange={setShowProjectDialog}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Settings className="h-4 w-4 mr-2" />
                Manage Projects
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Manage Jira Projects</DialogTitle>
                <DialogDescription>
                  Select which projects to sync epics from
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Available Projects</span>
                  <Button size="sm" onClick={syncProjects} disabled={loading}>
                    {loading ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                    Sync Projects
                  </Button>
                </div>
                <div className="max-h-96 overflow-y-auto space-y-2">
                  {projects.map(project => (
                    <div key={project.id} className="flex items-center space-x-2 p-3 border rounded-lg">
                      <Checkbox
                        id={project.id}
                        checked={project.is_selected}
                        onCheckedChange={(checked) => 
                          toggleProjectSelection(project.id, checked as boolean)
                        }
                      />
                      <div className="flex-1">
                        <label htmlFor={project.id} className="text-sm font-medium cursor-pointer">
                          {project.project_name}
                        </label>
                        <p className="text-xs text-muted-foreground">
                          {project.jira_project_key} • {project.project_type}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={showEpicDialog} onOpenChange={setShowEpicDialog}>
            <DialogTrigger asChild>
              <Button>
                Link Epics
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px]">
              <DialogHeader>
                <DialogTitle>Link Jira Epics to Initiatives</DialogTitle>
                <DialogDescription>
                  Connect your Jira epics with initiatives to track progress
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {epics.map(epic => (
                  <div key={epic.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium">{epic.epic_name}</div>
                      <div className="text-sm text-muted-foreground">
                        {epic.epic_key} • {epic.epic_status}
                      </div>
                      {epic.epic_summary && (
                        <div className="text-xs text-muted-foreground mt-1">
                          {epic.epic_summary}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      {epic.initiative_id ? (
                        <Badge variant="default">
                          Linked to {initiatives.find(i => i.id === epic.initiative_id)?.title || 'Unknown'}
                        </Badge>
                      ) : (
                        <Select onValueChange={(value) => linkEpicToInitiative(epic.id, value)}>
                          <SelectTrigger className="w-48">
                            <SelectValue placeholder="Link to initiative" />
                          </SelectTrigger>
                          <SelectContent>
                            {initiatives.map(initiative => (
                              <SelectItem key={initiative.id} value={initiative.id}>
                                {initiative.title}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  </div>
                ))}
                {epics.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    No epics found. Make sure you have selected projects and synced them.
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div className="text-sm text-muted-foreground">
          {projects.filter(p => p.is_selected).length} projects selected • {epics.length} epics available
        </div>
      </CardContent>
    </Card>
  );
}