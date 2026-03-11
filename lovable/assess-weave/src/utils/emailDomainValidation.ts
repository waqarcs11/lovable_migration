// List of blocked public email domains
export const BLOCKED_EMAIL_DOMAINS = [
  'gmail',
  'aol',
  'yahoo',
  'icloud',
  'hotmail',
  'msn',
  'comcast',
  'live',
  'outlook',
  'att',
  'earthlink',
  'me',
  'mac',
  'sbcglobal',
  'verizon',
  'ig',
  'mail',
  'hey',
  'laposte',
  'wanadoo',
  'googlemail',
  'orange',
  'rediffmail',
  'uol',
  'bol',
  'free',
  'gmx',
  'yandex',
  'ymail',
  'libero',
];

/**
 * Extracts the domain name (without TLD) from an email address
 */
export const getEmailDomain = (email: string): string | null => {
  const match = email.match(/@([^.]+)\./);
  return match ? match[1].toLowerCase() : null;
};

/**
 * Checks if an email domain is in the blocked list
 */
export const isBlockedEmailDomain = (email: string): boolean => {
  const domain = getEmailDomain(email);
  if (!domain) return false;
  return BLOCKED_EMAIL_DOMAINS.includes(domain);
};

/**
 * Returns a user-friendly message about blocked email domains
 */
export const getBlockedEmailMessage = (): string => {
  return 'Please use your work email address. Personal email domains (Gmail, Yahoo, Outlook, etc.) are not allowed.';
};

/**
 * Returns the list of blocked domains for display
 */
export const getBlockedDomainsList = (): string => {
  return BLOCKED_EMAIL_DOMAINS.slice(0, 5).join(', ') + ', and others';
};
