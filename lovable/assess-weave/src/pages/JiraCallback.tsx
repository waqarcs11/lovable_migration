import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export default function JiraCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleCallback = async () => {
      const code = searchParams.get('code');
      const state = searchParams.get('state');
      const error = searchParams.get('error');

      if (error) {
        setStatus('error');
        setMessage(`OAuth error: ${error}`);
        return;
      }

      if (!code) {
        setStatus('error');
        setMessage('No authorization code received');
        return;
      }

      try {
        // Call our edge function to complete the OAuth flow
        const { data, error: functionError } = await supabase.functions.invoke('jira-oauth', {
          body: { 
            action: 'callback',
            code,
            state 
          }
        });

        if (functionError) {
          throw functionError;
        }

        if (data?.success) {
          setStatus('success');
          setMessage(`Successfully connected to ${data.site || 'Jira'}`);
          toast.success('Jira connection established!');
          
          // Redirect to initiatives page after 2 seconds
          setTimeout(() => {
            navigate('/initiatives');
          }, 2000);
        } else {
          throw new Error(data?.error || 'Unknown error occurred');
        }
      } catch (error) {
        console.error('Callback error:', error);
        setStatus('error');
        setMessage(error instanceof Error ? error.message : 'Failed to complete Jira connection');
        toast.error('Failed to connect to Jira');
      }
    };

    handleCallback();
  }, [searchParams, navigate]);

  const goBackToInitiatives = () => {
    navigate('/initiatives');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            {status === 'loading' && <Loader2 className="h-6 w-6 animate-spin" />}
            {status === 'success' && <CheckCircle className="h-6 w-6 text-green-600" />}
            {status === 'error' && <XCircle className="h-6 w-6 text-red-600" />}
            Jira Integration
          </CardTitle>
          <CardDescription>
            {status === 'loading' && 'Processing your Jira connection...'}
            {status === 'success' && 'Connection successful!'}
            {status === 'error' && 'Connection failed'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">{message}</p>
          </div>
          
          {status !== 'loading' && (
            <div className="text-center">
              <Button onClick={goBackToInitiatives}>
                Return to Initiatives
              </Button>
            </div>
          )}
          
          {status === 'success' && (
            <div className="text-center">
              <p className="text-xs text-muted-foreground">
                Redirecting automatically in 2 seconds...
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}