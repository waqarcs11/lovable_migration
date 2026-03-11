// Input validation and sanitization utilities
import DOMPurify from 'isomorphic-dompurify';

// Input length limits
export const INPUT_LIMITS = {
  SHORT_TEXT: 100,
  MEDIUM_TEXT: 500,
  LONG_TEXT: 1000,
  NOTES: 5000,
  SEARCH: 200
} as const;

// Sanitize HTML content
export function sanitizeHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS: ['b', 'i', 'em', 'strong', 'a', 'ul', 'ol', 'li', 'p', 'br', 'code', 'pre', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
    ALLOWED_ATTR: ['href', 'title', 'alt', 'class'],
    ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i
  });
}

// Validate text input
export function validateTextInput(input: string, maxLength: number = INPUT_LIMITS.MEDIUM_TEXT): {
  isValid: boolean;
  sanitized: string;
  error?: string;
} {
  if (!input || typeof input !== 'string') {
    return { isValid: true, sanitized: '' };
  }

  // Check length
  if (input.length > maxLength) {
    return {
      isValid: false,
      sanitized: input.slice(0, maxLength),
      error: `Input exceeds maximum length of ${maxLength} characters`
    };
  }

  // Basic XSS prevention - strip script tags and suspicious patterns
  const sanitized = input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/data:text\/html/gi, '');

  return {
    isValid: true,
    sanitized: sanitized.trim()
  };
}

// Validate email format
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= INPUT_LIMITS.MEDIUM_TEXT;
}

// Validate assessment score
export function validateAssessmentScore(score: any): {
  isValid: boolean;
  value: number;
  error?: string;
} {
  const numScore = Number(score);
  
  if (isNaN(numScore)) {
    return {
      isValid: false,
      value: 0,
      error: 'Score must be a number'
    };
  }

  if (numScore < 0 || numScore > 5) {
    return {
      isValid: false,
      value: Math.max(0, Math.min(5, numScore)),
      error: 'Score must be between 0 and 5'
    };
  }

  return {
    isValid: true,
    value: numScore
  };
}

// Sanitize markdown content for safe display
export function sanitizeMarkdown(markdown: string): string {
  if (!markdown || typeof markdown !== 'string') {
    return '';
  }

  // Limit length
  if (markdown.length > INPUT_LIMITS.NOTES) {
    markdown = markdown.slice(0, INPUT_LIMITS.NOTES);
  }

  // Remove potentially dangerous markdown patterns
  return markdown
    // Remove HTML script tags
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    // Remove javascript: URLs
    .replace(/\[([^\]]*)\]\(javascript:[^)]*\)/gi, '[$1](#)')
    // Remove data: URLs except for safe image formats
    .replace(/\[([^\]]*)\]\(data:(?!image\/(png|jpg|jpeg|gif|svg\+xml|webp))[^)]*\)/gi, '[$1](#)')
    // Remove onload and similar attributes from any remaining HTML
    .replace(/on\w+\s*=/gi, '');
}

// Rate limiting helper
export class RateLimiter {
  private attempts: Map<string, number[]> = new Map();
  
  constructor(
    private maxAttempts: number = 10,
    private windowMs: number = 60000 // 1 minute
  ) {}

  isAllowed(key: string): boolean {
    const now = Date.now();
    const attempts = this.attempts.get(key) || [];
    
    // Remove old attempts outside the window
    const validAttempts = attempts.filter(time => now - time < this.windowMs);
    
    if (validAttempts.length >= this.maxAttempts) {
      return false;
    }

    // Add current attempt
    validAttempts.push(now);
    this.attempts.set(key, validAttempts);
    
    return true;
  }

  reset(key: string): void {
    this.attempts.delete(key);
  }
}