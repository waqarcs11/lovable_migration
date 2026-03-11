// Shared constants for the application

export const INDUSTRIES = [
  { value: 'general', label: 'Cross-Industry' },
  { value: 'healthcare', label: 'Healthcare' },
  { value: 'finance', label: 'Financial Services' },
  { value: 'retail', label: 'Retail & E-commerce' },
  { value: 'manufacturing', label: 'Manufacturing' },
  { value: 'technology', label: 'Technology' },
  { value: 'government', label: 'Government' },
  { value: 'education', label: 'Education' },
  { value: 'energy', label: 'Energy & Utilities' },
  { value: 'media', label: 'Media & Entertainment' },
  { value: 'telecom', label: 'Telecommunications' },
  { value: 'logistics', label: 'Logistics & Supply Chain' },
] as const;

export type IndustryValue = typeof INDUSTRIES[number]['value'];
