import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { CreditCard, CheckCircle, AlertCircle, ArrowLeft, Calendar, Settings2 } from 'lucide-react';
import { PricingCards } from '@/components/PricingCards';
import { useSubscription, PLANS } from '@/hooks/useSubscription';
import { toast } from '@/hooks/use-toast';

const Settings = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { subscription, loading, openCustomerPortal, checkSubscription } = useSubscription();
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    const checkoutStatus = searchParams.get('checkout');
    if (checkoutStatus === 'success') {
      setShowSuccess(true);
      toast({
        title: 'Welcome to your new plan!',
        description: 'Your subscription has been activated successfully.',
      });
      // Refresh subscription status
      checkSubscription();
      // Clean up URL
      setSearchParams({});
    } else if (checkoutStatus === 'canceled') {
      toast({
        title: 'Checkout canceled',
        description: 'No changes were made to your subscription.',
        variant: 'default',
      });
      setSearchParams({});
    }
  }, [searchParams, setSearchParams, checkSubscription]);

  const currentPlan = PLANS[subscription.plan as keyof typeof PLANS];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="flex items-center gap-4 mb-8">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
            <p className="text-muted-foreground">Manage your subscription and billing</p>
          </div>
        </div>

        {/* Success Banner */}
        {showSuccess && (
          <Card className="mb-8 border-primary bg-primary/10">
            <CardContent className="flex items-center gap-4 py-4">
              <CheckCircle className="h-8 w-8 text-primary" />
              <div>
                <h3 className="font-semibold text-foreground">
                  Subscription Activated!
                </h3>
                <p className="text-sm text-muted-foreground">
                  Thank you for upgrading. Your new features are now available.
                </p>
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                className="ml-auto"
                onClick={() => setShowSuccess(false)}
              >
                Dismiss
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Current Plan Overview */}
        <Card className="mb-8">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <CreditCard className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <CardTitle>Current Plan</CardTitle>
                  <CardDescription>Your active subscription details</CardDescription>
                </div>
              </div>
              {subscription.subscribed && (
                <Button variant="outline" onClick={openCustomerPortal} className="gap-2">
                  <Settings2 className="h-4 w-4" />
                  Manage Billing
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="animate-pulse space-y-4">
                <div className="h-6 bg-muted rounded w-1/4" />
                <div className="h-4 bg-muted rounded w-1/2" />
              </div>
            ) : (
              <div className="flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
                <div className="flex items-center gap-3">
                  <Badge 
                    variant={subscription.subscribed ? 'default' : 'secondary'}
                    className="text-lg px-4 py-1"
                  >
                    {currentPlan?.name || 'Free'}
                  </Badge>
                  {subscription.subscribed && (
                    <Badge variant="outline" className="text-primary border-primary">
                      Active
                    </Badge>
                  )}
                  {subscription.cancelAtPeriodEnd && (
                    <Badge variant="outline" className="text-destructive border-destructive">
                      <AlertCircle className="h-3 w-3 mr-1" />
                      Canceling
                    </Badge>
                  )}
                </div>
                
                {subscription.subscriptionEnd && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {subscription.cancelAtPeriodEnd ? 'Access until' : 'Renews on'}{' '}
                    {new Date(subscription.subscriptionEnd).toLocaleDateString()}
                  </div>
                )}
                
                <div className="text-2xl font-bold ml-auto">
                  ${currentPlan?.monthlyPrice || 0}
                  <span className="text-sm font-normal text-muted-foreground">/month</span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Separator className="my-8" />

        {/* Pricing Section */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold mb-2">Choose Your Plan</h2>
          <p className="text-muted-foreground mb-6">
            Select the plan that best fits your needs. Upgrade or downgrade anytime.
          </p>
          <PricingCards />
        </div>

        {/* FAQ / Help Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Need Help?</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Upgrading:</strong> Your new plan takes effect immediately. 
              You'll be charged the prorated difference.
            </p>
            <p>
              <strong>Downgrading:</strong> Your current plan stays active until the 
              billing period ends, then switches to the new plan.
            </p>
            <p>
              <strong>Canceling:</strong> Access continues until the end of your current 
              billing period. You can resubscribe anytime.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Settings;
