'use client';

import React, { useEffect, useRef } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useModuleAccess } from '@/hooks/usePermissions';
import { usePermissionsContext } from '@/contexts/PermissionsContext';
import type { ModuleCode } from '@/lib/permissions/types';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Shield } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface ModuleAccessGuardProps {
  moduleCode: ModuleCode;
  children: React.ReactNode;
  loadingFallback?: React.ReactNode;
  preloadPermissions?: boolean;
}

export function ModuleAccessGuard({
  moduleCode,
  children,
  loadingFallback = (
    <div className="space-y-4 p-4">
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
    </div>
  ),
  preloadPermissions = true,
}: ModuleAccessGuardProps) {
  const { session } = useAuth();
  const { moduleAccess, loading: accessLoading, canAccessModule } = useModuleAccess(undefined, session);
  const { loadModulePermissions, loading: permissionsLoading, modulePermissions } = usePermissionsContext();
  const hasPreloadedRef = useRef(false);

  const hasAccess = !accessLoading && canAccessModule(moduleCode);
  const needsPermissionLoad = preloadPermissions && hasAccess && !modulePermissions[moduleCode] && !permissionsLoading[moduleCode];

  useEffect(() => {
    if (needsPermissionLoad && !hasPreloadedRef.current) {
      hasPreloadedRef.current = true;
      loadModulePermissions(moduleCode);
    }
  }, [needsPermissionLoad, moduleCode, loadModulePermissions]);

  useEffect(() => {
    hasPreloadedRef.current = false;
  }, [moduleCode]);

  if (accessLoading) {
    return <>{loadingFallback}</>;
  }

  if (!hasAccess) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <Alert className="max-w-md">
          <Shield className="h-5 w-5" />
          <AlertTitle>Access Denied</AlertTitle>
          <AlertDescription>
            You do not have permission to access this module. Please contact your
            administrator if you believe this is an error.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return <>{children}</>;
}
