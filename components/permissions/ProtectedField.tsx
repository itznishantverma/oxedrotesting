'use client';

import React from 'react';
import { useAllowedFields } from '@/hooks/usePermissions';
import type { ModuleCode, ActionCode } from '@/lib/permissions/types';

interface ProtectedFieldProps {
  moduleCode: ModuleCode;
  actionCode: ActionCode;
  fieldName: string;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export function ProtectedField({
  moduleCode,
  actionCode,
  fieldName,
  children,
  fallback = null,
}: ProtectedFieldProps) {
  const { isFieldAllowed, loading } = useAllowedFields(moduleCode, actionCode);

  if (loading) {
    return <>{fallback}</>;
  }

  if (!isFieldAllowed(fieldName)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
