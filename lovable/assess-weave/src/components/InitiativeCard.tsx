import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Edit, 
  Calendar, 
  Users, 
  MessageSquare, 
  HelpCircle, 
  Target, 
  TrendingUp,
  ChevronDown,
  Plus
} from 'lucide-react';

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
}

interface InitiativeCardProps {
  initiative: Initiative;
  onUpdate: (initiative: Initiative) => void;
  onEdit: (initiative: Initiative) => void;
  showProgress?: boolean;
  isHighlighted?: boolean;
  onClick?: () => void;
}

export const InitiativeCard: React.FC<InitiativeCardProps> = ({ 
  initiative, 
  onUpdate, 
  onEdit,
  showProgress = true,
  isHighlighted = false,
  onClick 
}) => {
  const [showNotes, setShowNotes] = useState(false);
  const [newNote, setNewNote] = useState('');

  const calculatePriority = (challenge: number, impact: number) => {
    if (challenge === 0 || impact === 0) {
      return { label: 'Draft', variant: 'outline' as const };
    }
    if (challenge > 2.5 && impact > 2.5) {
      return { label: 'High Priority', variant: 'destructive' as const };
    }
    if (challenge <= 2.5 && impact > 2.5) {
      return { label: 'Medium Priority', variant: 'default' as const };
    }
    if (challenge > 2.5 && impact <= 2.5) {
      return { label: 'Pursue Opportunistically', variant: 'secondary' as const };
    }
    return { label: 'Backlog', variant: 'outline' as const };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'in-progress': return 'default';
      case 'planning': return 'secondary';
      case 'not-started': return 'outline';
      case 'cancelled': return 'destructive';
      case 'completed': return 'default';
      default: return 'outline';
    }
  };

  const getScoreDisplay = (score: number) => {
    // Inverted color scale: Low (green) = no action, High (red) = take action
    const getScoreColor = (dotIndex: number, filledScore: number) => {
      if (dotIndex >= filledScore) return 'bg-muted';
      // Color based on total score level (inverted: high = red, low = green)
      if (filledScore <= 2) return 'bg-green-500';
      if (filledScore <= 3) return 'bg-yellow-500';
      return 'bg-red-500';
    };
    
    const dots = Array.from({ length: 5 }, (_, i) => (
      <div
        key={i}
        className={`w-2 h-2 rounded-full flex-shrink-0 ${getScoreColor(i, score)}`}
      />
    ));
    return <div className="flex gap-1 flex-shrink-0">{dots}</div>;
  };

  const addNote = () => {
    if (!newNote.trim()) return;
    
    const note: Note = {
      id: Date.now().toString(),
      content: newNote,
      timestamp: new Date(),
      status: initiative.status
    };
    
    const updatedInitiative = {
      ...initiative,
      notes: [...initiative.notes, note]
    };
    
    onUpdate(updatedInitiative);
    setNewNote('');
  };

  const updateStatus = (newStatus: string) => {
    const note: Note = {
      id: Date.now().toString(),
      content: `Status changed to ${newStatus}`,
      timestamp: new Date(),
      status: newStatus
    };
    
    const updatedInitiative = {
      ...initiative,
      status: newStatus,
      notes: [...initiative.notes, note]
    };
    
    onUpdate(updatedInitiative);
  };

  const priority = calculatePriority(initiative.businessChallenge, initiative.businessImpact);

  return (
    <TooltipProvider>
      <Card 
        className={`group hover:shadow-md transition-all duration-200 cursor-pointer ${
          isHighlighted ? 'ring-2 ring-primary shadow-md' : ''
        }`}
        onClick={onClick}
      >
        <CardContent className="p-4 space-y-3">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="font-medium text-sm truncate mb-1">{initiative.title}</h3>
              <p className="text-xs text-muted-foreground line-clamp-2">{initiative.description}</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 h-6 w-6 p-0"
              onClick={() => onEdit(initiative)}
            >
              <Edit className="h-3 w-3" />
            </Button>
          </div>

          {/* Status and Priority */}
          <div className="flex items-center gap-2">
            <Select value={initiative.status} onValueChange={updateStatus}>
              <SelectTrigger className="h-6 text-xs bg-transparent border-0 p-0 w-auto">
                <Badge variant={getStatusColor(initiative.status)} className="text-xs">
                  {initiative.status.replace('-', ' ')}
                </Badge>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="not-started">Not Started</SelectItem>
                <SelectItem value="planning">Planning</SelectItem>
                <SelectItem value="in-progress">In Progress</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            
            <Badge variant={priority.variant} className="text-xs">
              {priority.label}
            </Badge>
          </div>

          {/* Progress - Optional micro chart */}
          {showProgress && (
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Progress</span>
                <span className="text-xs font-mono">{initiative.progress}%</span>
              </div>
              <Progress value={initiative.progress} className="h-1" />
            </div>
          )}

          {/* Challenge and Impact - wrapped layout */}
          <div className="grid grid-cols-2 gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1 cursor-help flex-shrink-0">
                    <HelpCircle className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Challenge</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Business challenge level (1-5)</p>
                </TooltipContent>
              </Tooltip>
              {getScoreDisplay(initiative.businessChallenge)}
            </div>

            <div className="flex items-center gap-1.5 min-w-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div className="flex items-center gap-1 cursor-help flex-shrink-0">
                    <HelpCircle className="h-3 w-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Impact</span>
                  </div>
                </TooltipTrigger>
                <TooltipContent>
                  <p>Business impact level (1-5)</p>
                </TooltipContent>
              </Tooltip>
              {getScoreDisplay(initiative.businessImpact)}
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span className="truncate max-w-20">{initiative.team}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                <span>{initiative.dueDate}</span>
              </div>
            </div>

            <Dialog open={showNotes} onOpenChange={setShowNotes}>
              <DialogTrigger asChild>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                  <div className="relative">
                    <MessageSquare className="h-3 w-3" />
                    {initiative.notes.length > 0 && (
                      <div className="absolute -top-1 -right-1 h-2 w-2 bg-primary rounded-full text-xs" />
                    )}
                  </div>
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                  <DialogTitle>Notes - {initiative.title}</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 max-h-80 overflow-y-auto">
                  {initiative.notes.map((note) => (
                    <div key={note.id} className="p-3 bg-muted rounded-lg">
                      <p className="text-sm">{note.content}</p>
                      <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                        <span>{new Date(note.timestamp).toLocaleDateString()}</span>
                        {note.status && (
                          <Badge variant="outline" className="text-xs">
                            {note.status}
                          </Badge>
                        )}
                      </div>
                    </div>
                  ))}
                  {initiative.notes.length === 0 && (
                    <p className="text-muted-foreground text-center py-4">No notes yet</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="new-note">Add Note</Label>
                  <Textarea
                    id="new-note"
                    value={newNote}
                    onChange={(e) => setNewNote(e.target.value)}
                    placeholder="Enter a note..."
                    rows={3}
                  />
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowNotes(false)}>
                    Close
                  </Button>
                  <Button onClick={addNote} disabled={!newNote.trim()}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Note
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
};