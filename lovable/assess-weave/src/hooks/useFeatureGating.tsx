import { useState, useCallback, useEffect } from 'react';
import { useSubscription } from '@/hooks/useSubscription';
import { secureStorage } from '@/utils/secureStorage';

export type GatedFeature = 'status_view' | 'team_view';
export type DismissReason = 'too_early' | 'just_exploring' | 'no_need' | 'pricing_unclear';

interface FeatureGateState {
  exposed: boolean; // Has the user seen this gated feature?
  dismissCount: number; // How many times they've dismissed the upgrade prompt
  lastDismissReason?: DismissReason;
  lastDismissAt?: string;
}

interface FeatureGatingStorage {
  [key: string]: FeatureGateState;
}

const STORAGE_KEY = 'feature-gating-state';

const defaultState: FeatureGateState = {
  exposed: false,
  dismissCount: 0,
};

export const useFeatureGating = () => {
  const { subscription } = useSubscription();
  const [gatingState, setGatingState] = useState<FeatureGatingStorage>(() => {
    const saved = secureStorage.getItem<FeatureGatingStorage>(STORAGE_KEY);
    return saved || {};
  });

  // Persist state changes
  useEffect(() => {
    secureStorage.setItem(STORAGE_KEY, gatingState);
  }, [gatingState]);

  const hasPaidPlan = subscription.plan !== 'free';
  const hasTeamPlan = ['team', 'professional', 'enterprise'].includes(subscription.plan);

  // Check if a feature is fully unlocked
  const isFeatureUnlocked = useCallback((feature: GatedFeature): boolean => {
    switch (feature) {
      case 'status_view':
      case 'team_view':
        return hasTeamPlan;
      default:
        return false;
    }
  }, [hasTeamPlan]);

  // Check if a feature is in preview mode (accessible but limited)
  const isFeaturePreview = useCallback((feature: GatedFeature): boolean => {
    return !isFeatureUnlocked(feature);
  }, [isFeatureUnlocked]);

  // Get the current gate state for a feature
  const getFeatureState = useCallback((feature: GatedFeature): FeatureGateState => {
    return gatingState[feature] || defaultState;
  }, [gatingState]);

  // Mark a feature as exposed (user has seen it)
  const markFeatureExposed = useCallback((feature: GatedFeature) => {
    setGatingState(prev => ({
      ...prev,
      [feature]: {
        ...prev[feature] || defaultState,
        exposed: true,
      }
    }));
  }, []);

  // Record a dismissal with optional reason
  const recordDismissal = useCallback((feature: GatedFeature, reason?: DismissReason) => {
    setGatingState(prev => {
      const current = prev[feature] || defaultState;
      return {
        ...prev,
        [feature]: {
          ...current,
          dismissCount: current.dismissCount + 1,
          lastDismissReason: reason,
          lastDismissAt: new Date().toISOString(),
        }
      };
    });
  }, []);

  // Check if we should show the feedback prompt (2nd dismissal)
  const shouldShowFeedbackPrompt = useCallback((feature: GatedFeature): boolean => {
    const state = getFeatureState(feature);
    return state.dismissCount === 1; // Show on 2nd attempt (after 1st dismissal)
  }, [getFeatureState]);

  // Check if we should show trial offer (3rd+ dismissal with engagement)
  const shouldShowTrialOffer = useCallback((feature: GatedFeature, engagementMetrics: {
    initiativeCount?: number;
    minutesSpent?: number;
    teamActionsAttempted?: number;
  }): boolean => {
    const state = getFeatureState(feature);
    const { initiativeCount = 0, minutesSpent = 0, teamActionsAttempted = 0 } = engagementMetrics;
    
    // Only show trial after 2+ dismissals AND meaningful engagement
    const hasEngagement = initiativeCount >= 3 || minutesSpent >= 10 || teamActionsAttempted >= 2;
    return state.dismissCount >= 2 && hasEngagement;
  }, [getFeatureState]);

  // Get preview label for a feature
  const getPreviewLabel = useCallback((feature: GatedFeature): string => {
    switch (feature) {
      case 'status_view':
        return 'Status preview';
      case 'team_view':
        return 'Team preview';
      default:
        return 'Preview';
    }
  }, []);

  // Get inline banner message for a feature
  const getPreviewBannerMessage = useCallback((feature: GatedFeature): { title: string; description: string } => {
    switch (feature) {
      case 'status_view':
        return {
          title: 'Status views let teams align execution across initiatives.',
          description: "You're viewing a personal preview."
        };
      case 'team_view':
        return {
          title: 'Team views show ownership and dependencies across people.',
          description: 'Add collaborators to unlock this fully.'
        };
      default:
        return {
          title: 'Preview mode',
          description: 'Some features are limited.'
        };
    }
  }, []);

  return {
    isFeatureUnlocked,
    isFeaturePreview,
    getFeatureState,
    markFeatureExposed,
    recordDismissal,
    shouldShowFeedbackPrompt,
    shouldShowTrialOffer,
    getPreviewLabel,
    getPreviewBannerMessage,
    hasPaidPlan,
    hasTeamPlan,
  };
};
