import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { FileText, GitBranch, Tag, AlertTriangle, ArrowRight, Sparkles } from 'lucide-react';

const STEPS = [
  {
    icon: FileText,
    title: 'Canonical Metrics',
    description: 'A canonical metric is the single, agreed-upon definition of a business concept — like "Revenue" or "Customer Lifetime Value." It\'s the source of truth that everyone references.',
    example: 'Example: "Monthly Recurring Revenue (MRR)" — the canonical definition your whole org aligns on.',
  },
  {
    icon: GitBranch,
    title: 'Variants',
    description: 'A variant is a specific implementation of a canonical metric in a particular system with its own formula, grain, or time scope. Same meaning, different calculation.',
    example: 'Example: MRR in Salesforce (sum of monthly deal values) vs MRR in Stripe (subscription amount × active subs).',
  },
  {
    icon: Tag,
    title: 'Aliases',
    description: 'An alias is just another name for the same metric — no different logic, no different meaning. It\'s a label used in a specific tool or team.',
    example: 'Example: "MRR" might also be called "Recurring Rev" in Tableau or "月次収益" in the Japan team\'s dashboard.',
  },
  {
    icon: AlertTriangle,
    title: 'Overlaps & Reconciliation',
    description: 'When AI detects that two metrics might mean the same thing (or conflict), it surfaces them as overlaps. You review and decide: merge them, mark as distinct, or flag as competing.',
    example: 'Example: "Customer Churn Rate" and "Account Attrition %" — same concept? Different? You decide.',
  },
  {
    icon: Sparkles,
    title: 'Smart Import',
    description: 'Paste any text — meeting notes, spreadsheet data, documentation — and AI extracts metrics automatically. It identifies names, definitions, and potential overlaps with your existing glossary.',
    example: 'Try it: paste your team\'s KPI document and watch the magic happen.',
  },
];

const STORAGE_KEY = 'metrics_walkthrough_seen';

export function useMetricsWalkthrough() {
  const [open, setOpen] = useState(() => {
    try {
      return !localStorage.getItem(STORAGE_KEY);
    } catch {
      return true;
    }
  });

  const dismiss = () => {
    setOpen(false);
    try {
      localStorage.setItem(STORAGE_KEY, 'true');
    } catch {}
  };

  const reopen = () => setOpen(true);

  return { open, dismiss, reopen };
}

export function MetricsWalkthrough({ open, onDismiss }: { open: boolean; onDismiss: () => void }) {
  const [step, setStep] = useState(0);
  const current = STEPS[step];
  const Icon = current.icon;
  const isLast = step === STEPS.length - 1;

  const handleNext = () => {
    if (isLast) {
      onDismiss();
      setStep(0);
    } else {
      setStep(s => s + 1);
    }
  };

  const handleSkip = () => {
    onDismiss();
    setStep(0);
  };

  return (
    <Dialog open={open} onOpenChange={o => { if (!o) handleSkip(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm text-muted-foreground font-normal">
            Getting Started with Metrics Glossary
            <span className="ml-auto text-xs">{step + 1} of {STEPS.length}</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">{current.title}</h3>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed">
            {current.description}
          </p>

          <div className="bg-muted/50 rounded-lg p-3 text-xs text-muted-foreground italic border border-border">
            {current.example}
          </div>

          {/* Progress dots */}
          <div className="flex items-center justify-center gap-1.5 pt-2">
            {STEPS.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all ${
                  i === step ? 'w-6 bg-primary' : 'w-1.5 bg-muted-foreground/30'
                }`}
              />
            ))}
          </div>
        </div>

        <DialogFooter className="flex-row justify-between sm:justify-between">
          <Button variant="ghost" size="sm" onClick={handleSkip} className="text-muted-foreground">
            Skip
          </Button>
          <Button onClick={handleNext} size="sm">
            {isLast ? 'Get Started' : (
              <>
                Next
                <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
