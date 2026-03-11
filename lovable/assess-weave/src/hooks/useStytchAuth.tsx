import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';

interface StytchOrganization {
  organization_id: string;
  organization_name: string;
}

interface StytchAuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  isStytchSession: boolean;
  activeTenantId: string | null;
  activeTenantName: string | null;
  organizations: StytchOrganization[];
  // Standard auth methods (delegate to existing useAuth)
  signIn: (email: string, password: string, captchaToken?: string) => Promise<{ error: any }>;
  signOut: () => Promise<{ error: any }>;
  // Stytch-specific methods
  handleStytchCallback: (sessionToken: string, sessionJwt?: string) => Promise<{ error: any }>;
  switchOrganization: (organizationId: string) => Promise<{ error: any }>;
}

const StytchAuthContext = createContext<StytchAuthContextType | undefined>(undefined);

const STYTCH_SESSION_KEY = 'stytch_session_info';

interface StoredStytchSession {
  userId: string;
  tenantId: string;
  tenantName: string;
  expiresAt: string;
  organizationId: string;
  organizationName: string;
}

export function StytchAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isStytchSession, setIsStytchSession] = useState(false);
  const [activeTenantId, setActiveTenantId] = useState<string | null>(null);
  const [activeTenantName, setActiveTenantName] = useState<string | null>(null);
  const [organizations, setOrganizations] = useState<StytchOrganization[]>([]);

  // Check for stored Stytch session info
  const loadStoredStytchSession = useCallback(() => {
    try {
      const stored = sessionStorage.getItem(STYTCH_SESSION_KEY);
      if (stored) {
        const parsed: StoredStytchSession = JSON.parse(stored);
        // Check if session is still valid
        if (new Date(parsed.expiresAt) > new Date()) {
          setActiveTenantId(parsed.tenantId);
          setActiveTenantName(parsed.tenantName);
          setIsStytchSession(true);
          setOrganizations([{
            organization_id: parsed.organizationId,
            organization_name: parsed.organizationName,
          }]);
          return true;
        } else {
          // Clear expired session
          sessionStorage.removeItem(STYTCH_SESSION_KEY);
        }
      }
    } catch (e) {
      console.error('Failed to load Stytch session info:', e);
    }
    return false;
  }, []);

  useEffect(() => {
    // Set up Supabase auth state listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Check if this is a Stytch-initiated session
        if (session?.user) {
          const stytchMemberId = session.user.user_metadata?.stytch_member_id;
          if (stytchMemberId) {
            setIsStytchSession(true);
            loadStoredStytchSession();
          }
        } else {
          // No session, check if we have stored Stytch info
          if (!loadStoredStytchSession()) {
            setIsStytchSession(false);
            setActiveTenantId(null);
            setActiveTenantName(null);
            setOrganizations([]);
          }
        }
        
        setLoading(false);
      }
    );

    // Check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user?.user_metadata?.stytch_member_id) {
        setIsStytchSession(true);
        loadStoredStytchSession();
      }
      
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, [loadStoredStytchSession]);

  // Handle Stytch OAuth/SSO callback
  const handleStytchCallback = async (
    sessionToken: string,
    sessionJwt?: string
  ): Promise<{ error: any }> => {
    try {
      setLoading(true);

      // Call the stytch-auth edge function to validate and exchange tokens
      const { data, error } = await supabase.functions.invoke('stytch-auth', {
        body: {
          action: 'validate_session',
          session_token: sessionToken,
          session_jwt: sessionJwt,
        },
      });

      if (error) {
        console.error('Stytch auth error:', error);
        return { error };
      }

      if (!data?.success) {
        return { error: { message: data?.error || 'Session validation failed' } };
      }

      // Store Stytch session info
      const stytchSessionInfo: StoredStytchSession = {
        userId: data.user_id,
        tenantId: data.tenant_id,
        tenantName: data.tenant_name,
        expiresAt: data.stytch_session.expires_at,
        organizationId: data.stytch_session.organization_id,
        organizationName: data.stytch_session.organization_name,
      };
      sessionStorage.setItem(STYTCH_SESSION_KEY, JSON.stringify(stytchSessionInfo));

      // Update state
      setActiveTenantId(data.tenant_id);
      setActiveTenantName(data.tenant_name);
      setIsStytchSession(true);
      setOrganizations([{
        organization_id: data.stytch_session.organization_id,
        organization_name: data.stytch_session.organization_name,
      }]);

      // If the edge function returned a verification token, use it to sign in
      if (data.verification_token) {
        // The verification token can be used with verifyOtp or similar
        // For now, we'll rely on the session being established
        console.log('Stytch session validated, user provisioned:', data.email);
      }

      // Refresh Supabase session to pick up the user
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) {
        console.warn('Could not refresh Supabase session:', sessionError);
      } else if (sessionData?.session) {
        setSession(sessionData.session);
        setUser(sessionData.session.user);
      }

      return { error: null };
    } catch (err: any) {
      console.error('handleStytchCallback error:', err);
      return { error: { message: err.message || 'Stytch callback failed' } };
    } finally {
      setLoading(false);
    }
  };

  // Switch between organizations (for multi-tenant users)
  const switchOrganization = async (organizationId: string): Promise<{ error: any }> => {
    try {
      if (!user) {
        return { error: { message: 'Not authenticated' } };
      }

      const { data, error } = await supabase.functions.invoke('stytch-auth', {
        body: {
          action: 'switch_organization',
          target_organization_id: organizationId,
          user_id: user.id,
        },
      });

      if (error) {
        return { error };
      }

      if (!data?.success) {
        return { error: { message: data?.error || 'Organization switch failed' } };
      }

      // Update active tenant
      setActiveTenantId(data.active_tenant_id);
      setActiveTenantName(data.tenant_name);

      // Update stored session info
      const stored = sessionStorage.getItem(STYTCH_SESSION_KEY);
      if (stored) {
        const parsed: StoredStytchSession = JSON.parse(stored);
        parsed.tenantId = data.active_tenant_id;
        parsed.tenantName = data.tenant_name;
        parsed.organizationId = organizationId;
        sessionStorage.setItem(STYTCH_SESSION_KEY, JSON.stringify(parsed));
      }

      return { error: null };
    } catch (err: any) {
      return { error: { message: err.message || 'Organization switch failed' } };
    }
  };

  // Standard sign in (password-based)
  const signIn = async (email: string, password: string, captchaToken?: string) => {
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
      ...(captchaToken ? { options: { captchaToken } } : {}),
    });
    
    if (!error) {
      setIsStytchSession(false);
    }
    
    return { error };
  };

  // Sign out
  const signOut = async () => {
    // Clear Stytch session info
    sessionStorage.removeItem(STYTCH_SESSION_KEY);
    setIsStytchSession(false);
    setActiveTenantId(null);
    setActiveTenantName(null);
    setOrganizations([]);

    const { error } = await supabase.auth.signOut();
    return { error };
  };

  const value: StytchAuthContextType = {
    user,
    session,
    loading,
    isStytchSession,
    activeTenantId,
    activeTenantName,
    organizations,
    signIn,
    signOut,
    handleStytchCallback,
    switchOrganization,
  };

  return (
    <StytchAuthContext.Provider value={value}>
      {children}
    </StytchAuthContext.Provider>
  );
}

export function useStytchAuth() {
  const context = useContext(StytchAuthContext);
  if (context === undefined) {
    throw new Error('useStytchAuth must be used within a StytchAuthProvider');
  }
  return context;
}
