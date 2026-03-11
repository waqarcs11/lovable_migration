import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { BookOpen, Check, ChevronLeft, ChevronRight, Building2, Tag, AlertCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Playbook, PlaybookLobTemplate, PlaybookTopicTemplate } from '@/hooks/usePlaybooks';

interface LineOfBusiness {
  id: string;
  name: string;
  description: string | null;
}

interface Topic {
  id: string;
  name: string;
  description: string | null;
}

interface LobMapping {
  templateId: string;
  tenantLobId: string | null;
}

interface TopicMapping {
  templateId: string;
  tenantTopicId: string | null;
}

interface PlaybookInstallWizardProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playbooks: Playbook[];
  onInstallComplete: () => void;
}

const STEPS = [
  { id: 'select', title: 'Select Playbook', description: 'Choose a playbook to install' },
  { id: 'lob-mapping', title: 'Map Lines of Business', description: 'Map playbook LOBs to your organization' },
  { id: 'topic-mapping', title: 'Map Solution Topics', description: 'Map playbook topics to your taxonomy' },
  { id: 'review', title: 'Review & Install', description: 'Confirm your configuration' },
];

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

export const PlaybookInstallWizard = ({ 
  open, 
  onOpenChange, 
  playbooks,
  onInstallComplete 
}: PlaybookInstallWizardProps) => {
  const { user } = useAuth();
  const [tenantId, setTenantId] = useState<string | null>(null);
  const [currentStep, setCurrentStep] = useState(0);
  const [selectedPlaybook, setSelectedPlaybook] = useState<Playbook | null>(null);
  const [lobTemplates, setLobTemplates] = useState<PlaybookLobTemplate[]>([]);
  const [topicTemplates, setTopicTemplates] = useState<PlaybookTopicTemplate[]>([]);
  const [tenantLobs, setTenantLobs] = useState<LineOfBusiness[]>([]);
  const [tenantTopics, setTenantTopics] = useState<Topic[]>([]);
  const [lobMappings, setLobMappings] = useState<LobMapping[]>([]);
  const [topicMappings, setTopicMappings] = useState<TopicMapping[]>([]);
  const [loading, setLoading] = useState(false);
  const [installing, setInstalling] = useState(false);

  // Filter available playbooks (not already installed, available status)
  const availablePlaybooks = playbooks.filter(p => p.status === 'available');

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

  // Reset wizard when opened
  useEffect(() => {
    if (open) {
      setCurrentStep(0);
      setSelectedPlaybook(null);
      setLobTemplates([]);
      setTopicTemplates([]);
      setLobMappings([]);
      setTopicMappings([]);
    }
  }, [open]);

  // Fetch tenant LOBs and Topics
  useEffect(() => {
    if (open && tenantId) {
      fetchTenantData();
    }
  }, [open, tenantId]);

  const fetchTenantData = async () => {
    try {
      const [lobResult, topicResult] = await Promise.all([
        supabase.from('lines_of_business').select('*').order('name'),
        supabase.from('topics').select('*').order('name')
      ]);

      if (lobResult.data) setTenantLobs(lobResult.data);
      if (topicResult.data) setTenantTopics(topicResult.data);
    } catch (error) {
      console.error('Error fetching tenant data:', error);
    }
  };

  // Fetch playbook templates when playbook is selected
  const handlePlaybookSelect = async (playbook: Playbook) => {
    setSelectedPlaybook(playbook);
    setLoading(true);

    try {
      const [lobResult, topicResult] = await Promise.all([
        supabase
          .from('playbook_lob_templates')
          .select('*')
          .eq('playbook_id', playbook.id)
          .order('sort_order'),
        supabase
          .from('playbook_topic_templates')
          .select('*')
          .eq('playbook_id', playbook.id)
          .order('sort_order')
      ]);

      const lobs = (lobResult.data || []) as PlaybookLobTemplate[];
      const topics = (topicResult.data || []) as PlaybookTopicTemplate[];

      setLobTemplates(lobs);
      setTopicTemplates(topics);

      // Initialize mappings
      setLobMappings(lobs.map(t => ({ templateId: t.id, tenantLobId: null })));
      setTopicMappings(topics.map(t => ({ templateId: t.id, tenantTopicId: null })));
    } catch (error) {
      console.error('Error fetching playbook templates:', error);
      toast.error('Failed to load playbook templates');
    } finally {
      setLoading(false);
    }
  };

  const handleLobMappingChange = (templateId: string, tenantLobId: string | null) => {
    setLobMappings(prev => 
      prev.map(m => m.templateId === templateId ? { ...m, tenantLobId } : m)
    );
  };

  const handleTopicMappingChange = (templateId: string, tenantTopicId: string | null) => {
    setTopicMappings(prev => 
      prev.map(m => m.templateId === templateId ? { ...m, tenantTopicId } : m)
    );
  };

  const handleInstall = async () => {
    if (!selectedPlaybook || !user || !tenantId) return;

    setInstalling(true);
    try {
      // Create installed_playbook record
      const { data: installedPlaybook, error: installError } = await supabase
        .from('installed_playbooks')
        .insert({
          tenant_id: tenantId,
          playbook_id: selectedPlaybook.id,
          installed_by: user.id,
        })
        .select()
        .single();

      if (installError) throw installError;

      // Create LOB mappings
      if (lobMappings.length > 0) {
        const lobMappingInserts = lobMappings.map(m => ({
          installed_playbook_id: installedPlaybook.id,
          playbook_lob_template_id: m.templateId,
          tenant_lob_id: m.tenantLobId,
        }));

        const { error: lobError } = await supabase
          .from('playbook_lob_mappings')
          .insert(lobMappingInserts);

        if (lobError) throw lobError;
      }

      // Create Topic mappings
      if (topicMappings.length > 0) {
        const topicMappingInserts = topicMappings.map(m => ({
          installed_playbook_id: installedPlaybook.id,
          playbook_topic_template_id: m.templateId,
          tenant_topic_id: m.tenantTopicId,
        }));

        const { error: topicError } = await supabase
          .from('playbook_topic_mappings')
          .insert(topicMappingInserts);

        if (topicError) throw topicError;
      }

      toast.success(`${selectedPlaybook.title} installed successfully!`);
      onInstallComplete();
      onOpenChange(false);
    } catch (error) {
      console.error('Error installing playbook:', error);
      toast.error('Failed to install playbook');
    } finally {
      setInstalling(false);
    }
  };

  const canProceed = () => {
    switch (currentStep) {
      case 0: return !!selectedPlaybook;
      case 1: return true; // LOB mapping is optional
      case 2: return true; // Topic mapping is optional
      case 3: return true;
      default: return false;
    }
  };

  const handleNext = () => {
    // Skip LOB step if no templates
    if (currentStep === 0 && lobTemplates.length === 0) {
      if (topicTemplates.length === 0) {
        setCurrentStep(3); // Skip to review
      } else {
        setCurrentStep(2); // Skip to topic mapping
      }
    } 
    // Skip Topic step if no templates
    else if (currentStep === 1 && topicTemplates.length === 0) {
      setCurrentStep(3);
    } else {
      setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
    }
  };

  const handleBack = () => {
    // Handle skipped steps when going back
    if (currentStep === 3 && topicTemplates.length === 0 && lobTemplates.length === 0) {
      setCurrentStep(0);
    } else if (currentStep === 3 && topicTemplates.length === 0) {
      setCurrentStep(1);
    } else if (currentStep === 2 && lobTemplates.length === 0) {
      setCurrentStep(0);
    } else {
      setCurrentStep(prev => Math.max(prev - 1, 0));
    }
  };

  const progress = ((currentStep + 1) / STEPS.length) * 100;

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Select a playbook to install for your organization.
            </p>
            {availablePlaybooks.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No playbooks available for installation.</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-3">
                  {availablePlaybooks.map(playbook => (
                    <Card 
                      key={playbook.id}
                      className={`cursor-pointer transition-all ${
                        selectedPlaybook?.id === playbook.id 
                          ? 'ring-2 ring-primary bg-primary/5' 
                          : 'hover:bg-muted/50'
                      }`}
                      onClick={() => handlePlaybookSelect(playbook)}
                    >
                      <CardHeader className="pb-2">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-5 w-5 text-primary" />
                            <CardTitle className="text-base">{playbook.title}</CardTitle>
                          </div>
                          {selectedPlaybook?.id === playbook.id && (
                            <Check className="h-5 w-5 text-primary" />
                          )}
                        </div>
                        <CardDescription className="text-sm">{playbook.description}</CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex flex-wrap gap-2">
                          <Badge variant="outline">{playbook.category}</Badge>
                          <Badge variant="secondary">
                            {playbook.playbook_type === 'initiative' ? 'Initiative' : 'Strategy'}
                          </Badge>
                          {playbook.industries.slice(0, 2).map(ind => (
                            <Badge key={ind} variant="outline" className="text-xs">
                              {INDUSTRY_LABELS[ind] || ind}
                            </Badge>
                          ))}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            )}
          </div>
        );

      case 1:
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Map the playbook's Lines of Business to your organization's LOBs. Unmapped items will be skipped.
            </p>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : lobTemplates.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Building2 className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>This playbook has no Line of Business templates.</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-4">
                  {lobTemplates.map(template => {
                    const mapping = lobMappings.find(m => m.templateId === template.id);
                    return (
                      <div key={template.id} className="p-4 border rounded-lg space-y-3">
                        <div className="flex items-start gap-3">
                          <Building2 className="h-5 w-5 text-muted-foreground mt-0.5" />
                          <div className="flex-1">
                            <p className="font-medium">{template.name}</p>
                            {template.description && (
                              <p className="text-sm text-muted-foreground">{template.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="pl-8">
                          <Select
                            value={mapping?.tenantLobId || 'skip'}
                            onValueChange={v => handleLobMappingChange(template.id, v === 'skip' ? null : v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select LOB or skip..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="skip">— Skip (don't map) —</SelectItem>
                              {tenantLobs.map(lob => (
                                <SelectItem key={lob.id} value={lob.id}>{lob.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </div>
        );

      case 2:
        return (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Map the playbook's Solution Topics to your organization's topics. Unmapped items will be skipped.
            </p>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : topicTemplates.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Tag className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>This playbook has no Solution Topic templates.</p>
              </div>
            ) : (
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-4">
                  {topicTemplates.map(template => {
                    const mapping = topicMappings.find(m => m.templateId === template.id);
                    return (
                      <div key={template.id} className="p-4 border rounded-lg space-y-3">
                        <div className="flex items-start gap-3">
                          <Tag className="h-5 w-5 text-muted-foreground mt-0.5" />
                          <div className="flex-1">
                            <p className="font-medium">{template.name}</p>
                            {template.description && (
                              <p className="text-sm text-muted-foreground">{template.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="pl-8">
                          <Select
                            value={mapping?.tenantTopicId || 'skip'}
                            onValueChange={v => handleTopicMappingChange(template.id, v === 'skip' ? null : v)}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select topic or skip..." />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="skip">— Skip (don't map) —</SelectItem>
                              {tenantTopics.map(topic => (
                                <SelectItem key={topic.id} value={topic.id}>{topic.name}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </ScrollArea>
            )}
          </div>
        );

      case 3:
        const mappedLobs = lobMappings.filter(m => m.tenantLobId);
        const mappedTopics = topicMappings.filter(m => m.tenantTopicId);

        return (
          <div className="space-y-6">
            <p className="text-sm text-muted-foreground">
              Review your configuration before installing the playbook.
            </p>

            {selectedPlaybook && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-primary" />
                    <CardTitle className="text-lg">{selectedPlaybook.title}</CardTitle>
                  </div>
                  <CardDescription>{selectedPlaybook.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="outline">{selectedPlaybook.category}</Badge>
                    <Badge variant="secondary">
                      {selectedPlaybook.playbook_type === 'initiative' ? 'Initiative' : 'Strategy'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            )}

            <Separator />

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-muted-foreground" />
                  <h4 className="font-medium">LOB Mappings</h4>
                  <Badge variant="secondary">{mappedLobs.length} of {lobTemplates.length}</Badge>
                </div>
                {mappedLobs.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No LOB mappings configured.</p>
                ) : (
                  <div className="space-y-2">
                    {mappedLobs.map(m => {
                      const template = lobTemplates.find(t => t.id === m.templateId);
                      const lob = tenantLobs.find(l => l.id === m.tenantLobId);
                      return (
                        <div key={m.templateId} className="flex items-center gap-2 text-sm">
                          <span className="text-muted-foreground">{template?.name}</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="font-medium">{lob?.name}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-muted-foreground" />
                  <h4 className="font-medium">Topic Mappings</h4>
                  <Badge variant="secondary">{mappedTopics.length} of {topicTemplates.length}</Badge>
                </div>
                {mappedTopics.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No topic mappings configured.</p>
                ) : (
                  <div className="space-y-2">
                    {mappedTopics.map(m => {
                      const template = topicTemplates.find(t => t.id === m.templateId);
                      const topic = tenantTopics.find(t => t.id === m.tenantTopicId);
                      return (
                        <div key={m.templateId} className="flex items-center gap-2 text-sm">
                          <span className="text-muted-foreground">{template?.name}</span>
                          <span className="text-muted-foreground">→</span>
                          <span className="font-medium">{topic?.name}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <BookOpen className="h-5 w-5" />
            Install Playbook
          </DialogTitle>
          <DialogDescription>
            {STEPS[currentStep].description}
          </DialogDescription>
        </DialogHeader>

        {/* Step Indicator */}
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{STEPS[currentStep].title}</span>
            <span className="text-muted-foreground">Step {currentStep + 1} of {STEPS.length}</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Step Content */}
        <div className="flex-1 min-h-0 py-4">
          {renderStepContent()}
        </div>

        <DialogFooter className="flex-shrink-0">
          <div className="flex w-full justify-between">
            <Button 
              variant="outline" 
              onClick={handleBack}
              disabled={currentStep === 0}
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              {currentStep === STEPS.length - 1 ? (
                <Button onClick={handleInstall} disabled={installing || !canProceed()}>
                  {installing ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Installing...
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 mr-2" />
                      Install Playbook
                    </>
                  )}
                </Button>
              ) : (
                <Button onClick={handleNext} disabled={!canProceed() || loading}>
                  Next
                  <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
              )}
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
