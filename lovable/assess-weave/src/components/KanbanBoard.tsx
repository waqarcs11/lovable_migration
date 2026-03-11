import React, { useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { InitiativeCard } from './InitiativeCard';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { AlertTriangle } from 'lucide-react';

interface Note {
  id: string;
  content: string;
  timestamp: Date;
  status?: string;
}

interface Initiative {
  id: string;
  title: string;
  description: string;
  status: string;
  progress: number;
  businessChallenge: number;
  businessImpact: number;
  dueDate: string;
  dueDateType: 'exact' | 'month' | 'quarter';
  team: string;
  notes: Note[];
  cancellationReason?: string;
  tenant_id?: string;
  created_by?: string;
}

interface SortableInitiativeProps {
  initiative: Initiative;
  onInitiativeClick: (id: string) => void;
  onUpdate: (initiative: Initiative) => void;
  onEdit: (initiative: Initiative) => void;
  isHighlighted: boolean;
  showProgress: boolean;
}

const SortableInitiative: React.FC<SortableInitiativeProps> = ({
  initiative,
  onInitiativeClick,
  onUpdate,
  onEdit,
  isHighlighted,
  showProgress,
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: initiative.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <InitiativeCard
        initiative={initiative}
        onUpdate={onUpdate}
        onEdit={onEdit}
        isHighlighted={isHighlighted}
        showProgress={showProgress}
        onClick={() => onInitiativeClick(initiative.id)}
      />
    </div>
  );
};

interface KanbanColumnProps {
  title: string;
  initiatives: Initiative[];
  variant: 'default' | 'secondary' | 'destructive' | 'outline';
  onInitiativeClick: (id: string) => void;
  onUpdate: (initiative: Initiative) => void;
  onEdit: (initiative: Initiative) => void;
  highlightedInitiativeIds: string[];
  showProgress: boolean;
}

const KanbanColumn: React.FC<KanbanColumnProps> = ({
  title,
  initiatives,
  variant,
  onInitiativeClick,
  onUpdate,
  onEdit,
  highlightedInitiativeIds,
  showProgress,
}) => {
  return (
    <Card className="flex-1 min-h-[500px]">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Badge variant={variant} className="text-xs">
            {title}
          </Badge>
          <span className="text-sm text-muted-foreground">
            ({initiatives.length})
          </span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 min-h-[400px]">
        <SortableContext items={initiatives.map(i => i.id)} strategy={verticalListSortingStrategy}>
          {initiatives.length > 0 ? (
            initiatives.map((initiative) => (
              <SortableInitiative
                key={initiative.id}
                initiative={initiative}
                onInitiativeClick={onInitiativeClick}
                onUpdate={onUpdate}
                onEdit={onEdit}
                isHighlighted={highlightedInitiativeIds.includes(initiative.id)}
                showProgress={showProgress}
              />
            ))
          ) : (
            <div className="text-center py-8 text-muted-foreground text-sm">
              No initiatives in this category
            </div>
          )}
        </SortableContext>
      </CardContent>
    </Card>
  );
};

interface PriorityAdjustmentDialogProps {
  open: boolean;
  onClose: () => void;
  initiative: Initiative | null;
  targetCategory: string;
  onConfirm: (newChallenge: number, newImpact: number) => void;
}

const PriorityAdjustmentDialog: React.FC<PriorityAdjustmentDialogProps> = ({
  open,
  onClose,
  initiative,
  targetCategory,
  onConfirm,
}) => {
  const [newChallenge, setNewChallenge] = useState(initiative?.businessChallenge || 0);
  const [newImpact, setNewImpact] = useState(initiative?.businessImpact || 0);

  React.useEffect(() => {
    if (initiative) {
      setNewChallenge(initiative.businessChallenge);
      setNewImpact(initiative.businessImpact);
    }
  }, [initiative]);

  const getRequiredScores = (category: string) => {
    switch (category) {
      case 'High Priority':
        return { minChallenge: 3, minImpact: 3, description: 'High challenge (3+) and high impact (3+)' };
      case 'Priority':
        return { minChallenge: 1, maxChallenge: 2, minImpact: 3, description: 'Low challenge (1-2) and high impact (3+)' };
      case 'Opportunistic':
        return { minChallenge: 3, minImpact: 1, maxImpact: 2, description: 'High challenge (3+) and low impact (1-2)' };
      case 'Backlog':
        return { maxChallenge: 2, maxImpact: 2, description: 'Low challenge (1-2) and low impact (1-2)' };
      default:
        return { description: '' };
    }
  };

  const requirements = getRequiredScores(targetCategory);
  const meetsRequirements = () => {
    const req = requirements;
    let challengeOk = true;
    let impactOk = true;

    if (req.minChallenge !== undefined) challengeOk = challengeOk && newChallenge >= req.minChallenge;
    if (req.maxChallenge !== undefined) challengeOk = challengeOk && newChallenge <= req.maxChallenge;
    if (req.minImpact !== undefined) impactOk = impactOk && newImpact >= req.minImpact;
    if (req.maxImpact !== undefined) impactOk = impactOk && newImpact <= req.maxImpact;

    return challengeOk && impactOk;
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            Adjust Priority Scores
          </DialogTitle>
          <DialogDescription>
            To move "{initiative?.title}" to {targetCategory}, you need to adjust the business challenge and impact scores to match the category requirements.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-medium mb-2">{targetCategory} Requirements:</h4>
            <p className="text-sm text-muted-foreground">{requirements.description}</p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Business Challenge Level: {newChallenge}</Label>
              <Slider
                value={[newChallenge]}
                onValueChange={(values) => setNewChallenge(values[0])}
                max={5}
                min={1}
                step={1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">1 = Low challenge, 5 = High challenge</p>
            </div>
            
            <div className="space-y-2">
              <Label>Business Impact Level: {newImpact}</Label>
              <Slider
                value={[newImpact]}
                onValueChange={(values) => setNewImpact(values[0])}
                max={5}
                min={1}
                step={1}
                className="w-full"
              />
              <p className="text-xs text-muted-foreground">1 = Low impact, 5 = High impact</p>
            </div>

            {!meetsRequirements() && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-sm text-destructive font-medium">
                  Current scores don't meet {targetCategory} requirements
                </p>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button 
            onClick={() => onConfirm(newChallenge, newImpact)}
            disabled={!meetsRequirements()}
          >
            Update & Move
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

interface KanbanBoardProps {
  initiatives: Initiative[];
  onInitiativeClick: (id: string) => void;
  onEdit: (initiative: Initiative) => void;
  onUpdate: (initiative: Initiative) => void;
  highlightedInitiativeIds: string[];
  showProgress: boolean;
}

const KanbanBoard: React.FC<KanbanBoardProps> = ({
  initiatives,
  onInitiativeClick,
  onEdit,
  onUpdate,
  highlightedInitiativeIds,
  showProgress,
}) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [showPriorityDialog, setShowPriorityDialog] = useState(false);
  const [draggedInitiative, setDraggedInitiative] = useState<Initiative | null>(null);
  const [targetCategory, setTargetCategory] = useState<string>('');

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const calculatePriority = (challenge: number, impact: number): string => {
    if (challenge === 0 || impact === 0) return 'Backlog';
    if (challenge > 2.5 && impact > 2.5) return 'High Priority';
    if (challenge <= 2.5 && impact > 2.5) return 'Priority';
    if (challenge > 2.5 && impact <= 2.5) return 'Opportunistic';
    return 'Backlog';
  };

  // Total score calculation: challenge + impact, with 0.01 added to impact for tiebreaker
  const calculateTotalScore = (challenge: number, impact: number): number => {
    return challenge + (impact + 0.01);
  };

  const getVariant = (category: string): 'default' | 'secondary' | 'destructive' | 'outline' => {
    switch (category) {
      case 'High Priority': return 'destructive';
      case 'Priority': return 'default';
      case 'Opportunistic': return 'secondary';
      case 'Backlog': return 'outline';
      default: return 'outline';
    }
  };

  const categorizeInitiatives = () => {
    // Sort by total score (descending) within each category
    const sortByScore = (a: Initiative, b: Initiative) => {
      return calculateTotalScore(b.businessChallenge, b.businessImpact) - 
             calculateTotalScore(a.businessChallenge, a.businessImpact);
    };

    const categories = {
      'High Priority': initiatives
        .filter(i => calculatePriority(i.businessChallenge, i.businessImpact) === 'High Priority')
        .sort(sortByScore),
      'Priority': initiatives
        .filter(i => calculatePriority(i.businessChallenge, i.businessImpact) === 'Priority')
        .sort(sortByScore),
      'Opportunistic': initiatives
        .filter(i => calculatePriority(i.businessChallenge, i.businessImpact) === 'Opportunistic')
        .sort(sortByScore),
      'Backlog': initiatives
        .filter(i => calculatePriority(i.businessChallenge, i.businessImpact) === 'Backlog')
        .sort(sortByScore),
    };
    return categories;
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const draggedId = active.id as string;
    const targetColumnId = over.id as string;

    // Find the dragged initiative
    const draggedInitiative = initiatives.find(i => i.id === draggedId);
    if (!draggedInitiative) return;

    // Determine target category from the column
    const targetCategory = Object.keys(categorizeInitiatives()).find(category => {
      const categoryInitiatives = categorizeInitiatives()[category];
      return targetColumnId === category || categoryInitiatives.some(i => i.id === targetColumnId);
    });

    if (!targetCategory) return;

    const currentCategory = calculatePriority(draggedInitiative.businessChallenge, draggedInitiative.businessImpact);
    
    // If moving to a different category, show priority adjustment dialog
    if (currentCategory !== targetCategory) {
      setDraggedInitiative(draggedInitiative);
      setTargetCategory(targetCategory);
      setShowPriorityDialog(true);
    }
  };

  const handlePriorityConfirm = (newChallenge: number, newImpact: number) => {
    if (!draggedInitiative) return;

    const updatedInitiative = {
      ...draggedInitiative,
      businessChallenge: newChallenge,
      businessImpact: newImpact,
    };

    onUpdate(updatedInitiative);
    setShowPriorityDialog(false);
    setDraggedInitiative(null);
    setTargetCategory('');
  };

  const categories = categorizeInitiatives();
  const activeInitiative = activeId ? initiatives.find(i => i.id === activeId) : null;

  return (
    <>
      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Object.entries(categories).map(([category, categoryInitiatives]) => (
            <SortableContext
              key={category}
              items={categoryInitiatives.map(i => i.id)}
              strategy={verticalListSortingStrategy}
            >
              <div id={category}>
                <KanbanColumn
                  title={category}
                  initiatives={categoryInitiatives}
                  variant={getVariant(category)}
                  onInitiativeClick={onInitiativeClick}
                  onUpdate={onUpdate}
                  onEdit={onEdit}
                  highlightedInitiativeIds={highlightedInitiativeIds}
                  showProgress={showProgress}
                />
              </div>
            </SortableContext>
          ))}
        </div>

        <DragOverlay>
          {activeInitiative ? (
            <div className="rotate-3 opacity-90">
              <InitiativeCard
                initiative={activeInitiative}
                onUpdate={onUpdate}
                onEdit={onEdit}
                isHighlighted={false}
                showProgress={showProgress}
                onClick={() => onInitiativeClick(activeInitiative.id)}
              />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>

      <PriorityAdjustmentDialog
        open={showPriorityDialog}
        onClose={() => setShowPriorityDialog(false)}
        initiative={draggedInitiative}
        targetCategory={targetCategory}
        onConfirm={handlePriorityConfirm}
      />
    </>
  );
};

export default KanbanBoard;