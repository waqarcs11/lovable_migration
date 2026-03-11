import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export type CategoryType = 
  | 'line_of_business' 
  | 'topic' 
  | 'data_domain' 
  | 'center_of_excellence' 
  | 'information_category';

export interface Category {
  id: string;
  tenant_id: string;
  category_type: CategoryType;
  name: string;
  description: string | null;
  objective: string | null;
  color: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface CategoryTemplate {
  id: string;
  playbook_id: string;
  category_type: CategoryType;
  name: string;
  description: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export const CATEGORY_TYPE_LABELS: Record<CategoryType, string> = {
  line_of_business: 'Line of Business',
  topic: 'Topic',
  data_domain: 'Data Domain',
  center_of_excellence: 'Center of Excellence',
  information_category: 'Information Category',
};

export const CATEGORY_TYPE_ICONS: Record<CategoryType, string> = {
  line_of_business: 'Building2',
  topic: 'Tag',
  data_domain: 'Database',
  center_of_excellence: 'Star',
  information_category: 'FileText',
};

export const useCategories = (categoryType?: CategoryType) => {
  const { user } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [tenantId, setTenantId] = useState<string | null>(null);

  // Fetch tenant ID
  useEffect(() => {
    const fetchTenantId = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (data) setTenantId(data.tenant_id);
    };
    fetchTenantId();
  }, [user]);

  const fetchCategories = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      let query = supabase
        .from('categories')
        .select('*')
        .order('category_type')
        .order('sort_order')
        .order('name');

      if (categoryType) {
        query = query.eq('category_type', categoryType);
      }

      const { data, error } = await query;

      if (error) throw error;
      setCategories((data || []) as Category[]);
    } catch (error) {
      console.error('Error fetching categories:', error);
      toast.error('Failed to load categories');
    } finally {
      setLoading(false);
    }
  }, [user, categoryType]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const addCategory = async (
    type: CategoryType,
    name: string,
    description?: string,
    objective?: string
  ): Promise<Category | null> => {
    if (!tenantId) {
      toast.error('User tenant not found');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('categories')
        .insert({
          tenant_id: tenantId,
          category_type: type,
          name: name.trim(),
          description: description?.trim() || null,
          objective: objective?.trim() || null,
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast.error(`${name} already exists in this category type`);
        } else {
          throw error;
        }
        return null;
      }

      setCategories(prev => [...prev, data as Category].sort((a, b) => {
        if (a.category_type !== b.category_type) {
          return a.category_type.localeCompare(b.category_type);
        }
        return a.name.localeCompare(b.name);
      }));
      toast.success(`${name} added`);
      return data as Category;
    } catch (error) {
      console.error('Error adding category:', error);
      toast.error('Failed to add category');
      return null;
    }
  };

  const updateCategory = async (
    id: string,
    updates: Partial<Pick<Category, 'name' | 'description' | 'objective' | 'color' | 'sort_order'>>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setCategories(prev =>
        prev.map(cat => (cat.id === id ? { ...cat, ...updates } : cat))
      );
      toast.success('Category updated');
      return true;
    } catch (error) {
      console.error('Error updating category:', error);
      toast.error('Failed to update category');
      return false;
    }
  };

  const deleteCategory = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase.from('categories').delete().eq('id', id);

      if (error) throw error;

      setCategories(prev => prev.filter(cat => cat.id !== id));
      toast.success('Category deleted');
      return true;
    } catch (error) {
      console.error('Error deleting category:', error);
      toast.error('Failed to delete category');
      return false;
    }
  };

  const mergeCategories = async (sourceId: string, targetId: string): Promise<boolean> => {
    try {
      const { error } = await supabase.rpc('merge_categories', {
        source_id: sourceId,
        target_id: targetId,
      });

      if (error) throw error;

      setCategories(prev => prev.filter(cat => cat.id !== sourceId));
      toast.success('Categories merged successfully');
      return true;
    } catch (error) {
      console.error('Error merging categories:', error);
      toast.error('Failed to merge categories');
      return false;
    }
  };

  const getCategoriesByType = (type: CategoryType): Category[] => {
    return categories.filter(cat => cat.category_type === type);
  };

  return {
    categories,
    loading,
    tenantId,
    fetchCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    mergeCategories,
    getCategoriesByType,
  };
};

// Hook for playbook category templates
export const useCategoryTemplates = (playbookId?: string) => {
  const { user } = useAuth();
  const [templates, setTemplates] = useState<CategoryTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = useCallback(async () => {
    if (!user || !playbookId) return;

    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('playbook_category_templates')
        .select('*')
        .eq('playbook_id', playbookId)
        .order('category_type')
        .order('sort_order')
        .order('name');

      if (error) throw error;
      setTemplates((data || []) as CategoryTemplate[]);
    } catch (error) {
      console.error('Error fetching category templates:', error);
      toast.error('Failed to load category templates');
    } finally {
      setLoading(false);
    }
  }, [user, playbookId]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const addTemplate = async (
    type: CategoryType,
    name: string,
    description?: string
  ): Promise<CategoryTemplate | null> => {
    if (!playbookId) {
      toast.error('Playbook ID required');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('playbook_category_templates')
        .insert({
          playbook_id: playbookId,
          category_type: type,
          name: name.trim(),
          description: description?.trim() || null,
        })
        .select()
        .single();

      if (error) {
        if (error.code === '23505') {
          toast.error(`${name} already exists in this category type`);
        } else {
          throw error;
        }
        return null;
      }

      setTemplates(prev => [...prev, data as CategoryTemplate]);
      toast.success(`${name} added`);
      return data as CategoryTemplate;
    } catch (error) {
      console.error('Error adding template:', error);
      toast.error('Failed to add template');
      return null;
    }
  };

  const updateTemplate = async (
    id: string,
    updates: Partial<Pick<CategoryTemplate, 'name' | 'description' | 'sort_order'>>
  ): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('playbook_category_templates')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      setTemplates(prev =>
        prev.map(t => (t.id === id ? { ...t, ...updates } : t))
      );
      toast.success('Template updated');
      return true;
    } catch (error) {
      console.error('Error updating template:', error);
      toast.error('Failed to update template');
      return false;
    }
  };

  const deleteTemplate = async (id: string): Promise<boolean> => {
    try {
      const { error } = await supabase
        .from('playbook_category_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setTemplates(prev => prev.filter(t => t.id !== id));
      toast.success('Template deleted');
      return true;
    } catch (error) {
      console.error('Error deleting template:', error);
      toast.error('Failed to delete template');
      return false;
    }
  };

  const getTemplatesByType = (type: CategoryType): CategoryTemplate[] => {
    return templates.filter(t => t.category_type === type);
  };

  return {
    templates,
    loading,
    fetchTemplates,
    addTemplate,
    updateTemplate,
    deleteTemplate,
    getTemplatesByType,
  };
};
