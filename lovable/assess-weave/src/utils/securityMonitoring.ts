// Security monitoring and logging utilities
import CryptoJS from 'crypto-js';

interface SecurityEvent {
  type: 'input_validation_failed' | 'rate_limit_exceeded' | 'xss_attempt' | 'suspicious_activity';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  userAgent?: string;
  timestamp: Date;
  data?: any;
}

class SecurityMonitor {
  private events: SecurityEvent[] = [];
  private maxEvents = 1000; // Keep last 1000 events

  log(event: Omit<SecurityEvent, 'timestamp'>): void {
    const securityEvent: SecurityEvent = {
      ...event,
      timestamp: new Date(),
      userAgent: navigator.userAgent
    };

    this.events.push(securityEvent);

    // Keep only the most recent events
    if (this.events.length > this.maxEvents) {
      this.events = this.events.slice(-this.maxEvents);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.warn('Security Event:', securityEvent);
    }

    // In production, you might want to send this to a security service
    if (event.severity === 'critical' || event.severity === 'high') {
      this.handleHighSeverityEvent(securityEvent);
    }
  }

  private handleHighSeverityEvent(event: SecurityEvent): void {
    // In a real application, you might:
    // - Send to a security monitoring service
    // - Alert administrators
    // - Temporarily restrict user actions
    
    console.error('High severity security event detected:', event);
    
    // Store in session storage with encryption for security
    try {
      const existingEvents = this.getStoredHighSeverityEvents();
      existingEvents.push(event);
      const encrypted = CryptoJS.AES.encrypt(JSON.stringify(existingEvents.slice(-100)), this.getSessionKey()).toString();
      sessionStorage.setItem('security_events', encrypted);
    } catch (error) {
      console.error('Failed to store security event:', error);
      // Fall back to regular storage only if encryption fails
      try {
        const existingEvents = JSON.parse(sessionStorage.getItem('security_events') || '[]');
        existingEvents.push(event);
        sessionStorage.setItem('security_events', JSON.stringify(existingEvents.slice(-100)));
      } catch (fallbackError) {
        console.error('Failed to store security event even without encryption:', fallbackError);
      }
    }
  }

  private getStoredHighSeverityEvents(): SecurityEvent[] {
    try {
      const stored = sessionStorage.getItem('security_events');
      if (!stored) return [];
      
      // Try to decrypt first (new format)
      try {
        const decrypted = CryptoJS.AES.decrypt(stored, this.getSessionKey()).toString(CryptoJS.enc.Utf8);
        return JSON.parse(decrypted);
      } catch {
        // Fall back to plain JSON (legacy format)
        return JSON.parse(stored);
      }
    } catch {
      return [];
    }
  }

  private getSessionKey(): string {
    return `security-${Date.now().toString().slice(0, -6)}`;
  }

  getEvents(severity?: SecurityEvent['severity']): SecurityEvent[] {
    if (severity) {
      return this.events.filter(event => event.severity === severity);
    }
    return [...this.events];
  }

  clearEvents(): void {
    this.events = [];
  }

  // Check for suspicious patterns
  detectSuspiciousActivity(): boolean {
    const recentEvents = this.events.filter(
      event => Date.now() - event.timestamp.getTime() < 60000 // Last minute
    );

    // Too many failed validations
    const validationFailures = recentEvents.filter(
      event => event.type === 'input_validation_failed'
    );
    if (validationFailures.length > 5) {
      this.log({
        type: 'suspicious_activity',
        severity: 'medium',
        message: 'Multiple input validation failures detected',
        data: { count: validationFailures.length }
      });
      return true;
    }

    // Multiple XSS attempts
    const xssAttempts = recentEvents.filter(
      event => event.type === 'xss_attempt'
    );
    if (xssAttempts.length > 2) {
      this.log({
        type: 'suspicious_activity',
        severity: 'high',
        message: 'Multiple XSS attempts detected',
        data: { count: xssAttempts.length }
      });
      return true;
    }

    return false;
  }
}

// Global security monitor instance
export const securityMonitor = new SecurityMonitor();

// Helper functions for common security events
export function logInputValidationFailure(input: string, field: string, error: string): void {
  securityMonitor.log({
    type: 'input_validation_failed',
    severity: 'low',
    message: `Input validation failed for field: ${field}`,
    data: { field, error, inputLength: input.length }
  });
}

export function logRateLimitExceeded(action: string, identifier: string): void {
  securityMonitor.log({
    type: 'rate_limit_exceeded',
    severity: 'medium',
    message: `Rate limit exceeded for action: ${action}`,
    data: { action, identifier }
  });
}

export function logXSSAttempt(input: string, field: string): void {
  securityMonitor.log({
    type: 'xss_attempt',
    severity: 'high',
    message: `Potential XSS attempt detected in field: ${field}`,
    data: { field, inputPreview: input.slice(0, 100) }
  });
}

// Enhanced input validation with security monitoring
export function validateInputWithMonitoring(
  input: string, 
  field: string, 
  maxLength: number
): { isValid: boolean; sanitized: string; error?: string } {
  // Check for potential XSS patterns
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /data:text\/html/gi,
    /<iframe/gi,
    /<object/gi,
    /<embed/gi
  ];

  const hasXSSPattern = xssPatterns.some(pattern => pattern.test(input));
  if (hasXSSPattern) {
    logXSSAttempt(input, field);
  }

  // Basic validation
  if (input.length > maxLength) {
    logInputValidationFailure(input, field, `Exceeds maximum length of ${maxLength}`);
    return {
      isValid: false,
      sanitized: input.slice(0, maxLength),
      error: `Input exceeds maximum length of ${maxLength} characters`
    };
  }

  // Sanitize input
  let sanitized = input
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/data:text\/html/gi, '');

  // Log if sanitization occurred
  if (sanitized !== input) {
    logInputValidationFailure(input, field, 'Content was sanitized');
  }

  return {
    isValid: true,
    sanitized: sanitized.trim()
  };
}

// Periodic security check
export function runSecurityCheck(): void {
  securityMonitor.detectSuspiciousActivity();
  
  // Check for too many stored events (possible memory issue)
  const events = securityMonitor.getEvents();
  if (events.length > 500) {
    securityMonitor.log({
      type: 'suspicious_activity',
      severity: 'medium',
      message: 'High number of security events detected',
      data: { count: events.length }
    });
  }
}

// Auto-run security checks every 5 minutes
if (typeof window !== 'undefined') {
  setInterval(runSecurityCheck, 5 * 60 * 1000);
}
