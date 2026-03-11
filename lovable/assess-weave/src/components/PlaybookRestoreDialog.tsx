import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Github, Download, RefreshCw, FileText, Check, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface PlaybookRestoreDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRestored?: () => void;
}

interface GitHubConnection {
  id: string;
  connection_type: string;
  repository_owner: string;
  repository_name: string;
}

interface GitHubFile {
  name: string;
  path: string;
  sha: string;
}

export const PlaybookRestoreDialog = ({ open, onOpenChange, onRestored }: PlaybookRestoreDialogProps) => {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const [connections, setConnections] = useState<GitHubConnection[]>([]);
  const [files, setFiles] = useState<GitHubFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [connectionType, setConnectionType] = useState('playbook_templates');
  const [loadingFiles, setLoadingFiles] = useState(false);

  useEffect(() => {
    if (open) {
      fetchConnections();
    }
  }, [open]);

  useEffect(() => {
    if (connections.length > 0) {
      fetchFiles();
    }
  }, [connectionType, connections]);

  const fetchConnections = async () => {
    setLoading(true);
    try {
      // Use safe view to avoid exposing access_token
      const { data } = await supabase
        .from('github_connections_safe')
        .select('id, connection_type, repository_owner, repository_name');
      setConnections(data || []);
    } catch (error) {
      console.error('Error fetching connections:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFiles = async () => {
    const connection = connections.find(c => c.connection_type === connectionType);
    if (!connection) {
      setFiles([]);
      return;
    }

    setLoadingFiles(true);
    try {
      const response = await supabase.functions.invoke('github-sync', {
        body: {
          action: 'list_playbooks',
          connectionType,
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      setFiles(response.data?.playbooks || []);
    } catch (error: any) {
      console.error('Error fetching files:', error);
      toast({
        title: 'Error loading files',
        description: error.message,
        variant: 'destructive',
      });
      setFiles([]);
    } finally {
      setLoadingFiles(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedFile) return;

    setRestoring(true);
    try {
      const response = await supabase.functions.invoke('github-sync', {
        body: {
          action: 'restore_playbook',
          connectionType,
          filePath: selectedFile,
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      toast({
        title: 'Restored successfully!',
        description: `Playbook restored with ${response.data?.modulesCount || 0} modules`,
      });

      onRestored?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Restore error:', error);
      toast({
        title: 'Restore failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setRestoring(false);
    }
  };

  const hasConnection = connections.some(c => c.connection_type === connectionType);
  const selectedConnection = connections.find(c => c.connection_type === connectionType);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Github className="h-5 w-5" />
            Restore from GitHub
          </DialogTitle>
          <DialogDescription>
            Import a playbook from a connected GitHub repository
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-muted-foreground">Loading...</div>
        ) : (
          <div className="space-y-4">
            {/* Source Repository */}
            <div className="space-y-2">
              <Label>Source Repository</Label>
              <Select value={connectionType} onValueChange={setConnectionType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="playbook_templates">Playbook Templates</SelectItem>
                  <SelectItem value="tenant_assessments">Tenant Assessments</SelectItem>
                </SelectContent>
              </Select>

              {selectedConnection ? (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Check className="h-4 w-4 text-green-500" />
                  {selectedConnection.repository_owner}/{selectedConnection.repository_name}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-sm text-destructive">
                  <AlertCircle className="h-4 w-4" />
                  No repository connected for this type
                </div>
              )}
            </div>

            {/* File Selection */}
            {hasConnection && (
              <div className="space-y-2">
                <Label>Select Playbook</Label>
                {loadingFiles ? (
                  <div className="flex items-center gap-2 text-muted-foreground py-4">
                    <RefreshCw className="h-4 w-4 animate-spin" />
                    Loading files...
                  </div>
                ) : files.length === 0 ? (
                  <div className="text-sm text-muted-foreground py-4">
                    No playbook files found in the playbooks/ directory
                  </div>
                ) : (
                  <ScrollArea className="h-48 border rounded-md">
                    <div className="p-2 space-y-1">
                      {files.map((file) => (
                        <button
                          key={file.path}
                          className={`w-full flex items-center gap-2 p-2 rounded-md text-left transition-colors ${
                            selectedFile === file.path
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-muted'
                          }`}
                          onClick={() => setSelectedFile(file.path)}
                        >
                          <FileText className="h-4 w-4 flex-shrink-0" />
                          <span className="truncate">{file.name}</span>
                        </button>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </div>
            )}

            {selectedFile && (
              <div className="p-3 bg-muted rounded-md">
                <p className="text-sm font-medium">Selected:</p>
                <p className="text-sm text-muted-foreground truncate">{selectedFile}</p>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleRestore}
            disabled={restoring || !hasConnection || !selectedFile}
          >
            {restoring ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            Restore
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
