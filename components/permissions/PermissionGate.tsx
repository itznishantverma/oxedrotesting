'use client';

import React from 'react';
import { useCanPerform } from '@/hooks/usePermissions';
import type { ModuleCode, ActionCode } from '@/lib/permissions/types';
import { Skeleton } from '@/components/ui/skeleton';

interface PermissionGateProps {
  moduleCode: ModuleCode;
  actionCode: ActionCode;
  children: React.ReactNode;
  fallback?: React.ReactNode;
  loadingFallback?: React.ReactNode;
}

export function PermissionGate({
  moduleCode,
  actionCode,
  children,
  fallback = null,
  loadingFallback = <Skeleton className="h-10 w-full" />,
}: PermissionGateProps) {
  const { canPerform, loading } = useCanPerform(moduleCode, actionCode);

  if (loading) {
    return <>{loadingFallback}</>;
  }

  if (!canPerform) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
