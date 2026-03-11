import { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { supabase } from '@/integrations/supabase/client';
import {
  Layers, TrendingUp, Cpu, BarChart3, Zap, DollarSign,
  Users, Radio, Activity, ChevronDown, ChevronUp, Plus, X,
  Rocket, Brain, Settings
} from 'lucide-react';

interface RoadmapCategory {
  id: string;
  name: string;
  description: string | null;
  initiativeCount: number;
  initiatives: { id: string; title: string; status: string }[];
}

interface ValueItem {
  id: string;
  text: string;
}

interface RoadmapSlideConfig {
  title?: string;
  highlight?: string;
  subtitle?: string;
  categoryType?: string; // which category_type to use for roadmap buckets
  metrics?: string[];    // user-defined success metrics (stored in config)
}

interface RoadmapSlideProps {
  primaryColor: string;
  config: RoadmapSlideConfig;
  onUpdateConfig?: (config: Record<string, any>) => void;
}

const CATEGORY_ICONS = [Layers, TrendingUp, BarChart3, Cpu, Brain, Rocket, Settings, Activity];
const VALUE_ICONS = [Zap, DollarSign, Users, Radio, Activity, TrendingUp, Layers, BarChart3];

function getCategoryIcon(index: number) {
  const Icon = CATEGORY_ICONS[index % CATEGORY_ICONS.length];
  return <Icon className="h-5 w-5" />;
}

function getValueIcon(index: number) {
  const Icon = VALUE_ICONS[index % VALUE_ICONS.length];
  return <Icon className="h-5 w-5" />;
}

export function RoadmapSlide({ primaryColor, config, onUpdateConfig }: RoadmapSlideProps) {
  const [categories, setCategories] = useState<RoadmapCategory[]>([]);
  const [valueItems, setValueItems] = useState<ValueItem[]>([]);
  const [metrics, setMetrics] = useState<string[]>(config.metrics || []);
  const [newMetric, setNewMetric] = useState('');
  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);

  const title = config.title || 'Delivering';
  const highlight = config.highlight || 'Value';
  const subtitle = config.subtitle || 'Experiment → Learn → Improve. Stay simple and lean while the tools mature.';
  const categoryType = config.categoryType || 'topic';

  useEffect(() => {
    fetchData();
  }, [categoryType]);

  const fetchData = async () => {
    try {
      // Fetch categories of the specified type
      const { data: cats } = await supabase
        .from('categories')
        .select('id, name, description')
        .eq('category_type', categoryType as any)
        .order('sort_order')
        .order('name');

      // Fetch all non-archived initiatives
      const { data: initiatives } = await supabase
        .from('initiatives')
        .select('id, title, status, benefit_text')
        .neq('status', 'archived');

      // Fetch initiative-category junction
      const { data: junctions } = await supabase
        .from('initiative_categories')
        .select('initiative_id, category_id');

      // Also fetch initiative-topic junction
      const { data: topicJunctions } = await supabase
        .from('initiative_topics')
        .select('initiative_id, topic_id');

      // Build category → initiative map
      const catMap = new Map<string, RoadmapCategory>();
      (cats || []).forEach(cat => {
        catMap.set(cat.id, {
          id: cat.id,
          name: cat.name,
          description: cat.description,
          initiativeCount: 0,
          initiatives: [],
        });
      });

      // Link initiatives to categories
      const allJunctions = [
        ...(junctions || []).map(j => ({ initiative_id: j.initiative_id, category_id: j.category_id })),
        ...(topicJunctions || []).map(j => ({ initiative_id: j.initiative_id, category_id: j.topic_id })),
      ];

      allJunctions.forEach(j => {
        const cat = catMap.get(j.category_id);
        const init = (initiatives || []).find(i => i.id === j.initiative_id);
        if (cat && init) {
          // Avoid duplicates
          if (!cat.initiatives.find(i => i.id === init.id)) {
            cat.initiatives.push({ id: init.id, title: init.title, status: init.status });
            cat.initiativeCount++;
          }
        }
      });

      setCategories(Array.from(catMap.values()));

      // Value Delivered: unique benefit_text entries from strategic / active initiatives
      const benefits: ValueItem[] = [];
      const seenTexts = new Set<string>();
      (initiatives || []).forEach(i => {
        const text = (i as any).benefit_text;
        if (text && text.trim() && !seenTexts.has(text.trim())) {
          seenTexts.add(text.trim());
          benefits.push({ id: i.id, text: text.trim() });
        }
      });
      setValueItems(benefits);
    } catch (error) {
      console.error('Error fetching roadmap data:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleCategory = (catId: string) => {
    setExpandedCategories(prev => ({ ...prev, [catId]: !prev[catId] }));
  };

  const addMetric = () => {
    if (!newMetric.trim()) return;
    const updated = [...metrics, newMetric.trim()];
    setMetrics(updated);
    setNewMetric('');
    onUpdateConfig?.({ ...config, metrics: updated });
  };

  const removeMetric = (index: number) => {
    const updated = metrics.filter((_, i) => i !== index);
    setMetrics(updated);
    onUpdateConfig?.({ ...config, metrics: updated });
  };

  if (loading) {
    return (
      <div className="min-h-full flex items-center justify-center text-muted-foreground">
        <p>Loading roadmap data...</p>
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
        THE ROADMAP
      </Badge>

      {/* Title */}
      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-4 tracking-tight text-foreground">
        {title}{' '}
        <span style={{ color: primaryColor }}>{highlight}</span>
      </h1>

      <p className="text-lg md:text-xl max-w-4xl mb-10 text-muted-foreground">
        {subtitle}
      </p>

      {/* Three-column layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Column 1: Roadmap Categories */}
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-6">
            {new Date().getFullYear()} ROADMAP
          </div>

          <div className="space-y-3">
            {categories.length === 0 ? (
              <Card className="border border-border">
                <CardContent className="p-6 text-center text-muted-foreground text-sm">
                  No categories configured. Add them in Organization settings.
                </CardContent>
              </Card>
            ) : (
              categories.map((cat, index) => {
                const isLast = index === categories.length - 1;
                return (
                  <Card
                    key={cat.id}
                    className="border border-border transition-all hover:shadow-md"
                    style={isLast ? { borderTopColor: primaryColor, borderTopWidth: '3px' } : {}}
                  >
                    <Collapsible
                      open={expandedCategories[cat.id]}
                      onOpenChange={() => toggleCategory(cat.id)}
                    >
                      <CollapsibleTrigger asChild>
                        <CardContent className="p-4 flex items-center gap-4 cursor-pointer">
                          <div
                            className="p-2.5 rounded-lg flex-shrink-0"
                            style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                          >
                            {getCategoryIcon(index)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-sm text-foreground">{cat.name}</h4>
                            <p className="text-xs text-muted-foreground">
                              {cat.initiativeCount > 0
                                ? `${cat.initiativeCount} initiative${cat.initiativeCount !== 1 ? 's' : ''}`
                                : 'Click to explore'}
                            </p>
                          </div>
                          {expandedCategories[cat.id] ? (
                            <ChevronUp className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          ) : (
                            <ChevronDown className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          )}
                        </CardContent>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <div className="px-4 pb-4 border-t border-border">
                          <div className="pt-3 space-y-2">
                            {cat.initiatives.length > 0 ? (
                              cat.initiatives.map(init => (
                                <div key={init.id} className="flex items-start gap-2 text-sm text-foreground">
                                  <span style={{ color: primaryColor }} className="mt-1">•</span>
                                  <span>{init.title}</span>
                                </div>
                              ))
                            ) : (
                              <p className="text-xs text-muted-foreground">No initiatives linked</p>
                            )}
                          </div>
                        </div>
                      </CollapsibleContent>
                    </Collapsible>
                  </Card>
                );
              })
            )}
          </div>
        </div>

        {/* Column 2: Value Delivered */}
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-6">
            VALUE DELIVERED
          </div>

          <Card className="border border-border">
            <CardContent className="p-6">
              {valueItems.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No benefit statements found. Add benefit text to initiatives to populate this column.
                </p>
              ) : (
                <div className="space-y-5">
                  {valueItems.map((item, index) => (
                    <div key={item.id} className="flex items-start gap-3">
                      <div
                        className="p-2 rounded-lg flex-shrink-0"
                        style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                      >
                        {getValueIcon(index)}
                      </div>
                      <span className="text-sm text-foreground leading-relaxed pt-1.5">
                        {item.text}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Column 3: Success Metrics */}
        <div>
          <div className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-6">
            SUCCESS METRICS
          </div>

          <div className="space-y-3">
            {metrics.map((metric, index) => (
              <Card key={index} className="border border-border">
                <CardContent className="p-4 flex items-center justify-between gap-3">
                  <span className="text-sm text-foreground">{metric}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 flex-shrink-0"
                    onClick={() => removeMetric(index)}
                  >
                    <X className="h-3 w-3 text-muted-foreground" />
                  </Button>
                </CardContent>
              </Card>
            ))}

            {/* Add metric input */}
            <Card className="border border-dashed border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-2">
                  <Input
                    placeholder="Add metric"
                    value={newMetric}
                    onChange={e => setNewMetric(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addMetric()}
                    className="h-8 text-sm"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={addMetric}
                    disabled={!newMetric.trim()}
                    className="flex-shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
