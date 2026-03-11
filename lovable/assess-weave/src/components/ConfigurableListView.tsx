import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings2, Calendar, Users, Target, TrendingUp, CheckCircle, Plus, X, Building2, Tag, Download, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { secureStorage } from '@/utils/secureStorage';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import { ColumnFilterPopover, type ColumnFilter, type FilterType } from './ColumnFilterPopover';

type FirstColumnMode = 'title' | 'businessChallenge';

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
}

interface ConfigurableListViewProps {
  initiatives: Initiative[];
  onInitiativeClick?: (initiativeId: string) => void;
  showProgress: boolean;
  onAddInitiative?: () => void;
  filteredIds?: string[];
  onClearFilter?: () => void;
  selectedId?: string;
}

interface ColumnConfig {
  key: string;
  label: string;
  enabled: boolean;
  icon: any;
  filterType: FilterType;
}

const defaultColumns: ColumnConfig[] = [
  { key: 'title', label: 'Title', enabled: true, icon: Target, filterType: 'text' },
  { key: 'team', label: 'Team', enabled: true, icon: Users, filterType: 'text' },
  { key: 'status', label: 'Status', enabled: true, icon: CheckCircle, filterType: 'select' },
  { key: 'progress', label: 'Progress', enabled: true, icon: TrendingUp, filterType: 'number' },
  { key: 'priority', label: 'Priority', enabled: true, icon: Target, filterType: 'select' },
  { key: 'totalScore', label: 'Score', enabled: true, icon: TrendingUp, filterType: 'number' },
  { key: 'dueDate', label: 'Due Date', enabled: true, icon: Calendar, filterType: 'text' },
  { key: 'linesOfBusiness', label: 'Lines of Business', enabled: false, icon: Building2, filterType: 'text' },
  { key: 'topics', label: 'Topics', enabled: false, icon: Tag, filterType: 'text' },
  { key: 'businessChallenge', label: 'Challenge', enabled: false, icon: Target, filterType: 'number' },
  { key: 'businessImpact', label: 'Impact', enabled: false, icon: TrendingUp, filterType: 'number' },
  { key: 'description', label: 'Description', enabled: false, icon: Target, filterType: 'longText' },
];

// Columns that are grayed out (future functionality) - removed linesOfBusiness and topics
const disabledColumns = ['status', 'team'];

interface SortConfig {
  column: string;
  direction: 'asc' | 'desc';
}

interface FiltersState {
  [columnKey: string]: ColumnFilter;
}

const ConfigurableListView = ({ initiatives, onInitiativeClick, showProgress, onAddInitiative, filteredIds, onClearFilter, selectedId }: ConfigurableListViewProps) => {
  const [columns, setColumns] = useState<ColumnConfig[]>(() => {
    const saved = secureStorage.getItem<ColumnConfig[]>('initiatives-list-columns');
    // Merge saved with defaults to ensure filterType is present
    if (saved) {
      return defaultColumns.map(def => {
        const savedCol = saved.find(s => s.key === def.key);
        return savedCol ? { ...def, enabled: savedCol.enabled } : def;
      });
    }
    return defaultColumns;
  });

  const [sortConfig, setSortConfig] = useState<SortConfig | null>(null);
  const [filters, setFilters] = useState<FiltersState>({});
  const [firstColumnMode, setFirstColumnMode] = useState<FirstColumnMode>('title');
  const [firstColumnFilter, setFirstColumnFilter] = useState<ColumnFilter | null>(null);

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

  const { data: initiativeTopics } = useQuery({
    queryKey: ['initiative-topics'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('initiative_topics')
        .select('initiative_id, topic_id, topics(name)');
      if (error) throw error;
      return data;
    },
  });

  // Build lookup maps for quick access
  const lobsByInitiative = (initiativeLobs || []).reduce((acc, item) => {
    const lobName = (item.lines_of_business as any)?.name;
    if (lobName) {
      if (!acc[item.initiative_id]) acc[item.initiative_id] = [];
      acc[item.initiative_id].push(lobName);
    }
    return acc;
  }, {} as Record<string, string[]>);

  const topicsByInitiative = (initiativeTopics || []).reduce((acc, item) => {
    const topicName = (item.topics as any)?.name;
    if (topicName) {
      if (!acc[item.initiative_id]) acc[item.initiative_id] = [];
      acc[item.initiative_id].push(topicName);
    }
    return acc;
  }, {} as Record<string, string[]>);

  useEffect(() => {
    secureStorage.setItem('initiatives-list-columns', columns);
  }, [columns]);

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

  // Total score: challenge + impact, with 0.01 added to impact for tiebreaker
  const calculateTotalScore = (challenge: number, impact: number): number => {
    return challenge + (impact + 0.01);
  };

  const exportToCSV = () => {
    // Always include both Initiative Title and Business Challenge as first two columns
    const headers = [
      'Initiative Title',
      'Business Challenge',
      ...enabledColumns
        .filter(col => col.key !== 'title') // Already included above
        .map(col => col.label)
    ];
    
    const rows = displayedInitiatives.map(initiative => {
      // Base columns: Initiative Title and Business Challenge Title
      const baseValues = [
        initiative.title,
        initiative.businessChallengeTitle || `Challenge ${initiative.businessChallenge}/5`
      ];
      
      const additionalValues = enabledColumns
        .filter(col => col.key !== 'title')
        .map(col => {
          switch (col.key) {
            case 'team':
              return initiative.team;
            case 'status':
              return initiative.status.replace('-', ' ');
            case 'progress':
              return `${initiative.progress}%`;
            case 'priority':
              return calculatePriority(initiative.businessChallenge, initiative.businessImpact).label;
            case 'dueDate':
              return formatDueDate(initiative.dueDate, initiative.dueDateType);
            case 'linesOfBusiness':
              return (lobsByInitiative[initiative.id] || []).join('; ');
            case 'topics':
              return (topicsByInitiative[initiative.id] || []).join('; ');
            case 'businessChallenge':
              return `${initiative.businessChallenge}/5`;
            case 'businessImpact':
              return `${initiative.businessImpact}/5`;
            case 'totalScore':
              return calculateTotalScore(initiative.businessChallenge, initiative.businessImpact).toFixed(2);
            case 'description':
              return initiative.description;
            default:
              return '';
          }
        });
      
      return [...baseValues, ...additionalValues];
    });

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `initiatives-export-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast.success(`Exported ${displayedInitiatives.length} initiatives`);
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case 'completed': return 'default';
      case 'in-progress': return 'secondary';
      case 'planning': return 'outline';
      default: return 'outline';
    }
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

  const toggleColumn = (columnKey: string) => {
    setColumns(prev => prev.map(col => 
      col.key === columnKey ? { ...col, enabled: !col.enabled } : col
    ));
  };

  const enabledColumns = columns.filter(col => col.enabled);

  // Helper to get value for a column
  const getColumnValue = (initiative: Initiative, columnKey: string): string | number => {
    switch (columnKey) {
      case 'title': return initiative.title;
      case 'team': return initiative.team;
      case 'status': return initiative.status.replace('-', ' ');
      case 'progress': return initiative.progress;
      case 'priority': return calculatePriority(initiative.businessChallenge, initiative.businessImpact).label;
      case 'totalScore': return calculateTotalScore(initiative.businessChallenge, initiative.businessImpact);
      case 'dueDate': return formatDueDate(initiative.dueDate, initiative.dueDateType);
      case 'linesOfBusiness': return (lobsByInitiative[initiative.id] || []).join(', ');
      case 'topics': return (topicsByInitiative[initiative.id] || []).join(', ');
      case 'businessChallenge': return initiative.businessChallenge;
      case 'businessImpact': return initiative.businessImpact;
      case 'description': return initiative.description;
      default: return '';
    }
  };

  // Compute unique values for each column (for checkbox filters)
  const uniqueValuesByColumn = useMemo(() => {
    const result: Record<string, string[]> = {};
    enabledColumns.forEach(col => {
      if (col.filterType === 'text' || col.filterType === 'select') {
        const values = new Set<string>();
        initiatives.forEach(initiative => {
          const val = String(getColumnValue(initiative, col.key));
          if (val) values.add(val);
        });
        result[col.key] = Array.from(values).sort();
      }
    });
    return result;
  }, [initiatives, enabledColumns, lobsByInitiative, topicsByInitiative]);

  // Unique values for first column based on mode
  const firstColumnUniqueValues = useMemo(() => {
    if (firstColumnMode === 'businessChallenge') {
      const values = new Set<string>();
      initiatives.forEach(initiative => {
        const val = initiative.businessChallengeTitle || `Challenge ${initiative.businessChallenge}/5`;
        if (val) values.add(val);
      });
      return Array.from(values).sort();
    }
    return initiatives.map(i => i.title).sort();
  }, [initiatives, firstColumnMode]);

  // Helper to get first column value based on mode
  const getFirstColumnValue = (initiative: Initiative): string => {
    if (firstColumnMode === 'businessChallenge') {
      return initiative.businessChallengeTitle || `Challenge ${initiative.businessChallenge}/5`;
    }
    return initiative.title;
  };

  // Number ranges for numeric columns
  const numberRanges: Record<string, [number, number]> = {
    progress: [0, 100],
    totalScore: [0, 10.01],
    businessChallenge: [0, 5],
    businessImpact: [0, 5],
  };

  // Check if any column filter is active
  const hasActiveColumnFilters = Object.keys(filters).length > 0 || firstColumnFilter !== null;

  // Reset all filters
  const resetAllFilters = () => {
    setFilters({});
    setSortConfig(null);
    setFirstColumnFilter(null);
  };

  // Apply filters and sorting
  const baseFilteredInitiatives = filteredIds && filteredIds.length > 0
    ? initiatives.filter(i => filteredIds.includes(i.id))
    : initiatives;

  const filteredAndSortedInitiatives = useMemo(() => {
    let result = [...baseFilteredInitiatives];

    // Apply first column filter
    if (firstColumnFilter) {
      result = result.filter(initiative => {
        const value = getFirstColumnValue(initiative);

        if (firstColumnFilter.values && firstColumnFilter.values.length > 0) {
          return firstColumnFilter.values.includes(value);
        }

        if (firstColumnFilter.searchText) {
          return value.toLowerCase().includes(firstColumnFilter.searchText.toLowerCase());
        }

        return true;
      });
    }

    // Apply column filters
    Object.entries(filters).forEach(([columnKey, filter]) => {
      result = result.filter(initiative => {
        const value = getColumnValue(initiative, columnKey);

        if (filter.values && filter.values.length > 0) {
          return filter.values.includes(String(value));
        }

        if (filter.range) {
          const numValue = typeof value === 'number' ? value : parseFloat(String(value));
          return numValue >= filter.range[0] && numValue <= filter.range[1];
        }

        if (filter.searchText) {
          return String(value).toLowerCase().includes(filter.searchText.toLowerCase());
        }

        return true;
      });
    });

    // Apply sorting
    if (sortConfig) {
      result.sort((a, b) => {
        let aVal: string | number;
        let bVal: string | number;
        
        if (sortConfig.column === '_firstColumn') {
          aVal = getFirstColumnValue(a);
          bVal = getFirstColumnValue(b);
        } else {
          aVal = getColumnValue(a, sortConfig.column);
          bVal = getColumnValue(b, sortConfig.column);
        }

        let comparison = 0;
        if (typeof aVal === 'number' && typeof bVal === 'number') {
          comparison = aVal - bVal;
        } else {
          comparison = String(aVal).localeCompare(String(bVal));
        }

        return sortConfig.direction === 'asc' ? comparison : -comparison;
      });
    }

    return result;
  }, [baseFilteredInitiatives, filters, sortConfig, lobsByInitiative, topicsByInitiative, firstColumnFilter, firstColumnMode]);

  const isFiltered = filteredIds && filteredIds.length > 0;
  const displayedInitiatives = filteredAndSortedInitiatives;

  const renderCellContent = (initiative: Initiative, columnKey: string, isFirstColumn: boolean = false) => {
    // Handle first column based on mode
    if (isFirstColumn) {
      if (firstColumnMode === 'businessChallenge') {
        const challengeTitle = initiative.businessChallengeTitle || `Challenge ${initiative.businessChallenge}/5`;
        return (
          <div className="font-medium cursor-pointer hover:text-primary" onClick={() => onInitiativeClick?.(initiative.id)}>
            {challengeTitle}
          </div>
        );
      }
      return (
        <div className="font-medium cursor-pointer hover:text-primary" onClick={() => onInitiativeClick?.(initiative.id)}>
          {initiative.title}
        </div>
      );
    }
    
    switch (columnKey) {
      case 'title':
        return (
          <div className="font-medium cursor-pointer hover:text-primary" onClick={() => onInitiativeClick?.(initiative.id)}>
            {initiative.title}
          </div>
        );
      case 'team':
        return <span className="text-sm">{initiative.team}</span>;
      case 'status':
        return (
          <Badge variant={getStatusBadgeVariant(initiative.status)} className="text-xs">
            {initiative.status.replace('-', ' ')}
          </Badge>
        );
      case 'progress':
        return showProgress ? (
          <div className="w-24">
            <Progress value={initiative.progress} className="h-2" />
            <span className="text-xs text-muted-foreground">{initiative.progress}%</span>
          </div>
        ) : (
          <span className="text-sm">{initiative.progress}%</span>
        );
      case 'priority':
        const priority = calculatePriority(initiative.businessChallenge, initiative.businessImpact);
        return (
          <Badge variant={priority.variant} className="text-xs">
            {priority.label}
          </Badge>
        );
      case 'dueDate':
        return <span className="text-sm">{formatDueDate(initiative.dueDate, initiative.dueDateType)}</span>;
      case 'linesOfBusiness':
        const lobs = lobsByInitiative[initiative.id] || [];
        return lobs.length > 0 
          ? <span className="text-sm">{lobs.join(', ')}</span>
          : <span className="text-xs text-muted-foreground">—</span>;
      case 'topics':
        const topics = topicsByInitiative[initiative.id] || [];
        return topics.length > 0 
          ? <span className="text-sm">{topics.join(', ')}</span>
          : <span className="text-xs text-muted-foreground">—</span>;
      case 'businessChallenge':
        return <span className="text-sm">{initiative.businessChallenge}/5</span>;
      case 'businessImpact':
        return <span className="text-sm">{initiative.businessImpact}/5</span>;
      case 'totalScore':
        const score = calculateTotalScore(initiative.businessChallenge, initiative.businessImpact);
        return <span className="text-sm font-mono">{score.toFixed(2)}</span>;
      case 'description':
        return <span className="text-sm text-muted-foreground max-w-[200px] truncate">{initiative.description}</span>;
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
          {onAddInitiative && (
            <Button onClick={onAddInitiative} size="sm">
              <Plus className="h-4 w-4 mr-1" />
              Add Initiative
            </Button>
          )}
          {isFiltered && onClearFilter && (
            <Button onClick={onClearFilter} variant="secondary" size="sm">
              <X className="h-4 w-4 mr-1" />
              Clear Filter ({displayedInitiatives.length} of {initiatives.length})
            </Button>
          )}
          {hasActiveColumnFilters && (
            <Button onClick={resetAllFilters} variant="outline" size="sm">
              <RotateCcw className="h-4 w-4 mr-1" />
              Reset Filters
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={exportToCSV}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm">
                <Settings2 className="h-4 w-4 mr-2" />
                Columns
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-56" align="end">
            <div className="space-y-2">
              <h4 className="font-medium text-sm">Configure Columns</h4>
              <div className="space-y-2">
                {columns.map((column) => {
                  const isDisabled = disabledColumns.includes(column.key);
                  return (
                    <div key={column.key} className={`flex items-center space-x-2 ${isDisabled ? 'opacity-50' : ''}`}>
                      <Checkbox
                        id={column.key}
                        checked={column.enabled}
                        onCheckedChange={() => !isDisabled && toggleColumn(column.key)}
                        disabled={isDisabled}
                      />
                      <label
                        htmlFor={column.key}
                        className={`text-sm font-medium leading-none flex items-center gap-2 ${isDisabled ? 'cursor-not-allowed text-muted-foreground' : ''}`}
                      >
                        <column.icon className="h-3 w-3" />
                        {column.label}
                        {isDisabled && <span className="text-xs">(coming soon)</span>}
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          </PopoverContent>
        </Popover>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              {enabledColumns.map((column, index) => (
                <TableHead key={column.key} className="font-medium">
                  {index === 0 ? (
                    <div className="flex items-center gap-3">
                      <Select value={firstColumnMode} onValueChange={(value) => {
                        setFirstColumnMode(value as FirstColumnMode);
                        setFirstColumnFilter(null); // Clear filter when mode changes
                      }}>
                        <SelectTrigger className="h-8 w-auto border-none shadow-none bg-transparent p-0 gap-1 font-medium text-foreground hover:bg-muted/50 focus:ring-0">
                          <Target className="h-4 w-4 text-muted-foreground" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="title">Title</SelectItem>
                          <SelectItem value="businessChallenge">Business Challenge</SelectItem>
                        </SelectContent>
                      </Select>
                      <ColumnFilterPopover
                        columnKey="_firstColumn"
                        label=""
                        icon={() => null}
                        filterType="text"
                        uniqueValues={firstColumnUniqueValues}
                        currentFilter={firstColumnFilter || undefined}
                        sortDirection={sortConfig?.column === '_firstColumn' ? sortConfig.direction : null}
                        onSort={(direction) => {
                          if (direction) {
                            setSortConfig({ column: '_firstColumn', direction });
                          } else {
                            setSortConfig(null);
                          }
                        }}
                        onFilter={(filter) => setFirstColumnFilter(filter)}
                      />
                    </div>
                  ) : (
                    <ColumnFilterPopover
                      columnKey={column.key}
                      label={column.label}
                      icon={column.icon}
                      filterType={column.filterType}
                      uniqueValues={uniqueValuesByColumn[column.key] || []}
                      numberRange={numberRanges[column.key] || [0, 100]}
                      currentFilter={filters[column.key]}
                      sortDirection={sortConfig?.column === column.key ? sortConfig.direction : null}
                      onSort={(direction) => {
                        if (direction) {
                          setSortConfig({ column: column.key, direction });
                        } else {
                          setSortConfig(null);
                        }
                      }}
                      onFilter={(filter) => {
                        setFilters(prev => {
                          const next = { ...prev };
                          if (filter) {
                            next[column.key] = filter;
                          } else {
                            delete next[column.key];
                          }
                          return next;
                        });
                      }}
                    />
                  )}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {displayedInitiatives.map((initiative) => (
              <TableRow 
                key={initiative.id} 
                className={`hover:bg-muted/50 ${selectedId === initiative.id ? 'bg-primary/10 border-l-2 border-l-primary' : ''}`}
              >
                {enabledColumns.map((column, index) => (
                  <TableCell key={column.key} className="py-3">
                    {renderCellContent(initiative, column.key, index === 0)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ConfigurableListView;