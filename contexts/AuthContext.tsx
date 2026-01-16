'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { clientCache } from '@/lib/permissions/client-cache';
import { clearAllAppCache } from '@/lib/cache-utils';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import type { Session } from '@supabase/supabase-js';

interface UserProfile {
  id: string;
  unique_id: string;
  first_name: string;
  last_name: string;
  role_id: string;
  role_name: string;
  status: 'active' | 'inactive' | 'suspended';
}

interface AuthContextType {
  user: UserProfile | null;
  session: Session | null;
  loading: boolean;
  loggingOut: boolean;
  error: string | null;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: true,
  loggingOut: false,
  error: null,
  logout: async () => {},
});

function isSessionInvalidError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  return err.code === 'session_not_found' ||
         (err.message?.includes('session_not_found') ?? false) ||
         (err.message?.includes('Session from session_id claim in JWT does not exist') ?? false);
}

async function clearInvalidSession(supabase: ReturnType<typeof createClient>) {
  try {
    await supabase.auth.signOut();
  } catch {
  }
  clearAllAppCache();
  clientCache.invalidateAll();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();
  const supabase = createClient();

  useEffect(() => {
    const initAuth = async () => {
      try {
        const { data: { user: validatedUser }, error: userValidationError } = await supabase.auth.getUser();

        if (userValidationError) {
          if (isSessionInvalidError(userValidationError)) {
            console.warn('Invalid session detected, clearing...');
            await clearInvalidSession(supabase);
            setUser(null);
            setSession(null);
            setLoading(false);
            return;
          }
          console.error('Error validating user:', userValidationError);
        }

        if (!validatedUser) {
          clientCache.invalidateAll();
          setUser(null);
          setSession(null);
          setLoading(false);
          return;
        }

        const { data: { session: currentSession } } = await supabase.auth.getSession();

        if (!currentSession) {
          clientCache.invalidateAll();
          setUser(null);
          setSession(null);
          setLoading(false);
          return;
        }

        setSession(currentSession);

        const tokenExpiry = currentSession.expires_at ? currentSession.expires_at * 1000 : 0;
        if (tokenExpiry && tokenExpiry < Date.now()) {
          console.warn('Session expired, signing out');
          await clearInvalidSession(supabase);
          setUser(null);
          setSession(null);
          setLoading(false);
          return;
        }

        clientCache.setSessionId(currentSession.access_token.substring(0, 16));
        clientCache.clearIfUserChanged(currentSession.user.id);

        const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
        const authenticatedClient = createSupabaseClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          {
            global: {
              headers: {
                Authorization: `Bearer ${currentSession.access_token}`
              }
            }
          }
        );

        const { data: userData, error: userError } = await authenticatedClient
          .from('users')
          .select(`
            id,
            unique_id,
            first_name,
            last_name,
            role_id,
            status,
            roles:role_id (
              name
            )
          `)
          .eq('id', currentSession.user.id)
          .maybeSingle();

        if (userError) {
          if (isSessionInvalidError(userError)) {
            console.warn('Session invalid when fetching user data, clearing...');
            await clearInvalidSession(supabase);
            setUser(null);
            setSession(null);
            setLoading(false);
            return;
          }
          setError('Failed to load user profile');
          console.error('Error fetching user data:', userError);
        } else if (userData) {
          if (userData.status !== 'active') {
            console.warn('User account not active, signing out');
            await clearInvalidSession(supabase);
            setUser(null);
            setSession(null);
            setError('Account is not active');
            setLoading(false);
            return;
          }

          setUser({
            id: userData.id,
            unique_id: userData.unique_id,
            first_name: userData.first_name,
            last_name: userData.last_name,
            role_id: userData.role_id,
            role_name: (userData.roles as any)?.name || '',
            status: userData.status,
          });
          setError(null);
        }
      } catch (err) {
        if (isSessionInvalidError(err)) {
          console.warn('Session invalid error caught, clearing...');
          await clearInvalidSession(supabase);
          setUser(null);
          setSession(null);
          setLoading(false);
          return;
        }
        setError('An error occurred while loading your profile');
        console.error('Error in initAuth:', err);
        clientCache.invalidateAll();
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, newSession) => {
        (async () => {
          try {
            if (event === 'SIGNED_OUT' || event === 'TOKEN_REFRESHED' && !newSession) {
              setUser(null);
              setSession(null);
              setError(null);
              clientCache.invalidateAll();
              return;
            }

            setSession(newSession);

            if (newSession) {
              const tokenExpiry = newSession.expires_at ? newSession.expires_at * 1000 : 0;
              if (tokenExpiry && tokenExpiry < Date.now()) {
                console.warn('Session expired during auth state change');
                await clearInvalidSession(supabase);
                setUser(null);
                setSession(null);
                return;
              }

              clientCache.setSessionId(newSession.access_token.substring(0, 16));
              clientCache.clearIfUserChanged(newSession.user.id);

              await new Promise(resolve => setTimeout(resolve, 50));

              const { createClient: createSupabaseClient } = await import('@supabase/supabase-js');
              const authenticatedClient = createSupabaseClient(
                process.env.NEXT_PUBLIC_SUPABASE_URL!,
                process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
                {
                  global: {
                    headers: {
                      Authorization: `Bearer ${newSession.access_token}`
                    }
                  }
                }
              );

              const { data: userData, error: userError } = await authenticatedClient
                .from('users')
                .select(`
                  id,
                  unique_id,
                  first_name,
                  last_name,
                  role_id,
                  status,
                  roles:role_id (
                    name
                  )
                `)
                .eq('id', newSession.user.id)
                .maybeSingle();

              if (userError) {
                if (isSessionInvalidError(userError)) {
                  console.warn('Session invalid in auth state change, clearing...');
                  await clearInvalidSession(supabase);
                  setUser(null);
                  setSession(null);
                  return;
                }
                setError('Failed to load user profile');
                console.error('Error fetching user data:', userError);
              } else if (userData) {
                if (userData.status !== 'active') {
                  console.warn('User account not active');
                  await clearInvalidSession(supabase);
                  setUser(null);
                  setSession(null);
                  setError('Account is not active');
                  return;
                }

                setUser({
                  id: userData.id,
                  unique_id: userData.unique_id,
                  first_name: userData.first_name,
                  last_name: userData.last_name,
                  role_id: userData.role_id,
                  role_name: (userData.roles as any)?.name || '',
                  status: userData.status,
                });
                setError(null);
              }
            } else {
              setUser(null);
              setError(null);
              clientCache.invalidateAll();
            }
          } catch (err) {
            if (isSessionInvalidError(err)) {
              console.warn('Session invalid error in auth state change, clearing...');
              await clearInvalidSession(supabase);
              setUser(null);
              setSession(null);
              return;
            }
            setError('An error occurred while loading your profile');
            console.error('Error in onAuthStateChange:', err);
            clientCache.invalidateAll();
          }
        })();
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const logout = async () => {
    setLoggingOut(true);

    try {
      const { error: signOutError } = await supabase.auth.signOut();

      if (signOutError) {
        console.error('Error during signOut:', signOutError);
        throw signOutError;
      }

      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
        });
      } catch (apiError) {
        console.error('Failed to call server logout API:', apiError);
      }

      clearAllAppCache();
      clientCache.invalidateAll();
      setUser(null);
      setSession(null);
      setError(null);

      window.location.href = '/login';
    } catch (error) {
      console.error('Critical error during logout:', error);
      clearAllAppCache();
      clientCache.invalidateAll();
      setUser(null);
      setSession(null);
      setError(null);
      window.location.href = '/login';
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, loggingOut, error, logout }}>
      {children}
      {loggingOut && <LoadingOverlay message="Logging out..." />}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
