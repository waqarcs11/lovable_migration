import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, Save, Plus, Trash2, Edit2, GripVertical, 
  ChevronDown, ChevronRight, Settings2, ChevronLeftIcon, ChevronRightIcon,
  Presentation
} from 'lucide-react';
import { Playbook, PlaybookModule, usePlaybooks } from '@/hooks/usePlaybooks';
import { PlaybookPresentationManager } from '@/components/PlaybookPresentationManager';
import { INDUSTRIES } from '@/lib/constants';

interface PlaybookEditorProps {
  playbook: Playbook;
  onBack: () => void;
  expertMode?: boolean;
}

const CATEGORIES = [
  'objectives',
  'team',
  'analytics-needs',
  'business-cases',
  'data-structure',
  'ai',
  'governance',
];

export const PlaybookEditor = ({ playbook, onBack, expertMode = false }: PlaybookEditorProps) => {
  const { 
    fetchPlaybookModules, 
    updatePlaybook, 
    updatePlaybookModule,
    addModuleToPlaybook,
    deleteModuleFromPlaybook,
    saving 
  } = usePlaybooks();
  
  const [modules, setModules] = useState<PlaybookModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingModule, setEditingModule] = useState<PlaybookModule | null>(null);
  const [showAddModule, setShowAddModule] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(CATEGORIES));
  
  // Playbook details state
  const [title, setTitle] = useState(playbook.title);
  const [description, setDescription] = useState(playbook.description);
  const [industry, setIndustry] = useState(playbook.industry);
  const [industries, setIndustries] = useState<string[]>((playbook as any).industries || [playbook.industry]);
  const [status, setStatus] = useState(playbook.status);
  const [estimatedTime, setEstimatedTime] = useState(playbook.estimated_time || '');
  const [logoUrl, setLogoUrl] = useState(playbook.logo_url || '');
  const [linkedModuleId, setLinkedModuleId] = useState(playbook.linked_module_id || '');
  
  // New module state
  const [newModule, setNewModule] = useState({
    module_id: '',
    category: 'objectives',
    module_name: '',
    description: '',
    outcome: '',
    documentation: '',
    example_output: '',
    sort_order: 0
  });

  useEffect(() => {
    loadModules();
  }, [playbook.id]);

  const loadModules = async () => {
    setLoading(true);
    const data = await fetchPlaybookModules(playbook.id);
    setModules(data);
    setLoading(false);
  };

  const handleSavePlaybook = async () => {
    await updatePlaybook(playbook.id, {
      title,
      description,
      industry: industries[0] || 'general',
      industries,
      status,
      estimated_time: estimatedTime || null,
      logo_url: logoUrl || null,
      linked_module_id: linkedModuleId || null
    } as any);
  };

  const handleSaveModule = async () => {
    if (!editingModule) return;
    
    const success = await updatePlaybookModule(editingModule.id, {
      module_name: editingModule.module_name,
      description: editingModule.description,
      outcome: editingModule.outcome,
      documentation: editingModule.documentation,
      example_output: editingModule.example_output,
      category: editingModule.category,
      sort_order: editingModule.sort_order
    });
    
    if (success) {
      setModules(prev => prev.map(m => m.id === editingModule.id ? editingModule : m));
      setEditingModule(null);
    }
  };

  // Sorted flat list of all modules for prev/next navigation
  const sortedModules = useMemo(() => {
    const allModules: PlaybookModule[] = [];
    CATEGORIES.forEach(category => {
      const categoryModules = modules.filter(m => m.category === category).sort((a, b) => a.sort_order - b.sort_order);
      allModules.push(...categoryModules);
    });
    return allModules;
  }, [modules]);

  const currentModuleIndex = editingModule 
    ? sortedModules.findIndex(m => m.id === editingModule.id) 
    : -1;

  const navigateToPrevModule = () => {
    if (currentModuleIndex > 0) {
      setEditingModule(sortedModules[currentModuleIndex - 1]);
    }
  };

  const navigateToNextModule = () => {
    if (currentModuleIndex < sortedModules.length - 1) {
      setEditingModule(sortedModules[currentModuleIndex + 1]);
    }
  };

  const handleAddModule = async () => {
    const result = await addModuleToPlaybook(playbook.id, newModule);
    if (result) {
      setModules(prev => [...prev, result]);
      setShowAddModule(false);
      setNewModule({
        module_id: '',
        category: 'objectives',
        module_name: '',
        description: '',
        outcome: '',
        documentation: '',
        example_output: '',
        sort_order: modules.length + 1
      });
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    const success = await deleteModuleFromPlaybook(moduleId);
    if (success) {
      setModules(prev => prev.filter(m => m.id !== moduleId));
    }
  };

  const toggleCategory = (category: string) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(category)) {
        next.delete(category);
      } else {
        next.add(category);
      }
      return next;
    });
  };

  const groupedModules = CATEGORIES.reduce((acc, category) => {
    acc[category] = modules.filter(m => m.category === category).sort((a, b) => a.sort_order - b.sort_order);
    return acc;
  }, {} as Record<string, PlaybookModule[]>);

  const formatCategoryName = (category: string) => {
    return category.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold">{playbook.title}</h2>
            <p className="text-muted-foreground">Playbook Editor {expertMode && '• Expert Mode'}</p>
          </div>
        </div>
        <Button onClick={handleSavePlaybook} disabled={saving}>
          <Save className="h-4 w-4 mr-2" />
          Save Changes
        </Button>
      </div>

      {/* Playbook Details Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings2 className="h-5 w-5" />
            Playbook Details
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Title</label>
              <Input value={title} onChange={e => setTitle(e.target.value)} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Industries</label>
              <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px]">
                {industries.map(ind => (
                  <Badge 
                    key={ind} 
                    variant="secondary" 
                    className="cursor-pointer"
                    onClick={() => {
                      const updated = industries.filter(i => i !== ind);
                      setIndustries(updated.length > 0 ? updated : ['general']);
                    }}
                  >
                    {INDUSTRIES.find(i => i.value === ind)?.label || ind} ×
                  </Badge>
                ))}
              </div>
              <Select 
                value="" 
                onValueChange={v => {
                  if (!industries.includes(v)) {
                    setIndustries([...industries, v]);
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Add industry..." />
                </SelectTrigger>
                <SelectContent>
                  {INDUSTRIES.filter(ind => !industries.includes(ind.value)).map(ind => (
                    <SelectItem key={ind.value} value={ind.value}>{ind.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="available">Available</SelectItem>
                  <SelectItem value="coming-soon">Coming Soon</SelectItem>
                  <SelectItem value="draft">Draft</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Estimated Time</label>
              <Input 
                value={estimatedTime} 
                onChange={e => setEstimatedTime(e.target.value)} 
                placeholder="e.g., 45 min"
              />
            </div>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium">Description</label>
            <Textarea 
              value={description} 
              onChange={e => setDescription(e.target.value)}
              rows={3}
            />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Logo URL</label>
              <Input 
                value={logoUrl} 
                onChange={e => setLogoUrl(e.target.value)} 
                placeholder="e.g., /assets/bichart-logo.svg"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Linked Assessment Module ID</label>
              <Input 
                value={linkedModuleId} 
                onChange={e => setLinkedModuleId(e.target.value)} 
                placeholder="e.g., migration (optional)"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Modules Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Modules ({modules.length})</CardTitle>
          <Button size="sm" onClick={() => setShowAddModule(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Module
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading modules...</div>
          ) : (
            <div className="space-y-4">
              {CATEGORIES.map(category => {
                const categoryModules = groupedModules[category] || [];
                if (categoryModules.length === 0) return null;
                
                const isExpanded = expandedCategories.has(category);
                
                return (
                  <div key={category} className="border rounded-lg">
                    <button 
                      className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors"
                      onClick={() => toggleCategory(category)}
                    >
                      <div className="flex items-center gap-3">
                        {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                        <span className="font-medium">{formatCategoryName(category)}</span>
                        <Badge variant="secondary">{categoryModules.length}</Badge>
                      </div>
                    </button>
                    
                    {isExpanded && (
                      <div className="border-t">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead className="w-12"></TableHead>
                              <TableHead className="w-20">ID</TableHead>
                              <TableHead>Name</TableHead>
                              <TableHead className="hidden md:table-cell">Description</TableHead>
                              {expertMode && <TableHead className="hidden lg:table-cell">Outcome</TableHead>}
                              <TableHead className="w-24">Actions</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {categoryModules.map(module => (
                              <TableRow key={module.id}>
                                <TableCell>
                                  <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab" />
                                </TableCell>
                                <TableCell className="font-mono text-sm">{module.module_id}</TableCell>
                                <TableCell className="font-medium">{module.module_name}</TableCell>
                                <TableCell className="hidden md:table-cell text-muted-foreground text-sm max-w-xs truncate">
                                  {module.description}
                                </TableCell>
                                {expertMode && (
                                  <TableCell className="hidden lg:table-cell text-muted-foreground text-sm max-w-xs truncate">
                                    {module.outcome || '-'}
                                  </TableCell>
                                )}
                                <TableCell>
                                  <div className="flex items-center gap-1">
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-8 w-8"
                                      onClick={() => setEditingModule(module)}
                                    >
                                      <Edit2 className="h-4 w-4" />
                                    </Button>
                                    <Button 
                                      variant="ghost" 
                                      size="icon" 
                                      className="h-8 w-8 text-destructive hover:text-destructive"
                                      onClick={() => handleDeleteModule(module.id)}
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Presentation Templates Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Presentation className="h-5 w-5" />
            Presentation Templates
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PlaybookPresentationManager playbookId={playbook.id} />
        </CardContent>
      </Card>

      {/* Edit Module Dialog */}
      <Dialog open={!!editingModule} onOpenChange={() => setEditingModule(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex flex-row items-center justify-between pr-8">
            <div className="flex items-center gap-2">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={navigateToPrevModule}
                disabled={currentModuleIndex <= 0}
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <DialogTitle>
                Edit Module {currentModuleIndex >= 0 && `(${currentModuleIndex + 1}/${sortedModules.length})`}
              </DialogTitle>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={navigateToNextModule}
                disabled={currentModuleIndex >= sortedModules.length - 1}
              >
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </DialogHeader>
          {editingModule && (
            <Tabs defaultValue="details" className="flex-1 overflow-hidden flex flex-col">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="details">Details</TabsTrigger>
                <TabsTrigger value="outcome">Outcome</TabsTrigger>
                <TabsTrigger value="documentation">Documentation</TabsTrigger>
                <TabsTrigger value="example">Example Output</TabsTrigger>
              </TabsList>
              
              <TabsContent value="details" className="flex-1 overflow-y-auto space-y-4 mt-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Module ID</label>
                    <Input 
                      value={editingModule.module_id} 
                      onChange={e => setEditingModule({ ...editingModule, module_id: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Category</label>
                    <Select 
                      value={editingModule.category} 
                      onValueChange={v => setEditingModule({ ...editingModule, category: v })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CATEGORIES.map(cat => (
                          <SelectItem key={cat} value={cat}>{formatCategoryName(cat)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Module Name</label>
                  <Input 
                    value={editingModule.module_name} 
                    onChange={e => setEditingModule({ ...editingModule, module_name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Description</label>
                  <Textarea 
                    value={editingModule.description || ''} 
                    onChange={e => setEditingModule({ ...editingModule, description: e.target.value })}
                    rows={4}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Sort Order</label>
                  <Input 
                    type="number"
                    value={editingModule.sort_order} 
                    onChange={e => setEditingModule({ ...editingModule, sort_order: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="outcome" className="flex-1 overflow-y-auto space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Expected Outcome</label>
                  <p className="text-xs text-muted-foreground">
                    Describe the expected outcome when this module is successfully implemented.
                  </p>
                  <Textarea 
                    value={editingModule.outcome || ''} 
                    onChange={e => setEditingModule({ ...editingModule, outcome: e.target.value })}
                    rows={8}
                    placeholder="Expected outcome when this module is successfully implemented..."
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="documentation" className="flex-1 overflow-y-auto space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Documentation</label>
                  <p className="text-xs text-muted-foreground">
                    Detailed documentation that can be used as LLM context for AI-assisted guidance.
                  </p>
                  <Textarea 
                    value={editingModule.documentation || ''} 
                    onChange={e => setEditingModule({ ...editingModule, documentation: e.target.value })}
                    rows={12}
                    placeholder="Add detailed documentation, best practices, guidelines..."
                  />
                </div>
              </TabsContent>
              
              <TabsContent value="example" className="flex-1 overflow-y-auto space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Example Output</label>
                  <p className="text-xs text-muted-foreground">
                    Provide an example of what good output looks like for this module. Used as LLM context.
                  </p>
                  <Textarea 
                    value={editingModule.example_output || ''} 
                    onChange={e => setEditingModule({ ...editingModule, example_output: e.target.value })}
                    rows={12}
                    placeholder="Example output demonstrating what success looks like..."
                  />
                </div>
              </TabsContent>
            </Tabs>
          )}
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setEditingModule(null)}>Cancel</Button>
            <Button onClick={handleSaveModule} disabled={saving}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>



      {/* Add Module Dialog */}
      <Dialog open={showAddModule} onOpenChange={setShowAddModule}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add New Module</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Module ID</label>
                <Input 
                  value={newModule.module_id} 
                  onChange={e => setNewModule({ ...newModule, module_id: e.target.value })}
                  placeholder="e.g., 1.7"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Category</label>
                <Select 
                  value={newModule.category} 
                  onValueChange={v => setNewModule({ ...newModule, category: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{formatCategoryName(cat)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Module Name</label>
              <Input 
                value={newModule.module_name} 
                onChange={e => setNewModule({ ...newModule, module_name: e.target.value })}
                placeholder="Enter module name"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description</label>
              <Textarea 
                value={newModule.description} 
                onChange={e => setNewModule({ ...newModule, description: e.target.value })}
                rows={3}
                placeholder="Module description..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Outcome</label>
              <Textarea 
                value={newModule.outcome} 
                onChange={e => setNewModule({ ...newModule, outcome: e.target.value })}
                rows={2}
                placeholder="Expected outcome..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddModule(false)}>Cancel</Button>
            <Button onClick={handleAddModule} disabled={saving || !newModule.module_id || !newModule.module_name}>
              Add Module
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
