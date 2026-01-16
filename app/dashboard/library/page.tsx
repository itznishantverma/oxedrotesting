'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModulePlaceholder } from '@/components/dashboard/ModulePlaceholder';
import { ModuleAccessGuard } from '@/components/permissions';
import { BookOpen } from 'lucide-react';

function LibraryContent() {
  return (
    <ModulePlaceholder
      icon={BookOpen}
      title="Library"
      description="Manage library books and resources"
      moduleCode="LIBRARY"
    />
  );
}

export default function LibraryPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="LIBRARY">
          <LibraryContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
