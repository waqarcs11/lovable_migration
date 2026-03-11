import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Calendar, History, ChevronDown, Eye, Github, Clock } from 'lucide-react';
import { format } from 'date-fns';
import type { AssessmentVersion } from '@/hooks/useAssessmentVersions';

interface AssessmentVersionTimelineProps {
  versions: AssessmentVersion[];
  selectedVersion: AssessmentVersion | null;
  onSelectVersion: (version: AssessmentVersion | null) => void;
  loading?: boolean;
}

export const AssessmentVersionTimeline = ({
  versions,
  selectedVersion,
  onSelectVersion,
  loading,
}: AssessmentVersionTimelineProps) => {
  const [open, setOpen] = useState(false);

  const handleSelectVersion = (version: AssessmentVersion | null) => {
    onSelectVersion(version);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <History className="h-4 w-4" />
          {selectedVersion ? (
            <>
              <span className="font-mono text-xs">{selectedVersion.version_tag}</span>
              <Badge variant="secondary" className="text-xs px-1.5">
                <Eye className="h-3 w-3 mr-1" />
                Viewing
              </Badge>
            </>
          ) : (
            <>
              History
              {versions.length > 0 && (
                <Badge variant="secondary" className="text-xs px-1.5">
                  {versions.length}
                </Badge>
              )}
            </>
          )}
          <ChevronDown className="h-3 w-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-3 border-b">
          <h4 className="font-semibold text-sm flex items-center gap-2">
            <History className="h-4 w-4" />
            Published Versions
          </h4>
          <p className="text-xs text-muted-foreground mt-1">
            Select a version to view historical assessment state
          </p>
        </div>

        {selectedVersion && (
          <>
            <div className="p-3 bg-muted/50">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2"
                onClick={() => handleSelectVersion(null)}
              >
                <Clock className="h-4 w-4" />
                Return to Current State
              </Button>
            </div>
            <Separator />
          </>
        )}

        <ScrollArea className="max-h-[300px]">
          {loading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Loading versions...
            </div>
          ) : versions.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No published versions yet.
              <br />
              <span className="text-xs">Click "Publish" to create your first version.</span>
            </div>
          ) : (
            <div className="p-2 space-y-1">
              {versions.map((version) => (
                <button
                  key={version.id}
                  onClick={() => handleSelectVersion(version)}
                  className={`w-full text-left p-3 rounded-md hover:bg-muted transition-colors ${
                    selectedVersion?.id === version.id ? 'bg-muted ring-1 ring-primary' : ''
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-xs">
                        {version.version_tag}
                      </Badge>
                      {version.commit_sha && (
                        <Github className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      v{version.version_number}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    {format(new Date(version.published_at), 'MMM dd, yyyy HH:mm')}
                  </div>
                  {version.notes && (
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                      {version.notes}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </PopoverContent>
    </Popover>
  );
};
