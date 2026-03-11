import { useState, useCallback, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { validateTextInput, validateEmail } from '@/utils/inputValidation';
import { TurnstileWidget, TurnstileWidgetRef } from '@/components/TurnstileWidget';
import { AuthHeader } from '@/components/AuthHeader';
import { AuthHeroPanel } from '@/components/AuthHeroPanel';
import { SSOButtons } from '@/components/SSOButtons';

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

export function Auth() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [captchaToken, setCaptchaToken] = useState('');
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);
  const { signIn, resetPassword } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const turnstileRef = useRef<TurnstileWidgetRef>(null);
  
  // Redirect to /signup if mode=signup is in URL
  useEffect(() => {
    const mode = searchParams.get('mode');
    if (mode === 'signup') {
      navigate('/signup', { replace: true });
    }
  }, [searchParams, navigate]);
  
  const skipCaptcha = isCaptchaBypassEnvironment();

  // Memoize captcha callbacks to prevent unnecessary re-renders
  const handleCaptchaVerify = useCallback((token: string) => {
    setCaptchaToken(token);
  }, []);

  const handleCaptchaError = useCallback(() => {
    setError('Captcha verification failed');
  }, []);

  const handleCaptchaExpire = useCallback(() => {
    setCaptchaToken('');
  }, []);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validate inputs
    if (!validateEmail(email)) {
      setError('Please enter a valid email address');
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

    const { error } = await signIn(email, password, skipCaptcha ? undefined : captchaToken);
    
    if (error) {
      setError(error.message);
      // Reset captcha after failed attempt to get a fresh token
      setCaptchaToken('');
      turnstileRef.current?.reset();
    } else {
      navigate('/dashboard');
    }
    setLoading(false);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (!validateEmail(resetEmail)) {
      setError('Please enter a valid email address');
      setLoading(false);
      return;
    }

    const { error } = await resetPassword(resetEmail);
    
    if (error) {
      setError(error.message);
    } else {
      setResetSuccess(true);
    }
    setLoading(false);
  };

  const handleBackToSignIn = () => {
    setShowResetForm(false);
    setError('');
    setResetSuccess(false);
    setResetEmail('');
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AuthHeader halfWidth />
      
      <div className="flex-1 flex">
        {/* Left side - Form */}
        <div className="w-full lg:w-1/2 flex flex-col justify-center px-8 sm:px-12 lg:px-16 xl:px-24 py-12">
          <div className="w-full max-w-md mx-auto">
            {showResetForm && (
              <div className="mb-8">
                <h1 className="text-3xl font-bold tracking-tight text-foreground">
                  Reset Password
                </h1>
                <p className="text-muted-foreground mt-2">
                  Enter your email to receive reset instructions
                </p>
              </div>
            )}

            {/* Form */}
            {!showResetForm ? (
              <form onSubmit={handleSignIn} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="signin-email">Email</Label>
                  <Input
                    id="signin-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    disabled={loading}
                    className="h-11"
                    placeholder="you@company.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="signin-password">Password</Label>
                  <Input
                    id="signin-password"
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
                
                <Button type="submit" className="w-full h-11 text-primary-foreground" disabled={loading}>
                  {loading ? 'Signing in...' : 'Sign In'}
                </Button>

                {/* SSO Options */}
                <div className="mt-6">
                  <SSOButtons 
                    disabled={loading} 
                    onError={(msg) => setError(msg)} 
                  />
                </div>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="reset-email">Email</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                    disabled={loading}
                    className="h-11"
                    placeholder="you@company.com"
                  />
                </div>
                
                {error && (
                  <Alert variant="destructive">
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                
                {resetSuccess && (
                  <Alert className="border-primary/20 bg-primary/5">
                    <AlertDescription className="text-foreground">
                      Password reset email sent! Check your inbox.
                    </AlertDescription>
                  </Alert>
                )}
                
                <Button type="submit" className="w-full h-11" disabled={loading || resetSuccess}>
                  {loading ? 'Sending...' : 'Send Reset Email'}
                </Button>
              </form>
            )}
            
            {/* Footer Links */}
            <div className="mt-6 space-y-2 text-sm text-muted-foreground">
              {!showResetForm ? (
                <>
                  <p>
                    Don't have an account?{' '}
                    <Link to="/signup" className="font-medium text-primary hover:underline">
                      Sign up
                    </Link>
                  </p>
                  <p>
                    Forgot your password?{' '}
                    <button
                      type="button"
                      onClick={() => setShowResetForm(true)}
                      className="font-medium text-primary hover:underline"
                    >
                      Reset it
                    </button>
                  </p>
                </>
              ) : (
                <p>
                  Remember your password?{' '}
                  <button
                    type="button"
                    onClick={handleBackToSignIn}
                    className="font-medium text-primary hover:underline"
                  >
                    Sign in
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Right side - Hero Panel */}
        <AuthHeroPanel
          headline="Transform your data strategy."
          description="DataTools Pro helps organizations assess and improve their data capabilities with actionable insights and guided workflows."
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
