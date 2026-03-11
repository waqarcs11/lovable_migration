import { useState } from 'react';
import { Check, Zap, Users, Briefcase, Building2, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { useSubscription, PLANS } from '@/hooks/useSubscription';

const planIcons = {
  free: Zap,
  team: Users,
  professional: Briefcase,
  enterprise: Building2,
};

export function PricingCards() {
  const { subscription, checkingOut, createCheckout, openCustomerPortal, loading } = useSubscription();
  const [isAnnual, setIsAnnual] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  const currentPlanOrder = ['free', 'team', 'professional', 'enterprise'];
  const currentPlanIndex = currentPlanOrder.indexOf(subscription.plan);

  const formatPrice = (plan: typeof PLANS[keyof typeof PLANS]) => {
    if ('contactSales' in plan && plan.contactSales) {
      return null;
    }
    const price = isAnnual ? plan.annualPrice : plan.monthlyPrice;
    if (price === 0) return { amount: '0', period: '' };
    
    if (isAnnual) {
      return { 
        amount: (plan.annualPrice / 12).toFixed(2), 
        period: '/mo',
        suffix: plan.pricePerUser ? ' per user' : '',
        billed: 'Billed annually'
      };
    }
    return { 
      amount: plan.monthlyPrice.toFixed(2), 
      period: '/mo',
      suffix: plan.pricePerUser ? ' per user' : ''
    };
  };

  return (
    <div className="space-y-8">
      {/* Billing Toggle */}
      <div className="flex items-center justify-center gap-4">
        <Label htmlFor="billing-toggle" className={cn(!isAnnual && 'text-foreground font-medium', isAnnual && 'text-muted-foreground')}>
          Monthly
        </Label>
        <Switch
          id="billing-toggle"
          checked={isAnnual}
          onCheckedChange={setIsAnnual}
        />
        <Label htmlFor="billing-toggle" className={cn(isAnnual && 'text-foreground font-medium', !isAnnual && 'text-muted-foreground')}>
          Annual
        </Label>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {Object.entries(PLANS).map(([key, plan]) => {
          const planKey = key as keyof typeof PLANS;
          const isCurrentPlan = subscription.plan === planKey;
          const planIndex = currentPlanOrder.indexOf(planKey);
          const isUpgrade = planIndex > currentPlanIndex;
          const isDowngrade = planIndex < currentPlanIndex && planKey !== 'free';
          const Icon = planIcons[planKey];
          const isPro = 'popular' in plan && plan.popular;
          const isEnterprise = 'contactSales' in plan && plan.contactSales;
          const priceInfo = formatPrice(plan);
          const priceId = isAnnual ? plan.annualPriceId : plan.monthlyPriceId;

          return (
            <Card 
              key={planKey}
              className={cn(
                'relative flex flex-col transition-all hover:shadow-lg',
                isCurrentPlan && 'border-primary ring-2 ring-primary/20',
                isPro && !isCurrentPlan && 'border-primary/50'
              )}
            >
              {isPro && !isCurrentPlan && (
                <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground">
                  Most Popular
                </Badge>
              )}
              {isCurrentPlan && (
                <Badge className="absolute -top-2 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground">
                  Your Plan
                </Badge>
              )}
              
              <CardHeader className="text-center pb-2">
                <div className="mx-auto mb-2 p-2 bg-primary/10 rounded-full w-fit">
                  <Icon className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-xl">{plan.name}</CardTitle>
                <CardDescription className="min-h-[60px] flex flex-col items-center justify-center">
                  {isEnterprise ? (
                    <span className="text-2xl font-bold text-foreground">Custom Pricing</span>
                  ) : priceInfo && priceInfo.amount !== '0' ? (
                    <>
                      <div>
                        <span className="text-3xl font-bold text-foreground">
                          ${priceInfo.amount}
                        </span>
                        <span className="text-muted-foreground">{priceInfo.period}</span>
                        {priceInfo.suffix && (
                          <span className="text-muted-foreground text-sm">{priceInfo.suffix}</span>
                        )}
                      </div>
                      {priceInfo.billed && (
                        <span className="text-xs text-muted-foreground mt-1">{priceInfo.billed}</span>
                      )}
                    </>
                  ) : (
                    <span className="text-3xl font-bold text-foreground">Free</span>
                  )}
                </CardDescription>
              </CardHeader>

              <CardContent className="flex-1">
                <ul className="space-y-2">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <Check className="h-4 w-4 text-primary mt-0.5 shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                {isEnterprise ? (
                  <Button 
                    variant="outline" 
                    className="w-full gap-2"
                    onClick={() => window.open('mailto:sales@datatoolspro.com?subject=Enterprise%20Inquiry', '_blank')}
                  >
                    <Phone className="h-4 w-4" />
                    Contact Sales
                  </Button>
                ) : isCurrentPlan ? (
                  subscription.subscribed ? (
                    <Button 
                      variant="outline" 
                      className="w-full"
                      onClick={openCustomerPortal}
                    >
                      Manage Subscription
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full" disabled>
                      Current Plan
                    </Button>
                  )
                ) : isUpgrade && priceId ? (
                  <Button 
                    className="w-full"
                    onClick={() => createCheckout(priceId)}
                    disabled={checkingOut}
                  >
                    {checkingOut ? 'Processing...' : `Upgrade to ${plan.name}`}
                  </Button>
                ) : isDowngrade ? (
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={openCustomerPortal}
                  >
                    Change Plan
                  </Button>
                ) : planKey === 'free' ? (
                  <Button variant="outline" className="w-full" disabled>
                    Free Forever
                  </Button>
                ) : null}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
