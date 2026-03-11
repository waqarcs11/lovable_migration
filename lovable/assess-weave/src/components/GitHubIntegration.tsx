import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Github, Link2, Unlink, RefreshCw, Upload, Download, Check, AlertCircle, ExternalLink, HelpCircle, Key } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface GitHubConnection {
  id: string;
  connection_type: string;
  repository_owner: string;
  repository_name: string;
  default_branch: string;
  last_synced_at: string | null;
}

interface GitHubIntegrationProps {
  onClose?: () => void;
  onConnectionChange?: () => void;
}

export const GitHubIntegration = ({ onClose, onConnectionChange }: GitHubIntegrationProps) => {
  const { toast } = useToast();
  const [connections, setConnections] = useState<GitHubConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showConnectDialog, setShowConnectDialog] = useState(false);
  const [showHelpDialog, setShowHelpDialog] = useState(false);
  const [connectionType, setConnectionType] = useState<'playbook_templates' | 'tenant_assessments'>('playbook_templates');
  
  const [formData, setFormData] = useState({
    repositoryOwner: '',
    repositoryName: '',
    accessToken: '',
    defaultBranch: 'main',
  });
  const [testResult, setTestResult] = useState<{
    success: boolean;
    error?: string;
    details?: string;
    githubUser?: string;
    repository?: string;
    hasWriteAccess?: boolean;
  } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    fetchConnections();
  }, []);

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

  const handleTestConnection = async () => {
    if (!formData.repositoryOwner || !formData.repositoryName || !formData.accessToken) {
      toast({
        title: 'Missing fields',
        description: 'Please fill in all required fields to test',
        variant: 'destructive',
      });
      return;
    }

    setTesting(true);
    setTestResult(null);
    
    try {
      const response = await supabase.functions.invoke('github-sync', {
        body: {
          action: 'test_connection',
          repositoryOwner: formData.repositoryOwner,
          repositoryName: formData.repositoryName,
          accessToken: formData.accessToken,
          defaultBranch: formData.defaultBranch,
        },
      });

      if (response.error) {
        setTestResult({ success: false, error: 'Request failed', details: response.error.message });
        return;
      }

      setTestResult(response.data);
      
      if (response.data?.success) {
        toast({
          title: 'Connection verified!',
          description: `Authenticated as ${response.data.githubUser} with access to ${response.data.repository}`,
        });
      }
    } catch (error: any) {
      console.error('Test connection error:', error);
      setTestResult({ success: false, error: 'Request failed', details: error.message });
    } finally {
      setTesting(false);
    }
  };

  const handleConnect = async () => {
    // Must pass test first
    if (!testResult?.success) {
      toast({
        title: 'Please test connection first',
        description: 'Verify the connection works before saving',
        variant: 'destructive',
      });
      return;
    }

    setSaving(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('github-sync', {
        body: {
          action: 'save_connection',
          connectionType,
          repositoryOwner: formData.repositoryOwner,
          repositoryName: formData.repositoryName,
          accessToken: formData.accessToken,
          defaultBranch: formData.defaultBranch,
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      toast({
        title: 'Connected!',
        description: `Successfully connected to ${formData.repositoryOwner}/${formData.repositoryName}`,
      });

      setShowConnectDialog(false);
      setFormData({ repositoryOwner: '', repositoryName: '', accessToken: '', defaultBranch: 'main' });
      setTestResult(null);
      fetchConnections();
      onConnectionChange?.();
    } catch (error: any) {
      console.error('Error connecting:', error);
      toast({
        title: 'Connection failed',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async (connectionId: string) => {
    try {
      const { error } = await supabase
        .from('github_connections')
        .delete()
        .eq('id', connectionId);

      if (error) throw error;

      toast({
        title: 'Disconnected',
        description: 'GitHub repository disconnected',
      });

      fetchConnections();
      onConnectionChange?.();
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const getConnection = (type: string) => connections.find(c => c.connection_type === type);
  const templatesConnection = getConnection('playbook_templates');
  const assessmentsConnection = getConnection('tenant_assessments');

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Github className="h-8 w-8" />
        <div>
          <h2 className="text-2xl font-bold">GitHub Integration</h2>
          <p className="text-muted-foreground">
            Connect repositories to publish and restore playbooks
          </p>
        </div>
      </div>

      <Tabs defaultValue="assessments" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="assessments">Tenant Assessments</TabsTrigger>
          <TabsTrigger value="templates">Playbook Templates</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Playbook Templates Repository
              </CardTitle>
              <CardDescription>
                Central repository for sharing playbook templates across tenants
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-muted-foreground">Loading...</div>
              ) : templatesConnection ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <Github className="h-5 w-5" />
                      <div>
                        <p className="font-medium">
                          {templatesConnection.repository_owner}/{templatesConnection.repository_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Branch: {templatesConnection.default_branch}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="gap-1">
                        <Check className="h-3 w-3" />
                        Connected
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDisconnect(templatesConnection.id)}
                      >
                        <Unlink className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {templatesConnection.last_synced_at && (
                    <p className="text-sm text-muted-foreground">
                      Last synced: {new Date(templatesConnection.last_synced_at).toLocaleString()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Github className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No repository connected</p>
                  <Button onClick={() => {
                    setConnectionType('playbook_templates');
                    setShowConnectDialog(true);
                  }}>
                    <Link2 className="h-4 w-4 mr-2" />
                    Connect Repository
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="assessments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Download className="h-5 w-5" />
                Tenant Assessments Repository
              </CardTitle>
              <CardDescription>
                Private repository for your organization's assessment data and playbooks
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="text-muted-foreground">Loading...</div>
              ) : assessmentsConnection ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <Github className="h-5 w-5" />
                      <div>
                        <p className="font-medium">
                          {assessmentsConnection.repository_owner}/{assessmentsConnection.repository_name}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Branch: {assessmentsConnection.default_branch}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="gap-1">
                        <Check className="h-3 w-3" />
                        Connected
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDisconnect(assessmentsConnection.id)}
                      >
                        <Unlink className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  {assessmentsConnection.last_synced_at && (
                    <p className="text-sm text-muted-foreground">
                      Last synced: {new Date(assessmentsConnection.last_synced_at).toLocaleString()}
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Github className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground mb-4">No repository connected</p>
                  <Button onClick={() => {
                    setConnectionType('tenant_assessments');
                    setShowConnectDialog(true);
                  }}>
                    <Link2 className="h-4 w-4 mr-2" />
                    Connect Repository
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Connect Dialog */}
      <Dialog open={showConnectDialog} onOpenChange={setShowConnectDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Github className="h-5 w-5" />
              Connect GitHub Repository
            </DialogTitle>
            <DialogDescription>
              {connectionType === 'playbook_templates' 
                ? 'Connect a repository to publish and share playbook templates'
                : 'Connect a private repository for your organization\'s assessment data'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="owner">Repository Owner</Label>
                <Input
                  id="owner"
                  value={formData.repositoryOwner}
                  onChange={(e) => setFormData({ ...formData, repositoryOwner: e.target.value })}
                  placeholder="username or org"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="repo">Repository Name</Label>
                <Input
                  id="repo"
                  value={formData.repositoryName}
                  onChange={(e) => setFormData({ ...formData, repositoryName: e.target.value })}
                  placeholder="my-playbooks"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="branch">Default Branch</Label>
              <Input
                id="branch"
                value={formData.defaultBranch}
                onChange={(e) => setFormData({ ...formData, defaultBranch: e.target.value })}
                placeholder="main"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="token" className="flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  Personal Access Token (Classic)
                </Label>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="h-6 text-xs"
                  onClick={() => setShowHelpDialog(true)}
                >
                  <HelpCircle className="h-3 w-3 mr-1" />
                  How to create
                </Button>
              </div>
              <Input
                id="token"
                type="password"
                value={formData.accessToken}
                onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
              />
            <Alert className="bg-muted/50 border-muted">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                Use a <strong>Classic</strong> Personal Access Token with the <code className="bg-background px-1 rounded">repo</code> scope.
                Fine-grained tokens are not supported.
              </AlertDescription>
            </Alert>
          </div>

          {/* Test Result Display */}
          {testResult && (
            <Alert variant={testResult.success ? "default" : "destructive"} className={testResult.success ? "border-green-500 bg-green-500/10" : ""}>
              {testResult.success ? (
                <Check className="h-4 w-4 text-green-500" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>
                {testResult.success ? (
                  <div className="space-y-1">
                    <p className="font-medium text-green-700 dark:text-green-400">Connection verified!</p>
                    <p className="text-sm">
                      Authenticated as <strong>{testResult.githubUser}</strong> with 
                      {testResult.hasWriteAccess ? ' write' : ' read-only'} access to <strong>{testResult.repository}</strong>
                    </p>
                    {!testResult.hasWriteAccess && (
                      <p className="text-xs text-amber-600 dark:text-amber-400">
                        ⚠️ Warning: No write access. Publishing will fail.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <p className="font-medium">{testResult.error}</p>
                    {testResult.details && (
                      <p className="text-sm opacity-90">{testResult.details}</p>
                    )}
                  </div>
                )}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => {
            setShowConnectDialog(false);
            setTestResult(null);
          }}>
            Cancel
          </Button>
          <Button 
            variant="secondary" 
            onClick={handleTestConnection} 
            disabled={testing || !formData.repositoryOwner || !formData.repositoryName || !formData.accessToken}
          >
            {testing ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
            Test Connection
          </Button>
          <Button onClick={handleConnect} disabled={saving || !testResult?.success}>
            {saving ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <Link2 className="h-4 w-4 mr-2" />}
            Connect
          </Button>
        </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Help Dialog - How to create PAT */}
      <Dialog open={showHelpDialog} onOpenChange={setShowHelpDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              How to Create a GitHub Personal Access Token
            </DialogTitle>
            <DialogDescription>
              Follow these steps to generate a Classic PAT with the required permissions
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <ol className="list-decimal list-inside space-y-3 text-sm">
              <li className="leading-relaxed">
                <span className="font-medium">Go to GitHub Settings</span>
                <p className="text-muted-foreground ml-5 mt-1">
                  Click your profile picture → Settings → Developer settings (bottom of left sidebar)
                </p>
              </li>
              <li className="leading-relaxed">
                <span className="font-medium">Navigate to Personal Access Tokens</span>
                <p className="text-muted-foreground ml-5 mt-1">
                  Click "Personal access tokens" → "Tokens (classic)"
                </p>
              </li>
              <li className="leading-relaxed">
                <span className="font-medium">Generate New Token (Classic)</span>
                <p className="text-muted-foreground ml-5 mt-1">
                  Click "Generate new token" → "Generate new token (classic)"
                </p>
              </li>
              <li className="leading-relaxed">
                <span className="font-medium">Configure the Token</span>
                <ul className="text-muted-foreground ml-5 mt-1 list-disc list-inside space-y-1">
                  <li>Give it a descriptive name (e.g., "DataTools Pro Sync")</li>
                  <li>Set an expiration (90 days recommended)</li>
                  <li>Select the <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-xs">repo</code> scope (full control of private repositories)</li>
                </ul>
              </li>
              <li className="leading-relaxed">
                <span className="font-medium">Generate and Copy</span>
                <p className="text-muted-foreground ml-5 mt-1">
                  Click "Generate token" and copy it immediately — you won't be able to see it again!
                </p>
              </li>
            </ol>

            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                <strong>Important:</strong> The token starts with <code className="bg-muted px-1 rounded">ghp_</code>. 
                Make sure you're creating a <strong>Classic</strong> token, not a Fine-grained token.
              </AlertDescription>
            </Alert>

            <div className="flex justify-between items-center pt-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => window.open('https://github.com/settings/tokens/new', '_blank')}
              >
                <ExternalLink className="h-4 w-4 mr-2" />
                Open GitHub Token Settings
              </Button>
              <Button onClick={() => setShowHelpDialog(false)}>
                Got it
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
