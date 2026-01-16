'use client';

import React from 'react';
import { useCanPerform } from '@/hooks/usePermissions';
import type { ModuleCode, ActionCode } from '@/lib/permissions/types';
import { Button, ButtonProps } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';

interface ProtectedButtonProps extends ButtonProps {
  moduleCode: ModuleCode;
  actionCode: ActionCode;
  hideWhenDenied?: boolean;
}

export function ProtectedButton({
  moduleCode,
  actionCode,
  hideWhenDenied = false,
  children,
  ...buttonProps
}: ProtectedButtonProps) {
  const { canPerform, loading } = useCanPerform(moduleCode, actionCode);

  if (loading) {
    return <Skeleton className="h-10 w-24" />;
  }

  if (!canPerform) {
    if (hideWhenDenied) {
      return null;
    }
    return (
      <Button {...buttonProps} disabled>
        {children}
      </Button>
    );
  }

  return <Button {...buttonProps}>{children}</Button>;
}
