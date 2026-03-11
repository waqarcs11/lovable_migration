import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { 
  BookOpen, 
  Clock, 
  Download, 
  Check, 
  Star, 
  Users, 
  Target, 
  Layers, 
  PlayCircle,
  ExternalLink,
  Building2,
  ClipboardList,
  FileText,
  Plus,
  Lock
} from 'lucide-react';
import { Playbook } from '@/hooks/usePlaybooks';
import { useSubscription } from '@/hooks/useSubscription';
import { UpgradeDialog } from '@/components/UpgradeDialog';
import bichartLogo from '@/assets/bichart-blueprint-logo.svg';

interface PlaybookDetailDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playbook: Playbook | null;
  isInstalled: boolean;
  onInstall: () => void;
}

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

// Standard playbook content templates
const STANDARD_INCLUSIONS = [
  {
    icon: Target,
    title: 'Assessment Framework',
    description: 'Structured modules to evaluate your current state',
  },
  {
    icon: Layers,
    title: 'Best Practice Templates',
    description: 'Pre-built documentation and process templates',
  },
  {
    icon: ClipboardList,
    title: 'Survey Template',
    description: 'Pre-configured survey to gather stakeholder feedback',
  },
  {
    icon: Users,
    title: 'Team Collaboration',
    description: 'Map to your Lines of Business and Topics',
  },
  {
    icon: FileText,
    title: 'Documentation Guidelines',
    description: 'Step-by-step guides for each module',
  },
];

export const PlaybookDetailDialog = ({
  open,
  onOpenChange,
  playbook,
  isInstalled,
  onInstall,
}: PlaybookDetailDialogProps) => {
  const { subscription } = useSubscription();
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  
  if (!playbook) return null;

  const isProfessionalOrHigher = subscription.plan === 'professional' || subscription.plan === 'enterprise';

  const getIndustryLabel = (industry: string) => {
    return INDUSTRY_LABELS[industry] || industry;
  };

  const isFeatured = playbook.logo_url?.includes('bichart');

  const getPlaybookLogo = () => {
    if (playbook.logo_url?.includes('bichart-blueprint')) {
      return <img src={bichartLogo} alt="BIChart" className="h-16 w-16" />;
    }
    return (
      <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
        <BookOpen className="h-8 w-8 text-primary" />
      </div>
    );
  };

  const getPricingBadge = () => {
    if (!playbook.pricing_tier || playbook.pricing_tier === 'free') {
      return <Badge className="bg-primary/10 text-primary border-primary/20">Free</Badge>;
    }
    return <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">Premium</Badge>;
  };

  const handleAddCustom = () => {
    if (isProfessionalOrHigher) {
      // TODO: Implement custom category/value addition
      console.log('Add custom category');
    } else {
      setShowUpgradeDialog(true);
    }
  };

  // Sample video URL - can be extended to use actual playbook video
  const hasVideo = isFeatured;
  const videoThumbnail = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&h=450&fit=crop';

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl max-h-[90vh] p-0 gap-0 overflow-hidden">
          {/* Hero Section with gradient overlay */}
          <div className="relative">
            {/* Background gradient */}
            <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-primary/10 to-background" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary/30 via-transparent to-transparent" />
            
            <div className="relative p-8">
              <DialogHeader className="space-y-4">
                <div className="flex items-start gap-4">
                  {getPlaybookLogo()}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      {isFeatured && (
                        <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20">
                          <Star className="h-3 w-3 mr-1 fill-current" />
                          Partner Featured
                        </Badge>
                      )}
                      {getPricingBadge()}
                      {isInstalled && (
                        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20">
                          <Check className="h-3 w-3 mr-1" />
                          Installed
                        </Badge>
                      )}
                    </div>
                    <DialogTitle className="text-2xl font-bold">{playbook.title}</DialogTitle>
                  </div>
                </div>
              </DialogHeader>
              
              <p className="text-muted-foreground mt-4 text-base leading-relaxed">
                {playbook.description}
              </p>

              {/* Quick stats */}
              <div className="flex flex-wrap gap-4 mt-6">
                <div className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="font-normal gap-1.5">
                    <Layers className="h-3.5 w-3.5" />
                    {playbook.category}
                  </Badge>
                </div>
                {playbook.estimated_time && (
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    {playbook.estimated_time}
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                  <Target className="h-4 w-4" />
                  {playbook.playbook_type === 'initiative' ? 'Initiative Playbook' : 'Strategy Playbook'}
                </div>
              </div>
            </div>
          </div>

          <Separator />

          <ScrollArea className="max-h-[50vh]">
            <div className="p-8 space-y-8">
              {/* Video Preview Section */}
              {hasVideo && (
                <section>
                  <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                    <PlayCircle className="h-5 w-5 text-primary" />
                    Overview Video
                  </h3>
                  <div className="relative aspect-video rounded-lg overflow-hidden bg-muted group cursor-pointer">
                    <img 
                      src={videoThumbnail} 
                      alt="Video thumbnail" 
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center group-hover:bg-black/50 transition-colors">
                      <div className="h-16 w-16 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <PlayCircle className="h-8 w-8 text-primary ml-1" />
                      </div>
                    </div>
                    <div className="absolute bottom-4 right-4">
                      <Badge variant="secondary" className="bg-black/60 text-white border-0">
                        2:45
                      </Badge>
                    </div>
                  </div>
                </section>
              )}

              {/* What's Included - Standard items */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    What's Included
                  </h3>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="gap-2"
                      onClick={handleAddCustom}
                    >
                      {isProfessionalOrHigher ? (
                        <>
                          <ClipboardList className="h-4 w-4" />
                          Add Survey
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          Add Survey
                        </>
                      )}
                    </Button>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="gap-2"
                      onClick={handleAddCustom}
                    >
                      {isProfessionalOrHigher ? (
                        <>
                          <Plus className="h-4 w-4" />
                          Add Custom
                        </>
                      ) : (
                        <>
                          <Lock className="h-4 w-4" />
                          Add Custom
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-3">
                  {STANDARD_INCLUSIONS.map((item, index) => {
                    const Icon = item.icon;
                    return (
                      <div key={index} className="flex items-start gap-3 p-3 rounded-lg bg-muted/50">
                        <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Icon className="h-4 w-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">{item.title}</p>
                          <p className="text-sm text-muted-foreground">{item.description}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Industry Variants */}
              <section>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <Building2 className="h-5 w-5 text-primary" />
                    Industry Variants
                  </h3>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2"
                    onClick={handleAddCustom}
                  >
                    {isProfessionalOrHigher ? (
                      <>
                        <Plus className="h-4 w-4" />
                        Add Variant
                      </>
                    ) : (
                      <>
                        <Lock className="h-4 w-4" />
                        Add Variant
                      </>
                    )}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(playbook.industries || [playbook.industry]).map((ind: string) => (
                    <Badge key={ind} variant="secondary" className="font-normal">
                      {getIndustryLabel(ind)}
                    </Badge>
                  ))}
                </div>
              </section>

              {/* Content Preview */}
              {playbook.content && (
                <section>
                  <h3 className="text-lg font-semibold mb-4">About This Playbook</h3>
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    <p className="text-muted-foreground leading-relaxed">
                      {playbook.content}
                    </p>
                  </div>
                </section>
              )}

              {/* Partner Info for Featured */}
              {isFeatured && (
                <section className="p-4 rounded-lg border bg-muted/30">
                  <div className="flex items-center gap-4">
                    <img src={bichartLogo} alt="BIChart" className="h-12 w-12" />
                    <div className="flex-1">
                      <p className="font-semibold">Created by BIChart.ai</p>
                      <p className="text-sm text-muted-foreground">
                        Industry-leading BI migration and analytics consulting
                      </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                      <a href="https://bichart.ai" target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="h-4 w-4 mr-2" />
                        Visit Partner
                      </a>
                    </Button>
                  </div>
                </section>
              )}
            </div>
          </ScrollArea>

          <Separator />

          {/* Footer Actions */}
          <div className="p-6 flex items-center justify-between gap-4 bg-muted/30">
            <div className="text-sm text-muted-foreground">
              {isInstalled ? (
                <span className="flex items-center gap-2">
                  <Check className="h-4 w-4 text-emerald-500" />
                  This playbook is installed in your organization
                </span>
              ) : (
                playbook.pricing_tier === 'premium' 
                  ? 'Premium playbooks require a paid subscription'
                  : 'Free to install and use'
              )}
            </div>
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
              {!isInstalled && (
                <Button onClick={onInstall} className="gap-2">
                  <Download className="h-4 w-4" />
                  Install Playbook
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Upgrade Dialog */}
      <UpgradeDialog
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        feature="custom categories and variants"
        requiredPlan="professional"
      />
    </>
  );
};
