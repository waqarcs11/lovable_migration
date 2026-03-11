import { useState, useEffect } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { supabase } from '@/integrations/supabase/client';
import {
  AlertTriangle, ArrowRight, ChevronDown, ChevronUp,
  Database, Cpu, BarChart3, Brain, Server, Cloud,
  Layers, Globe, Shield, Workflow
} from 'lucide-react';

interface Initiative {
  id: string;
  title: string;
  description: string;
  businessChallengeTitle?: string;
  status: string;
}

interface CategoryDomain {
  id: string;
  name: string;
  description: string | null;
  objective: string | null;
}

interface PlatformSlideConfig {
  platformLabel?: string;       // e.g. "Data Platform", "AI Platform"
  platformType?: string;        // e.g. "data", "ai", "bi", "analytics"
  title?: string;
  subtitle?: string;
  categoryType?: string;        // which category_type to show as domains
}

interface PlatformSlideProps {
  primaryColor: string;
  config: PlatformSlideConfig;
}

const PLATFORM_ICONS: Record<string, typeof Database> = {
  data: Database,
  ai: Brain,
  bi: BarChart3,
  analytics: BarChart3,
  cloud: Cloud,
  infrastructure: Server,
  integration: Workflow,
  security: Shield,
  general: Layers,
};

const DOMAIN_ICONS = [Database, Layers, Shield, Globe, Server, Cloud, Cpu, Brain, BarChart3, Workflow];

function getDomainIcon(index: number) {
  const Icon = DOMAIN_ICONS[index % DOMAIN_ICONS.length];
  return <Icon className="h-5 w-5" />;
}

export function PlatformSlide({ primaryColor, config }: PlatformSlideProps) {
  const [activeTab, setActiveTab] = useState<'challenges' | 'target'>('challenges');
  const [challenges, setChallenges] = useState<Initiative[]>([]);
  const [domains, setDomains] = useState<CategoryDomain[]>([]);
  const [showAllChallenges, setShowAllChallenges] = useState(false);
  const [loading, setLoading] = useState(true);

  const platformLabel = config.platformLabel || 'Data Platform';
  const platformType = config.platformType || 'data';
  const title = config.title || `Modern ${platformLabel}`;
  const subtitle = config.subtitle || 'AI only works when your data is unified, trusted, and ready for action.';
  const categoryType = config.categoryType || 'data_domain';

  const PlatformIcon = PLATFORM_ICONS[platformType] || PLATFORM_ICONS.general;

  useEffect(() => {
    fetchData();
  }, [categoryType]);

  const fetchData = async () => {
    try {
      // Fetch initiatives that have business challenges (for the challenges panel)
      const { data: initiatives } = await supabase
        .from('initiatives')
        .select('*')
        .neq('status', 'archived')
        .neq('status', 'completed')
        .order('business_challenge', { ascending: false });

      setChallenges(
        (initiatives || []).map(i => ({
          id: i.id,
          title: i.title,
          description: i.description,
          businessChallengeTitle: i.business_challenge_title || i.title,
          status: i.status,
        }))
      );

      // Fetch categories of the specified type for the domains panel
      const { data: cats } = await supabase
        .from('categories')
        .select('id, name, description, objective')
        .eq('category_type', categoryType as any)
        .order('sort_order')
        .order('name');

      setDomains((cats || []) as CategoryDomain[]);
    } catch (error) {
      console.error('Error fetching platform slide data:', error);
    } finally {
      setLoading(false);
    }
  };

  const visibleChallenges = showAllChallenges ? challenges : challenges.slice(0, 5);
  const hiddenCount = challenges.length - 5;

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center text-muted-foreground">
        <p>Loading platform data...</p>
      </div>
    );
  }

  return (
    <div className="min-h-full p-8 md:p-12 lg:p-16">
      {/* Badge */}
      <Badge
        className="mb-6 text-sm font-semibold px-4 py-1.5"
        style={{
          backgroundColor: `${primaryColor}20`,
          color: primaryColor,
          borderColor: primaryColor,
        }}
        variant="outline"
      >
        THE FOUNDATION
      </Badge>

      {/* Title */}
      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight text-foreground">
        {title.split(platformLabel)[0]}
        <span style={{ color: primaryColor }}>{platformLabel}</span>
        {title.split(platformLabel)[1] || ''}
      </h1>

      <p className="text-lg md:text-xl max-w-4xl mb-10 text-muted-foreground">
        {subtitle}
      </p>

      {/* Two-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Left: Challenges / Target State */}
        <div>
          {/* Tab Toggle */}
          <div className="flex items-center gap-1 mb-6">
            <button
              onClick={() => setActiveTab('challenges')}
              className={`px-5 py-2 rounded-full text-sm font-semibold tracking-wide uppercase transition-all ${
                activeTab === 'challenges' ? 'text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
              style={activeTab === 'challenges' ? { backgroundColor: primaryColor } : {}}
            >
              Current Challenges
            </button>
            <button
              onClick={() => setActiveTab('target')}
              className={`px-5 py-2 rounded-full text-sm font-semibold tracking-wide uppercase transition-all ${
                activeTab === 'target' ? 'text-white' : 'text-muted-foreground hover:text-foreground'
              }`}
              style={activeTab === 'target' ? { backgroundColor: primaryColor } : {}}
            >
              Target State
            </button>
          </div>

          {/* Content */}
          <Card className="border border-border">
            <CardContent className="p-6">
              {activeTab === 'challenges' && (
                <div className="space-y-4">
                  {visibleChallenges.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      No challenges found. Add initiatives with business challenges to populate this view.
                    </p>
                  ) : (
                    visibleChallenges.map((challenge) => (
                      <div key={challenge.id} className="flex items-start gap-3">
                        <AlertTriangle
                          className="h-5 w-5 mt-0.5 flex-shrink-0"
                          style={{ color: '#d97706' }}
                        />
                        <span className="text-sm text-foreground leading-relaxed">
                          {challenge.businessChallengeTitle}
                        </span>
                      </div>
                    ))
                  )}

                  {!showAllChallenges && hiddenCount > 0 && (
                    <button
                      onClick={() => setShowAllChallenges(true)}
                      className="flex items-center gap-1 text-sm font-medium pt-2"
                      style={{ color: primaryColor }}
                    >
                      <ChevronDown className="h-4 w-4" />
                      Show {hiddenCount} more
                    </button>
                  )}

                  {showAllChallenges && challenges.length > 5 && (
                    <button
                      onClick={() => setShowAllChallenges(false)}
                      className="flex items-center gap-1 text-sm font-medium pt-2"
                      style={{ color: primaryColor }}
                    >
                      <ChevronUp className="h-4 w-4" />
                      Show less
                    </button>
                  )}
                </div>
              )}

              {activeTab === 'target' && (
                <div className="space-y-4">
                  {challenges.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-4 text-center">
                      No target state items defined yet.
                    </p>
                  ) : (
                    challenges.slice(0, 8).map((challenge) => (
                      <div key={challenge.id} className="flex items-start gap-3">
                        <ArrowRight
                          className="h-5 w-5 mt-0.5 flex-shrink-0"
                          style={{ color: primaryColor }}
                        />
                        <span className="text-sm text-foreground leading-relaxed">
                          {challenge.title}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right: Core Domains */}
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-6">
            CORE {categoryType.replace(/_/g, ' ').toUpperCase()}S
          </div>

          <div className="space-y-3">
            {domains.length === 0 ? (
              <Card className="border border-border">
                <CardContent className="p-6 text-center text-muted-foreground text-sm">
                  No {categoryType.replace(/_/g, ' ')}s configured. Add them in Organization settings.
                </CardContent>
              </Card>
            ) : (
              domains.map((domain, index) => (
                <Card
                  key={domain.id}
                  className="border border-border transition-all hover:shadow-md"
                >
                  <CardContent className="p-4 flex items-center gap-4">
                    <div
                      className="p-2.5 rounded-lg flex-shrink-0"
                      style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                    >
                      {getDomainIcon(index)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-foreground">{domain.name}</h4>
                      {(domain.description || domain.objective) && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          {domain.objective || domain.description}
                        </p>
                      )}
                    </div>
                    <div
                      className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: `${primaryColor}40` }}
                    />
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
