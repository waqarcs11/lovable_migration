import posthog from 'posthog-js';

export const initPostHog = () => {
  if (typeof window !== 'undefined' && !posthog.__loaded) {
    posthog.init('phc_v5eJd3fUvgo8uTL2NpXAjfCZrWTT42cNt25ts7HJUiF', {
      api_host: 'https://us.i.posthog.com',
      person_profiles: 'identified_only',
      capture_pageview: true,
      capture_pageleave: true,
    });
  }
  return posthog;
};

export { posthog };
