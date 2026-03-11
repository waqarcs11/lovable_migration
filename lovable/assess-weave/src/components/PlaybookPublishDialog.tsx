import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Github, Upload, Calendar, Tag, RefreshCw, Check, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { Playbook } from '@/hooks/usePlaybooks';

interface PlaybookPublishDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playbook: Playbook;
  onPublished?: () => void;
}

interface GitHubConnection {
  id: string;
  connection_type: string;
  repository_owner: string;
  repository_name: string;
}

interface PlaybookVersion {
  version_tag: string;
  published_at: string;
  commit_sha: string | null;
  notes: string | null;
}

export const PlaybookPublishDialog = ({ open, onOpenChange, playbook, onPublished }: PlaybookPublishDialogProps) => {
  const { toast } = useToast();
  const [publishing, setPublishing] = useState(false);
  const [connections, setConnections] = useState<GitHubConnection[]>([]);
  const [versions, setVersions] = useState<PlaybookVersion[]>([]);
  const [loading, setLoading] = useState(true);

  // Generate date-based version tag
  const generateVersionTag = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  };

  const [formData, setFormData] = useState({
    versionTag: generateVersionTag(),
    connectionType: 'playbook_templates',
    notes: '',
  });

  useEffect(() => {
    if (open) {
      fetchData();
      setFormData(prev => ({ ...prev, versionTag: generateVersionTag() }));
    }
  }, [open, playbook.id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch connections using safe view to avoid exposing access_token
      const { data: conns } = await supabase
        .from('github_connections_safe')
        .select('id, connection_type, repository_owner, repository_name');
      setConnections(conns || []);

      // Fetch existing versions
      const { data: vers } = await supabase
        .from('playbook_versions')
        .select('version_tag, published_at, commit_sha, notes')
        .eq('playbook_id', playbook.id)
        .order('published_at', { ascending: false })
        .limit(5);
      setVersions(vers || []);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    const connection = connections.find(c => c.connection_type === formData.connectionType);
    if (!connection) {
      toast({
        title: 'No repository connected',
        description: 'Please connect a GitHub repository first in settings',
        variant: 'destructive',
      });
      return;
    }

    setPublishing(true);
    try {
      const response = await supabase.functions.invoke('github-sync', {
        body: {
          action: 'publish_playbook',
          playbookId: playbook.id,
          versionTag: formData.versionTag,
          connectionType: formData.connectionType,
          notes: formData.notes,
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      toast({
        title: 'Published successfully!',
        description: `Playbook published with version ${formData.versionTag}`,
      });

      onPublished?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Publish error:', error);
      toast({
        title: 'Publish failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setPublishing(false);
    }
  };

  const hasConnection = connections.some(c => c.connection_type === formData.connectionType);
  const selectedConnection = connections.find(c => c.connection_type === formData.connectionType);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Github className="h-5 w-5" />
            Publish to GitHub
          </DialogTitle>
          <DialogDescription>
            Publish "{playbook.title}" to a connected GitHub repository
          </DialogDescription>
        </DialogHeader>

        {loading ? (
          <div className="py-8 text-center text-muted-foreground">Loading...</div>
        ) : (
          <div className="space-y-4">
            {/* Version Tag */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Version Tag
              </Label>
              <div className="flex gap-2">
                <Input
                  value={formData.versionTag}
                  onChange={(e) => setFormData({ ...formData, versionTag: e.target.value })}
                  placeholder="20260104"
                />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setFormData({ ...formData, versionTag: generateVersionTag() })}
                  title="Generate today's date"
                >
                  <Calendar className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Format: YYYYMMDD (e.g., {generateVersionTag()})
              </p>
            </div>

            {/* Target Repository */}
            <div className="space-y-2">
              <Label>Target Repository</Label>
              <Select
                value={formData.connectionType}
                onValueChange={(v) => setFormData({ ...formData, connectionType: v })}
              >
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

            {/* Notes */}
            <div className="space-y-2">
              <Label>Release Notes (optional)</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Describe what changed in this version..."
                rows={3}
              />
            </div>

            {/* Previous Versions */}
            {versions.length > 0 && (
              <div className="space-y-2">
                <Label className="text-muted-foreground">Recent Versions</Label>
                <div className="flex flex-wrap gap-2">
                  {versions.map((v) => (
                    <Badge key={v.version_tag} variant="secondary" className="text-xs">
                      {v.version_tag}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handlePublish}
            disabled={publishing || !hasConnection || !formData.versionTag}
          >
            {publishing ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Upload className="h-4 w-4 mr-2" />
            )}
            Publish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
