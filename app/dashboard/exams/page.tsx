'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { ClipboardCheck } from 'lucide-react';

function ExamsContent() {
  return (
    <ModulePlaceholder
      icon={ClipboardCheck}
      title="Exams"
      description="Manage examinations and assessments"
      moduleCode="EXAMS"
    />
  );
}

export default function ExamsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="EXAMS">
          <ExamsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
