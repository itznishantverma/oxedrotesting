'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Briefcase } from 'lucide-react';

function StaffContent() {
  return (
    <ModulePlaceholder
      icon={Briefcase}
      title="Staff"
      description="Manage staff members and HR"
      moduleCode="STAFF"
    />
  );
}

export default function StaffPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="STAFF">
          <StaffContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
