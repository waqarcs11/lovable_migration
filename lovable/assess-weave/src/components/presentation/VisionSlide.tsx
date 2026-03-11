import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  Building2, TrendingUp, Target, Lightbulb, BarChart3, Cpu,
  ChevronUp, ChevronDown
} from 'lucide-react';

interface Initiative {
  id: string;
  title: string;
  description: string;
  businessChallengeTitle?: string;
  status: string;
  scope?: string;
  is_strategic?: boolean;
  team?: string;
}

interface LOBWithInitiatives {
  id: string;
  name: string;
  description?: string;
  initiatives: Initiative[];
}

interface VisionSlideProps {
  lobsWithInitiatives: LOBWithInitiatives[];
  allStrategicInitiatives: Initiative[];
  primaryColor: string;
  config: {
    title?: string;
    highlight?: string;
    subtitle?: string;
    filterMode?: 'lob' | 'strategic';
    viewMode?: 'initiative' | 'challenge' | 'solution';
  };
}

const getLobIcon = (index: number) => {
  const icons = [Building2, TrendingUp, Target, BarChart3, Cpu, Lightbulb];
  const Icon = icons[index % icons.length];
  return <Icon className="h-5 w-5" />;
};

export function VisionSlide({ lobsWithInitiatives, allStrategicInitiatives, primaryColor, config }: VisionSlideProps) {
  const [expandedLobs, setExpandedLobs] = useState<Record<string, boolean>>({});
  const [slideFilterMode, setSlideFilterMode] = useState<'lob' | 'strategic'>(config.filterMode || 'lob');
  const viewMode = config.viewMode || 'initiative';

  const visionTitle = config.title || 'From Data-Driven to';
  const visionHighlight = config.highlight || 'AI-Augmented Decisions';
  const visionSubtitle = config.subtitle || 'A strategy that supports reducing losses, accelerating insights, providing executive clarity, and supporting growth.';

  const toggleLob = (lobId: string) => {
    setExpandedLobs(prev => ({ ...prev, [lobId]: !prev[lobId] }));
  };

  const getViewLabel = (initiative: Initiative) => {
    switch (viewMode) {
      case 'solution': return initiative.title;
      case 'challenge': return initiative.businessChallengeTitle || initiative.title;
      default: return initiative.title;
    }
  };

  return (
    <div className="min-h-full p-8 md:p-12 lg:p-16">
      <Badge
        className="mb-6 text-sm font-semibold px-4 py-1.5"
        style={{
          backgroundColor: `${primaryColor}20`,
          color: primaryColor,
          borderColor: primaryColor
        }}
        variant="outline"
      >
        THE VISION
      </Badge>

      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight text-foreground">
        {visionTitle}{' '}
        <span style={{ color: primaryColor }}>{visionHighlight}</span>
      </h1>

      <p className="text-lg md:text-xl max-w-4xl mb-10 text-muted-foreground">
        {visionSubtitle}
      </p>

      <div className="flex items-center justify-between mb-6">
        <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
          {slideFilterMode === 'strategic'
            ? 'STRATEGIC INITIATIVES — KEY GROWTH PRIORITIES'
            : 'LINES OF BUSINESS — CLICK TO EXPLORE INITIATIVES'}
        </div>

        <div className="flex rounded-full p-1 bg-muted">
          <button
            onClick={() => setSlideFilterMode('lob')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              slideFilterMode === 'lob' ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            Line of Business
          </button>
          <button
            onClick={() => setSlideFilterMode('strategic')}
            className={`px-4 py-1.5 rounded-full text-sm font-medium transition-all ${
              slideFilterMode === 'strategic' ? 'text-white' : 'text-muted-foreground hover:text-foreground'
            }`}
            style={slideFilterMode === 'strategic' ? { backgroundColor: primaryColor } : {}}
          >
            Strategic
          </button>
        </div>
      </div>

      {slideFilterMode === 'lob' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {lobsWithInitiatives.map((lob, index) => (
            <Card
              key={lob.id}
              className="transition-all duration-200 hover:shadow-lg"
              style={{ borderTopColor: primaryColor, borderTopWidth: '3px' }}
            >
              <Collapsible open={expandedLobs[lob.id]} onOpenChange={() => toggleLob(lob.id)}>
                <CollapsibleTrigger asChild>
                  <CardContent className="p-4 cursor-pointer">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-3">
                        <div
                          className="p-2 rounded-lg mt-0.5"
                          style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                        >
                          {getLobIcon(index)}
                        </div>
                        <div>
                          <h3 className="font-semibold text-base leading-tight text-card-foreground">{lob.name}</h3>
                          {lob.description && (
                            <p className="text-xs mt-1 text-muted-foreground">{lob.description}</p>
                          )}
                        </div>
                      </div>
                      {expandedLobs[lob.id] ? (
                        <ChevronUp className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                      )}
                    </div>
                  </CardContent>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-4 pb-4 border-t border-border">
                    <div className="pt-3">
                      <div
                        className="text-xs font-semibold mb-2 uppercase tracking-wide"
                        style={{ color: primaryColor }}
                      >
                        Key {viewMode === 'challenge' ? 'Challenges' : viewMode === 'solution' ? 'Solutions' : 'Initiatives'}
                      </div>
                      {lob.initiatives.length > 0 ? (
                        <ul className="space-y-1.5">
                          {lob.initiatives.map(initiative => (
                            <li key={initiative.id} className="flex items-start gap-2 text-sm text-card-foreground">
                              <span style={{ color: primaryColor }} className="mt-1.5">•</span>
                              <span>{getViewLabel(initiative)}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-muted-foreground">No initiatives assigned</p>
                      )}
                    </div>
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </Card>
          ))}
        </div>
      )}

      {slideFilterMode === 'strategic' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {allStrategicInitiatives.length > 0 ? (
            allStrategicInitiatives.map((initiative, index) => (
              <Card
                key={initiative.id}
                className="transition-all duration-200 hover:shadow-lg"
                style={{ borderTopColor: primaryColor, borderTopWidth: '3px' }}
              >
                <CardContent className="p-6">
                  <div
                    className="p-3 rounded-lg w-fit mb-4"
                    style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                  >
                    {getLobIcon(index)}
                  </div>
                  <h3 className="font-bold text-xl mb-4 text-card-foreground">{initiative.title}</h3>
                  {initiative.businessChallengeTitle && (
                    <div className="mb-4">
                      <div className="text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: primaryColor }}>
                        Challenge
                      </div>
                      <p className="text-sm text-muted-foreground">{initiative.businessChallengeTitle}</p>
                    </div>
                  )}
                  {initiative.team && (
                    <div className="pt-4 border-t border-border">
                      <div className="text-xs font-semibold mb-1 uppercase tracking-wide" style={{ color: primaryColor }}>
                        Lead
                      </div>
                      <Badge variant="outline" style={{ borderColor: primaryColor, color: primaryColor }}>
                        {initiative.team}
                      </Badge>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full text-center py-12 text-muted-foreground">
              <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg">No strategic initiatives found</p>
              <p className="text-sm mt-1">Mark initiatives as strategic in the Initiatives page</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
