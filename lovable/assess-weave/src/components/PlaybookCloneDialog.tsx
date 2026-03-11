import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Copy, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Playbook, PlaybookModule } from '@/hooks/usePlaybooks';

interface PlaybookCloneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  playbook: Playbook | null;
  userId: string;
  onCloneComplete: () => void;
}

const INDUSTRY_OPTIONS = [
  { value: 'general', label: 'Cross-Industry' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'finance', label: 'Financial Services' },
  { value: 'retail', label: 'Retail & E-commerce' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'technology', label: 'Technology' },
  { value: 'government', label: 'Government' },
  { value: 'education', label: 'Education' },
  { value: 'energy', label: 'Energy & Utilities' },
  { value: 'media', label: 'Media & Entertainment' },
  { value: 'telecom', label: 'Telecommunications' },
  { value: 'logistics', label: 'Logistics & Supply Chain' },
];

export const PlaybookCloneDialog = ({
  open,
  onOpenChange,
  playbook,
  userId,
  onCloneComplete,
}: PlaybookCloneDialogProps) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedIndustries, setSelectedIndustries] = useState<string[]>(['general']);
  const [cloning, setCloning] = useState(false);

  // Reset form when dialog opens with new playbook
  const handleOpenChange = (isOpen: boolean) => {
    if (isOpen && playbook) {
      setTitle(`${playbook.title} (Clone)`);
      setDescription(playbook.description);
      setSelectedIndustries(playbook.industries || ['general']);
    }
    onOpenChange(isOpen);
  };

  const toggleIndustry = (industry: string) => {
    setSelectedIndustries(prev => {
      if (prev.includes(industry)) {
        return prev.filter(i => i !== industry);
      }
      return [...prev, industry];
    });
  };

  const handleClone = async () => {
    if (!playbook || !title.trim()) {
      toast.error('Please enter a title for the cloned playbook');
      return;
    }

    if (selectedIndustries.length === 0) {
      toast.error('Please select at least one industry');
      return;
    }

    try {
      setCloning(true);

      // 1. Create the cloned playbook
      const { data: clonedPlaybook, error: cloneError } = await supabase
        .from('playbooks')
        .insert({
          title: title.trim(),
          description: description.trim(),
          category: playbook.category,
          status: 'draft',
          estimated_time: playbook.estimated_time,
          content: playbook.content,
          industry: selectedIndustries[0],
          industries: selectedIndustries,
          is_template: playbook.is_template,
          sort_order: playbook.sort_order,
          logo_url: playbook.logo_url,
          linked_module_id: playbook.linked_module_id,
          owner_id: userId,
          playbook_type: playbook.playbook_type,
          cloned_from_id: playbook.id,
          marketplace_status: 'draft',
        })
        .select()
        .single();

      if (cloneError) throw cloneError;

      // 2. Clone the modules
      const { data: originalModules, error: modulesError } = await supabase
        .from('playbook_modules')
        .select('*')
        .eq('playbook_id', playbook.id);

      if (modulesError) throw modulesError;

      if (originalModules && originalModules.length > 0) {
        const clonedModules = originalModules.map((mod: PlaybookModule) => ({
          playbook_id: clonedPlaybook.id,
          module_id: mod.module_id,
          category: mod.category,
          module_name: mod.module_name,
          description: mod.description,
          outcome: mod.outcome,
          documentation: mod.documentation,
          example_output: mod.example_output,
          sort_order: mod.sort_order,
        }));

        const { error: insertModulesError } = await supabase
          .from('playbook_modules')
          .insert(clonedModules);

        if (insertModulesError) throw insertModulesError;
      }

      // 3. Clone LOB templates
      const { data: originalLobTemplates, error: lobError } = await supabase
        .from('playbook_lob_templates')
        .select('*')
        .eq('playbook_id', playbook.id);

      if (lobError) throw lobError;

      if (originalLobTemplates && originalLobTemplates.length > 0) {
        const clonedLobTemplates = originalLobTemplates.map((lob: any) => ({
          playbook_id: clonedPlaybook.id,
          name: lob.name,
          description: lob.description,
          sort_order: lob.sort_order,
        }));

        const { error: insertLobError } = await supabase
          .from('playbook_lob_templates')
          .insert(clonedLobTemplates);

        if (insertLobError) throw insertLobError;
      }

      // 4. Clone Topic templates
      const { data: originalTopicTemplates, error: topicError } = await supabase
        .from('playbook_topic_templates')
        .select('*')
        .eq('playbook_id', playbook.id);

      if (topicError) throw topicError;

      if (originalTopicTemplates && originalTopicTemplates.length > 0) {
        const clonedTopicTemplates = originalTopicTemplates.map((topic: any) => ({
          playbook_id: clonedPlaybook.id,
          name: topic.name,
          description: topic.description,
          sort_order: topic.sort_order,
        }));

        const { error: insertTopicError } = await supabase
          .from('playbook_topic_templates')
          .insert(clonedTopicTemplates);

        if (insertTopicError) throw insertTopicError;
      }

      toast.success('Playbook cloned successfully!');
      onCloneComplete();
      onOpenChange(false);
    } catch (error) {
      console.error('Error cloning playbook:', error);
      toast.error('Failed to clone playbook');
    } finally {
      setCloning(false);
    }
  };

  if (!playbook) return null;

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Copy className="h-5 w-5" />
            Clone Playbook
          </DialogTitle>
          <DialogDescription>
            Create an industry-specific variant of "{playbook.title}"
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="title">Playbook Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter a title for the cloned playbook"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the playbook variant"
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Industry Variants</Label>
            <p className="text-xs text-muted-foreground mb-2">
              Select which industries this playbook variant applies to
            </p>
            <div className="flex flex-wrap gap-2">
              {INDUSTRY_OPTIONS.map((industry) => (
                <Badge
                  key={industry.value}
                  variant={selectedIndustries.includes(industry.value) ? 'default' : 'outline'}
                  className="cursor-pointer hover:opacity-80 transition-opacity"
                  onClick={() => toggleIndustry(industry.value)}
                >
                  {industry.label}
                  {selectedIndustries.includes(industry.value) && (
                    <X className="h-3 w-3 ml-1" />
                  )}
                </Badge>
              ))}
            </div>
          </div>

          <div className="bg-muted/50 p-3 rounded-lg text-sm space-y-1">
            <p className="font-medium">What will be cloned:</p>
            <ul className="text-muted-foreground text-xs space-y-0.5">
              <li>• All playbook modules and content</li>
              <li>• LOB template configurations</li>
              <li>• Topic template configurations</li>
              <li>• The clone will be set as draft status</li>
            </ul>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={cloning}>
            Cancel
          </Button>
          <Button onClick={handleClone} disabled={cloning || !title.trim()}>
            {cloning ? 'Cloning...' : 'Clone Playbook'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
