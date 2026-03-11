import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Sparkles, Zap, Mail, Building2 } from 'lucide-react';
import { useSubscription, PLANS } from '@/hooks/useSubscription';

interface UpgradeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  feature?: string;
  requiredPlan?: 'team' | 'professional' | 'enterprise';
}

export const UpgradeDialog = ({
  open,
  onOpenChange,
  feature = 'this feature',
  requiredPlan = 'professional',
}: UpgradeDialogProps) => {
  const { createCheckout, checkingOut } = useSubscription();
  const plan = PLANS[requiredPlan];
  const isEnterprise = requiredPlan === 'enterprise';

  const handleUpgrade = async () => {
    if (plan.monthlyPriceId) {
      await createCheckout(plan.monthlyPriceId);
      onOpenChange(false);
    }
  };

  const handleContactSales = () => {
    window.open('mailto:sales@datatoolspro.com?subject=Enterprise%20Inquiry&body=I%20am%20interested%20in%20the%20Enterprise%20plan%20for%20my%20organization.', '_blank');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="text-center pb-4">
          <div className="mx-auto w-14 h-14 rounded-full bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center mb-4">
            {isEnterprise ? (
              <Building2 className="h-7 w-7 text-primary" />
            ) : (
              <Sparkles className="h-7 w-7 text-primary" />
            )}
          </div>
          <DialogTitle className="text-xl">
            {isEnterprise ? 'Enterprise Feature' : `Upgrade to ${plan.name}`}
          </DialogTitle>
          <DialogDescription className="text-base">
            {isEnterprise 
              ? `${feature} requires an Enterprise plan`
              : `Unlock ${feature} and more powerful features`
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Pricing - only show for non-Enterprise */}
          {!isEnterprise && (
            <div className="text-center p-4 rounded-lg bg-muted/50 border">
              <div className="flex items-baseline justify-center gap-1">
                <span className="text-3xl font-bold">${plan.monthlyPrice}</span>
                <span className="text-muted-foreground">/month</span>
              </div>
              {plan.pricePerUser && (
                <p className="text-sm text-muted-foreground mt-1">per user</p>
              )}
            </div>
          )}

          {/* Enterprise description */}
          {isEnterprise && (
            <div className="text-center p-4 rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20">
              <p className="text-sm text-muted-foreground">
                Enterprise plans include custom pricing, dedicated support, SSO, and advanced features tailored to your organization.
              </p>
            </div>
          )}

          {/* Features */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground">What's included:</p>
            <ul className="space-y-2">
              {plan.features.map((feature, index) => (
                <li key={index} className="flex items-center gap-2 text-sm">
                  <Check className="h-4 w-4 text-primary shrink-0" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* CTA */}
          <div className="flex flex-col gap-2 pt-4">
            {isEnterprise ? (
              <Button 
                size="lg" 
                className="w-full gap-2" 
                onClick={handleContactSales}
              >
                <Mail className="h-4 w-4" />
                Contact Sales
              </Button>
            ) : (
              <Button 
                size="lg" 
                className="w-full gap-2" 
                onClick={handleUpgrade}
                disabled={checkingOut || !plan.monthlyPriceId}
              >
                <Zap className="h-4 w-4" />
                {checkingOut ? 'Starting checkout...' : `Upgrade to ${plan.name}`}
              </Button>
            )}
            <Button 
              variant="ghost" 
              className="w-full" 
              onClick={() => onOpenChange(false)}
            >
              Maybe later
            </Button>
          </div>

          {/* Trust badge */}
          <p className="text-xs text-center text-muted-foreground">
            {isEnterprise 
              ? 'Our team will work with you to create a custom plan.'
              : 'Cancel anytime. No long-term commitment required.'
            }
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};
