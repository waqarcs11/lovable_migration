import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BookOpen, Clock, Settings2, Download, Check, Copy, Package, Trash2, Sparkles, Star, ArrowRight, Users, Eye, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { usePlaybooks, Playbook as PlaybookType } from '@/hooks/usePlaybooks';
import { useInstalledPlaybooks, InstalledPlaybookWithDetails } from '@/hooks/useInstalledPlaybooks';
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { PlaybookInstallWizard } from '@/components/PlaybookInstallWizard';
import { PlaybookCloneDialog } from '@/components/PlaybookCloneDialog';
import { PlaybookDetailDialog } from '@/components/PlaybookDetailDialog';
import { UpgradeDialog } from '@/components/UpgradeDialog';
import bichartLogo from '@/assets/bichart-blueprint-logo.svg';
import { format } from 'date-fns';

const INDUSTRY_LABELS: Record<string, string> = {
  'general': 'Cross-Industry',
  'healthcare': 'Healthcare',
  'finance': 'Financial Services',
  'retail': 'Retail & E-commerce',
  'manufacturing': 'Manufacturing',
  'technology': 'Technology',
  'government': 'Government',
  'education': 'Education',
  'energy': 'Energy & Utilities',
  'media': 'Media & Entertainment',
  'telecom': 'Telecommunications',
  'logistics': 'Logistics & Supply Chain',
};

// Featured partners configuration
const FEATURED_PARTNERS = [
  {
    id: 'bichart',
    name: 'BIChart.ai',
    logo: bichartLogo,
    tagline: 'BI Migration Experts',
    url: 'https://bichart.ai',
  },
];

const Playbook = () => {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const { playbooks, loading, fetchPlaybooks } = usePlaybooks();
  const { installedPlaybooks, isPlaybookInstalled, fetchInstalledPlaybooks, uninstallPlaybook, loading: installedLoading } = useInstalledPlaybooks();
  const [showInstallWizard, setShowInstallWizard] = useState(false);
  const [showCloneDialog, setShowCloneDialog] = useState(false);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  const [showEnterpriseUpgradeDialog, setShowEnterpriseUpgradeDialog] = useState(false);
  const [upgradeFeatureDescription, setUpgradeFeatureDescription] = useState('this feature');
  const [selectedPlaybook, setSelectedPlaybook] = useState<PlaybookType | null>(null);
  const [playbookToClone, setPlaybookToClone] = useState<PlaybookType | null>(null);
  const [activeTab, setActiveTab] = useState('all');

  // Check if user can install more playbooks (free tier = 1 playbook max)
  const canInstallMorePlaybooks = subscription.plan !== 'free' || installedPlaybooks.length < 1;
  
  // Enterprise features: clone and create playbooks
  const isEnterprise = subscription.plan === 'enterprise';
  const canClonePlaybooks = isEnterprise;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'available':
        return <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">Available</Badge>;
      case 'coming-soon':
        return <Badge variant="secondary">Coming Soon</Badge>;
      case 'draft':
        return <Badge variant="outline">Draft</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getPricingBadge = (tier: string | null | undefined) => {
    if (!tier || tier === 'free') {
      return <Badge className="bg-primary/10 text-primary border-primary/20">Free</Badge>;
    }
    return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">Premium</Badge>;
  };

  const getPlaybookLogo = (logoUrl: string | null | undefined) => {
    if (logoUrl?.includes('bichart-blueprint')) {
      return <img src={bichartLogo} alt="BIChart" className="h-8 w-8" />;
    }
    return (
      <div className="h-10 w-10 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
        <BookOpen className="h-5 w-5 text-primary" />
      </div>
    );
  };

  const getIndustryLabel = (industry: string) => {
    return INDUSTRY_LABELS[industry] || industry;
  };

  const isPlaybookOwner = (playbook: PlaybookType) => {
    return user && playbook.owner_id === user.id;
  };

  const handleCloneClick = (playbook: PlaybookType) => {
    if (!canClonePlaybooks) {
      setUpgradeFeatureDescription('playbook cloning and derivatives');
      setShowEnterpriseUpgradeDialog(true);
      return;
    }
    setPlaybookToClone(playbook);
    setShowCloneDialog(true);
  };

  const handleViewDetails = (playbook: PlaybookType) => {
    setSelectedPlaybook(playbook);
    setShowDetailDialog(true);
  };

  const handleUninstall = async (installedPlaybook: InstalledPlaybookWithDetails) => {
    if (confirm(`Are you sure you want to uninstall "${installedPlaybook.playbook?.title}"?`)) {
      await uninstallPlaybook(installedPlaybook.id);
    }
  };

  const handleInstallClick = (playbook?: PlaybookType) => {
    if (!canInstallMorePlaybooks) {
      setShowUpgradeDialog(true);
      return;
    }
    if (playbook) {
      setSelectedPlaybook(playbook);
    }
    setShowInstallWizard(true);
  };

  // Check if a playbook is from a featured partner
  const isFeaturedPlaybook = (playbook: PlaybookType) => {
    return playbook.logo_url?.includes('bichart');
  };

  const featuredPlaybooks = playbooks.filter(p => p.status !== 'draft' && isFeaturedPlaybook(p));
  const regularPlaybooks = playbooks.filter(p => p.status !== 'draft' && !isFeaturedPlaybook(p));

  const renderPlaybookCard = (item: PlaybookType, isFeatured = false) => {
    const installed = isPlaybookInstalled(item.id);
    const isOwner = isPlaybookOwner(item);
    // Show clone button for owners OR enterprise users
    const showCloneButton = isOwner || isEnterprise;
    return (
      <Card 
        key={item.id} 
        className={`group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
          isFeatured ? 'border-primary/30 bg-gradient-to-br from-primary/5 to-transparent' : ''
        }`}
      >
        {/* Decorative gradient */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-primary/60 to-primary/20 opacity-0 group-hover:opacity-100 transition-opacity" />
        
        {installed && (
          <div className="absolute top-4 right-4 z-10">
            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 shadow-sm">
              <Check className="h-3 w-3 mr-1" />
              Installed
            </Badge>
          </div>
        )}
        
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              {getPlaybookLogo(item.logo_url)}
              <div className="flex flex-col gap-1">
                {isFeatured && (
                  <div className="flex items-center gap-1 text-xs text-primary">
                    <Star className="h-3 w-3 fill-primary" />
                    <span className="font-medium">Partner Featured</span>
                  </div>
                )}
                {!installed && (
                  <div className="flex gap-2">
                    {getStatusBadge(item.status)}
                    {getPricingBadge(item.pricing_tier)}
                  </div>
                )}
              </div>
            </div>
          </div>
          <CardTitle className="text-xl mt-3 group-hover:text-primary transition-colors">{item.title}</CardTitle>
          <CardDescription className="line-clamp-2">{item.description}</CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="font-normal">{item.category}</Badge>
            {item.estimated_time && (
              <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {item.estimated_time}
              </div>
            )}
          </div>
          
          <div className="pt-3 border-t">
            <p className="text-xs text-muted-foreground mb-2">Industry Variants</p>
            <div className="flex flex-wrap gap-1.5">
              {(item.industries || [item.industry]).slice(0, 3).map((ind: string) => (
                <Badge key={ind} variant="secondary" className="text-xs font-normal">
                  {getIndustryLabel(ind)}
                </Badge>
              ))}
              {(item.industries || []).length > 3 && (
                <Badge variant="secondary" className="text-xs font-normal">
                  +{(item.industries || []).length - 3} more
                </Badge>
              )}
            </div>
          </div>
          
          <div className="pt-3 border-t flex gap-2">
            {!installed && (
              <>
                <Button 
                  variant="outline"
                  className="flex-1"
                  onClick={() => handleViewDetails(item)}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  View Details
                </Button>
                <Button 
                  className="flex-1 group/btn"
                  onClick={() => handleInstallClick(item)}
                >
                  {canInstallMorePlaybooks ? (
                    <Download className="h-4 w-4 mr-2" />
                  ) : (
                    <Lock className="h-4 w-4 mr-2" />
                  )}
                  Install
                </Button>
              </>
            )}
            {installed && (
              <Button variant="outline" className="flex-1" asChild>
                <Link to="/admin">
                  <Settings2 className="h-4 w-4 mr-2" />
                  Manage
                </Link>
              </Button>
            )}
            {showCloneButton && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleCloneClick(item)}
                title={canClonePlaybooks ? "Clone for Industry Variant" : "Upgrade to Enterprise to clone"}
              >
                {canClonePlaybooks ? (
                  <Copy className="h-4 w-4" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  const renderInstalledPlaybookCard = (installed: InstalledPlaybookWithDetails) => {
    if (!installed.playbook) return null;
    
    return (
      <Card key={installed.id} className="group relative overflow-hidden transition-all duration-300 hover:shadow-lg hover:-translate-y-1">
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 via-emerald-400 to-emerald-300" />
        
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            {getPlaybookLogo(undefined)}
            <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
              <Check className="h-3 w-3 mr-1" />
              Active
            </Badge>
          </div>
          <CardTitle className="text-xl mt-3">{installed.playbook.title}</CardTitle>
          <CardDescription className="line-clamp-2">{installed.playbook.description}</CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Badge variant="outline" className="font-normal">{installed.playbook.category}</Badge>
            <span className="text-xs text-muted-foreground">
              Installed {format(new Date(installed.installed_at), 'MMM d, yyyy')}
            </span>
          </div>
          
          {(installed.lob_mappings?.length > 0 || installed.topic_mappings?.length > 0) && (
            <div className="pt-3 border-t flex flex-wrap gap-3">
              {installed.lob_mappings && installed.lob_mappings.length > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Users className="h-4 w-4" />
                  <span>{installed.lob_mappings.length} LOB{installed.lob_mappings.length !== 1 ? 's' : ''}</span>
                </div>
              )}
              {installed.topic_mappings && installed.topic_mappings.length > 0 && (
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Package className="h-4 w-4" />
                  <span>{installed.topic_mappings.length} Topic{installed.topic_mappings.length !== 1 ? 's' : ''}</span>
                </div>
              )}
            </div>
          )}
          
          <div className="pt-3 border-t flex gap-2">
            <Button
              variant="default"
              size="sm"
              className="flex-1"
              asChild
            >
              <Link to="/admin">
                <Settings2 className="h-4 w-4 mr-2" />
                Manage
              </Link>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
              onClick={() => handleUninstall(installed)}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-background border-b">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent" />
        <div className="absolute top-0 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl" />
        
        <div className="relative p-8 md:p-12">
          <div className="max-w-4xl">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-primary" />
              <span className="text-sm font-medium text-primary">Playbook Store</span>
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              Accelerate Your <span className="text-primary">Analytics Journey</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mb-8">
              Discover expert-crafted playbooks and frameworks from industry leaders. 
              Install in minutes, customize for your organization, and start delivering value immediately.
            </p>
            <div className="flex flex-wrap gap-4">
              <Button size="lg" onClick={() => handleInstallClick()} className="group">
                {canInstallMorePlaybooks ? (
                  <Download className="h-5 w-5 mr-2" />
                ) : (
                  <Lock className="h-5 w-5 mr-2" />
                )}
                Browse Playbooks
                <ArrowRight className="h-5 w-5 ml-2 group-hover:translate-x-1 transition-transform" />
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/admin">
                  <Settings2 className="h-5 w-5 mr-2" />
                  Manage Library
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>


      {/* Main Content */}
      <div className="p-6 md:p-8 space-y-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="bg-muted/50">
            <TabsTrigger value="all" className="gap-2 data-[state=active]:bg-background">
              <BookOpen className="h-4 w-4" />
              All Playbooks
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                {playbooks.filter(p => p.status !== 'draft').length}
              </Badge>
            </TabsTrigger>
            <TabsTrigger value="installed" className="gap-2 data-[state=active]:bg-background">
              <Check className="h-4 w-4" />
              My Library
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                {installedPlaybooks.length}
              </Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-8">
            {loading ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center gap-2 text-muted-foreground">
                  <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Loading playbooks...
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                {/* Featured Section */}
                {featuredPlaybooks.length > 0 && (
                  <section>
                    <div className="flex items-center gap-2 mb-6">
                      <Star className="h-5 w-5 text-primary fill-primary" />
                      <h2 className="text-xl font-semibold">Featured by Partners</h2>
                    </div>
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                      {featuredPlaybooks.map((item) => renderPlaybookCard(item, true))}
                    </div>
                  </section>
                )}

                {/* All Playbooks */}
                <section>
                  <div className="flex items-center gap-2 mb-6">
                    <BookOpen className="h-5 w-5 text-muted-foreground" />
                    <h2 className="text-xl font-semibold">All Playbooks</h2>
                  </div>
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                    {regularPlaybooks.map((item) => renderPlaybookCard(item))}
                  </div>
                </section>
              </div>
            )}
          </TabsContent>

          <TabsContent value="installed" className="mt-8">
            {installedLoading ? (
              <div className="text-center py-16">
                <div className="inline-flex items-center gap-2 text-muted-foreground">
                  <div className="h-4 w-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  Loading your library...
                </div>
              </div>
            ) : installedPlaybooks.length === 0 ? (
              <div className="text-center py-16">
                <div className="mx-auto w-16 h-16 rounded-full bg-muted flex items-center justify-center mb-6">
                  <Package className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="text-xl font-semibold mb-2">Your Library is Empty</h3>
                <p className="text-muted-foreground max-w-md mx-auto mb-6">
                  Install playbooks to start using expert frameworks tailored to your organization's needs.
                </p>
                <Button size="lg" onClick={() => setShowInstallWizard(true)}>
                  <Download className="h-5 w-5 mr-2" />
                  Browse Playbooks
                </Button>
              </div>
            ) : (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {installedPlaybooks.map((installed) => renderInstalledPlaybookCard(installed))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Install Wizard */}
      <PlaybookInstallWizard
        open={showInstallWizard}
        onOpenChange={setShowInstallWizard}
        playbooks={playbooks}
        onInstallComplete={fetchInstalledPlaybooks}
      />

      {/* Clone Dialog */}
      {user && (
        <PlaybookCloneDialog
          open={showCloneDialog}
          onOpenChange={setShowCloneDialog}
          playbook={playbookToClone}
          userId={user.id}
          onCloneComplete={() => {
            fetchPlaybooks();
            setPlaybookToClone(null);
          }}
        />
      )}

      {/* Detail Dialog */}
      <PlaybookDetailDialog
        open={showDetailDialog}
        onOpenChange={setShowDetailDialog}
        playbook={selectedPlaybook}
        isInstalled={selectedPlaybook ? isPlaybookInstalled(selectedPlaybook.id) : false}
        onInstall={() => {
          setShowDetailDialog(false);
          handleInstallClick(selectedPlaybook || undefined);
        }}
      />

      {/* Upgrade Dialog for Team features */}
      <UpgradeDialog
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        feature="additional playbooks"
        requiredPlan="team"
      />

      {/* Upgrade Dialog for Enterprise features */}
      <UpgradeDialog
        open={showEnterpriseUpgradeDialog}
        onOpenChange={setShowEnterpriseUpgradeDialog}
        feature={upgradeFeatureDescription}
        requiredPlan="enterprise"
      />
    </div>
  );
};

export default Playbook;
