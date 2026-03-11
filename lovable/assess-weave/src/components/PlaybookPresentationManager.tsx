import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Plus, Trash2, Edit2, Presentation, Lightbulb, ClipboardList,
  Shield, Server, Map as MapIcon, ChevronDown, ChevronRight, Palette
} from 'lucide-react';
import {
  usePlaybookPresentationTemplates,
  usePlaybookTemplateArtifacts,
  type PlaybookPresentationTemplate,
} from '@/hooks/usePlaybookPresentationTemplates';

interface PlaybookPresentationManagerProps {
  playbookId: string;
}

const ARTIFACT_TYPES = [
  { value: 'vision', label: 'Vision', icon: Lightbulb, description: 'Strategy vision with initiatives' },
  { value: 'survey', label: 'Survey', icon: ClipboardList, description: 'Survey analytics results' },
  { value: 'assessment', label: 'Assessment', icon: Shield, description: 'Assessment radar chart' },
  { value: 'platform', label: 'Platform', icon: Server, description: 'Tech platform landscape' },
  { value: 'roadmap', label: 'Roadmap', icon: MapIcon, description: 'Phased roadmap with metrics' },
] as const;

export const PlaybookPresentationManager = ({ playbookId }: PlaybookPresentationManagerProps) => {
  const { templates, loading, createTemplate, updateTemplate, deleteTemplate } = usePlaybookPresentationTemplates(playbookId);
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [editingTemplate, setEditingTemplate] = useState<PlaybookPresentationTemplate | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const id = await createTemplate(newTitle.trim());
    if (id) {
      setShowCreateDialog(false);
      setNewTitle('');
      setExpandedTemplateId(id);
    }
  };

  const handleSaveEdit = async () => {
    if (!editingTemplate) return;
    await updateTemplate(editingTemplate.id, {
      title: editingTemplate.title,
      description: editingTemplate.description,
      theme: editingTemplate.theme,
      primary_color: editingTemplate.primary_color,
      secondary_color: editingTemplate.secondary_color,
    });
    setEditingTemplate(null);
  };

  const handleDelete = async (id: string) => {
    await deleteTemplate(id);
    setDeleteConfirm(null);
    if (expandedTemplateId === id) setExpandedTemplateId(null);
  };

  if (loading) {
    return <div className="text-center py-8 text-muted-foreground">Loading presentation templates...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Define presentation deck templates that ship with this playbook. Tenants can create presentations from these templates.
        </p>
        <Button size="sm" onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Template
        </Button>
      </div>

      {templates.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Presentation className="h-10 w-10 text-muted-foreground/50 mb-3" />
            <h3 className="font-medium mb-1">No Presentation Templates</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Add a presentation template to define a pre-configured slide deck for this playbook.
            </p>
            <Button size="sm" onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" /> Create Template
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {templates.map(template => {
            const isExpanded = expandedTemplateId === template.id;
            return (
              <Card key={template.id} className="overflow-hidden">
                <button
                  className="w-full flex items-center justify-between p-4 hover:bg-muted/50 transition-colors text-left"
                  onClick={() => setExpandedTemplateId(isExpanded ? null : template.id)}
                >
                  <div className="flex items-center gap-3">
                    {isExpanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                    <Presentation className="h-5 w-5 text-primary" />
                    <div>
                      <span className="font-medium">{template.title}</span>
                      {template.description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{template.description}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="text-xs">{template.theme}</Badge>
                    <div className="w-3 h-3 rounded-full border" style={{ backgroundColor: template.primary_color }} />
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingTemplate({ ...template });
                      }}
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteConfirm(template.id);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </button>
                {isExpanded && (
                  <div className="border-t">
                    <TemplateArtifactList templateId={template.id} />
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Presentation Template</DialogTitle>
            <DialogDescription>Create a deck template that ships with this playbook.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <Input
              placeholder="e.g. Migration Executive Brief"
              value={newTitle}
              onChange={e => setNewTitle(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreate()}
            />
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>Cancel</Button>
              <Button onClick={handleCreate} disabled={!newTitle.trim()}>Create</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingTemplate} onOpenChange={() => setEditingTemplate(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Template</DialogTitle>
          </DialogHeader>
          {editingTemplate && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Title</label>
                <Input
                  value={editingTemplate.title}
                  onChange={e => setEditingTemplate({ ...editingTemplate, title: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Description</label>
                <Input
                  value={editingTemplate.description || ''}
                  onChange={e => setEditingTemplate({ ...editingTemplate, description: e.target.value })}
                  placeholder="Brief description of this deck template"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Theme</label>
                  <Select
                    value={editingTemplate.theme}
                    onValueChange={v => setEditingTemplate({ ...editingTemplate, theme: v })}
                  >
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dark">Dark</SelectItem>
                      <SelectItem value="light">Light</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <Palette className="h-3 w-3" /> Primary
                  </label>
                  <Input
                    type="color"
                    value={editingTemplate.primary_color}
                    onChange={e => setEditingTemplate({ ...editingTemplate, primary_color: e.target.value })}
                    className="h-9 p-1"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium flex items-center gap-1">
                    <Palette className="h-3 w-3" /> Secondary
                  </label>
                  <Input
                    type="color"
                    value={editingTemplate.secondary_color}
                    onChange={e => setEditingTemplate({ ...editingTemplate, secondary_color: e.target.value })}
                    className="h-9 p-1"
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setEditingTemplate(null)}>Cancel</Button>
                <Button onClick={handleSaveEdit}>Save</Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Template?</DialogTitle>
          </DialogHeader>
          <p className="text-muted-foreground">This will remove this presentation template and all its slides. This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(null)}>Cancel</Button>
            <Button variant="destructive" onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

/** Inline list of slides within a template */
const TemplateArtifactList = ({ templateId }: { templateId: string }) => {
  const { artifacts, loading, addArtifact, removeArtifact } = usePlaybookTemplateArtifacts(templateId);
  const [showAddSlide, setShowAddSlide] = useState(false);
  const [selectedType, setSelectedType] = useState<string>('');
  const [slideConfig, setSlideConfig] = useState<Record<string, string>>({});

  const handleAddSlide = async () => {
    if (!selectedType) return;
    const config: Record<string, any> = {};

    if (selectedType === 'vision') {
      config.title = slideConfig.title || 'Strategy Vision';
      config.subtitle = slideConfig.subtitle || '';
      config.filterMode = slideConfig.filterMode || 'strategic';
      config.viewMode = slideConfig.viewMode || 'challenge';
    } else if (selectedType === 'platform') {
      config.platformType = slideConfig.platformType || 'BI';
      config.title = slideConfig.title || 'Platform Landscape';
      config.subtitle = slideConfig.subtitle || '';
      config.domainCategoryType = slideConfig.domainCategoryType || 'data_domain';
    } else if (selectedType === 'assessment') {
      config.title = slideConfig.title || 'Assessment Results';
      config.subtitle = slideConfig.subtitle || '';
    } else if (selectedType === 'roadmap') {
      config.title = slideConfig.title || 'Roadmap';
      config.subtitle = slideConfig.subtitle || '';
      config.categoryType = slideConfig.categoryType || 'topic';
    }

    await addArtifact(selectedType as any, config);
    setShowAddSlide(false);
    setSelectedType('');
    setSlideConfig({});
  };

  const getArtifactIcon = (type: string) => {
    const found = ARTIFACT_TYPES.find(t => t.value === type);
    if (!found) return null;
    const Icon = found.icon;
    return <Icon className="h-4 w-4" />;
  };

  if (loading) {
    return <div className="p-4 text-sm text-muted-foreground">Loading slides...</div>;
  }

  return (
    <div className="p-4 space-y-3">
      {artifacts.length === 0 ? (
        <p className="text-sm text-muted-foreground">No slides configured yet.</p>
      ) : (
        <div className="space-y-2">
          {artifacts.map((artifact, idx) => (
            <div
              key={artifact.id}
              className="flex items-center justify-between p-3 rounded-lg border bg-muted/30"
            >
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-muted-foreground w-5">{idx + 1}</span>
                {getArtifactIcon(artifact.artifact_type)}
                <div>
                  <span className="text-sm font-medium capitalize">{artifact.artifact_type}</span>
                  {(artifact.config as any)?.title && (
                    <span className="text-xs text-muted-foreground ml-2">— {(artifact.config as any).title}</span>
                  )}
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={() => removeArtifact(artifact.id)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {!showAddSlide ? (
        <Button variant="outline" size="sm" onClick={() => setShowAddSlide(true)}>
          <Plus className="h-3.5 w-3.5 mr-1" /> Add Slide
        </Button>
      ) : (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="space-y-2">
              <label className="text-sm font-medium">Slide Type</label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger><SelectValue placeholder="Select slide type..." /></SelectTrigger>
                <SelectContent>
                  {ARTIFACT_TYPES.map(t => (
                    <SelectItem key={t.value} value={t.value}>
                      <div className="flex items-center gap-2">
                        <t.icon className="h-4 w-4" />
                        {t.label}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedType && (
              <div className="space-y-2">
                <Input
                  placeholder="Slide title"
                  value={slideConfig.title || ''}
                  onChange={e => setSlideConfig({ ...slideConfig, title: e.target.value })}
                />
                <Input
                  placeholder="Subtitle (optional)"
                  value={slideConfig.subtitle || ''}
                  onChange={e => setSlideConfig({ ...slideConfig, subtitle: e.target.value })}
                />
                {selectedType === 'platform' && (
                  <Input
                    placeholder="Platform type (e.g. BI, AI, Data)"
                    value={slideConfig.platformType || ''}
                    onChange={e => setSlideConfig({ ...slideConfig, platformType: e.target.value })}
                  />
                )}
              </div>
            )}

            <div className="flex items-center gap-2">
              <Button size="sm" onClick={handleAddSlide} disabled={!selectedType}>Add</Button>
              <Button size="sm" variant="ghost" onClick={() => { setShowAddSlide(false); setSelectedType(''); setSlideConfig({}); }}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
