import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useStytchAuth } from '@/hooks/useStytchAuth';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AuthHeader } from '@/components/AuthHeader';

export default function SSOCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { handleStytchCallback } = useStytchAuth();
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(true);

  useEffect(() => {
    const processCallback = async () => {
      // Extract token from URL params (Stytch sends these after OAuth redirect)
      const sessionToken = searchParams.get('stytch_token_type') === 'multi_tenant_magic_links' 
        ? searchParams.get('token')
        : searchParams.get('session_token');
      const sessionJwt = searchParams.get('session_jwt');
      
      // Also check for OAuth-style tokens
      const token = sessionToken || searchParams.get('token');
      
      if (!token && !sessionJwt) {
        setError('No authentication token found. Please try signing in again.');
        setProcessing(false);
        return;
      }

      try {
        const result = await handleStytchCallback(token || '', sessionJwt || undefined);
        
        if (result.error) {
          setError(result.error.message || 'Authentication failed');
          setProcessing(false);
          return;
        }

        // Success - redirect to dashboard
        navigate('/dashboard', { replace: true });
      } catch (err: any) {
        console.error('SSO callback error:', err);
        setError(err.message || 'An unexpected error occurred');
        setProcessing(false);
      }
    };

    processCallback();
  }, [searchParams, handleStytchCallback, navigate]);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <AuthHeader />
      
      <div className="flex-1 flex items-center justify-center px-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-6 text-center">
            {processing ? (
              <>
                <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary mx-auto mb-4"></div>
                <h2 className="text-xl font-semibold mb-2">Completing sign in...</h2>
                <p className="text-muted-foreground">
                  Please wait while we verify your authentication.
                </p>
              </>
            ) : error ? (
              <>
                <Alert variant="destructive" className="mb-4">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
                <button
                  onClick={() => navigate('/auth')}
                  className="text-primary hover:underline font-medium"
                >
                  Return to sign in
                </button>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
