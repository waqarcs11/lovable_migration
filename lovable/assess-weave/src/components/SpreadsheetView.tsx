import { useState, useEffect, useRef, useCallback } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Save, X, FileText, Presentation, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { generateInitiativesPDF, generateInitiativesPPT, captureMatrixImage } from '@/utils/initiativeExports';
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
  businessChallengeTitle?: string;
  businessImpact: number;
  dueDate: string;
  dueDateType: 'exact' | 'month' | 'quarter';
  team: string;
  notes: Note[];
  cancellationReason?: string;
  benefitText?: string;
  impactText?: string;
}

interface SpreadsheetViewProps {
  initiatives: Initiative[];
  onInitiativeUpdate: (initiative: Initiative) => Promise<void>;
  onInitiativeClick?: (initiativeId: string) => void;
  matrixElementId?: string;
  tenantName?: string;
}

// Editable cell component for inline editing
const EditableCell = ({ 
  value, 
  onChange, 
  onBlur,
  type = 'text',
  className = ''
}: { 
  value: string | number; 
  onChange: (value: string | number) => void;
  onBlur: () => void;
  type?: 'text' | 'number';
  className?: string;
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localValue, setLocalValue] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onChange(localValue);
      setIsEditing(false);
      onBlur();
    }
    if (e.key === 'Escape') {
      setLocalValue(value);
      setIsEditing(false);
    }
  };

  const handleBlur = () => {
    onChange(localValue);
    setIsEditing(false);
    onBlur();
  };

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        type={type}
        value={localValue}
        onChange={(e) => setLocalValue(type === 'number' ? Number(e.target.value) : e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        className={`h-7 text-xs ${className}`}
      />
    );
  }

  return (
    <div 
      className={`cursor-text px-2 py-1 hover:bg-muted/50 rounded text-xs min-h-[28px] flex items-center ${className}`}
      onClick={() => setIsEditing(true)}
    >
      {value || <span className="text-muted-foreground">—</span>}
    </div>
  );
};

// Score slider cell for challenge/impact
const ScoreCell = ({ 
  value, 
  onChange, 
  onBlur 
}: { 
  value: number; 
  onChange: (value: number) => void;
  onBlur: () => void;
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [localValue, setLocalValue] = useState(value);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleConfirm = () => {
    onChange(localValue);
    setIsOpen(false);
    onBlur();
  };

  const getScoreColor = (score: number) => {
    if (score >= 4) return 'text-red-500';
    if (score >= 3) return 'text-amber-500';
    if (score >= 2) return 'text-yellow-500';
    return 'text-green-500';
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <div className={`cursor-pointer px-2 py-1 hover:bg-muted/50 rounded text-xs font-medium ${getScoreColor(value)}`}>
          {value}/5
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-48 p-3" align="start">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium">Score: {localValue}</span>
          </div>
          <Slider
            value={[localValue]}
            onValueChange={(vals) => setLocalValue(vals[0])}
            min={1}
            max={5}
            step={1}
            className="w-full"
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setIsOpen(false)}>
              <X className="h-3 w-3" />
            </Button>
            <Button size="sm" onClick={handleConfirm}>
              <Save className="h-3 w-3" />
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

// Status dropdown cell
const StatusCell = ({ 
  value, 
  onChange, 
  onBlur 
}: { 
  value: string; 
  onChange: (value: string) => void;
  onBlur: () => void;
}) => {
  const getStatusBadgeVariant = (status: string): 'default' | 'secondary' | 'outline' => {
    switch (status) {
      case 'completed': return 'default';
      case 'in-progress': return 'secondary';
      case 'planning': return 'outline';
      default: return 'outline';
    }
  };

  return (
    <Select 
      value={value} 
      onValueChange={(val) => {
        onChange(val);
        onBlur();
      }}
    >
      <SelectTrigger className="h-7 w-28 text-xs border-none bg-transparent p-1">
        <Badge variant={getStatusBadgeVariant(value)} className="text-[10px] py-0">
          {value.replace('-', ' ')}
        </Badge>
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="not-started">Not Started</SelectItem>
        <SelectItem value="planning">Planning</SelectItem>
        <SelectItem value="in-progress">In Progress</SelectItem>
        <SelectItem value="completed">Completed</SelectItem>
      </SelectContent>
    </Select>
  );
};

const SpreadsheetView = ({ initiatives, onInitiativeUpdate, onInitiativeClick, matrixElementId, tenantName }: SpreadsheetViewProps) => {
  const [pendingChanges, setPendingChanges] = useState<Record<string, Partial<Initiative>>>({});
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExportingPPT, setIsExportingPPT] = useState(false);
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch initiative taxonomy data
  const { data: initiativeLobs } = useQuery({
    queryKey: ['initiative-lobs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('initiative_lines_of_business')
        .select('initiative_id, line_of_business_id, lines_of_business(name)');
      if (error) throw error;
      return data;
    },
  });

  // Build lookup map for LOBs
  const lobsByInitiative = (initiativeLobs || []).reduce((acc, item) => {
    const lobName = (item.lines_of_business as any)?.name;
    if (lobName) {
      if (!acc[item.initiative_id]) acc[item.initiative_id] = [];
      acc[item.initiative_id].push(lobName);
    }
    return acc;
  }, {} as Record<string, string[]>);

  const calculatePriority = (challenge: number, impact: number): { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' } => {
    if (challenge === 0 || impact === 0) {
      return { label: 'Draft', variant: 'outline' };
    }
    if (challenge > 2.5 && impact > 2.5) {
      return { label: 'High Priority', variant: 'destructive' };
    }
    if (challenge <= 2.5 && impact > 2.5) {
      return { label: 'Priority', variant: 'default' };
    }
    if (challenge > 2.5 && impact <= 2.5) {
      return { label: 'Opportunistic', variant: 'secondary' };
    }
    return { label: 'Backlog', variant: 'outline' };
  };

  const updateField = useCallback((initiativeId: string, field: keyof Initiative, value: any) => {
    setPendingChanges(prev => ({
      ...prev,
      [initiativeId]: {
        ...prev[initiativeId],
        [field]: value
      }
    }));
  }, []);

  const saveChanges = useCallback(async (initiativeId: string) => {
    const changes = pendingChanges[initiativeId];
    if (!changes) return;

    const initiative = initiatives.find(i => i.id === initiativeId);
    if (!initiative) return;

    const updatedInitiative = { ...initiative, ...changes };
    
    try {
      await onInitiativeUpdate(updatedInitiative);
      setPendingChanges(prev => {
        const next = { ...prev };
        delete next[initiativeId];
        return next;
      });
    } catch (error) {
      console.error('Failed to save changes:', error);
    }
  }, [pendingChanges, initiatives, onInitiativeUpdate]);

  // Auto-save with debounce
  const scheduleSave = useCallback((initiativeId: string) => {
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      saveChanges(initiativeId);
    }, 500);
  }, [saveChanges]);

  const getMergedValue = (initiative: Initiative, field: keyof Initiative) => {
    const changes = pendingChanges[initiative.id];
    if (changes && field in changes) {
      return changes[field];
    }
    return initiative[field];
  };

  const exportToPDF = async () => {
    setIsExportingPDF(true);
    try {
      // Capture matrix image if element exists
      let matrixImageUrl: string | undefined;
      if (matrixElementId) {
        const imageUrl = await captureMatrixImage(matrixElementId);
        if (imageUrl) matrixImageUrl = imageUrl;
      }

      // Prepare data with LOB info
      const exportData = initiatives.map(initiative => ({
        ...initiative,
        linesOfBusiness: lobsByInitiative[initiative.id] || [],
      }));

      await generateInitiativesPDF({
        initiatives: exportData,
        matrixImageUrl,
        tenantName,
      });
      toast.success('PDF exported successfully');
    } catch (error) {
      console.error('PDF export failed:', error);
      toast.error('Failed to export PDF');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const exportToPPT = async () => {
    setIsExportingPPT(true);
    try {
      // Capture matrix image if element exists
      let matrixImageUrl: string | undefined;
      if (matrixElementId) {
        const imageUrl = await captureMatrixImage(matrixElementId);
        if (imageUrl) matrixImageUrl = imageUrl;
      }

      // Prepare data with LOB info
      const exportData = initiatives.map(initiative => ({
        ...initiative,
        linesOfBusiness: lobsByInitiative[initiative.id] || [],
      }));

      await generateInitiativesPPT({
        initiatives: exportData,
        matrixImageUrl,
        tenantName,
      });
      toast.success('PowerPoint exported successfully');
    } catch (error) {
      console.error('PPT export failed:', error);
      toast.error('Failed to export PowerPoint');
    } finally {
      setIsExportingPPT(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="sm" onClick={exportToPDF} disabled={isExportingPDF}>
          {isExportingPDF ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileText className="h-4 w-4 mr-2" />}
          Export PDF
        </Button>
        <Button variant="outline" size="sm" onClick={exportToPPT} disabled={isExportingPPT}>
          {isExportingPPT ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Presentation className="h-4 w-4 mr-2" />}
          Export PPT
        </Button>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="text-xs font-semibold w-[200px] sticky left-0 bg-muted/30">Initiative</TableHead>
              <TableHead className="text-xs font-semibold w-[180px]">Business Challenge</TableHead>
              <TableHead className="text-xs font-semibold w-[80px]">Challenge</TableHead>
              <TableHead className="text-xs font-semibold w-[80px]">Impact</TableHead>
              <TableHead className="text-xs font-semibold w-[100px]">Priority</TableHead>
              <TableHead className="text-xs font-semibold w-[100px]">Status</TableHead>
              <TableHead className="text-xs font-semibold w-[150px]">Line of Business</TableHead>
              <TableHead className="text-xs font-semibold w-[100px]">Due Date</TableHead>
              <TableHead className="text-xs font-semibold w-[80px]">Progress</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {initiatives.map((initiative) => {
              const challenge = getMergedValue(initiative, 'businessChallenge') as number;
              const impact = getMergedValue(initiative, 'businessImpact') as number;
              const priority = calculatePriority(challenge, impact);
              const lobs = lobsByInitiative[initiative.id] || [];
              
              return (
                <TableRow key={initiative.id} className="hover:bg-muted/20">
                  <TableCell className="py-1 sticky left-0 bg-background">
                    <div 
                      className="cursor-pointer text-xs font-medium hover:text-primary truncate max-w-[200px]"
                      onClick={() => onInitiativeClick?.(initiative.id)}
                      title={initiative.title}
                    >
                      {initiative.title}
                    </div>
                  </TableCell>
                  <TableCell className="py-1">
                    <div 
                      className="text-xs text-muted-foreground truncate max-w-[180px]"
                      title={initiative.businessChallengeTitle || `Challenge ${challenge}/5`}
                    >
                      {initiative.businessChallengeTitle || `Challenge ${challenge}/5`}
                    </div>
                  </TableCell>
                  <TableCell className="py-1">
                    <ScoreCell
                      value={challenge}
                      onChange={(val) => updateField(initiative.id, 'businessChallenge', val)}
                      onBlur={() => scheduleSave(initiative.id)}
                    />
                  </TableCell>
                  <TableCell className="py-1">
                    <ScoreCell
                      value={impact}
                      onChange={(val) => updateField(initiative.id, 'businessImpact', val)}
                      onBlur={() => scheduleSave(initiative.id)}
                    />
                  </TableCell>
                  <TableCell className="py-1">
                    <Badge variant={priority.variant} className="text-[10px] py-0">
                      {priority.label}
                    </Badge>
                  </TableCell>
                  <TableCell className="py-1">
                    <StatusCell
                      value={getMergedValue(initiative, 'status') as string}
                      onChange={(val) => updateField(initiative.id, 'status', val)}
                      onBlur={() => scheduleSave(initiative.id)}
                    />
                  </TableCell>
                  <TableCell className="py-1">
                    <div className="text-xs text-muted-foreground truncate max-w-[150px]" title={lobs.join(', ')}>
                      {lobs.length > 0 ? lobs.join(', ') : '—'}
                    </div>
                  </TableCell>
                  <TableCell className="py-1">
                    <EditableCell
                      value={getMergedValue(initiative, 'dueDate') as string}
                      onChange={(val) => updateField(initiative.id, 'dueDate', val)}
                      onBlur={() => scheduleSave(initiative.id)}
                    />
                  </TableCell>
                  <TableCell className="py-1">
                    <div className="flex items-center gap-1">
                      <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-primary rounded-full transition-all"
                          style={{ width: `${getMergedValue(initiative, 'progress') as number}%` }}
                        />
                      </div>
                      <span className="text-[10px] text-muted-foreground w-8">
                        {getMergedValue(initiative, 'progress') as number}%
                      </span>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
      
      <div className="text-xs text-muted-foreground text-center">
        Click any cell to edit • Changes auto-save after 500ms
      </div>
    </div>
  );
};

export default SpreadsheetView;
