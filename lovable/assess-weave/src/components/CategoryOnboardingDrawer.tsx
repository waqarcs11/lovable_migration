import { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Category, CategoryType, CATEGORY_TYPE_LABELS } from '@/hooks/useCategories';
import { Lightbulb, CheckCircle2, ArrowRight, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';

// Educational content per category type
const CATEGORY_EDUCATION: Record<CategoryType, {
  title: string;
  description: string;
  examples: string[];
  benefits: string[];
  helperText: string;
  nextAction: string;
}> = {
  data_domain: {
    title: 'What is a Data Domain?',
    description: 'Data Domains define how your organization thinks about data. They group related data, initiatives, and ownership so teams can align priorities, accountability, and outcomes.',
    examples: ['Customer', 'Finance', 'Product Analytics', 'Risk & Compliance', 'Marketing Performance'],
    benefits: [
      'Align initiatives to the right data owners',
      'See gaps and overlaps across teams',
      'Drive clearer accountability for data decisions',
    ],
    helperText: 'Name this domain based on how your organization talks about data, not how systems are built.',
    nextAction: 'Assign initiatives to this domain',
  },
  center_of_excellence: {
    title: 'What is a Center of Excellence?',
    description: 'Centers of Excellence (CoE) are specialized teams that establish best practices, standards, and governance across the organization.',
    examples: ['Data Engineering', 'Analytics', 'AI/ML', 'Data Governance', 'Cloud'],
    benefits: [
      'Standardize practices across teams',
      'Build reusable capabilities and patterns',
      'Accelerate skill development',
    ],
    helperText: 'Name this CoE based on the capability or discipline it serves, not specific projects.',
    nextAction: 'Link team members to this CoE',
  },
  information_category: {
    title: 'What is an Information Category?',
    description: 'Information Categories classify the type and sensitivity of data to ensure proper handling, compliance, and access controls.',
    examples: ['PII', 'Financial Records', 'Health Data', 'Public Data', 'Internal Only'],
    benefits: [
      'Ensure compliance with regulations',
      'Apply appropriate security controls',
      'Enable proper data classification',
    ],
    helperText: 'Name this category based on data sensitivity or regulatory requirements.',
    nextAction: 'Define handling rules for this category',
  },
  line_of_business: {
    title: 'What is a Line of Business?',
    description: 'Lines of Business represent the major operational or revenue-generating divisions of your organization.',
    examples: ['Retail Banking', 'Wealth Management', 'Commercial Lending', 'Insurance', 'Operations'],
    benefits: [
      'Align data initiatives to business outcomes',
      'Track investment across divisions',
      'Enable cross-functional prioritization',
    ],
    helperText: 'Name this based on how your organization structures P&L or major functions.',
    nextAction: 'Connect initiatives to this business line',
  },
  topic: {
    title: 'What is a Topic?',
    description: 'Topics are thematic tags that help organize and filter initiatives, playbooks, and capabilities across different dimensions.',
    examples: ['Data Quality', 'Self-Service', 'Automation', 'Compliance', 'Cost Optimization'],
    benefits: [
      'Find related work quickly',
      'Identify capability gaps',
      'Track investment by theme',
    ],
    helperText: 'Name this topic based on a strategic theme or capability area.',
    nextAction: 'Tag related initiatives with this topic',
  },
};

interface CategoryOnboardingDrawerProps {
  category: Category | null;
  categoryType: CategoryType;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (id: string, updates: Partial<Pick<Category, 'name' | 'description' | 'objective'>>) => Promise<boolean>;
  onNavigateToInitiatives?: () => void;
}

const CategoryOnboardingDrawer = ({
  category,
  categoryType,
  open,
  onOpenChange,
  onSave,
  onNavigateToInitiatives,
}: CategoryOnboardingDrawerProps) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [hasRenamed, setHasRenamed] = useState(false);

  const education = CATEGORY_EDUCATION[categoryType];
  const defaultName = `New ${CATEGORY_TYPE_LABELS[categoryType]}`;

  useEffect(() => {
    if (category) {
      setName(category.name);
      setDescription(category.description || '');
      setHasRenamed(category.name !== defaultName);
    }
  }, [category, defaultName]);

  const handleNameChange = (newName: string) => {
    setName(newName);
    if (newName.trim() && newName !== defaultName) {
      setHasRenamed(true);
    }
  };

  const handleSave = async () => {
    if (!category) return;

    setSaving(true);
    const success = await onSave(category.id, {
      name: name.trim(),
      description: description.trim() || null,
    });
    setSaving(false);

    if (success && onNavigateToInitiatives) {
      onNavigateToInitiatives();
    } else if (success) {
      onOpenChange(false);
    }
  };

  const handleDoLater = () => {
    if (category && name.trim() && name !== category.name) {
      // Auto-save if they've made changes
      onSave(category.id, {
        name: name.trim(),
        description: description.trim() || null,
      });
    }
    onOpenChange(false);
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-lg overflow-y-auto">
        <SheetHeader className="pb-4">
          <SheetTitle className="flex items-center gap-2">
            <Lightbulb className="h-5 w-5 text-primary" />
            {education.title}
          </SheetTitle>
        </SheetHeader>

        {/* Educational content */}
        <div className="space-y-6">
          {/* Description */}
          <p className="text-sm text-muted-foreground leading-relaxed">
            {education.description}
          </p>

          {/* Examples */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              Examples
            </p>
            <div className="flex flex-wrap gap-2">
              {education.examples.map((example) => (
                <span
                  key={example}
                  className="px-2.5 py-1 text-xs bg-muted rounded-md text-foreground"
                >
                  {example}
                </span>
              ))}
            </div>
          </div>

          {/* Benefits */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              When defined, you can
            </p>
            <ul className="space-y-1.5">
              {education.benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  {benefit}
                </li>
              ))}
            </ul>
          </div>

          {/* Divider */}
          <div className="border-t pt-6" />

          {/* Name field */}
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder={defaultName}
              className="text-base"
              autoFocus
            />
            <p className="text-xs text-muted-foreground">
              {education.helperText}
            </p>
          </div>

          {/* Progressive hint after renaming */}
          {hasRenamed && (
            <div className="bg-muted/50 border rounded-lg p-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <p className="text-sm text-muted-foreground">
                <span className="font-medium text-foreground">Next:</span> You'll connect initiatives and owners to this {CATEGORY_TYPE_LABELS[categoryType].toLowerCase()} to make it actionable.
              </p>
            </div>
          )}

          {/* Description field (shown after renaming) */}
          {hasRenamed && (
            <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add context about this domain..."
                rows={3}
              />
            </div>
          )}

          {/* Divider */}
          <div className="border-t pt-6" />

          {/* What this unlocks - disabled preview */}
          <div className="space-y-3">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
              What this unlocks
            </p>
            <ul className="space-y-2 opacity-50">
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-4 h-4 rounded border border-muted-foreground/30" />
                Initiative alignment by domain
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-4 h-4 rounded border border-muted-foreground/30" />
                Ownership and accountability views
              </li>
              <li className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-4 h-4 rounded border border-muted-foreground/30" />
                Domain-level insights and reporting
              </li>
            </ul>
          </div>

          {/* Actions */}
          <div className="pt-4 space-y-3">
            <Button
              onClick={handleSave}
              disabled={saving || !name.trim()}
              className="w-full"
              size="lg"
            >
              {education.nextAction}
              <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
            <button
              onClick={handleDoLater}
              className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors py-2"
            >
              <Clock className="h-3.5 w-3.5 inline mr-1.5" />
              I'll do this later
            </button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CategoryOnboardingDrawer;
