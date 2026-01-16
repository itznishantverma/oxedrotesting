'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Baby } from 'lucide-react';

function KidsContent() {
  return (
    <ModulePlaceholder
      icon={Baby}
      title="Kids"
      description="Manage kindergarten and early education"
      moduleCode="KIDS"
    />
  );
}

export default function KidsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="KIDS">
          <KidsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
