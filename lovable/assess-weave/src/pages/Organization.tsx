import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Building, Plus, Pencil, Trash2, Briefcase, ChevronRight, ExternalLink, Layers } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { LOBInitiativesReport } from '@/components/LOBInitiativesReport';
import UnifiedCategoryManager from '@/components/UnifiedCategoryManager';
import { useCategories } from '@/hooks/useCategories';

interface LineOfBusiness {
  id: string;
  name: string;
  description: string | null;
  objective: string | null;
}

interface Initiative {
  id: string;
  title: string;
  description: string;
  status: string;
  progress: number;
  businessChallenge: number;
  businessChallengeTitle?: string;
  businessImpact: number;
  dueDate: string;
  dueDateType: 'exact' | 'month' | 'quarter';
  team: string;
}

const Organization = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [linesOfBusiness, setLinesOfBusiness] = useState<LineOfBusiness[]>([]);
  const [initiativesByLob, setInitiativesByLob] = useState<Record<string, Initiative[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [editingLob, setEditingLob] = useState<LineOfBusiness | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LineOfBusiness | null>(null);
  const [selectedLob, setSelectedLob] = useState<LineOfBusiness | null>(null);
  const [newLob, setNewLob] = useState({ name: '', description: '', objective: '' });
  const [tenantId, setTenantId] = useState<string | null>(null);

  useEffect(() => {
    const fetchTenantId = async () => {
      if (!user) return;
      const { data } = await supabase
        .from('profiles')
        .select('tenant_id')
        .eq('user_id', user.id)
        .single();
      if (data) setTenantId(data.tenant_id);
    };
    fetchTenantId();
  }, [user]);

  useEffect(() => {
    if (tenantId) {
      fetchLinesOfBusiness();
    }
  }, [tenantId]);

  const fetchLinesOfBusiness = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('lines_of_business')
      .select('*')
      .order('name');

    if (error) {
      toast({ title: 'Error loading lines of business', variant: 'destructive' });
    } else {
      setLinesOfBusiness(data || []);
      // Fetch initiatives for each LOB
      for (const lob of data || []) {
        fetchInitiativesForLob(lob.id);
      }
    }
    setIsLoading(false);
  };

  const fetchInitiativesForLob = async (lobId: string) => {
    const { data } = await supabase
      .from('initiative_lines_of_business')
      .select(`
        initiative_id, 
        initiatives(
          id, 
          title, 
          description,
          status, 
          progress, 
          business_challenge, 
          business_challenge_title,
          business_impact,
          due_date,
          due_date_type,
          team
        )
      `)
      .eq('line_of_business_id', lobId);

    if (data) {
      const initiativesList = data
        .map((d: any) => d.initiatives)
        .filter(Boolean)
        .map((init: any) => ({
          id: init.id,
          title: init.title,
          description: init.description || '',
          status: init.status,
          progress: init.progress || 0,
          businessChallenge: init.business_challenge || 0,
          businessChallengeTitle: init.business_challenge_title,
          businessImpact: init.business_impact || 0,
          dueDate: init.due_date || '',
          dueDateType: init.due_date_type || 'quarter',
          team: init.team || '',
        }));
      setInitiativesByLob(prev => ({ ...prev, [lobId]: initiativesList }));
    }
  };

  const handleCreate = async () => {
    if (!newLob.name.trim()) {
      toast({ title: 'Name is required', variant: 'destructive' });
      return;
    }

    const { error } = await supabase
      .from('lines_of_business')
      .insert({
        name: newLob.name,
        description: newLob.description || null,
        objective: newLob.objective || null,
        tenant_id: tenantId,
      });

    if (error) {
      toast({ title: 'Error creating line of business', variant: 'destructive' });
    } else {
      toast({ title: 'Line of business created' });
      setNewLob({ name: '', description: '', objective: '' });
      setIsCreateDialogOpen(false);
      fetchLinesOfBusiness();
    }
  };

  const handleUpdate = async () => {
    if (!editingLob) return;

    const { error } = await supabase
      .from('lines_of_business')
      .update({
        name: editingLob.name,
        description: editingLob.description,
        objective: editingLob.objective,
      })
      .eq('id', editingLob.id);

    if (error) {
      toast({ title: 'Error updating', variant: 'destructive' });
    } else {
      toast({ title: 'Updated successfully' });
      setEditingLob(null);
      fetchLinesOfBusiness();
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;

    const { error } = await supabase
      .from('lines_of_business')
      .delete()
      .eq('id', deleteTarget.id);

    if (error) {
      toast({ title: 'Error deleting', variant: 'destructive' });
    } else {
      toast({ title: 'Deleted successfully' });
      setDeleteTarget(null);
      fetchLinesOfBusiness();
    }
  };

  // Count open initiatives (not completed or archived)
  const getOpenInitiativeCount = (lobId: string) => {
    const initiatives = initiativesByLob[lobId] || [];
    return initiatives.filter(
      (i) => i.status !== 'completed' && i.status !== 'archived'
    ).length;
  };

  // If a LOB is selected, show the initiatives report
  if (selectedLob) {
    const lobInitiatives = initiativesByLob[selectedLob.id] || [];
    return (
      <div className="p-6">
        <LOBInitiativesReport
          lobName={selectedLob.name}
          lobObjective={selectedLob.objective}
          initiatives={lobInitiatives}
          onBack={() => setSelectedLob(null)}
          onInitiativeClick={(id) => {
            // Navigate to initiative detail (can be extended later)
            navigate(`/initiatives?initiative=${id}`);
          }}
        />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Organization</h1>
          <p className="text-muted-foreground">
            Manage your lines of business, categories, and their strategic objectives
          </p>
        </div>
      </div>

      <Tabs defaultValue="lobs" className="space-y-6">
        <TabsList>
          <TabsTrigger value="lobs" className="gap-2">
            <Briefcase className="h-4 w-4" />
            Lines of Business
          </TabsTrigger>
          <TabsTrigger value="categories" className="gap-2">
            <Layers className="h-4 w-4" />
            Categories
          </TabsTrigger>
        </TabsList>

        <TabsContent value="lobs" className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground uppercase tracking-wide">
              <Briefcase className="h-4 w-4" />
              Lines of Business — Click to view initiatives
            </div>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Line of Business
            </Button>
          </div>

          {/* Lines of Business Grid */}
          {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map(i => (
              <Card key={i} className="animate-pulse">
                <CardContent className="h-32" />
              </Card>
            ))}
          </div>
        ) : linesOfBusiness.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Building className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No lines of business</h3>
              <p className="text-muted-foreground mb-4">
                Add your first line of business to organize initiatives
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Line of Business
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {linesOfBusiness.map((lob) => {
              const openCount = getOpenInitiativeCount(lob.id);
              const totalCount = initiativesByLob[lob.id]?.length || 0;
              
              return (
                <Card 
                  key={lob.id} 
                  className="border-primary/20 hover:border-primary/40 transition-colors cursor-pointer group"
                  onClick={() => setSelectedLob(lob)}
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3 flex-1">
                        <div className="p-2 rounded-md bg-primary/10">
                          <Building className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <CardTitle className="text-lg">{lob.name}</CardTitle>
                          {lob.description && (
                            <CardDescription className="line-clamp-1 mt-1">
                              {lob.description}
                            </CardDescription>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </CardHeader>

                  <CardContent className="pt-0 space-y-4">
                    {lob.objective && (
                      <div className="p-3 rounded-md bg-muted/50">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Strategic Objective</p>
                        <p className="text-sm line-clamp-2">{lob.objective}</p>
                      </div>
                    )}

                    {/* Initiative counts */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge variant="default" className="bg-primary/10 text-primary hover:bg-primary/20">
                          {openCount} open
                        </Badge>
                        <Badge variant="outline">
                          {totalCount} total
                        </Badge>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-muted-foreground hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/initiatives?lob=${lob.id}&showMatrix=false`);
                        }}
                      >
                        <ExternalLink className="h-3 w-3 mr-1" />
                        View All
                      </Button>
                    </div>

                    <div className="flex gap-2 pt-2 border-t">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingLob(lob);
                        }}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeleteTarget(lob);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
        </TabsContent>

        <TabsContent value="categories" className="space-y-6">
          <UnifiedCategoryManager />
        </TabsContent>
      </Tabs>

      {/* Create Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Line of Business</DialogTitle>
            <DialogDescription>
              Create a new line of business with its strategic objective
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Name *</label>
              <Input
                value={newLob.name}
                onChange={(e) => setNewLob({ ...newLob, name: e.target.value })}
                placeholder="e.g., Collections, Credit Risk"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Input
                value={newLob.description}
                onChange={(e) => setNewLob({ ...newLob, description: e.target.value })}
                placeholder="Brief description"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Strategic Objective</label>
              <Textarea
                value={newLob.objective}
                onChange={(e) => setNewLob({ ...newLob, objective: e.target.value })}
                placeholder="What is the purpose and goal of this line of business?"
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingLob} onOpenChange={() => setEditingLob(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Line of Business</DialogTitle>
          </DialogHeader>
          {editingLob && (
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Name *</label>
                <Input
                  value={editingLob.name}
                  onChange={(e) => setEditingLob({ ...editingLob, name: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Description</label>
                <Input
                  value={editingLob.description || ''}
                  onChange={(e) => setEditingLob({ ...editingLob, description: e.target.value })}
                />
              </div>
              <div>
                <label className="text-sm font-medium">Strategic Objective</label>
                <Textarea
                  value={editingLob.objective || ''}
                  onChange={(e) => setEditingLob({ ...editingLob, objective: e.target.value })}
                  placeholder="What is the purpose and goal of this line of business?"
                  rows={3}
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingLob(null)}>
              Cancel
            </Button>
            <Button onClick={handleUpdate}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Line of Business</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete "{deleteTarget?.name}". Initiatives linked to this line of business will be unlinked but not deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Organization;
