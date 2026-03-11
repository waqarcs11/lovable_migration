// Split-screen signup layout with hero image
import { useState, useCallback, useRef } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { validateTextInput, validateEmail } from '@/utils/inputValidation';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/TurnstileWidget';
import { posthog } from '@/lib/posthog';
import { AuthHeader } from '@/components/AuthHeader';
import { isBlockedEmailDomain, getBlockedEmailMessage } from '@/utils/emailDomainValidation';
import { AuthHeroPanel } from '@/components/AuthHeroPanel';
import { WebToLeadForm } from '@/components/WebToLeadForm';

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
  return `signup_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export default function Signup() {
  const [searchParams] = useSearchParams();
  const showCreateAccount = searchParams.get('createaccount') === 'true';
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const { signUp } = useAuth();
  const navigate = useNavigate();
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

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate inputs
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    // Check for blocked email domains
    if (isBlockedEmailDomain(email)) {
      setError(getBlockedEmailMessage());
      setLoading(false);
      return;
    }

    const passwordValidation = validateTextInput(password, 100);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.error || 'Invalid password');
      setLoading(false);
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      setLoading(false);
      return;
    }

    if (!skipCaptcha && !captchaToken) {
      setError('Please complete the captcha verification');
      setLoading(false);
      return;
    }

    const firstNameValidation = validateTextInput(firstName, 50);
    if (!firstNameValidation.isValid) {
      setError(`First name: ${firstNameValidation.error}`);
      setLoading(false);
      return;
    }

    const lastNameValidation = validateTextInput(lastName, 50);
    if (!lastNameValidation.isValid) {
      setError(`Last name: ${lastNameValidation.error}`);
      setLoading(false);
      return;
    }

    // Generate submission ID for tracking
    const submissionId = generateSubmissionId();

    // Call signup first to get the user ID
    const { error, userId } = await signUp(email, password, firstName, lastName, skipCaptcha ? undefined : captchaToken);

    // Track form_completion event in PostHog with standardized schema
    if (firstName && lastName && email) {
      const distinctId = userId || submissionId;
      
      posthog.capture('form_completion', {
        FormSubmissionId: submissionId,
        FormId: 'signup_form',
        FormType: 'signup',
        SiteId: 'Strategy Assessment App',
        $insert_id: `signup_${submissionId}`,
        email: email,
        first: firstName,
        last: lastName,
        product: 'Strategy Assessment App',
        user_id: userId || null,
        form_name: 'Strategy Assessment App Signup',
        form_source: 'app',
        source_url: window.location.href,
        submitted_at: new Date().toISOString(),
      });

      if (userId) {
        posthog.identify(userId, {
          email: email,
          first: firstName,
          last: lastName,
          product: 'Strategy Assessment App',
        });
      }
    }
    
    navigate('/signup-success');
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AuthHeader halfWidth />
      
      <div className="flex-1 flex">
        {/* Left side - Form */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-12 lg:px-16 xl:px-24 py-12">
          <div className="w-full max-w-md mx-auto">
            {/* Title */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold tracking-tight text-foreground">
                {showCreateAccount ? 'Create Your Account' : 'Request Early Access'}
              </h1>
              {!showCreateAccount && (
                <p className="text-muted-foreground mt-2">
                  We're currently in pre-release. Sign up to get early access.
                </p>
              )}
            </div>

            {/* Conditional Form Rendering */}
            {showCreateAccount ? (
              <>
                {/* Full Account Creation Form */}
                <form onSubmit={handleSignUp} className="space-y-5">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="signup-firstname">First Name</Label>
                      <Input
                        id="signup-firstname"
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        required
                        disabled={loading}
                        className="h-11"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-lastname">Last Name</Label>
                      <Input
                        id="signup-lastname"
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        required
                        disabled={loading}
                        className="h-11"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">Work Email</Label>
                    <Input
                      id="signup-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={loading}
                      className="h-11"
                      placeholder="you@company.com"
                    />
                    <p className="text-xs text-muted-foreground">
                      Personal email domains (Gmail, Yahoo, etc.) are not allowed.
                    </p>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">Password</Label>
                    <Input
                      id="signup-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      disabled={loading}
                      className="h-11"
                      placeholder="••••••••"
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
                    {loading ? 'Creating account...' : 'Create Account'}
                  </Button>
                </form>
                
                <p className="text-sm text-muted-foreground mt-6">
                  Already have an account?{' '}
                  <Link to="/auth" className="font-medium text-primary hover:underline">
                    Sign in
                  </Link>
                </p>
              </>
            ) : (
              <>
                {/* Web to Lead Form */}
                <WebToLeadForm />
                
                <p className="text-sm text-muted-foreground mt-6">
                  Already have an account?{' '}
                  <Link to="/auth" className="font-medium text-primary hover:underline">
                    Sign in
                  </Link>
                </p>
              </>
            )}
          </div>
        </div>

        {/* Right side - Hero Panel */}
        <AuthHeroPanel
          headline="Moving from data-influenced to AI-augmented decisions."
          description="Shift from analytics capability to business impact. Understand where your analytics, data, and AI exists and its value today—plan what's next to increase it."
        />
      </div>

      {/* Footer */}
      <footer className="border-t border-border bg-background py-4 px-8">
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2 text-sm text-muted-foreground">
          <p>© 2026 DataTools Pro. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="/privacy" className="hover:text-foreground transition-colors">Privacy Policy</a>
            <a href="/contact" className="hover:text-foreground transition-colors">Contact Us</a>
          </div>
        </div>
      </footer>
    </div>
  );
}