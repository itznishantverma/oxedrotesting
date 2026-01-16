'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { UserPlus } from 'lucide-react';

function AdmissionsContent() {
  return (
    <ModulePlaceholder
      icon={UserPlus}
      title="Admissions"
      description="Manage student admission process"
      moduleCode="ADMISSIONS"
    />
  );
}

export default function AdmissionsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="ADMISSIONS">
          <AdmissionsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
