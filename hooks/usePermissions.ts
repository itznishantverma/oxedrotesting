import { useState, useEffect, useContext } from 'react';
import useSWR from 'swr';
import { createClient } from '@/lib/supabase/client';
import { clientCache } from '@/lib/permissions/client-cache';
import { authFetcher } from '@/lib/swr/fetcher';
import type { Session } from '@supabase/supabase-js';
import type {
  PermissionsByAction,
  ModuleCode,
  ActionCode,
  UserPermissionsResponse,
} from '@/lib/permissions/types';

let permissionsContextModule: any = null;
try {
  permissionsContextModule = require('@/contexts/PermissionsContext');
} catch {
}

export function usePermissions() {
  const [permissions, setPermissions] = useState<UserPermissionsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchPermissions();
  }, []);

  const fetchPermissions = async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        throw new Error('No active session');
      }

      const response = await fetch('/api/permissions/user', {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch permissions');
      }

      const data = await response.json();
      setPermissions(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    fetchPermissions();
  };

  return { permissions, loading, error, refetch };
}

export function useModulePermissions(moduleCode: ModuleCode) {
  const { data, error, isLoading, mutate } = useSWR<{ permissions: PermissionsByAction }>(
    `/api/permissions/module/${moduleCode}`,
    authFetcher,
    {
      dedupingInterval: 30000,
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
    }
  );

  return {
    permissions: data?.permissions || null,
    loading: isLoading,
    error: error?.message || null,
    refetch: () => mutate(),
  };
}

export function useCanPerform(moduleCode: ModuleCode, actionCode: ActionCode) {
  const [canPerform, setCanPerform] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkPermission();
  }, [moduleCode, actionCode]);

  const checkPermission = async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setCanPerform(false);
        return;
      }

      const response = await fetch('/api/permissions/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ module_code: moduleCode, action_code: actionCode }),
      });

      if (!response.ok) {
        throw new Error('Failed to check permission');
      }

      const data = await response.json();
      setCanPerform(data.allowed);
    } catch (err: any) {
      setError(err.message);
      setCanPerform(false);
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    checkPermission();
  };

  return { canPerform, loading, error, refetch };
}

export function useAllowedFields(moduleCode: ModuleCode, actionCode: ActionCode) {
  const [fields, setFields] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFields();
  }, [moduleCode, actionCode]);

  const fetchFields = async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setFields([]);
        return;
      }

      const response = await fetch('/api/permissions/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ module_code: moduleCode, action_code: actionCode }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch allowed fields');
      }

      const data = await response.json();
      setFields(data.fields || []);
    } catch (err: any) {
      setError(err.message);
      setFields([]);
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    fetchFields();
  };

  const isFieldAllowed = (fieldName: string): boolean => {
    if (fields.includes('*')) return true;
    return fields.some(
      (f) => f === fieldName || f.endsWith(`.${fieldName}`)
    );
  };

  return { fields, loading, error, refetch, isFieldAllowed };
}

export function usePermissionCheck(
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  resource?: Record<string, any>
) {
  const [result, setResult] = useState<{
    allowed: boolean;
    scope_code: string | null;
    scope_rank: number | null;
    fields: string[];
    reason: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkPermission();
  }, [moduleCode, actionCode, JSON.stringify(resource)]);

  const checkPermission = async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setResult({
          allowed: false,
          scope_code: null,
          scope_rank: null,
          fields: [],
          reason: 'No active session',
        });
        return;
      }

      const response = await fetch('/api/permissions/check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          module_code: moduleCode,
          action_code: actionCode,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to check permission');
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message);
      setResult({
        allowed: false,
        scope_code: null,
        scope_rank: null,
        fields: [],
        reason: err.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    checkPermission();
  };

  return { result, loading, error, refetch };
}

export function useResourceAccess(
  moduleCode: ModuleCode,
  actionCode: ActionCode,
  resource: Record<string, any>
) {
  const [canAccess, setCanAccess] = useState<boolean>(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    checkAccess();
  }, [moduleCode, actionCode, JSON.stringify(resource)]);

  const checkAccess = async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setCanAccess(false);
        return;
      }

      const response = await fetch('/api/permissions/can-access', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          module_code: moduleCode,
          action_code: actionCode,
          resource,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to check resource access');
      }

      const data = await response.json();
      setCanAccess(data.can_access);
    } catch (err: any) {
      setError(err.message);
      setCanAccess(false);
    } finally {
      setLoading(false);
    }
  };

  const refetch = () => {
    checkAccess();
  };

  return { canAccess, loading, error, refetch };
}

export function useModuleAccess(moduleCodes?: ModuleCode[], externalSession?: Session | null) {
  let contextData: {
    moduleAccess: Record<ModuleCode, boolean>;
    initLoading: boolean;
    initError: string | null;
    canAccessModule: (code: ModuleCode) => boolean;
    refreshInit: () => Promise<void>;
  } | null = null;

  try {
    if (permissionsContextModule) {
      const ctx = permissionsContextModule.usePermissionsContext();
      if (ctx && ctx.initData) {
        contextData = {
          moduleAccess: ctx.moduleAccess,
          initLoading: ctx.initLoading,
          initError: ctx.initError,
          canAccessModule: ctx.canAccessModule,
          refreshInit: ctx.refreshInit,
        };
      }
    }
  } catch {
  }

  const hasContextData = contextData && Object.keys(contextData.moduleAccess).length > 0;

  const [fallbackModuleAccess, setFallbackModuleAccess] = useState<Record<ModuleCode, boolean>>({} as Record<ModuleCode, boolean>);
  const [fallbackLoading, setFallbackLoading] = useState(!hasContextData);
  const [fallbackError, setFallbackError] = useState<string | null>(null);

  const fetchModuleAccess = async () => {
    try {
      setFallbackLoading(true);
      setFallbackError(null);

      let session = externalSession;

      if (!session) {
        const supabase = createClient();
        const {
          data: { session: fetchedSession },
        } = await supabase.auth.getSession();
        session = fetchedSession;
      }

      if (!session) {
        setFallbackModuleAccess({} as Record<ModuleCode, boolean>);
        setFallbackLoading(false);
        return;
      }

      const userId = session.user.id;

      if (typeof window !== 'undefined') {
        clientCache.clearIfUserChanged(userId);

        const cached = clientCache.getModuleAccess(userId);
        if (cached && !moduleCodes) {
          setFallbackModuleAccess(cached);
          setFallbackLoading(false);
          return;
        }
      }

      const queryParams = moduleCodes
        ? `?modules=${moduleCodes.join(',')}`
        : '';

      const response = await fetch(`/api/permissions/modules-access${queryParams}`, {
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch module access');
      }

      const data = await response.json();
      setFallbackModuleAccess(data.modules);

      if (typeof window !== 'undefined' && !moduleCodes) {
        clientCache.setModuleAccess(userId, data.modules);
      }
    } catch (err: any) {
      console.error('Error fetching module access:', err);
      setFallbackError(err.message);
      setFallbackModuleAccess({} as Record<ModuleCode, boolean>);
    } finally {
      setFallbackLoading(false);
    }
  };

  useEffect(() => {
    if (hasContextData) {
      setFallbackLoading(false);
      return;
    }
    if (contextData?.initLoading) {
      return;
    }
    fetchModuleAccess();
  }, [hasContextData, contextData?.initLoading, moduleCodes?.join(','), externalSession]);

  const moduleAccess = hasContextData ? contextData!.moduleAccess : fallbackModuleAccess;
  const loading = hasContextData ? contextData!.initLoading : fallbackLoading;
  const error = hasContextData ? contextData!.initError : fallbackError;

  const refetch = async (clearCache = false) => {
    if (hasContextData && contextData) {
      await contextData.refreshInit();
      return;
    }
    if (clearCache && typeof window !== 'undefined') {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (session) {
        clientCache.clearModuleAccess(session.user.id);
      }
    }
    fetchModuleAccess();
  };

  const canAccessModule = (moduleCode: ModuleCode): boolean => {
    if (hasContextData && contextData) {
      return contextData.canAccessModule(moduleCode);
    }
    return moduleAccess[moduleCode] === true;
  };

  const invalidateCache = async () => {
    if (typeof window === 'undefined') return;

    try {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) return;

      clientCache.clearModuleAccess(session.user.id);

      await fetch('/api/permissions/invalidate-cache', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      refetch();
    } catch (err) {
      console.error('Error invalidating cache:', err);
    }
  };

  return { moduleAccess, loading, error, refetch, canAccessModule, invalidateCache };
}
