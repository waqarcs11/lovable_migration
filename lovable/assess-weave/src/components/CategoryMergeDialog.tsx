import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Category, CATEGORY_TYPE_LABELS } from '@/hooks/useCategories';
import { Merge, AlertTriangle } from 'lucide-react';

interface CategoryMergeDialogProps {
  sourceCategory: Category | null;
  categories: Category[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMerge: (sourceId: string, targetId: string) => Promise<boolean>;
}

const CategoryMergeDialog = ({
  sourceCategory,
  categories,
  open,
  onOpenChange,
  onMerge,
}: CategoryMergeDialogProps) => {
  const [targetId, setTargetId] = useState<string>('');
  const [merging, setMerging] = useState(false);

  // Filter to same category type, excluding source
  const availableTargets = categories.filter(
    (cat) =>
      sourceCategory &&
      cat.category_type === sourceCategory.category_type &&
      cat.id !== sourceCategory.id
  );

  const handleMerge = async () => {
    if (!sourceCategory || !targetId) return;

    setMerging(true);
    const success = await onMerge(sourceCategory.id, targetId);
    setMerging(false);

    if (success) {
      setTargetId('');
      onOpenChange(false);
    }
  };

  const targetCategory = categories.find((cat) => cat.id === targetId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Merge className="h-5 w-5" />
            Merge Categories
          </DialogTitle>
          <DialogDescription>
            Merge "{sourceCategory?.name}" into another category. All linked initiatives will be
            transferred to the target category.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Source Category</Label>
            <div className="p-3 rounded-md bg-muted">
              <p className="font-medium">{sourceCategory?.name}</p>
              <p className="text-sm text-muted-foreground">
                {sourceCategory && CATEGORY_TYPE_LABELS[sourceCategory.category_type]}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="target">Merge Into</Label>
            <Select value={targetId} onValueChange={setTargetId}>
              <SelectTrigger>
                <SelectValue placeholder="Select target category" />
              </SelectTrigger>
              <SelectContent>
                {availableTargets.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {targetId && (
            <div className="flex items-start gap-2 p-3 rounded-md bg-destructive/10 border border-destructive/20">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-destructive">
                  This action cannot be undone
                </p>
                <p className="text-muted-foreground mt-1">
                  "{sourceCategory?.name}" will be deleted and all its linkages transferred to "
                  {targetCategory?.name}".
                </p>
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleMerge} disabled={!targetId || merging} variant="destructive">
            <Merge className="h-4 w-4 mr-2" />
            {merging ? 'Merging...' : 'Merge & Delete'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default CategoryMergeDialog;
