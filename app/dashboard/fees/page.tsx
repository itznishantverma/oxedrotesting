'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { DollarSign } from 'lucide-react';

function FeesContent() {
  return (
    <ModulePlaceholder
      icon={DollarSign}
      title="Fees"
      description="Manage fee collection and payment tracking"
      moduleCode="FEES"
    />
  );
}

export default function FeesPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="FEES">
          <FeesContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
