import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ArrowLeft, Download, Target, Users, CheckCircle, TrendingUp, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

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

interface LOBInitiativesReportProps {
  lobName: string;
  lobObjective?: string | null;
  initiatives: Initiative[];
  onBack: () => void;
  onInitiativeClick?: (initiativeId: string) => void;
}

export function LOBInitiativesReport({ 
  lobName, 
  lobObjective, 
  initiatives, 
  onBack,
  onInitiativeClick 
}: LOBInitiativesReportProps) {
  const [sortColumn, setSortColumn] = useState<string>('totalScore');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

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

  const calculateTotalScore = (challenge: number, impact: number): number => {
    return challenge + (impact + 0.01);
  };

  const formatDueDate = (dueDate: string, dueDateType: 'exact' | 'month' | 'quarter') => {
    if (!dueDate) return '-';
    
    if (dueDateType === 'exact') {
      try {
        return format(new Date(dueDate), 'MMM dd, yyyy');
      } catch {
        return dueDate;
      }
    }
    
    return dueDate;
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'in-progress': return 'secondary';
      case 'planning': return 'outline';
      default: return 'outline';
    }
  };

  const sortedInitiatives = useMemo(() => {
    return [...initiatives].sort((a, b) => {
      let aVal: string | number;
      let bVal: string | number;

      switch (sortColumn) {
        case 'title':
          aVal = a.title;
          bVal = b.title;
          break;
        case 'team':
          aVal = a.team;
          bVal = b.team;
          break;
        case 'status':
          aVal = a.status;
          bVal = b.status;
          break;
        case 'progress':
          aVal = a.progress;
          bVal = b.progress;
          break;
        case 'priority':
          aVal = calculatePriority(a.businessChallenge, a.businessImpact).label;
          bVal = calculatePriority(b.businessChallenge, b.businessImpact).label;
          break;
        case 'totalScore':
          aVal = calculateTotalScore(a.businessChallenge, a.businessImpact);
          bVal = calculateTotalScore(b.businessChallenge, b.businessImpact);
          break;
        case 'dueDate':
          aVal = a.dueDate || '';
          bVal = b.dueDate || '';
          break;
        default:
          aVal = a.title;
          bVal = b.title;
      }

      let comparison = 0;
      if (typeof aVal === 'number' && typeof bVal === 'number') {
        comparison = aVal - bVal;
      } else {
        comparison = String(aVal).localeCompare(String(bVal));
      }

      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [initiatives, sortColumn, sortDirection]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('desc');
    }
  };

  const exportToCSV = () => {
    const headers = ['Title', 'Team', 'Status', 'Progress', 'Priority', 'Score', 'Due Date'];
    
    const rows = sortedInitiatives.map(initiative => [
      initiative.title,
      initiative.team,
      initiative.status.replace('-', ' '),
      `${initiative.progress}%`,
      calculatePriority(initiative.businessChallenge, initiative.businessImpact).label,
      calculateTotalScore(initiative.businessChallenge, initiative.businessImpact).toFixed(2),
      formatDueDate(initiative.dueDate, initiative.dueDateType)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `${lobName.toLowerCase().replace(/\s+/g, '-')}-initiatives-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(`Exported ${sortedInitiatives.length} initiatives`);
  };

  const statusCounts = useMemo(() => {
    return initiatives.reduce((acc, init) => {
      acc[init.status] = (acc[init.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [initiatives]);

  const SortIndicator = ({ column }: { column: string }) => {
    if (sortColumn !== column) return <span className="ml-1 text-muted-foreground/50">↕</span>;
    return <span className="ml-1">{sortDirection === 'asc' ? '↑' : '↓'}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h2 className="text-2xl font-bold">{lobName}</h2>
            {lobObjective && (
              <p className="text-muted-foreground text-sm mt-1">{lobObjective}</p>
            )}
          </div>
        </div>
        <Button variant="outline" onClick={exportToCSV}>
          <Download className="h-4 w-4 mr-2" />
          Export
        </Button>
      </div>

      {/* Status summary */}
      <div className="flex flex-wrap gap-2">
        {Object.entries(statusCounts).map(([status, count]) => (
          <Badge key={status} variant="outline" className="px-3 py-1">
            {status.replace('-', ' ')}: {count}
          </Badge>
        ))}
        <Badge variant="secondary" className="px-3 py-1">
          Total: {initiatives.length}
        </Badge>
      </div>

      {/* Table */}
      <div className="border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('title')}
              >
                <div className="flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  Title
                  <SortIndicator column="title" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('team')}
              >
                <div className="flex items-center">
                  <Users className="h-4 w-4 mr-2" />
                  Team
                  <SortIndicator column="team" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('status')}
              >
                <div className="flex items-center">
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Status
                  <SortIndicator column="status" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('progress')}
              >
                <div className="flex items-center">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Progress
                  <SortIndicator column="progress" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('priority')}
              >
                <div className="flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  Priority
                  <SortIndicator column="priority" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('totalScore')}
              >
                <div className="flex items-center">
                  <TrendingUp className="h-4 w-4 mr-2" />
                  Score
                  <SortIndicator column="totalScore" />
                </div>
              </TableHead>
              <TableHead 
                className="cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort('dueDate')}
              >
                <div className="flex items-center">
                  <Calendar className="h-4 w-4 mr-2" />
                  Due Date
                  <SortIndicator column="dueDate" />
                </div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedInitiatives.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No initiatives found for this line of business
                </TableCell>
              </TableRow>
            ) : (
              sortedInitiatives.map((initiative) => {
                const priority = calculatePriority(initiative.businessChallenge, initiative.businessImpact);
                const score = calculateTotalScore(initiative.businessChallenge, initiative.businessImpact);
                
                return (
                  <TableRow 
                    key={initiative.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onInitiativeClick?.(initiative.id)}
                  >
                    <TableCell className="font-medium">{initiative.title}</TableCell>
                    <TableCell>{initiative.team}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusBadgeVariant(initiative.status)} className="text-xs">
                        {initiative.status.replace('-', ' ')}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="w-24">
                        <Progress value={initiative.progress} className="h-2" />
                        <span className="text-xs text-muted-foreground">{initiative.progress}%</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={priority.variant} className="text-xs">
                        {priority.label}
                      </Badge>
                    </TableCell>
                    <TableCell className="font-mono text-sm">{score.toFixed(2)}</TableCell>
                    <TableCell className="text-sm">
                      {formatDueDate(initiative.dueDate, initiative.dueDateType)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
