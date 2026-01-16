'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { Calculator } from 'lucide-react';

function AccountingContent() {
  return (
    <ModulePlaceholder
      icon={Calculator}
      title="Accounting"
      description="Financial management and reporting"
      moduleCode="ACCOUNTING"
    />
  );
}

export default function AccountingPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="ACCOUNTING">
          <AccountingContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
