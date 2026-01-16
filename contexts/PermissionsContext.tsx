'use client';

import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { clientCache } from '@/lib/permissions/client-cache';
import type { ModuleCode, PermissionsByAction } from '@/lib/permissions/types';

interface RoleSummary {
  id: string;
  code: string | null;
  name: string;
}

interface ContextSummary {
  has_assigned_classes: boolean;
  has_assigned_sections: boolean;
  has_children: boolean;
  has_mentees: boolean;
}

interface PermissionInitData {
  user_id: string;
  roles: RoleSummary[];
  is_superadmin: boolean;
  module_access: Record<ModuleCode, boolean>;
  context_summary: ContextSummary;
  cache_version: string;
  timestamp: number;
}

interface ModulePermissionsState {
  [moduleCode: string]: PermissionsByAction | null;
}

interface PermissionsContextType {
  modulePermissions: ModulePermissionsState;
  loadModulePermissions: (moduleCode: ModuleCode) => Promise<void>;
  getModulePermissions: (moduleCode: ModuleCode) => PermissionsByAction | null;
  clearModulePermissions: (moduleCode?: ModuleCode) => void;
  loading: Record<string, boolean>;
  errors: Record<string, string | null>;
  initData: PermissionInitData | null;
  initLoading: boolean;
  initError: string | null;
  moduleAccess: Record<ModuleCode, boolean>;
  canAccessModule: (moduleCode: ModuleCode) => boolean;
  isSuperAdmin: boolean;
  refreshInit: () => Promise<void>;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

const MODULE_PERMISSIONS_TTL = 5 * 60 * 1000;
const INIT_CACHE_TTL = 5 * 60 * 1000;
const INIT_CACHE_KEY = 'perm_init_data';

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const [modulePermissions, setModulePermissions] = useState<ModulePermissionsState>({});
  const [loading, setLoading] = useState<Record<string, boolean>>({});
  const [errors, setErrors] = useState<Record<string, string | null>>({});
  const [initData, setInitData] = useState<PermissionInitData | null>(null);
  const [initLoading, setInitLoading] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const inFlightRequests = useRef<Map<ModuleCode, Promise<void>>>(new Map());
  const initRequestRef = useRef<Promise<void> | null>(null);

  const loadInitData = useCallback(async () => {
    if (initRequestRef.current) {
      return initRequestRef.current;
    }

    const loadPromise = (async () => {
      try {
        setInitLoading(true);
        setInitError(null);

        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          setInitData(null);
          return;
        }

        const userId = session.user.id;

        if (typeof window !== 'undefined') {
          clientCache.clearIfUserChanged(userId);

          const cached = clientCache.get<PermissionInitData>(
            `${INIT_CACHE_KEY}:${userId}`,
            userId,
            INIT_CACHE_TTL
          );
          if (cached) {
            setInitData(cached);
            setInitLoading(false);
            return;
          }
        }

        const response = await fetch('/api/permissions/init', {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (!response.ok) {
          throw new Error('Failed to fetch permissions init data');
        }

        const data: PermissionInitData = await response.json();
        setInitData(data);

        if (typeof window !== 'undefined') {
          clientCache.set(`${INIT_CACHE_KEY}:${userId}`, data, userId);
        }
      } catch (err: any) {
        console.error('Error loading permissions init:', err);
        setInitError(err.message);
      } finally {
        setInitLoading(false);
        initRequestRef.current = null;
      }
    })();

    initRequestRef.current = loadPromise;
    return loadPromise;
  }, []);

  useEffect(() => {
    loadInitData();
  }, [loadInitData]);

  const refreshInit = useCallback(async () => {
    if (typeof window !== 'undefined') {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (session) {
        clientCache.delete(`${INIT_CACHE_KEY}:${session.user.id}`);
      }
    }
    initRequestRef.current = null;
    await loadInitData();
  }, [loadInitData]);

  const loadModulePermissions = useCallback(async (moduleCode: ModuleCode) => {
    if (inFlightRequests.current.has(moduleCode)) {
      return inFlightRequests.current.get(moduleCode);
    }

    const requestPromise = (async () => {
      try {
        setLoading(prev => ({ ...prev, [moduleCode]: true }));
        setErrors(prev => ({ ...prev, [moduleCode]: null }));

        const supabase = createClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          throw new Error('No active session');
        }

        const userId = session.user.id;

        if (typeof window !== 'undefined') {
          const cached = clientCache.getModulePermissions(userId, moduleCode, MODULE_PERMISSIONS_TTL) as PermissionsByAction | null;
          if (cached) {
            setModulePermissions(prev => ({ ...prev, [moduleCode]: cached }));
            setLoading(prev => ({ ...prev, [moduleCode]: false }));
            return;
          }
        }

        const response = await fetch(`/api/permissions/module/${moduleCode}`, {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch permissions for ${moduleCode}`);
        }

        const data = await response.json();
        const permissions = data.permissions;

        setModulePermissions(prev => ({ ...prev, [moduleCode]: permissions }));

        if (typeof window !== 'undefined') {
          clientCache.setModulePermissions(userId, moduleCode, permissions);
        }
      } catch (err: any) {
        console.error(`Error loading permissions for ${moduleCode}:`, err);
        setErrors(prev => ({ ...prev, [moduleCode]: err.message }));
        setModulePermissions(prev => ({ ...prev, [moduleCode]: null }));
      } finally {
        setLoading(prev => ({ ...prev, [moduleCode]: false }));
        inFlightRequests.current.delete(moduleCode);
      }
    })();

    inFlightRequests.current.set(moduleCode, requestPromise);
    return requestPromise;
  }, []);

  const getModulePermissions = useCallback((moduleCode: ModuleCode): PermissionsByAction | null => {
    return modulePermissions[moduleCode] || null;
  }, [modulePermissions]);

  const clearModulePermissions = useCallback((moduleCode?: ModuleCode) => {
    const supabase = createClient();
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        if (moduleCode) {
          clientCache.clearModulePermissions(session.user.id, moduleCode);
          setModulePermissions(prev => {
            const updated = { ...prev };
            delete updated[moduleCode];
            return updated;
          });
        } else {
          clientCache.clearModulePermissions(session.user.id);
          setModulePermissions({});
        }
      }
    });
  }, []);

  const moduleAccess = initData?.module_access || {} as Record<ModuleCode, boolean>;

  const canAccessModule = useCallback((moduleCode: ModuleCode): boolean => {
    if (!initData) return false;
    return initData.module_access[moduleCode] === true;
  }, [initData]);

  const isSuperAdmin = initData?.is_superadmin || false;

  const value: PermissionsContextType = {
    modulePermissions,
    loadModulePermissions,
    getModulePermissions,
    clearModulePermissions,
    loading,
    errors,
    initData,
    initLoading,
    initError,
    moduleAccess,
    canAccessModule,
    isSuperAdmin,
    refreshInit,
  };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
}

export function usePermissionsContext() {
  const context = useContext(PermissionsContext);
  if (context === undefined) {
    throw new Error('usePermissionsContext must be used within a PermissionsProvider');
  }
  return context;
}

export function useModulePermissionsLazy(moduleCode: ModuleCode) {
  const { modulePermissions, loadModulePermissions, loading, errors } = usePermissionsContext();

  useEffect(() => {
    if (!modulePermissions[moduleCode] && !loading[moduleCode]) {
      loadModulePermissions(moduleCode);
    }
  }, [moduleCode, modulePermissions, loading, loadModulePermissions]);

  return {
    permissions: modulePermissions[moduleCode] || null,
    loading: loading[moduleCode] || false,
    error: errors[moduleCode] || null,
    reload: () => loadModulePermissions(moduleCode),
  };
}
