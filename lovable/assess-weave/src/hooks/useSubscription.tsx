import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export type PlanType = 'free' | 'team' | 'professional' | 'enterprise';

export interface SubscriptionStatus {
  subscribed: boolean;
  plan: PlanType;
  priceId?: string;
  subscriptionEnd?: string;
  cancelAtPeriodEnd?: boolean;
}

export const PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyPriceId: null,
    annualPriceId: null,
    monthlyPrice: 0,
    annualPrice: 0,
    pricePerUser: false,
    features: [
      '1 Playbook',
      'Basic assessment tools',
      'Community support',
    ],
  },
  team: {
    id: 'team',
    name: 'Team',
    monthlyPriceId: 'price_team_monthly',
    annualPriceId: 'price_team_annual',
    monthlyPrice: 14.99,
    annualPrice: 99, // $99/year flat
    pricePerUser: true,
    features: [
      'Up to 3 users',
      'Assessment tools',
      'Playbook access',
      'Surveys',
      'Presentations',
    ],
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    monthlyPriceId: 'price_professional_monthly',
    annualPriceId: 'price_professional_annual',
    monthlyPrice: 199.99,
    annualPrice: 1799.91, // 199.99 * 12 * 0.75
    pricePerUser: false,
    popular: true,
    features: [
      'Everything in Team',
      'Custom metadata',
      'API Access',
      'Custom branding',
      'Priority support',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPriceId: null,
    annualPriceId: null,
    monthlyPrice: 0,
    annualPrice: 0,
    pricePerUser: false,
    contactSales: true,
    features: [
      'Everything in Professional',
      'Clone & create playbooks',
      'Single Sign-On (SSO)',
      'Advanced API access',
      'Support SLA',
      'Dedicated account manager',
    ],
  },
} as const;

export function useSubscription() {
  const [subscription, setSubscription] = useState<SubscriptionStatus>({
    subscribed: false,
    plan: 'free',
  });
  const [loading, setLoading] = useState(true);
  const [checkingOut, setCheckingOut] = useState(false);

  const checkSubscription = useCallback(async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setSubscription({ subscribed: false, plan: 'free' });
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.functions.invoke('check-subscription');
      
      if (error) {
        console.error('Error checking subscription:', error);
        setSubscription({ subscribed: false, plan: 'free' });
      } else if (data) {
        setSubscription({
          subscribed: data.subscribed,
          plan: data.plan || 'free',
          priceId: data.price_id,
          subscriptionEnd: data.subscription_end,
          cancelAtPeriodEnd: data.cancel_at_period_end,
        });
      }
    } catch (err) {
      console.error('Subscription check failed:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkSubscription();
    
    // Check subscription on auth state change
    const { data: { subscription: authSub } } = supabase.auth.onAuthStateChange(() => {
      checkSubscription();
    });

    return () => authSub.unsubscribe();
  }, [checkSubscription]);

  const createCheckout = async (priceId: string) => {
    setCheckingOut(true);
    try {
      const { data, error } = await supabase.functions.invoke('create-checkout', {
        body: { priceId },
      });

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (err) {
      console.error('Checkout error:', err);
      toast({
        title: 'Error',
        description: 'Failed to start checkout. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setCheckingOut(false);
    }
  };

  const openCustomerPortal = async () => {
    try {
      const { data, error } = await supabase.functions.invoke('customer-portal');

      if (error) throw error;
      if (data?.url) {
        window.open(data.url, '_blank');
      }
    } catch (err) {
      console.error('Portal error:', err);
      toast({
        title: 'Error',
        description: 'Failed to open billing portal. Please try again.',
        variant: 'destructive',
      });
    }
  };

  return {
    subscription,
    loading,
    checkingOut,
    checkSubscription,
    createCheckout,
    openCustomerPortal,
    plans: PLANS,
  };
}
