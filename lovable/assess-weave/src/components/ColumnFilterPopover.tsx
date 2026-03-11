import { useState, useMemo } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { ArrowUpDown, ArrowUp, ArrowDown, Filter, X } from 'lucide-react';
import { cn } from '@/lib/utils';

type FilterType = 'text' | 'longText' | 'number' | 'select';

interface ColumnFilter {
  type: FilterType;
  values?: string[];
  range?: [number, number];
  searchText?: string;
}

interface ColumnFilterPopoverProps {
  columnKey: string;
  label: string;
  icon: React.ElementType;
  filterType: FilterType;
  uniqueValues?: string[];
  numberRange?: [number, number];
  currentFilter?: ColumnFilter;
  sortDirection?: 'asc' | 'desc' | null;
  onSort: (direction: 'asc' | 'desc' | null) => void;
  onFilter: (filter: ColumnFilter | null) => void;
}

export const ColumnFilterPopover = ({
  columnKey,
  label,
  icon: Icon,
  filterType,
  uniqueValues = [],
  numberRange = [0, 5],
  currentFilter,
  sortDirection,
  onSort,
  onFilter,
}: ColumnFilterPopoverProps) => {
  const [open, setOpen] = useState(false);
  const [localFilter, setLocalFilter] = useState<ColumnFilter | null>(currentFilter || null);

  const hasActiveFilter = currentFilter && (
    (currentFilter.values && currentFilter.values.length > 0) ||
    (currentFilter.range && (currentFilter.range[0] !== numberRange[0] || currentFilter.range[1] !== numberRange[1])) ||
    (currentFilter.searchText && currentFilter.searchText.length > 0)
  );

  const handleSortClick = (direction: 'asc' | 'desc') => {
    if (sortDirection === direction) {
      onSort(null);
    } else {
      onSort(direction);
    }
  };

  const handleCheckboxChange = (value: string, checked: boolean) => {
    const currentValues = localFilter?.values || [];
    let newValues: string[];
    
    if (checked) {
      newValues = [...currentValues, value];
    } else {
      newValues = currentValues.filter(v => v !== value);
    }

    const newFilter: ColumnFilter = {
      type: filterType,
      values: newValues,
    };
    setLocalFilter(newFilter);
    onFilter(newValues.length > 0 ? newFilter : null);
  };

  const handleRangeChange = (values: number[]) => {
    const newFilter: ColumnFilter = {
      type: filterType,
      range: [values[0], values[1]],
    };
    setLocalFilter(newFilter);
    
    if (values[0] === numberRange[0] && values[1] === numberRange[1]) {
      onFilter(null);
    } else {
      onFilter(newFilter);
    }
  };

  const handleTextSearch = (text: string) => {
    const newFilter: ColumnFilter = {
      type: filterType,
      searchText: text,
    };
    setLocalFilter(newFilter);
    onFilter(text.length > 0 ? newFilter : null);
  };

  const clearFilter = () => {
    setLocalFilter(null);
    onFilter(null);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <div 
          className={cn(
            "flex items-center gap-2 cursor-pointer select-none hover:text-primary transition-colors",
            hasActiveFilter && "text-primary"
          )}
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
          <div className="flex items-center gap-1">
            {sortDirection === 'asc' && <ArrowUp className="h-3 w-3" />}
            {sortDirection === 'desc' && <ArrowDown className="h-3 w-3" />}
            {!sortDirection && <ArrowUpDown className="h-3 w-3 opacity-40" />}
            {hasActiveFilter && <Filter className="h-3 w-3 text-primary" />}
          </div>
        </div>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-3" align="start">
        <div className="space-y-4">
          {/* Sort Section */}
          <div className="space-y-2">
            <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Sort</h4>
            <div className="flex gap-2">
              <Button
                variant={sortDirection === 'asc' ? 'default' : 'outline'}
                size="sm"
                className="flex-1"
                onClick={() => handleSortClick('asc')}
              >
                <ArrowUp className="h-3 w-3 mr-1" />
                Asc
              </Button>
              <Button
                variant={sortDirection === 'desc' ? 'default' : 'outline'}
                size="sm"
                className="flex-1"
                onClick={() => handleSortClick('desc')}
              >
                <ArrowDown className="h-3 w-3 mr-1" />
                Desc
              </Button>
            </div>
          </div>

          {/* Filter Section */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Filter</h4>
              {hasActiveFilter && (
                <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={clearFilter}>
                  <X className="h-3 w-3 mr-1" />
                  Clear
                </Button>
              )}
            </div>

            {/* Text/Select Filter - Checkboxes */}
            {(filterType === 'text' || filterType === 'select') && uniqueValues.length > 0 && (
              <div className="max-h-48 overflow-y-auto space-y-2">
                {uniqueValues.map((value) => (
                  <div key={value} className="flex items-center space-x-2">
                    <Checkbox
                      id={`${columnKey}-${value}`}
                      checked={localFilter?.values?.includes(value) || false}
                      onCheckedChange={(checked) => handleCheckboxChange(value, checked as boolean)}
                    />
                    <label
                      htmlFor={`${columnKey}-${value}`}
                      className="text-sm leading-none cursor-pointer truncate"
                    >
                      {value || '(empty)'}
                    </label>
                  </div>
                ))}
              </div>
            )}

            {/* Long Text Filter - Text Search */}
            {filterType === 'longText' && (
              <Input
                placeholder="Search exact match..."
                value={localFilter?.searchText || ''}
                onChange={(e) => handleTextSearch(e.target.value)}
                className="h-8"
              />
            )}

            {/* Number Filter - Range Slider */}
            {filterType === 'number' && (
              <div className="space-y-3">
                <Slider
                  min={numberRange[0]}
                  max={numberRange[1]}
                  step={0.5}
                  value={localFilter?.range || numberRange}
                  onValueChange={handleRangeChange}
                />
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{localFilter?.range?.[0] ?? numberRange[0]}</span>
                  <span>{localFilter?.range?.[1] ?? numberRange[1]}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
};

export type { ColumnFilter, FilterType };
