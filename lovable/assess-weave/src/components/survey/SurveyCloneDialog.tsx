import { useState } from 'react';
import { format } from 'date-fns';
import { CalendarIcon, Copy, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Survey } from '@/hooks/useSurveys';

interface SurveyCloneDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  survey: Survey;
  onClone: (data: { sourceId: string; title: string; surveyDate?: string }) => Promise<void>;
  isLoading: boolean;
}

export function SurveyCloneDialog({
  open,
  onOpenChange,
  survey,
  onClone,
  isLoading,
}: SurveyCloneDialogProps) {
  const [title, setTitle] = useState(`${survey.title} (Copy)`);
  const [surveyDate, setSurveyDate] = useState<Date | undefined>(undefined);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onClone({
      sourceId: survey.id,
      title: title.trim() || `${survey.title} (Copy)`,
      surveyDate: surveyDate ? format(surveyDate, 'yyyy-MM-dd') : undefined,
    });
    setTitle('');
    setSurveyDate(undefined);
  };

  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setTitle(`${survey.title} (Copy)`);
      setSurveyDate(undefined);
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Copy className="h-5 w-5" />
              Clone Survey
            </DialogTitle>
            <DialogDescription>
              Create a linked copy of "{survey.title}" with the same questions. The new survey will start as inactive.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="clone-title">Survey Title</Label>
              <Input
                id="clone-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter survey title"
                autoFocus
              />
            </div>
            <div className="space-y-2">
              <Label>Survey Date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !surveyDate && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {surveyDate ? format(surveyDate, 'PPP') : 'Pick a date for this run'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={surveyDate}
                    onSelect={setSurveyDate}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
              <p className="text-xs text-muted-foreground">
                Set a date to track this as a new iteration of the survey
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Copy className="h-4 w-4 mr-2" />
              )}
              Clone Survey
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
