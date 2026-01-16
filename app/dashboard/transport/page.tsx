'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Bus } from 'lucide-react';

function TransportContent() {
  return (
    <ModulePlaceholder
      icon={Bus}
      title="Transport"
      description="Manage transportation and routes"
      moduleCode="TRANSPORT"
    />
  );
}

export default function TransportPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="TRANSPORT">
          <TransportContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
