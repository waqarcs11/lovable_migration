import { useState, useEffect, useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useSubscription } from '@/hooks/useSubscription';
import { useFeatureGating, GatedFeature } from '@/hooks/useFeatureGating';
import { toast } from 'sonner';
import { secureStorage } from '@/utils/secureStorage';
import PriorityMatrix from '@/components/PriorityMatrix';
import JiraIntegration from '@/components/JiraIntegration';
import KanbanBoard from '@/components/KanbanBoard';
import SettingsModal from '@/components/SettingsModal';
import ConfigurableListView from '@/components/ConfigurableListView';
import SpreadsheetView from '@/components/SpreadsheetView';
import { InitiativeCard } from '@/components/InitiativeCard';
import InitiativeDetailSidebar from '@/components/InitiativeDetailSidebar';
import { FeaturePreviewBanner } from '@/components/FeaturePreviewBanner';
import { FeaturePreviewOverlay } from '@/components/FeaturePreviewOverlay';
import { FeatureGateModal } from '@/components/FeatureGateModal';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { Plus, Target, Filter, Users, Calendar, TrendingUp, Settings, EyeOff, Eye, Columns3, Table2, Archive, Share2, X, Download, Upload, FileText, Lock } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { CSVImportDialog, ParsedInitiative } from '@/components/CSVImportDialog';
import { UpgradeDialog } from '@/components/UpgradeDialog';
import { useQuery } from '@tanstack/react-query';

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
  businessChallenge: number; // 0-5, 0 = not set
  businessChallengeTitle?: string;
  businessImpact: number; // 0-5, 0 = not set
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

const Initiatives = () => {
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const { 
    isFeaturePreview, 
    isFeatureUnlocked, 
    markFeatureExposed,
    getPreviewLabel,
  } = useFeatureGating();
  const [searchParams, setSearchParams] = useSearchParams();
  const [initiatives, setInitiatives] = useState<Initiative[]>([]);
  const [loading, setLoading] = useState(true);

  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showDetailSidebar, setShowDetailSidebar] = useState(false);
  const [editingInitiative, setEditingInitiative] = useState<Initiative | null>(null);
  const [selectedInitiativeForSidebar, setSelectedInitiativeForSidebar] = useState<Initiative | null>(null);
  const [showProgress, setShowProgress] = useState(() => {
    const saved = secureStorage.getItem<boolean>('initiatives-show-progress');
    return saved !== null ? saved : true;
  });
  
  // URL parameter handling for showMatrix (default true unless explicitly 'false')
  const [showMatrix, setShowMatrix] = useState(() => {
    const urlMatrix = searchParams.get('showMatrix');
    if (urlMatrix !== null) {
      return urlMatrix !== 'false';
    }
    return true; // Always default to showing matrix
  });
  
  const [organizationMode, setOrganizationMode] = useState<'priority' | 'status' | 'team'>('priority');
  
  // Feature gate modal state
  const [gateModalOpen, setGateModalOpen] = useState(false);
  const [gateModalFeature, setGateModalFeature] = useState<GatedFeature>('status_view');
  const [gateModalAction, setGateModalAction] = useState('this action');
  
  // URL parameter handling for viewMode
  const [viewMode, setViewMode] = useState<'list' | 'kanban' | 'spreadsheet'>(() => {
    const urlView = searchParams.get('view');
    if (urlView && ['list', 'kanban', 'spreadsheet'].includes(urlView)) {
      return urlView as 'list' | 'kanban' | 'spreadsheet';
    }
    const saved = secureStorage.getItem<'list' | 'kanban' | 'spreadsheet'>('initiatives-view-mode');
    return saved || 'kanban';
  });
  
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [highlightedInitiativeIds, setHighlightedInitiativeIds] = useState<string[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [showCSVImportDialog, setShowCSVImportDialog] = useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = useState(false);
  
  // Check if user has a paid plan (for basic features)
  const hasPaidPlan = subscription.plan !== 'free';
  
  // Filter panel state
  const [showFiltersPanel, setShowFiltersPanel] = useState(() => {
    // Show filters panel if any filter params are present
    return !!(searchParams.get('lob') || searchParams.get('topic'));
  });
  const [selectedLobFilter, setSelectedLobFilter] = useState<string | null>(() => 
    searchParams.get('lob')
  );
  const [selectedTopicFilter, setSelectedTopicFilter] = useState<string | null>(() => 
    searchParams.get('topic')
  );
  
  const [newInitiative, setNewInitiative] = useState<Partial<Initiative>>({
    title: '',
    description: '',
    team: '',
    dueDate: '',
    dueDateType: 'quarter',
    businessChallenge: 0,
    businessImpact: 0,
    status: 'not-started',
    progress: 0,
    notes: []
  });
  
  // Fetch Lines of Business for filter dropdown (from unified categories table)
  const { data: linesOfBusiness = [] } = useQuery({
    queryKey: ['categories-lob'],
    queryFn: async () => {
      const { data } = await supabase
        .from('categories')
        .select('id, name')
        .eq('category_type', 'line_of_business')
        .order('name');
      return data || [];
    }
  });
  
  // Fetch Topics for filter dropdown (from unified categories table)
  const { data: topics = [] } = useQuery({
    queryKey: ['categories-topic'],
    queryFn: async () => {
      const { data } = await supabase
        .from('categories')
        .select('id, name')
        .eq('category_type', 'topic')
        .order('name');
      return data || [];
    }
  });
  
  // Fetch initiative-LOB relationships
  const { data: initiativeLobs = [] } = useQuery({
    queryKey: ['initiative-lobs'],
    queryFn: async () => {
      const { data } = await supabase
        .from('initiative_lines_of_business')
        .select('initiative_id, line_of_business_id');
      return data || [];
    }
  });
  
  // Fetch initiative-topic relationships
  const { data: initiativeTopics = [] } = useQuery({
    queryKey: ['initiative-topics'],
    queryFn: async () => {
      const { data } = await supabase
        .from('initiative_topics')
        .select('initiative_id, topic_id');
      return data || [];
    }
  });
  
  // Build lookup maps for filtering
  const lobsByInitiative = useMemo(() => {
    const map = new Map<string, string[]>();
    initiativeLobs.forEach((rel: { initiative_id: string; line_of_business_id: string }) => {
      const existing = map.get(rel.initiative_id) || [];
      existing.push(rel.line_of_business_id);
      map.set(rel.initiative_id, existing);
    });
    return map;
  }, [initiativeLobs]);
  
  const topicsByInitiative = useMemo(() => {
    const map = new Map<string, string[]>();
    initiativeTopics.forEach((rel: { initiative_id: string; topic_id: string }) => {
      const existing = map.get(rel.initiative_id) || [];
      existing.push(rel.topic_id);
      map.set(rel.initiative_id, existing);
    });
    return map;
  }, [initiativeTopics]);
  
  // Generate shareable URL with current filters and view
  const generateShareUrl = () => {
    const url = new URL(window.location.href);
    const params = new URLSearchParams();
    
    // Add current view mode
    params.set('view', viewMode);
    
    // Add matrix visibility
    if (!showMatrix) {
      params.set('showMatrix', 'false');
    }
    
    // Add filters if active
    if (selectedLobFilter) {
      params.set('lob', selectedLobFilter);
    }
    if (selectedTopicFilter) {
      params.set('topic', selectedTopicFilter);
    }
    
    url.search = params.toString();
    return url.toString();
  };
  
  const handleShare = async () => {
    const shareUrl = generateShareUrl();
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success('Link copied to clipboard!');
    } catch {
      toast.error('Failed to copy link');
    }
  };
  
  // Clear all filters
  const clearFilters = () => {
    setSelectedLobFilter(null);
    setSelectedTopicFilter(null);
    // Update URL to remove filter params
    const newParams = new URLSearchParams(searchParams);
    newParams.delete('lob');
    newParams.delete('topic');
    setSearchParams(newParams, { replace: true });
  };

  const fetchInitiatives = async () => {
    try {
      const { data, error } = await supabase
        .from('initiatives')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedData: Initiative[] = data.map(initiative => ({
        id: initiative.id,
        title: initiative.title,
        description: initiative.description,
        status: initiative.status,
        progress: initiative.progress || 0,
        businessChallenge: initiative.business_challenge || 0,
        businessChallengeTitle: initiative.business_challenge_title || '',
        businessImpact: initiative.business_impact || 0,
        dueDate: initiative.due_date || '',
        dueDateType: (initiative.due_date_type as 'exact' | 'month' | 'quarter') || 'quarter',
        team: initiative.team || '',
        notes: typeof initiative.notes === 'string' ? JSON.parse(initiative.notes) : (Array.isArray(initiative.notes) ? initiative.notes : []),
        cancellationReason: initiative.cancellation_reason,
        tenant_id: initiative.tenant_id,
        created_by: initiative.created_by,
        benefitText: initiative.benefit_text || '',
        impactText: initiative.impact_text || '',
        scope: (initiative.scope as 'lob' | 'enterprise') || 'lob',
        is_strategic: initiative.is_strategic || false
      }));

      setInitiatives(formattedData);
    } catch (error) {
      console.error('Error fetching initiatives:', error);
      toast.error('Failed to load initiatives');
    } finally {
      setLoading(false);
    }
  };

  const saveInitiativeToDb = async (initiative: Partial<Initiative>, isUpdate = false) => {
    try {
      const dbInitiative: any = {
        title: initiative.title,
        description: initiative.description,
        status: initiative.status || 'not-started',
        progress: initiative.progress || 0,
        business_challenge: initiative.businessChallenge || 0,
        business_challenge_title: initiative.businessChallengeTitle || null,
        business_impact: initiative.businessImpact || 0,
        due_date: initiative.dueDate,
        due_date_type: initiative.dueDateType || 'quarter',
        team: initiative.team,
        notes: JSON.stringify(initiative.notes || []),
        cancellation_reason: initiative.cancellationReason,
        benefit_text: initiative.benefitText || null,
        impact_text: initiative.impactText || null,
        scope: initiative.scope || 'lob',
        is_strategic: initiative.is_strategic || false,
        created_by: user?.id
      };

      // Add tenant_id for new initiatives (RLS requires this)
      if (!isUpdate) {
        // Get tenant_id from user profile or use a function to get current user's tenant
        const { data: profile } = await supabase
          .from('profiles')
          .select('tenant_id')
          .eq('user_id', user?.id)
          .single();
        
        if (!profile?.tenant_id) {
          throw new Error('User tenant not found');
        }
        
        dbInitiative.tenant_id = profile.tenant_id;
      }

      let result;
      if (isUpdate && initiative.id) {
        result = await supabase
          .from('initiatives')
          .update(dbInitiative)
          .eq('id', initiative.id)
          .select()
          .single();
      } else {
        result = await supabase
          .from('initiatives')
          .insert(dbInitiative)
          .select()
          .single();
      }

      if (result.error) throw result.error;
      
      return result.data;
    } catch (error) {
      console.error('Error saving initiative:', error);
      toast.error('Failed to save initiative');
      throw error;
    }
  };

  // Handle CSV import
  const handleCSVImport = async (data: ParsedInitiative[]) => {
    try {
      // Get tenant_id
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user?.id)
        .single();
      
      if (!profile?.tenant_id) {
        throw new Error('User tenant not found');
      }

      // Fetch existing categories for this tenant to match by name
      const { data: existingCategories } = await supabase
        .from('categories')
        .select('id, name, category_type')
        .eq('tenant_id', profile.tenant_id);

      const lobMap = new Map<string, string>();
      const topicMap = new Map<string, string>();
      
      existingCategories?.forEach(cat => {
        const lowerName = cat.name.toLowerCase();
        if (cat.category_type === 'line_of_business') {
          lobMap.set(lowerName, cat.id);
        } else if (cat.category_type === 'topic') {
          topicMap.set(lowerName, cat.id);
        }
      });

      // Track new categories to create
      const newLobs = new Set<string>();
      const newTopics = new Set<string>();

      data.forEach(item => {
        item.linesOfBusiness?.forEach(lob => {
          if (!lobMap.has(lob.toLowerCase())) {
            newLobs.add(lob);
          }
        });
        item.topics?.forEach(topic => {
          if (!topicMap.has(topic.toLowerCase())) {
            newTopics.add(topic);
          }
        });
      });

      // Create new LOB categories
      if (newLobs.size > 0) {
        const lobsToInsert = Array.from(newLobs).map(name => ({
          tenant_id: profile.tenant_id,
          category_type: 'line_of_business' as const,
          name,
        }));
        const { data: createdLobs, error: lobError } = await supabase
          .from('categories')
          .insert(lobsToInsert)
          .select('id, name');
        
        if (lobError) {
          console.error('Error creating LOBs:', lobError);
        } else {
          createdLobs?.forEach(lob => {
            lobMap.set(lob.name.toLowerCase(), lob.id);
          });
        }
      }

      // Create new Topic categories
      if (newTopics.size > 0) {
        const topicsToInsert = Array.from(newTopics).map(name => ({
          tenant_id: profile.tenant_id,
          category_type: 'topic' as const,
          name,
        }));
        const { data: createdTopics, error: topicError } = await supabase
          .from('categories')
          .insert(topicsToInsert)
          .select('id, name');
        
        if (topicError) {
          console.error('Error creating topics:', topicError);
        } else {
          createdTopics?.forEach(topic => {
            topicMap.set(topic.name.toLowerCase(), topic.id);
          });
        }
      }

      // Insert all initiatives one by one to get their IDs for category linkage
      for (const item of data) {
        const initiativeData = {
          title: item.title,
          description: item.description,
          status: item.status,
          progress: 0,
          business_challenge: item.businessChallenge,
          business_challenge_title: item.businessChallengeTitle || null,
          business_impact: item.businessImpact,
          due_date: item.dueDate || null,
          due_date_type: item.dueDateType,
          team: item.team,
          notes: JSON.stringify([]),
          tenant_id: profile.tenant_id,
          created_by: user?.id
        };

        const { data: insertedInitiative, error: insertError } = await supabase
          .from('initiatives')
          .insert(initiativeData)
          .select('id')
          .single();

        if (insertError || !insertedInitiative) {
          console.error('Error inserting initiative:', insertError);
          continue;
        }

        // Create category linkages for this initiative
        const categoryLinks: { initiative_id: string; category_id: string }[] = [];

        item.linesOfBusiness?.forEach(lob => {
          const categoryId = lobMap.get(lob.toLowerCase());
          if (categoryId) {
            categoryLinks.push({ initiative_id: insertedInitiative.id, category_id: categoryId });
          }
        });

        item.topics?.forEach(topic => {
          const categoryId = topicMap.get(topic.toLowerCase());
          if (categoryId) {
            categoryLinks.push({ initiative_id: insertedInitiative.id, category_id: categoryId });
          }
        });

        if (categoryLinks.length > 0) {
          const { error: linkError } = await supabase
            .from('initiative_categories')
            .insert(categoryLinks);
          
          if (linkError) {
            console.error('Error linking categories:', linkError);
          }
        }
      }

      // Refresh the list
      await fetchInitiatives();
    } catch (error) {
      console.error('CSV import error:', error);
      throw error;
    }
  };

  const deleteInitiativeFromDb = async (id: string) => {
    try {
      const { error } = await supabase
        .from('initiatives')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (error) {
      console.error('Error deleting initiative:', error);
      toast.error('Failed to delete initiative');
      throw error;
    }
  };

  useEffect(() => {
    if (user) {
      fetchInitiatives();
    }
  }, [user]);

  const calculatePriority = (challenge: number, impact: number): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' } => {
    if (challenge === 0 || impact === 0) {
      return { label: 'Draft', variant: 'outline' };
    }
    if (challenge > 2.5 && impact > 2.5) {
      return { label: 'High Priority', variant: 'destructive' };
    }
    if (challenge <= 2.5 && impact > 2.5) {
      return { label: 'Priority', variant: 'default' };
    }
    if (challenge > 2.5 && impact <= 2.5) {
      return { label: 'Opportunistic', variant: 'secondary' };
    }
    return { label: 'Backlog', variant: 'outline' };
  };

  const getAllTeams = () => {
    return Array.from(new Set(initiatives.map(i => i.team)));
  };

  const getInitiativesByCategory = () => {
    if (organizationMode === 'priority') {
      const columns = {
        'High Priority': initiatives.filter(i => {
          const priority = calculatePriority(i.businessChallenge, i.businessImpact);
          return priority.label === 'High Priority';
        }),
        'Priority': initiatives.filter(i => {
          const priority = calculatePriority(i.businessChallenge, i.businessImpact);
          return priority.label === 'Priority';
        }),
        'Opportunistic': initiatives.filter(i => {
          const priority = calculatePriority(i.businessChallenge, i.businessImpact);
          return priority.label === 'Opportunistic';
        }),
        'Backlog': initiatives.filter(i => {
          const priority = calculatePriority(i.businessChallenge, i.businessImpact);
          return priority.label === 'Backlog' || priority.label === 'Draft';
        })
      };
      return columns;
    }

    if (organizationMode === 'status') {
      return {
        'Not Started': initiatives.filter(i => i.status === 'not-started'),
        'Planning': initiatives.filter(i => i.status === 'planning'),
        'In Progress': initiatives.filter(i => i.status === 'in-progress'),
        'Completed': initiatives.filter(i => i.status === 'completed')
      };
    }

    if (organizationMode === 'team') {
      const teamsToShow = selectedTeams.length > 0 ? selectedTeams : getAllTeams().slice(0, 4);
      const columns: Record<string, Initiative[]> = {};
      teamsToShow.forEach(team => {
        columns[team] = initiatives.filter(i => i.team === team);
      });
      return columns;
    }

    return {};
  };

  const updateInitiative = async (updatedInitiative: Initiative) => {
    try {
      await saveInitiativeToDb(updatedInitiative, true);
      setInitiatives(prev => prev.map(initiative => 
        initiative.id === updatedInitiative.id ? updatedInitiative : initiative
      ));
      toast.success('Initiative updated successfully');
    } catch (error) {
      // Error already handled in saveInitiativeToDb
    }
  };

  const openEditDialog = (initiative: Initiative) => {
    setEditingInitiative({ ...initiative });
    setShowEditDialog(true);
  };

  const closeEditDialog = () => {
    setEditingInitiative(null);
    setShowEditDialog(false);
  };

  const addInitiative = async () => {
    if (!newInitiative.title || !newInitiative.description || !newInitiative.team || 
        !newInitiative.dueDate || newInitiative.businessChallenge === 0 || 
        newInitiative.businessImpact === 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const savedInitiative = await saveInitiativeToDb(newInitiative);
      
      const formattedInitiative: Initiative = {
        id: savedInitiative.id,
        title: savedInitiative.title,
        description: savedInitiative.description,
        team: savedInitiative.team,
        dueDate: savedInitiative.due_date,
        dueDateType: (savedInitiative.due_date_type as 'exact' | 'month' | 'quarter') || 'quarter',
        businessChallenge: savedInitiative.business_challenge,
        businessImpact: savedInitiative.business_impact,
        status: savedInitiative.status,
        progress: savedInitiative.progress,
        notes: typeof savedInitiative.notes === 'string' ? JSON.parse(savedInitiative.notes) : (Array.isArray(savedInitiative.notes) ? savedInitiative.notes : []),
        cancellationReason: savedInitiative.cancellation_reason,
        tenant_id: savedInitiative.tenant_id,
        created_by: savedInitiative.created_by,
        benefitText: savedInitiative.benefit_text || '',
        impactText: savedInitiative.impact_text || ''
      };

      setInitiatives(prev => [formattedInitiative, ...prev]);
      setNewInitiative({
        title: '',
        description: '',
        team: '',
        dueDate: '',
        dueDateType: 'quarter',
        businessChallenge: 0,
        businessImpact: 0,
        status: 'not-started',
        progress: 0,
        notes: []
      });
      setShowAddDialog(false);
      toast.success('Initiative created successfully');
    } catch (error) {
      // Error already handled in saveInitiativeToDb
    }
  };

  const updateEditingInitiative = async () => {
    if (!editingInitiative) return;
    
    await updateInitiative(editingInitiative);
    closeEditDialog();
  };

  const handleMatrixSelect = (selectedInitiatives: string[]) => {
    // Only open sidebar for single initiative, no filtering
    if (selectedInitiatives.length === 1) {
      const initiative = initiatives.find(i => i.id === selectedInitiatives[0]);
      if (initiative) {
        setSelectedInitiativeForSidebar(initiative);
        setShowDetailSidebar(true);
      }
    }
  };

  const handleInitiativeClick = (initiativeId: string) => {
    const initiative = initiatives.find(i => i.id === initiativeId);
    if (initiative) {
      setSelectedInitiativeForSidebar(initiative);
      setShowDetailSidebar(true);
    }
    // Don't filter the list, just highlight the selected row
  };

  const handleClearFilter = () => {
    setHighlightedInitiativeIds([]);
  };

  const handleSidebarSave = async (updatedInitiative: Initiative) => {
    await updateInitiative(updatedInitiative);
    setSelectedInitiativeForSidebar(null);
  };

  // Filter out archived initiatives unless showArchived is enabled
  // Also apply LOB and Topic filters
  const visibleInitiatives = useMemo(() => {
    let result = showArchived 
      ? initiatives 
      : initiatives.filter(i => i.status !== 'archived');
    
    // Apply LOB filter
    if (selectedLobFilter) {
      result = result.filter(i => {
        const lobs = lobsByInitiative.get(i.id) || [];
        return lobs.includes(selectedLobFilter);
      });
    }
    
    // Apply Topic filter
    if (selectedTopicFilter) {
      result = result.filter(i => {
        const topics = topicsByInitiative.get(i.id) || [];
        return topics.includes(selectedTopicFilter);
      });
    }
    
    return result;
  }, [initiatives, showArchived, selectedLobFilter, selectedTopicFilter, lobsByInitiative, topicsByInitiative]);

  // Keyboard navigation for initiatives when sidebar is open
  const navigateInitiative = useCallback((direction: 'prev' | 'next') => {
    if (!showDetailSidebar || !selectedInitiativeForSidebar) return;
    
    const currentIndex = visibleInitiatives.findIndex(i => i.id === selectedInitiativeForSidebar.id);
    if (currentIndex === -1) return;
    
    let newIndex: number;
    if (direction === 'prev') {
      newIndex = currentIndex > 0 ? currentIndex - 1 : visibleInitiatives.length - 1;
    } else {
      newIndex = currentIndex < visibleInitiatives.length - 1 ? currentIndex + 1 : 0;
    }
    
    const newInitiative = visibleInitiatives[newIndex];
    if (newInitiative) {
      setSelectedInitiativeForSidebar(newInitiative);
    }
  }, [showDetailSidebar, selectedInitiativeForSidebar, visibleInitiatives]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't navigate if a text input is focused
      const activeElement = document.activeElement;
      const isInputFocused = activeElement instanceof HTMLInputElement || 
                            activeElement instanceof HTMLTextAreaElement ||
                            activeElement?.getAttribute('contenteditable') === 'true';
      
      if (isInputFocused) return;
      
      if (!showDetailSidebar) return;
      
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        navigateInitiative('prev');
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        navigateInitiative('next');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showDetailSidebar, navigateInitiative]);

  if (loading) {
    return (
      <div className="p-6">
        <div className="flex items-center justify-center min-h-[50vh]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading initiatives...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        {/* Left side buttons */}
        <div className="flex items-center gap-2">
          <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-1" />
                Add Initiative
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add New Initiative</DialogTitle>
                <DialogDescription>
                  Create a new initiative. You must set both business challenge and impact levels.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Title</Label>
                  <Input
                    id="title"
                    value={newInitiative.title || ''}
                    onChange={(e) => setNewInitiative(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Initiative title"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={newInitiative.description || ''}
                    onChange={(e) => setNewInitiative(prev => ({ ...prev, description: e.target.value }))}
                    placeholder="Initiative description"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="team">Team</Label>
                  <Input
                    id="team"
                    value={newInitiative.team || ''}
                    onChange={(e) => setNewInitiative(prev => ({ ...prev, team: e.target.value }))}
                    placeholder="Responsible team"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dueDateType">Due Date Type</Label>
                    <Select
                      value={newInitiative.dueDateType || 'quarter'}
                      onValueChange={(value: 'exact' | 'month' | 'quarter') => 
                        setNewInitiative(prev => ({ ...prev, dueDateType: value }))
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
                    <Label htmlFor="dueDate">Due Date</Label>
                    <Input
                      id="dueDate"
                      value={newInitiative.dueDate || ''}
                      onChange={(e) => setNewInitiative(prev => ({ ...prev, dueDate: e.target.value }))}
                      placeholder={
                        newInitiative.dueDateType === 'exact' ? '2024-12-31' :
                        newInitiative.dueDateType === 'month' ? 'December 2024' :
                        'Q4 2024'
                      }
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Business Challenge Level: {newInitiative.businessChallenge}</Label>
                    <Slider
                      value={[newInitiative.businessChallenge || 0]}
                      onValueChange={(values) => setNewInitiative(prev => ({ ...prev, businessChallenge: values[0] }))}
                      max={5}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">1 = Low challenge, 5 = High challenge</p>
                  </div>
                  <div className="space-y-2">
                    <Label>Business Impact Level: {newInitiative.businessImpact}</Label>
                    <Slider
                      value={[newInitiative.businessImpact || 0]}
                      onValueChange={(values) => setNewInitiative(prev => ({ ...prev, businessImpact: values[0] }))}
                      max={5}
                      min={1}
                      step={1}
                      className="w-full"
                    />
                    <p className="text-xs text-muted-foreground">1 = Low impact, 5 = High impact</p>
                  </div>
                  {newInitiative.businessChallenge! > 0 && newInitiative.businessImpact! > 0 && (
                    <div className="p-3 bg-muted rounded-md">
                      <p className="text-sm font-medium">Calculated Priority:</p>
                      <Badge variant={calculatePriority(newInitiative.businessChallenge!, newInitiative.businessImpact!).variant}>
                        {calculatePriority(newInitiative.businessChallenge!, newInitiative.businessImpact!).label}
                      </Badge>
                    </div>
                  )}
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowAddDialog(false)}>
                  Cancel
                </Button>
                <Button 
                  onClick={addInitiative}
                  disabled={!newInitiative.title || !newInitiative.description || !newInitiative.team || 
                           !newInitiative.dueDate || newInitiative.businessChallenge === 0 || 
                           newInitiative.businessImpact === 0}
                >
                  Add Initiative
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          
          <JiraIntegration 
            initiatives={initiatives.map(i => ({ id: i.id, title: i.title }))} 
            onEpicLinked={() => {
              // Could refresh initiatives or show a toast
            }}
            compact={true}
          />
        </div>
        
        {/* Right side buttons */}
        <div className="flex items-center gap-2">
          <Button
            variant={showFiltersPanel ? "default" : "outline"}
            size="sm"
            onClick={() => setShowFiltersPanel(!showFiltersPanel)}
          >
            <Filter className="h-4 w-4 mr-1" />
            Filters
            {(selectedLobFilter || selectedTopicFilter) && (
              <Badge variant="secondary" className="ml-1 h-5 px-1.5 text-xs">
                {[selectedLobFilter, selectedTopicFilter].filter(Boolean).length}
              </Badge>
            )}
          </Button>
          <Button
            variant={showArchived ? "default" : "outline"}
            size="sm"
            onClick={() => setShowArchived(!showArchived)}
          >
            <Archive className="h-4 w-4 mr-1" />
            {showArchived ? 'Hide Archived' : 'Show Archived'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowMatrix(!showMatrix)}
          >
            {showMatrix ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
            {showMatrix ? 'Hide Matrix' : 'Show Matrix'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={handleShare}
          >
            <Share2 className="h-4 w-4 mr-1" />
            Share
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowSettingsModal(true)}
          >
            <Settings className="h-4 w-4 mr-1" />
            Settings
          </Button>
        </div>
      </div>
      
      {/* Filters Panel */}
      {showFiltersPanel && (
        <div className="flex items-center gap-4 p-3 bg-muted/50 rounded-lg border">
          <span className="text-sm font-medium text-muted-foreground">Filter by:</span>
          
          {/* LOB Filter */}
          <div className="flex items-center gap-2">
            <Label className="text-sm">Line of Business</Label>
            <Select
              value={selectedLobFilter || 'all'}
              onValueChange={(value) => {
                setSelectedLobFilter(value === 'all' ? null : value);
                // Update URL params
                const newParams = new URLSearchParams(searchParams);
                if (value && value !== 'all') {
                  newParams.set('lob', value);
                } else {
                  newParams.delete('lob');
                }
                setSearchParams(newParams, { replace: true });
              }}
            >
              <SelectTrigger className="w-[180px] h-8 bg-background">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">All</SelectItem>
                {linesOfBusiness.map((lob) => (
                  <SelectItem key={lob.id} value={lob.id}>
                    {lob.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Topic Filter */}
          <div className="flex items-center gap-2">
            <Label className="text-sm">Topic</Label>
            <Select
              value={selectedTopicFilter || 'all'}
              onValueChange={(value) => {
                setSelectedTopicFilter(value === 'all' ? null : value);
                // Update URL params
                const newParams = new URLSearchParams(searchParams);
                if (value && value !== 'all') {
                  newParams.set('topic', value);
                } else {
                  newParams.delete('topic');
                }
                setSearchParams(newParams, { replace: true });
              }}
            >
              <SelectTrigger className="w-[180px] h-8 bg-background">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent className="bg-popover z-50">
                <SelectItem value="all">All</SelectItem>
                {topics.map((topic) => (
                  <SelectItem key={topic.id} value={topic.id}>
                    {topic.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          {/* Clear Filters */}
          {(selectedLobFilter || selectedTopicFilter) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={clearFilters}
              className="text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4 mr-1" />
              Clear
            </Button>
          )}
        </div>
      )}
      
      <SettingsModal
        open={showSettingsModal}
        onOpenChange={setShowSettingsModal}
        showProgress={showProgress}
        onShowProgressChange={setShowProgress}
      />

      {showMatrix && (
        <div className="bg-card rounded-lg border">
          <PriorityMatrix
            id="priority-matrix-capture"
            initiatives={visibleInitiatives}
            onInitiativeSelect={handleMatrixSelect}
            highlightedInitiativeIds={highlightedInitiativeIds}
          />
        </div>
      )}

      {/* Preview banner for gated views */}
      {(organizationMode === 'status' && isFeaturePreview('status_view')) && (
        <FeaturePreviewBanner feature="status_view" />
      )}
      {(organizationMode === 'team' && isFeaturePreview('team_view')) && (
        <FeaturePreviewBanner feature="team_view" />
      )}

      <div className="flex items-center justify-between border-b pb-3">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium">Organize by:</span>
          <ToggleGroup
            type="single"
            value={organizationMode}
            onValueChange={(value) => {
              if (value) {
                const newMode = value as 'priority' | 'status' | 'team';
                setOrganizationMode(newMode);
                
                // Mark feature as exposed when entering preview mode
                if (newMode === 'status' && isFeaturePreview('status_view')) {
                  markFeatureExposed('status_view');
                } else if (newMode === 'team' && isFeaturePreview('team_view')) {
                  markFeatureExposed('team_view');
                }
              }
            }}
            className="border rounded-md p-1"
          >
            <ToggleGroupItem value="priority" aria-label="Priority" size="sm">
              <Target className="h-3 w-3 mr-1" />
              Priority
            </ToggleGroupItem>
            <ToggleGroupItem value="status" aria-label="Status" size="sm">
              <Calendar className="h-3 w-3 mr-1" />
              Status
              {isFeaturePreview('status_view') && (
                <span className="ml-1.5 text-[10px] text-muted-foreground flex items-center gap-0.5">
                  <Lock className="h-2.5 w-2.5" />
                  preview
                </span>
              )}
            </ToggleGroupItem>
            <ToggleGroupItem value="team" aria-label="Team" size="sm">
              <Users className="h-3 w-3 mr-1" />
              Team
              {isFeaturePreview('team_view') && (
                <span className="ml-1.5 text-[10px] text-muted-foreground flex items-center gap-0.5">
                  <Lock className="h-2.5 w-2.5" />
                  preview
                </span>
              )}
            </ToggleGroupItem>
          </ToggleGroup>

          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">View:</span>
            <ToggleGroup
              type="single"
              value={viewMode}
              onValueChange={(value) => {
                if (value) {
                  setViewMode(value as 'list' | 'kanban' | 'spreadsheet');
                  secureStorage.setItem('initiatives-view-mode', value);
                }
              }}
              className="border rounded-md p-1"
            >
              <ToggleGroupItem value="kanban" aria-label="Kanban view" size="sm">
                <Columns3 className="h-3 w-3 mr-1" />
                Kanban
              </ToggleGroupItem>
              <ToggleGroupItem value="list" aria-label="List view" size="sm">
                <Columns3 className="h-3 w-3 mr-1" />
                List
              </ToggleGroupItem>
              <ToggleGroupItem value="spreadsheet" aria-label="Spreadsheet view" size="sm">
                <Table2 className="h-3 w-3 mr-1" />
                Spreadsheet
              </ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>
        
        {organizationMode === 'team' && (
          <Popover>
            <PopoverTrigger asChild>
              <Button 
                variant="outline" 
                size="sm"
                onClick={(e) => {
                  // Gate filtering if in preview mode
                  if (isFeaturePreview('team_view')) {
                    e.preventDefault();
                    setGateModalFeature('team_view');
                    setGateModalAction('filtering by team');
                    setGateModalOpen(true);
                  }
                }}
              >
                <Filter className="h-4 w-4 mr-1" />
                Filter Teams
                {isFeaturePreview('team_view') && <Lock className="h-3 w-3 ml-1 text-muted-foreground" />}
              </Button>
            </PopoverTrigger>
            {!isFeaturePreview('team_view') && (
              <PopoverContent className="w-56">
                <div className="space-y-2">
                  <h4 className="font-medium leading-none">Select Teams</h4>
                  <div className="space-y-2">
                    {getAllTeams().map(team => (
                      <div key={team} className="flex items-center space-x-2">
                        <Checkbox
                          id={team}
                          checked={selectedTeams.includes(team)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedTeams([...selectedTeams, team]);
                            } else {
                              setSelectedTeams(selectedTeams.filter(t => t !== team));
                            }
                          }}
                        />
                        <Label htmlFor={team} className="text-sm">{team}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              </PopoverContent>
            )}
          </Popover>
        )}
      </div>

      <FeaturePreviewOverlay
        isPreview={
          (organizationMode === 'status' && isFeaturePreview('status_view')) ||
          (organizationMode === 'team' && isFeaturePreview('team_view'))
        }
        featureLabel={
          organizationMode === 'status' 
            ? 'Status View Preview' 
            : organizationMode === 'team' 
              ? 'Team View Preview' 
              : 'Preview'
        }
        onUpgradeClick={() => {
          setGateModalFeature(organizationMode === 'status' ? 'status_view' : 'team_view');
          setGateModalAction(organizationMode === 'status' ? 'status-based organization' : 'team-based organization');
          setGateModalOpen(true);
        }}
        className="min-h-[400px]"
      >
        <div className="space-y-4">
          {viewMode === 'kanban' ? (
            <>
              {/* Kanban Toolbar */}
              <div className="flex items-center justify-between py-2 border-b">
                <Button onClick={() => setShowAddDialog(true)} size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Initiative
                </Button>
                <div className="flex items-center gap-2">
                  {/* Import Dropdown */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Upload className="h-4 w-4 mr-2" />
                        Import
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => setShowCSVImportDialog(true)}>
                        <FileText className="h-4 w-4 mr-2" />
                        Import CSV
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => toast.info('Jira import coming soon')}>
                        <svg className="h-4 w-4 mr-2" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M11.75 2a9.75 9.75 0 1 0 0 19.5 9.75 9.75 0 0 0 0-19.5ZM2 11.75a9.75 9.75 0 1 1 19.5 0 9.75 9.75 0 0 1-19.5 0Z"/>
                          <path d="M11.75 6.5a.75.75 0 0 1 .75.75v4l2.97 1.485a.75.75 0 0 1-.67 1.342l-3.25-1.625a.75.75 0 0 1-.55-.722v-4.48a.75.75 0 0 1 .75-.75Z"/>
                        </svg>
                        Import from Jira
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                  
                  {/* Export Button */}
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      const headers = ['Initiative Title', 'Business Challenge', 'Team', 'Status', 'Priority', 'Due Date'];
                      const rows = visibleInitiatives.map(initiative => {
                        const priorityScore = initiative.businessChallenge + initiative.businessImpact;
                        const priorityLabel = priorityScore >= 8 ? 'Critical' : priorityScore >= 6 ? 'High' : priorityScore >= 4 ? 'Medium' : 'Low';
                        return [
                          initiative.title,
                          initiative.businessChallengeTitle || `Challenge ${initiative.businessChallenge}/5`,
                          initiative.team,
                          initiative.status.replace('-', ' '),
                          priorityLabel,
                          initiative.dueDate || ''
                        ];
                      });
                      const csvContent = [
                        headers.join(','),
                        ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
                      ].join('\n');
                      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                      const link = document.createElement('a');
                      link.setAttribute('href', URL.createObjectURL(blob));
                      link.setAttribute('download', `initiatives-export-${new Date().toISOString().split('T')[0]}.csv`);
                      link.style.visibility = 'hidden';
                      document.body.appendChild(link);
                      link.click();
                      document.body.removeChild(link);
                      toast.success('Exported to CSV');
                    }}
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>
              </div>
              <KanbanBoard
                initiatives={visibleInitiatives}
                onInitiativeClick={handleInitiativeClick}
                onUpdate={updateInitiative}
                onEdit={openEditDialog}
                highlightedInitiativeIds={highlightedInitiativeIds}
                showProgress={showProgress}
              />
            </>
          ) : viewMode === 'list' ? (
            <ConfigurableListView
              initiatives={visibleInitiatives}
              onInitiativeClick={handleInitiativeClick}
              showProgress={showProgress}
              onAddInitiative={() => setShowAddDialog(true)}
              filteredIds={highlightedInitiativeIds}
              onClearFilter={handleClearFilter}
              selectedId={selectedInitiativeForSidebar?.id}
            />
          ) : viewMode === 'spreadsheet' ? (
            <SpreadsheetView
              initiatives={visibleInitiatives}
              onInitiativeUpdate={updateInitiative}
              onInitiativeClick={handleInitiativeClick}
              matrixElementId={showMatrix ? "priority-matrix-capture" : undefined}
              tenantName="FundCanna"
            />
          ) : (
            Object.entries(getInitiativesByCategory()).map(([category, categoryInitiatives]) => (
              <div key={category} className="space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold">{category}</h3>
                  <Badge variant="secondary" className="text-xs">{categoryInitiatives.length}</Badge>
                </div>
                <div className="min-h-[120px] grid gap-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {categoryInitiatives.length > 0 ? (
                    categoryInitiatives.map((initiative) => (
                      <InitiativeCard
                        key={initiative.id}
                        initiative={initiative}
                        showProgress={showProgress}
                        onUpdate={updateInitiative}
                        onEdit={openEditDialog}
                        onClick={() => handleInitiativeClick(initiative.id)}
                        isHighlighted={highlightedInitiativeIds.includes(initiative.id)}
                      />
                    ))
                  ) : (
                    <div className="col-span-full flex items-center justify-center h-[100px] text-muted-foreground text-sm">
                      No initiatives in this category
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </FeaturePreviewOverlay>

      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Initiative</DialogTitle>
            <DialogDescription>
              Modify the initiative details.
            </DialogDescription>
          </DialogHeader>
          {editingInitiative && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  value={editingInitiative.title}
                  onChange={(e) => setEditingInitiative(prev => prev ? { ...prev, title: e.target.value } : null)}
                  placeholder="Initiative title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editingInitiative.description}
                  onChange={(e) => setEditingInitiative(prev => prev ? { ...prev, description: e.target.value } : null)}
                  placeholder="Initiative description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-team">Team</Label>
                  <Input
                    id="edit-team"
                    value={editingInitiative.team}
                    onChange={(e) => setEditingInitiative(prev => prev ? { ...prev, team: e.target.value } : null)}
                    placeholder="Responsible team"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-dueDate">Due Date</Label>
                  <Input
                    id="edit-dueDate"
                    value={editingInitiative.dueDate}
                    onChange={(e) => setEditingInitiative(prev => prev ? { ...prev, dueDate: e.target.value } : null)}
                    placeholder="Due date"
                  />
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={closeEditDialog}>
              Cancel
            </Button>
            <Button onClick={updateEditingInitiative}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Initiative Detail Sidebar */}
      <InitiativeDetailSidebar
        initiative={selectedInitiativeForSidebar}
        open={showDetailSidebar}
        onOpenChange={setShowDetailSidebar}
        onSave={handleSidebarSave}
      />

      {/* CSV Import Dialog */}
      <CSVImportDialog
        open={showCSVImportDialog}
        onOpenChange={setShowCSVImportDialog}
        onImport={handleCSVImport}
      />

      {/* Upgrade Dialog (legacy - kept for other features) */}
      <UpgradeDialog
        open={showUpgradeDialog}
        onOpenChange={setShowUpgradeDialog}
        feature="advanced organization views"
        requiredPlan="team"
      />

      {/* Feature Gate Modal - contextual upgrade for gated actions */}
      <FeatureGateModal
        open={gateModalOpen}
        onOpenChange={setGateModalOpen}
        feature={gateModalFeature}
        actionDescription={gateModalAction}
      />
    </div>
  );
};

export default Initiatives;
