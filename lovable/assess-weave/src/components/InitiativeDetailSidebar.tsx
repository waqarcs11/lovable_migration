import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Switch } from '@/components/ui/switch';
import { Building2, Tag, Loader2, Sparkles, Globe, Star } from 'lucide-react';
interface Note {
  id: string;
  content: string;
  timestamp: Date;
  status?: string;
}

interface Initiative {
  id: string;
  title: string;
  description: string;
  status: string;
  progress: number;
  businessChallenge: number;
  businessChallengeTitle?: string;
  businessImpact: number;
  dueDate: string;
  dueDateType: 'exact' | 'month' | 'quarter';
  team: string;
  notes: Note[];
  cancellationReason?: string;
  tenant_id?: string;
  created_by?: string;
  benefitText?: string;
  impactText?: string;
  scope?: 'lob' | 'enterprise';
  is_strategic?: boolean;
}

interface TaxonomyItem {
  id: string;
  name: string;
}

interface InitiativeDetailSidebarProps {
  initiative: Initiative | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (initiative: Initiative) => void;
}

const InitiativeDetailSidebar = ({ initiative, open, onOpenChange, onSave }: InitiativeDetailSidebarProps) => {
  const { user } = useAuth();
  const [editedInitiative, setEditedInitiative] = useState<Initiative | null>(null);
  const [saving, setSaving] = useState(false);
  const [generatingBenefit, setGeneratingBenefit] = useState(false);
  const [generatingImpact, setGeneratingImpact] = useState(false);
  const [generatingChallengeTitle, setGeneratingChallengeTitle] = useState(false);
  
  // Taxonomies
  const [linesOfBusiness, setLinesOfBusiness] = useState<TaxonomyItem[]>([]);
  const [topics, setTopics] = useState<TaxonomyItem[]>([]);
  const [selectedLOBs, setSelectedLOBs] = useState<string[]>([]);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [loadingTaxonomies, setLoadingTaxonomies] = useState(true);

  useEffect(() => {
    if (initiative) {
      setEditedInitiative({ ...initiative });
      fetchTaxonomies();
      fetchInitiativeTaxonomies(initiative.id);
    }
  }, [initiative]);

  const fetchTaxonomies = async () => {
    try {
      const [lobResult, topicsResult] = await Promise.all([
        supabase.from('lines_of_business').select('*').order('name'),
        supabase.from('topics').select('*').order('name')
      ]);

      if (lobResult.error) throw lobResult.error;
      if (topicsResult.error) throw topicsResult.error;

      setLinesOfBusiness(lobResult.data || []);
      setTopics(topicsResult.data || []);
    } catch (error) {
      console.error('Error fetching taxonomies:', error);
    }
  };

  const fetchInitiativeTaxonomies = async (initiativeId: string) => {
    setLoadingTaxonomies(true);
    try {
      const [lobResult, topicsResult] = await Promise.all([
        supabase.from('initiative_lines_of_business').select('line_of_business_id').eq('initiative_id', initiativeId),
        supabase.from('initiative_topics').select('topic_id').eq('initiative_id', initiativeId)
      ]);

      if (lobResult.error) throw lobResult.error;
      if (topicsResult.error) throw topicsResult.error;

      setSelectedLOBs(lobResult.data?.map(r => r.line_of_business_id) || []);
      setSelectedTopics(topicsResult.data?.map(r => r.topic_id) || []);
    } catch (error) {
      console.error('Error fetching initiative taxonomies:', error);
    } finally {
      setLoadingTaxonomies(false);
    }
  };

  const handleSave = async () => {
    if (!editedInitiative) return;
    
    setSaving(true);
    try {
      // Save taxonomy associations using safe upsert pattern
      // Fetch existing associations to determine what to add/remove
      const [existingLobResult, existingTopicsResult] = await Promise.all([
        supabase.from('initiative_lines_of_business').select('id, line_of_business_id').eq('initiative_id', editedInitiative.id),
        supabase.from('initiative_topics').select('id, topic_id').eq('initiative_id', editedInitiative.id)
      ]);

      const existingLobIds = new Set((existingLobResult.data || []).map(r => r.line_of_business_id));
      const existingTopicIds = new Set((existingTopicsResult.data || []).map(r => r.topic_id));
      const newLobIds = new Set(selectedLOBs);
      const newTopicIds = new Set(selectedTopics);

      // Determine LOBs to add and remove
      const lobsToAdd = selectedLOBs.filter(id => !existingLobIds.has(id));
      const lobsToRemove = (existingLobResult.data || [])
        .filter(r => !newLobIds.has(r.line_of_business_id))
        .map(r => r.id);

      // Determine topics to add and remove
      const topicsToAdd = selectedTopics.filter(id => !existingTopicIds.has(id));
      const topicsToRemove = (existingTopicsResult.data || [])
        .filter(r => !newTopicIds.has(r.topic_id))
        .map(r => r.id);

      // Execute targeted deletes only for removed associations
      const deleteOperations = [];
      if (lobsToRemove.length > 0) {
        deleteOperations.push(
          supabase.from('initiative_lines_of_business').delete().in('id', lobsToRemove)
        );
      }
      if (topicsToRemove.length > 0) {
        deleteOperations.push(
          supabase.from('initiative_topics').delete().in('id', topicsToRemove)
        );
      }
      if (deleteOperations.length > 0) {
        await Promise.all(deleteOperations);
      }

      // Insert only new associations
      const insertOperations = [];
      if (lobsToAdd.length > 0) {
        const lobInserts = lobsToAdd.map(lobId => ({
          initiative_id: editedInitiative.id,
          line_of_business_id: lobId
        }));
        insertOperations.push(supabase.from('initiative_lines_of_business').insert(lobInserts));
      }
      if (topicsToAdd.length > 0) {
        const topicInserts = topicsToAdd.map(topicId => ({
          initiative_id: editedInitiative.id,
          topic_id: topicId
        }));
        insertOperations.push(supabase.from('initiative_topics').insert(topicInserts));
      }
      if (insertOperations.length > 0) {
        const results = await Promise.all(insertOperations);
        for (const result of results) {
          if (result.error) throw result.error;
        }
      }

      onSave(editedInitiative);
      onOpenChange(false);
      toast.success('Initiative updated');
    } catch (error) {
      console.error('Error saving initiative:', error);
      toast.error('Failed to save initiative');
    } finally {
      setSaving(false);
    }
  };

  const toggleLOB = (lobId: string) => {
    setSelectedLOBs(prev => 
      prev.includes(lobId) ? prev.filter(id => id !== lobId) : [...prev, lobId]
    );
  };

  const toggleTopic = (topicId: string) => {
    setSelectedTopics(prev => 
      prev.includes(topicId) ? prev.filter(id => id !== topicId) : [...prev, topicId]
    );
  };

  const generateAISuggestion = async (field: 'benefit' | 'impact' | 'challengeTitle') => {
    if (!editedInitiative) return;
    
    const setLoading = field === 'benefit' ? setGeneratingBenefit : field === 'impact' ? setGeneratingImpact : setGeneratingChallengeTitle;
    setLoading(true);
    
    try {
      // Build the initiative context for AI
      const selectedLOBNames = linesOfBusiness
        .filter(lob => selectedLOBs.includes(lob.id))
        .map(lob => lob.name);
      const selectedTopicNames = topics
        .filter(t => selectedTopics.includes(t.id))
        .map(t => t.name);

      const payload = {
        initiative: {
          title: editedInitiative.title,
          description: editedInitiative.description,
          status: editedInitiative.status,
          team: editedInitiative.team,
          businessChallenge: editedInitiative.businessChallenge,
          businessChallengeTitle: editedInitiative.businessChallengeTitle,
          businessImpact: editedInitiative.businessImpact,
          dueDate: editedInitiative.dueDate,
          currentBenefitText: editedInitiative.benefitText,
          currentImpactText: editedInitiative.impactText,
          linesOfBusiness: selectedLOBNames,
          topics: selectedTopicNames,
        },
        field,
      };

      const { data, error } = await supabase.functions.invoke('initiative-ai-suggest', {
        body: payload
      });

      if (error) throw error;

      if (data?.suggestion) {
        if (field === 'benefit') {
          setEditedInitiative({ ...editedInitiative, benefitText: data.suggestion });
        } else if (field === 'impact') {
          setEditedInitiative({ ...editedInitiative, impactText: data.suggestion });
        } else {
          setEditedInitiative({ ...editedInitiative, businessChallengeTitle: data.suggestion });
        }
        toast.success(`${field === 'benefit' ? 'Benefit' : field === 'impact' ? 'Impact' : 'Challenge title'} suggestion generated`);
      }
    } catch (error: any) {
      console.error(`Error generating ${field} suggestion:`, error);
      if (error?.message?.includes('429') || error?.status === 429) {
        toast.error('Rate limit exceeded. Please try again in a moment.');
      } else if (error?.message?.includes('402') || error?.status === 402) {
        toast.error('AI credits exhausted. Please add funds to continue.');
      } else {
        toast.error(`Failed to generate ${field} suggestion`);
      }
    } finally {
      setLoading(false);
    }
  };

  if (!editedInitiative) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg overflow-hidden flex flex-col">
        <SheetHeader>
          <SheetTitle>Edit Initiative</SheetTitle>
          <SheetDescription>
            Update initiative details and taxonomy assignments
          </SheetDescription>
        </SheetHeader>

        <ScrollArea className="flex-1 -mx-6 px-6">
          <div className="space-y-6 py-4">
            {/* Initiative Title */}
            <div className="space-y-2">
              <Label htmlFor="title">Initiative Title</Label>
              <Input
                id="title"
                value={editedInitiative.title}
                onChange={(e) => setEditedInitiative({ ...editedInitiative, title: e.target.value })}
              />
            </div>

            {/* Business Challenge Title with AI Magic */}
            <TooltipProvider>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="businessChallengeTitle">Business Challenge</Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1.5 text-xs"
                        onClick={() => generateAISuggestion('challengeTitle')}
                        disabled={generatingChallengeTitle}
                      >
                        {generatingChallengeTitle ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        AI Assist
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Generate a short title describing the business challenge</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
              <Input
                  id="businessChallengeTitle"
                  value={editedInitiative.businessChallengeTitle || ''}
                  onChange={(e) => setEditedInitiative({ ...editedInitiative, businessChallengeTitle: e.target.value })}
                  placeholder="e.g., Customer Analytics Gap"
                  maxLength={100}
                />
                <p className={`text-xs ${(editedInitiative.businessChallengeTitle?.length || 0) > 50 ? 'text-amber-500' : 'text-muted-foreground'}`}>
                  Why are we creating this initiative? ({editedInitiative.businessChallengeTitle?.length || 0}/100 chars{(editedInitiative.businessChallengeTitle?.length || 0) > 50 ? ' - consider shortening' : ''})
                </p>
              </div>
            </TooltipProvider>

            {/* Description */}
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={editedInitiative.description}
                onChange={(e) => setEditedInitiative({ ...editedInitiative, description: e.target.value })}
                rows={3}
              />
            </div>

            {/* Team */}
            <div className="space-y-2">
              <Label htmlFor="team">Team</Label>
              <Input
                id="team"
                value={editedInitiative.team}
                onChange={(e) => setEditedInitiative({ ...editedInitiative, team: e.target.value })}
              />
            </div>

            <Separator />

            {/* Lines of Business */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Lines of Business
              </Label>
              {loadingTaxonomies ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : linesOfBusiness.length === 0 ? (
                <p className="text-sm text-muted-foreground">No lines of business defined. Add them in Admin.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {linesOfBusiness.map(lob => (
                    <Badge
                      key={lob.id}
                      variant={selectedLOBs.includes(lob.id) ? 'default' : 'outline'}
                      className="cursor-pointer transition-colors"
                      onClick={() => toggleLOB(lob.id)}
                    >
                      {lob.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            {/* Topics */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Tag className="h-4 w-4" />
                Topics
              </Label>
              {loadingTaxonomies ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : topics.length === 0 ? (
                <p className="text-sm text-muted-foreground">No topics defined. Add them in Admin.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {topics.map(topic => (
                    <Badge
                      key={topic.id}
                      variant={selectedTopics.includes(topic.id) ? 'default' : 'outline'}
                      className="cursor-pointer transition-colors"
                      onClick={() => toggleTopic(topic.id)}
                    >
                      {topic.name}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <Separator />

            {/* Scope & Strategic Classification */}
            <div className="space-y-4">
              <Label className="text-sm font-medium">Classification</Label>
              
              {/* Scope */}
              <div className="space-y-2">
                <Label htmlFor="scope" className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Globe className="h-3.5 w-3.5" />
                  Scope
                </Label>
                <Select
                  value={editedInitiative.scope || 'lob'}
                  onValueChange={(value: 'lob' | 'enterprise') =>
                    setEditedInitiative({ ...editedInitiative, scope: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="lob">Line of Business</SelectItem>
                    <SelectItem value="enterprise">Enterprise-wide</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Strategic Flag */}
              <div className="flex items-center justify-between rounded-lg border p-3">
                <div className="flex items-center gap-2">
                  <Star className="h-4 w-4 text-amber-500" />
                  <div>
                    <Label htmlFor="is_strategic" className="text-sm font-medium">Strategic Initiative</Label>
                    <p className="text-xs text-muted-foreground">Mark as a key strategic priority</p>
                  </div>
                </div>
                <Switch
                  id="is_strategic"
                  checked={editedInitiative.is_strategic || false}
                  onCheckedChange={(checked) =>
                    setEditedInitiative({ ...editedInitiative, is_strategic: checked })
                  }
                />
              </div>
            </div>

            <Separator />

            {/* Due Date */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Due Date Type</Label>
                <Select
                  value={editedInitiative.dueDateType}
                  onValueChange={(value: 'exact' | 'month' | 'quarter') =>
                    setEditedInitiative({ ...editedInitiative, dueDateType: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="exact">Exact Date</SelectItem>
                    <SelectItem value="month">Month</SelectItem>
                    <SelectItem value="quarter">Quarter</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Due Date</Label>
                <Input
                  value={editedInitiative.dueDate}
                  onChange={(e) => setEditedInitiative({ ...editedInitiative, dueDate: e.target.value })}
                  placeholder={
                    editedInitiative.dueDateType === 'exact' ? '2024-12-31' :
                    editedInitiative.dueDateType === 'month' ? 'December 2024' : 'Q4 2024'
                  }
                />
              </div>
            </div>

            {/* Challenge Score */}
            <div className="space-y-2">
              <Label>Challenge Score: {editedInitiative.businessChallenge}</Label>
              <Slider
                value={[editedInitiative.businessChallenge]}
                onValueChange={(values) => setEditedInitiative({ ...editedInitiative, businessChallenge: values[0] })}
                max={5}
                min={1}
                step={1}
              />
              <p className="text-xs text-muted-foreground">1 = Low challenge, 5 = High challenge</p>
            </div>

            {/* Business Impact */}
            <div className="space-y-2">
              <Label>Impact Score: {editedInitiative.businessImpact}</Label>
              <Slider
                value={[editedInitiative.businessImpact]}
                onValueChange={(values) => setEditedInitiative({ ...editedInitiative, businessImpact: values[0] })}
                max={5}
                min={1}
                step={1}
              />
              <p className="text-xs text-muted-foreground">1 = Low impact, 5 = High impact</p>
            </div>

            {/* Status */}
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={editedInitiative.status}
                onValueChange={(value) => setEditedInitiative({ ...editedInitiative, status: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="not-started">Not Started</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="blocked">Blocked</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Progress */}
            <div className="space-y-2">
              <Label>Progress: {editedInitiative.progress}%</Label>
              <Slider
                value={[editedInitiative.progress]}
                onValueChange={(values) => setEditedInitiative({ ...editedInitiative, progress: values[0] })}
                max={100}
                min={0}
                step={5}
              />
              <p className="text-xs text-muted-foreground">0% = Not started, 100% = Complete</p>
            </div>

            <Separator />

            {/* Benefit Text with AI Magic */}
            <TooltipProvider>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="benefitText">Benefit</Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1.5 text-xs"
                        onClick={() => generateAISuggestion('benefit')}
                        disabled={generatingBenefit}
                      >
                        {generatingBenefit ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        AI Assist
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Generate benefit statement based on initiative details</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Textarea
                  id="benefitText"
                  value={editedInitiative.benefitText || ''}
                  onChange={(e) => setEditedInitiative({ ...editedInitiative, benefitText: e.target.value })}
                  placeholder="Describe the key benefits of this initiative..."
                  rows={4}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  Quantifiable outcomes, business value, and stakeholder benefits
                </p>
              </div>
            </TooltipProvider>

            {/* Impact Text with AI Magic */}
            <TooltipProvider>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="impactText">Impact</Label>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 gap-1.5 text-xs"
                        onClick={() => generateAISuggestion('impact')}
                        disabled={generatingImpact}
                      >
                        {generatingImpact ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                        AI Assist
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Generate impact statement based on initiative details</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <Textarea
                  id="impactText"
                  value={editedInitiative.impactText || ''}
                  onChange={(e) => setEditedInitiative({ ...editedInitiative, impactText: e.target.value })}
                  placeholder="Describe the expected impact of this initiative..."
                  rows={4}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  Scope of change, measurable outcomes, and strategic implications
                </p>
              </div>
            </TooltipProvider>
          </div>
        </ScrollArea>

        <SheetFooter className="mt-4">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Save Changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
};

export default InitiativeDetailSidebar;
