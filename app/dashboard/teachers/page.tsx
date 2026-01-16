'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { TeacherList } from '@/components/teachers';

export default function TeachersPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="TEACHERS">
          <TeacherList />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
