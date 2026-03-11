import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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
import {
  useCategories,
  Category,
  CategoryType,
  CATEGORY_TYPE_LABELS,
} from '@/hooks/useCategories';
import CategoryDetailSheet from '@/components/CategoryDetailSheet';
import CategoryMergeDialog from '@/components/CategoryMergeDialog';
import CategoryOnboardingDrawer from '@/components/CategoryOnboardingDrawer';
import { Plus, Trash2, Edit2, Merge, Building2, Tag, Database, Star, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const CATEGORY_TYPES: CategoryType[] = [
  'line_of_business',
  'topic',
  'data_domain',
  'center_of_excellence',
  'information_category',
];

const TYPE_ICONS: Record<CategoryType, React.ReactNode> = {
  line_of_business: <Building2 className="h-4 w-4" />,
  topic: <Tag className="h-4 w-4" />,
  data_domain: <Database className="h-4 w-4" />,
  center_of_excellence: <Star className="h-4 w-4" />,
  information_category: <FileText className="h-4 w-4" />,
};

interface UnifiedCategoryManagerProps {
  defaultTab?: CategoryType;
}

const UnifiedCategoryManager = ({ defaultTab = 'line_of_business' }: UnifiedCategoryManagerProps) => {
  const navigate = useNavigate();
  const {
    categories,
    loading,
    addCategory,
    updateCategory,
    deleteCategory,
    mergeCategories,
    getCategoriesByType,
  } = useCategories();

  const [activeTab, setActiveTab] = useState<CategoryType>(defaultTab);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [mergingCategory, setMergingCategory] = useState<Category | null>(null);
  const [onboardingCategory, setOnboardingCategory] = useState<Category | null>(null);

  const handleAddItem = async () => {
    // Create immediately with a draft name
    const defaultName = `New ${CATEGORY_TYPE_LABELS[activeTab]}`;
    const newCategory = await addCategory(activeTab, defaultName);
    
    if (newCategory) {
      // Open onboarding drawer with the newly created category
      setOnboardingCategory(newCategory);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteCategory(id);
    setDeleteConfirm(null);
  };

  const handleMerge = async (sourceId: string, targetId: string) => {
    return await mergeCategories(sourceId, targetId);
  };

  const handleNavigateToInitiatives = () => {
    setOnboardingCategory(null);
    // Navigate to initiatives with category filter
    navigate('/initiatives');
  };

  const currentCategories = getCategoriesByType(activeTab);
  const deletingCategory = categories.find((c) => c.id === deleteConfirm);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Category Management</CardTitle>
        <CardDescription>
          Manage all category types including Lines of Business, Topics, Data Domains, and more.
          Categories installed via playbooks will appear here automatically.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as CategoryType)}>
          <TabsList className="grid grid-cols-5 w-full mb-4">
            {CATEGORY_TYPES.map((type) => (
              <TabsTrigger key={type} value={type} className="flex items-center gap-1.5 text-xs">
                {TYPE_ICONS[type]}
                <span className="hidden sm:inline">{CATEGORY_TYPE_LABELS[type].split(' ')[0]}</span>
                <Badge variant="secondary" className="ml-1 text-xs">
                  {getCategoriesByType(type).length}
                </Badge>
              </TabsTrigger>
            ))}
          </TabsList>

          {CATEGORY_TYPES.map((type) => (
            <TabsContent key={type} value={type} className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={handleAddItem} size="sm">
                  <Plus className="h-4 w-4 mr-1" />
                  Add {CATEGORY_TYPE_LABELS[type]}
                </Button>
              </div>

              {loading ? (
                <p className="text-sm text-muted-foreground">Loading...</p>
              ) : getCategoriesByType(type).length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <p className="text-sm text-muted-foreground">
                    No {CATEGORY_TYPE_LABELS[type].toLowerCase()} defined yet.
                  </p>
                  <Button variant="outline" onClick={handleAddItem}>
                    <Plus className="h-4 w-4 mr-2" />
                    Create your first {CATEGORY_TYPE_LABELS[type].toLowerCase()}
                  </Button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {getCategoriesByType(type).map((item) => (
                    <Badge
                      key={item.id}
                      variant="secondary"
                      className="px-3 py-1.5 text-sm group cursor-default"
                    >
                      {item.name}
                      <div className="ml-2 flex items-center gap-1 opacity-50 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => setEditingCategory(item)}
                          className="hover:text-primary"
                          title="Edit"
                        >
                          <Edit2 className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setMergingCategory(item)}
                          className="hover:text-primary"
                          title="Merge"
                        >
                          <Merge className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(item.id)}
                          className="hover:text-destructive"
                          title="Delete"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </Badge>
                  ))}
                </div>
              )}
            </TabsContent>
          ))}
        </Tabs>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                Delete {deletingCategory && CATEGORY_TYPE_LABELS[deletingCategory.category_type]}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                This will remove "{deletingCategory?.name}" and unlink it from all initiatives.
                This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => deleteConfirm && handleDelete(deleteConfirm)}>
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Edit Sheet */}
        <CategoryDetailSheet
          category={editingCategory}
          open={!!editingCategory}
          onOpenChange={(open) => !open && setEditingCategory(null)}
          onSave={updateCategory}
        />

        {/* Onboarding Drawer for new categories */}
        <CategoryOnboardingDrawer
          category={onboardingCategory}
          categoryType={activeTab}
          open={!!onboardingCategory}
          onOpenChange={(open) => !open && setOnboardingCategory(null)}
          onSave={updateCategory}
          onNavigateToInitiatives={handleNavigateToInitiatives}
        />

        {/* Merge Dialog */}
        <CategoryMergeDialog
          sourceCategory={mergingCategory}
          categories={currentCategories}
          open={!!mergingCategory}
          onOpenChange={(open) => !open && setMergingCategory(null)}
          onMerge={handleMerge}
        />
      </CardContent>
    </Card>
  );
};

export default UnifiedCategoryManager;
