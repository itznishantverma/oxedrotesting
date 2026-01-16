import { createClient } from './supabase/client';

export interface LoginCredentials {
  uniqueId: string;
  password: string;
}

export interface UserProfile {
  id: string;
  unique_id: string;
  first_name: string;
  last_name: string;
  role_id: string;
  role_name: string;
  status: 'active' | 'inactive' | 'suspended';
}

export const authService = {
  async loginWithUniqueId(credentials: LoginCredentials) {
    try {
      const supabase = createClient();
      const apiUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/auth-lookup`;

      const lookupResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ unique_id: credentials.uniqueId }),
      });

      if (!lookupResponse.ok) {
        const error = await lookupResponse.json();
        return {
          error: error.error || 'Invalid credentials',
          data: null,
        };
      }

      const { email } = await lookupResponse.json();

      const { data: sessionData, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password: credentials.password,
      });

      if (signInError) {
        return {
          error: 'Invalid credentials',
          data: null,
        };
      }

      const { data: userData } = await supabase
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
        .eq('id', sessionData.user.id)
        .maybeSingle();

      if (!userData) {
        return {
          error: 'User data not found',
          data: null,
        };
      }

      return {
        error: null,
        data: {
          session: sessionData.session,
          user: {
            id: (userData as any).id,
            unique_id: (userData as any).unique_id,
            first_name: (userData as any).first_name,
            last_name: (userData as any).last_name,
            role_id: (userData as any).role_id,
            role_name: (userData as any).roles?.name || '',
            status: (userData as any).status,
          },
        },
      };
    } catch (error) {
      return {
        error: 'An error occurred during login',
        data: null,
      };
    }
  },

  async logout() {
    const supabase = createClient();
    const { error } = await supabase.auth.signOut();
    return { error };
  },

  async getCurrentUser(): Promise<UserProfile | null> {
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
      return null;
    }

    const { data: userData } = await supabase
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
      .eq('id', session.user.id)
      .maybeSingle();

    if (!userData) {
      return null;
    }

    return {
      id: (userData as any).id,
      unique_id: (userData as any).unique_id,
      first_name: (userData as any).first_name,
      last_name: (userData as any).last_name,
      role_id: (userData as any).role_id,
      role_name: (userData as any).roles?.name || '',
      status: (userData as any).status,
    };
  },
};
