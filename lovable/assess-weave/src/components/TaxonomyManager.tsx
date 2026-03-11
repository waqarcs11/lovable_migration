import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Building2, Tag } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface TaxonomyItem {
  id: string;
  name: string;
  description?: string;
}

interface TaxonomyManagerProps {
  type: 'lob' | 'topic';
}

const TaxonomyManager = ({ type }: TaxonomyManagerProps) => {
  const { user } = useAuth();
  const [items, setItems] = useState<TaxonomyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItemName, setNewItemName] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const tableName = type === 'lob' ? 'lines_of_business' : 'topics';
  const title = type === 'lob' ? 'Lines of Business' : 'Topics';
  const Icon = type === 'lob' ? Building2 : Tag;

  useEffect(() => {
    if (user) {
      fetchItems();
    }
  }, [user, type]);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .order('name');

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error(`Error fetching ${title}:`, error);
      toast.error(`Failed to load ${title}`);
    } finally {
      setLoading(false);
    }
  };

  const addItem = async () => {
    if (!newItemName.trim()) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user?.id)
        .single();

      if (!profile?.tenant_id) {
        toast.error('User tenant not found');
        return;
      }

      const { data, error } = await supabase
        .from(tableName)
        .insert({ name: newItemName.trim(), tenant_id: profile.tenant_id })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast.error(`${newItemName} already exists`);
        } else {
          throw error;
        }
        return;
      }

      setItems(prev => [...prev, data].sort((a, b) => a.name.localeCompare(b.name)));
      setNewItemName('');
      toast.success(`${newItemName} added`);
    } catch (error) {
      console.error(`Error adding ${type}:`, error);
      toast.error(`Failed to add ${type}`);
    }
  };

  const deleteItem = async (id: string) => {
    try {
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', id);

      if (error) throw error;

      setItems(prev => prev.filter(item => item.id !== id));
      toast.success('Item deleted');
    } catch (error) {
      console.error(`Error deleting ${type}:`, error);
      toast.error(`Failed to delete ${type}`);
    }
    setDeleteConfirm(null);
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className="h-5 w-5 text-primary" />
          <CardTitle className="text-lg">{title}</CardTitle>
        </div>
        <CardDescription>
          {type === 'lob' 
            ? 'Define lines of business to categorize initiatives'
            : 'Create topics to tag and organize initiatives'
          }
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex gap-2">
          <Input
            placeholder={`Add new ${type === 'lob' ? 'line of business' : 'topic'}...`}
            value={newItemName}
            onChange={(e) => setNewItemName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addItem()}
          />
          <Button onClick={addItem} disabled={!newItemName.trim()}>
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading...</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            No {title.toLowerCase()} defined yet
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {items.map(item => (
              <Badge 
                key={item.id} 
                variant="secondary"
                className="px-3 py-1.5 text-sm group cursor-default"
              >
                {item.name}
                <button
                  onClick={() => setDeleteConfirm(item.id)}
                  className="ml-2 opacity-50 hover:opacity-100 transition-opacity"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete {type === 'lob' ? 'Line of Business' : 'Topic'}?</AlertDialogTitle>
              <AlertDialogDescription>
                This will remove it from all initiatives. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => deleteConfirm && deleteItem(deleteConfirm)}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
};

export default TaxonomyManager;
