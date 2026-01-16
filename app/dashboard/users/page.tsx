'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { UserCog } from 'lucide-react';

function UsersContent() {
  return (
    <ModulePlaceholder
      icon={UserCog}
      title="Users"
      description="Manage system users and access"
      moduleCode="USERS"
    />
  );
}

export default function UsersPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="USERS">
          <UsersContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
