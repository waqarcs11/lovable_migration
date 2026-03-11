import { useState, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { validateTextInput, validateEmail } from '@/utils/inputValidation';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/TurnstileWidget';
import { posthog } from '@/lib/posthog';
import { isBlockedEmailDomain } from '@/utils/emailDomainValidation';
import { CheckCircle } from 'lucide-react';

// Captcha should be bypassed in local/preview/dev environments
const isCaptchaBypassEnvironment = () => {
  if (import.meta.env.DEV) return true;

  const hostname = window.location.hostname.toLowerCase();

  return (
    hostname.includes('lovable') ||
    hostname.includes('localhost') ||
    hostname === '127.0.0.1' ||
    hostname.includes('webcontainer')
  );
};

// Generate a unique submission ID
const generateSubmissionId = () => {
  return `lead_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export function WebToLeadForm() {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [captchaToken, setCaptchaToken] = useState('');
  const turnstileRef = useRef<TurnstileWidgetRef>(null);
  const skipCaptcha = isCaptchaBypassEnvironment();

  const handleCaptchaVerify = useCallback((token: string) => {
    setCaptchaToken(token);
  }, []);

  const handleCaptchaError = useCallback(() => {
    setError('Captcha verification failed');
  }, []);

  const handleCaptchaExpire = useCallback(() => {
    setCaptchaToken('');
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate first name
    const firstNameValidation = validateTextInput(firstName, 50);
    if (!firstNameValidation.isValid) {
      setError(`First name: ${firstNameValidation.error}`);
      setLoading(false);
      return;
    }

    // Validate last name
    const lastNameValidation = validateTextInput(lastName, 50);
    if (!lastNameValidation.isValid) {
      setError(`Last name: ${lastNameValidation.error}`);
      setLoading(false);
      return;
    }

    // Validate email
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    // Check for blocked email domains
    if (isBlockedEmailDomain(email)) {
      setError('Our platform does not currently support public email domains like @gmail, @outlook, etc. Please use your work email.');
      setLoading(false);
      return;
    }

    // Validate company
    const companyValidation = validateTextInput(company, 100);
    if (!companyValidation.isValid) {
      setError(`Company: ${companyValidation.error}`);
      setLoading(false);
      return;
    }

    if (company.trim().length < 2) {
      setError('Please enter a valid company name');
      setLoading(false);
      return;
    }

    // Check captcha
    if (!skipCaptcha && !captchaToken) {
      setError('Please complete the captcha verification');
      setLoading(false);
      return;
    }

    // Generate submission ID for tracking
    const submissionId = generateSubmissionId();

    // Track lead form submission in PostHog
    posthog.capture('form_completion', {
      // Canonical core form fields
      FormSubmissionId: submissionId,
      FormId: 'web_to_lead_form',
      FormType: 'lead',
      SiteId: 'Strategy Assessment App',
      $insert_id: `lead_${submissionId}`,
      
      // Lead / contact fields
      email: email,
      first: firstName,
      last: lastName,
      company: company,
      
      // Product context
      product: 'Strategy Assessment App',
      
      // Additional metadata
      form_name: 'Strategy Assessment App Pre-Release Lead',
      form_source: 'app',
      source_url: window.location.href,
      submitted_at: new Date().toISOString(),
    });

    // Show success state
    setSuccess(true);
    setLoading(false);
  };

  if (success) {
    return (
      <div className="text-center py-8">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
          <CheckCircle className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground mb-2">Thank You!</h2>
        <p className="text-muted-foreground max-w-sm mx-auto">
          We've received your request. Our team will reach out to you shortly with access details.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="lead-firstname">First Name</Label>
          <Input
            id="lead-firstname"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            disabled={loading}
            className="h-11"
            placeholder="John"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="lead-lastname">Last Name</Label>
          <Input
            id="lead-lastname"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            disabled={loading}
            className="h-11"
            placeholder="Smith"
          />
        </div>
      </div>
      
      <div className="space-y-2">
        <Label htmlFor="lead-email">Work Email</Label>
        <Input
          id="lead-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={loading}
          className="h-11"
          placeholder="you@company.com"
        />
        <p className="text-xs text-muted-foreground">
          Personal email domains (Gmail, Yahoo, etc.) are not supported.
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="lead-company">Company</Label>
        <Input
          id="lead-company"
          type="text"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          required
          disabled={loading}
          className="h-11"
          placeholder="Acme Inc."
        />
      </div>
      
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      
      {!skipCaptcha && (
        <div className="flex justify-center py-2">
          <TurnstileWidget
            ref={turnstileRef}
            onVerify={handleCaptchaVerify}
            onError={handleCaptchaError}
            onExpire={handleCaptchaExpire}
          />
        </div>
      )}
      
      <Button type="submit" className="w-full h-11" disabled={loading}>
        {loading ? 'Submitting...' : 'Request Access'}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        We're currently in pre-release. Submit your details and we'll be in touch with early access.
      </p>
    </form>
  );
}