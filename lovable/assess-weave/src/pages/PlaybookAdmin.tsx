import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BookOpen, Clock, Plus, Settings, Building2, Trash2, Github, Check, Store, Crown, Package } from 'lucide-react';
import { useInstalledPlaybooks } from '@/hooks/useInstalledPlaybooks';
import { useGitHubConnections } from '@/hooks/useGitHubConnections';
import { PlaybookEditor } from '@/components/PlaybookEditor';
import { GitHubIntegration } from '@/components/GitHubIntegration';
import { Playbook } from '@/hooks/usePlaybooks';

const PlaybookAdmin = () => {
  const navigate = useNavigate();
  const { installedPlaybooks, loading, uninstallPlaybook } = useInstalledPlaybooks();
  const { hasAnyConnection, refetch: refetchGitHub } = useGitHubConnections();
  const [selectedPlaybook, setSelectedPlaybook] = useState<Playbook | null>(null);
  const [uninstallConfirm, setUninstallConfirm] = useState<string | null>(null);
  const [uninstalling, setUninstalling] = useState(false);

  const handleUninstallPlaybook = async (id: string) => {
    setUninstalling(true);
    await uninstallPlaybook(id);
    setUninstallConfirm(null);
    setUninstalling(false);
  };

  const handleAddPlaybook = () => {
    navigate('/playbook');
  };

  const getPricingBadge = (tier: string) => {
    if (tier === 'premium') {
      return (
        <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0">
          <Crown className="h-3 w-3 mr-1" />
          Premium
        </Badge>
      );
    }
    return <Badge variant="secondary">Free</Badge>;
  };

  const getLicenseBadge = (tier: string) => {
    if (tier === 'advanced') {
      return <Badge variant="outline" className="border-primary text-primary">Advanced License</Badge>;
    }
    return <Badge variant="outline">Simple License</Badge>;
  };

  // Show editor if a playbook is selected
  if (selectedPlaybook) {
    return (
      <div className="p-6">
        <PlaybookEditor 
          playbook={selectedPlaybook} 
          onBack={() => setSelectedPlaybook(null)}
        />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Playbook Administration</h1>
          <p className="text-muted-foreground">
            Manage your installed playbooks and integrations
          </p>
        </div>
      </div>

      <Tabs defaultValue="playbooks" className="space-y-6">
        <TabsList>
          <TabsTrigger value="playbooks" className="gap-2">
            <Package className="h-4 w-4" />
            Installed Playbooks
          </TabsTrigger>
          <TabsTrigger value="github" className="gap-2">
            <Github className="h-4 w-4" />
            GitHub
            {hasAnyConnection && (
              <Badge variant="secondary" className="ml-1 h-5 min-w-5 px-1.5 text-xs">
                <Check className="h-3 w-3" />
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="playbooks" className="space-y-6">
          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Package className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{installedPlaybooks.length}</p>
                    <p className="text-sm text-muted-foreground">Installed Playbooks</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-amber-500/10 rounded-lg">
                    <Crown className="h-6 w-6 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {installedPlaybooks.filter(p => p.playbook?.pricing_tier === 'premium').length}
                    </p>
                    <p className="text-sm text-muted-foreground">Premium</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-green-500/10 rounded-lg">
                    <Settings className="h-6 w-6 text-green-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">
                      {installedPlaybooks.filter(p => p.license_tier === 'advanced').length}
                    </p>
                    <p className="text-sm text-muted-foreground">Advanced Licenses</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Playbook List */}
          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Loading installed playbooks...</div>
          ) : installedPlaybooks.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <div className="p-4 bg-primary/10 rounded-full mb-4">
                  <Store className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-xl font-semibold mb-2">No Playbooks Installed</h3>
                <p className="text-muted-foreground mb-6 max-w-md">
                  Visit the Playbook Store to browse and install playbooks that match your organization's needs.
                </p>
                <Button onClick={handleAddPlaybook} size="lg" className="gap-2">
                  <Store className="h-5 w-5" />
                  Browse Playbook Store
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  {installedPlaybooks.length} playbook{installedPlaybooks.length !== 1 ? 's' : ''} installed
                </p>
                <Button onClick={handleAddPlaybook} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Add Playbook
                </Button>
              </div>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {installedPlaybooks.map((installed) => {
                  const playbook = installed.playbook;
                  if (!playbook) return null;
                  
                  return (
                    <Card 
                      key={installed.id} 
                      className="hover:shadow-md transition-all cursor-pointer group border-l-4 border-l-primary"
                      onClick={() => setSelectedPlaybook(playbook as unknown as Playbook)}
                    >
                      <CardHeader>
                        <div className="flex items-start justify-between">
                          <BookOpen className="h-6 w-6 text-primary" />
                          <div className="flex items-center gap-2">
                            {getPricingBadge(playbook.pricing_tier)}
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                              onClick={(e) => {
                                e.stopPropagation();
                                setUninstallConfirm(installed.id);
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </div>
                        <CardTitle className="text-xl">{playbook.title}</CardTitle>
                        <CardDescription className="line-clamp-2">{playbook.description}</CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline">{playbook.category}</Badge>
                            {getLicenseBadge(installed.license_tier)}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3 w-3" />
                          Installed {new Date(installed.installed_at).toLocaleDateString()}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>

        <TabsContent value="github" className="space-y-6">
          <GitHubIntegration onConnectionChange={refetchGitHub} />
        </TabsContent>
      </Tabs>

      {/* Uninstall Confirmation Dialog */}
      <Dialog open={!!uninstallConfirm} onOpenChange={() => setUninstallConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Uninstall Playbook?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">
            This will remove this playbook from your organization. You can reinstall it from the store at any time.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUninstallConfirm(null)}>Cancel</Button>
            <Button 
              variant="destructive" 
              onClick={() => uninstallConfirm && handleUninstallPlaybook(uninstallConfirm)}
              disabled={uninstalling}
            >
              {uninstalling ? 'Uninstalling...' : 'Uninstall'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default PlaybookAdmin;
