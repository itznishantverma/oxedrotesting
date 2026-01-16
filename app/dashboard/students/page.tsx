'use client';

import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardLayout } from '@/components/dashboard/DashboardLayout';
import { ModuleAccessGuard } from '@/components/permissions';
import { StudentList } from '@/components/students/StudentList';

function StudentsContent() {
  return <StudentList />;
}

export default function StudentsPage() {
  return (
    <ProtectedRoute>
      <DashboardLayout>
        <ModuleAccessGuard moduleCode="STUDENTS">
          <StudentsContent />
        </ModuleAccessGuard>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
