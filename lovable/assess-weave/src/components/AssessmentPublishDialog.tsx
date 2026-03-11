import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Upload, Github, Loader2, CheckCircle } from 'lucide-react';

interface AssessmentPublishDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  versionTag: string;
  onPublish: (notes: string, syncToGithub: boolean) => Promise<void>;
  publishing: boolean;
  hasGithubConnection: boolean;
}

export const AssessmentPublishDialog = ({
  open,
  onOpenChange,
  versionTag,
  onPublish,
  publishing,
  hasGithubConnection,
}: AssessmentPublishDialogProps) => {
  const [notes, setNotes] = useState('');
  const [syncToGithub, setSyncToGithub] = useState(hasGithubConnection);

  const handlePublish = async () => {
    await onPublish(notes, syncToGithub && hasGithubConnection);
    setNotes('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Publish Assessment Version
          </DialogTitle>
          <DialogDescription>
            Create a permanent snapshot of the current assessment state. Published versions are immutable for audit purposes.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Version Tag:</span>
            <Badge variant="secondary" className="font-mono">
              {versionTag}
            </Badge>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Version Notes (Optional)</Label>
            <Textarea
              id="notes"
              placeholder="Describe the changes or state of this version..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </div>

          <div className="flex items-center space-x-2">
            <Checkbox
              id="github-sync"
              checked={syncToGithub && hasGithubConnection}
              onCheckedChange={(checked) => setSyncToGithub(checked === true)}
              disabled={!hasGithubConnection}
            />
            <div className="flex items-center gap-2">
              <Label
                htmlFor="github-sync"
                className={`text-sm ${!hasGithubConnection ? 'text-muted-foreground' : ''}`}
              >
                <Github className="h-4 w-4 inline mr-1" />
                Sync to GitHub
              </Label>
              {!hasGithubConnection && (
                <span className="text-xs text-muted-foreground">(Not configured)</span>
              )}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={publishing}>
            Cancel
          </Button>
          <Button onClick={handlePublish} disabled={publishing}>
            {publishing ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Publishing...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4 mr-2" />
                Publish Version
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
