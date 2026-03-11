import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Users, Zap, Mail } from 'lucide-react';
import { GatedFeature, DismissReason, useFeatureGating } from '@/hooks/useFeatureGating';
import { useSubscription, PLANS } from '@/hooks/useSubscription';

interface FeatureGateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature: GatedFeature;
  actionDescription: string; // e.g., "assigning a second owner" or "filtering by team"
}

export const FeatureGateModal: React.FC<FeatureGateModalProps> = ({
  open,
  onOpenChange,
  feature,
  actionDescription,
}) => {
  const { createCheckout, checkingOut } = useSubscription();
  const { 
    recordDismissal, 
    shouldShowFeedbackPrompt,
    getFeatureState 
  } = useFeatureGating();
  
  const [feedbackReason, setFeedbackReason] = useState<DismissReason | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const plan = PLANS.team;
  const state = getFeatureState(feature);
  const shouldAskFeedback = shouldShowFeedbackPrompt(feature);

  const getTitle = () => {
    switch (feature) {
      case 'status_view':
        return "You're setting this up for a team";
      case 'team_view':
        return "You're organizing by team";
      default:
        return "Unlock this feature";
    }
  };

  const getDescription = () => {
    switch (feature) {
      case 'status_view':
        return "Team plans unlock shared status tracking, workflow customization, and cross-team visibility.";
      case 'team_view':
        return "Team plans unlock ownership views, team filtering, and the ability to share insights across collaborators.";
      default:
        return "Upgrade to unlock this feature and more.";
    }
  };

  const handleUpgrade = async () => {
    if (plan.monthlyPriceId) {
      await createCheckout(plan.monthlyPriceId);
      onOpenChange(false);
    }
  };

  const handleDismiss = () => {
    if (shouldAskFeedback && !showFeedback) {
      // Show feedback form on 2nd dismissal
      setShowFeedback(true);
    } else {
      recordDismissal(feature, feedbackReason || undefined);
      onOpenChange(false);
      setShowFeedback(false);
      setFeedbackReason(null);
    }
  };

  const handleFeedbackSubmit = () => {
    recordDismissal(feature, feedbackReason || undefined);
    onOpenChange(false);
    setShowFeedback(false);
    setFeedbackReason(null);
  };

  // Feedback prompt view
  if (showFeedback) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="text-center pb-2">
            <DialogTitle className="text-lg">Quick check — what stopped you?</DialogTitle>
          </DialogHeader>
          
          <RadioGroup 
            value={feedbackReason || ''} 
            onValueChange={(v) => setFeedbackReason(v as DismissReason)}
            className="space-y-2"
          >
            <div className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="too_early" id="too_early" />
              <Label htmlFor="too_early" className="cursor-pointer flex-1">Too early</Label>
            </div>
            <div className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="just_exploring" id="just_exploring" />
              <Label htmlFor="just_exploring" className="cursor-pointer flex-1">Just exploring</Label>
            </div>
            <div className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="no_need" id="no_need" />
              <Label htmlFor="no_need" className="cursor-pointer flex-1">Don't need team features</Label>
            </div>
            <div className="flex items-center space-x-2 p-2 rounded-md hover:bg-muted/50 cursor-pointer">
              <RadioGroupItem value="pricing_unclear" id="pricing_unclear" />
              <Label htmlFor="pricing_unclear" className="cursor-pointer flex-1">Pricing unclear</Label>
            </div>
          </RadioGroup>

          <DialogFooter className="pt-4">
            <Button 
              onClick={handleFeedbackSubmit}
              className="w-full"
              disabled={!feedbackReason}
            >
              Continue
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  // Main upgrade prompt
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center pb-4">
          <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-4">
            <Users className="h-7 w-7 text-primary" />
          </div>
          <DialogTitle className="text-xl">{getTitle()}</DialogTitle>
          <DialogDescription className="text-base mt-2">
            {getDescription()}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Pricing - subtle, not dramatic */}
          <div className="text-center p-4 rounded-lg bg-muted/30 border border-border/50">
            <div className="flex items-baseline justify-center gap-1">
              <span className="text-2xl font-semibold">${plan.monthlyPrice}</span>
              <span className="text-muted-foreground text-sm">/month per user</span>
            </div>
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-2 pt-2">
            <Button 
              size="lg" 
              className="w-full gap-2" 
              onClick={handleUpgrade}
              disabled={checkingOut || !plan.monthlyPriceId}
            >
              <Zap className="h-4 w-4" />
              {checkingOut ? 'Starting checkout...' : 'Continue with Team'}
            </Button>
            <Button 
              variant="ghost" 
              className="w-full text-muted-foreground" 
              onClick={handleDismiss}
            >
              Not now
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
