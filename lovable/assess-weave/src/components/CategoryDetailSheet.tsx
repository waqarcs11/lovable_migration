import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Category, CategoryType, CATEGORY_TYPE_LABELS } from '@/hooks/useCategories';
import { Save } from 'lucide-react';

interface CategoryDetailSheetProps {
  category: Category | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, updates: Partial<Pick<Category, 'name' | 'description' | 'objective'>>) => Promise<boolean>;
}

const CategoryDetailSheet = ({ category, open, onOpenChange, onSave }: CategoryDetailSheetProps) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [objective, setObjective] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (category) {
      setName(category.name);
      setDescription(category.description || '');
      setObjective(category.objective || '');
    }
  }, [category]);

  const handleSave = async () => {
    if (!category) return;

    setSaving(true);
    const success = await onSave(category.id, {
      name: name.trim(),
      description: description.trim() || null,
      objective: objective.trim() || null,
    });
    setSaving(false);

    if (success) {
      onOpenChange(false);
    }
  };

  const showObjective = category?.category_type === 'line_of_business';

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-md">
        <SheetHeader>
          <SheetTitle>Edit {category ? CATEGORY_TYPE_LABELS[category.category_type] : 'Category'}</SheetTitle>
          <SheetDescription>
            Update the details for this category
          </SheetDescription>
        </SheetHeader>

        <div className="mt-6 space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Category name"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add a description..."
              rows={4}
            />
          </div>

          {showObjective && (
            <div className="space-y-2">
              <Label htmlFor="objective">Objective</Label>
              <Textarea
                id="objective"
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Define the strategic objective..."
                rows={3}
              />
            </div>
          )}

          <div className="flex justify-end pt-4">
            <Button onClick={handleSave} disabled={saving || !name.trim()}>
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CategoryDetailSheet;
